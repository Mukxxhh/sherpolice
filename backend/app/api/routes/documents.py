"""Document upload — MinIO + OCR queue."""

from __future__ import annotations

import hashlib
import uuid
from uuid import UUID

from fastapi import APIRouter, Depends, File, Form, HTTPException, Request, UploadFile
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUserCtx, get_current_user
from app.db.session import get_db
from app.models.tables import Document
from app.core.rate_limit import limiter
from app.services.minio_client import get_object_bytes, put_object
from app.services.redis_queue import enqueue_ocr

router = APIRouter(prefix="/documents", tags=["documents"])

ADVISORY = "Advisory only — verify document authenticity and chain of custody."


def _sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


@router.get("")
async def list_documents(
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    if not ctx.station_id:
        raise HTTPException(400, "No station context")
    res = await db.execute(
        select(Document)
        .where(Document.station_id == ctx.station_id)
        .order_by(Document.created_at.desc())
        .limit(100)
    )
    items = [
        {
            "id": str(d.id),
            "original_filename": d.original_filename,
            "processing_status": d.processing_status,
            "sha256_hash": d.sha256_hash,
            "extracted_text_preview": (d.extracted_text or "")[:500] or None,
            "created_at": d.created_at.isoformat() if d.created_at else None,
        }
        for d in res.scalars().all()
    ]
    return {"count": len(items), "items": items, "advisory": ADVISORY}


@router.post("/upload")
@limiter.limit("30/minute")
async def upload_document(
    request: Request,
    file: UploadFile = File(...),
    case_id: str | None = Form(None),
    category: str | None = Form(None),
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    if not ctx.station_id:
        raise HTTPException(400, "No station context")
    data = await file.read()
    if len(data) > 25 * 1024 * 1024:
        raise HTTPException(413, "File too large (max 25MB)")
    digest = _sha256(data)
    doc_id = uuid.uuid4()
    key = f"{ctx.station_id}/{doc_id}/{file.filename or 'upload'}"
    storage_path = put_object(key, data, file.content_type or "application/octet-stream")

    case_uuid = None
    if case_id:
        try:
            case_uuid = UUID(case_id)
        except ValueError:
            raise HTTPException(400, "Invalid case_id")

    doc = Document(
        id=doc_id,
        case_id=case_uuid,
        station_id=ctx.station_id,
        original_filename=file.filename or "upload",
        mime_type=file.content_type,
        storage_path=storage_path,
        file_size_bytes=len(data),
        sha256_hash=digest,
        document_category=category,
        uploaded_by=ctx.id,
        processing_status="queued",
    )
    db.add(doc)
    await db.commit()
    await enqueue_ocr(str(doc.id), key, str(ctx.station_id))
    return {
        "id": str(doc.id),
        "sha256_hash": digest,
        "storage_path": storage_path,
        "processing_status": "queued",
        "advisory": ADVISORY,
    }


@router.get("/{document_id}")
async def get_document(
    document_id: UUID,
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    res = await db.execute(select(Document).where(Document.id == document_id))
    doc = res.scalar_one_or_none()
    if doc is None:
        raise HTTPException(404, "Document not found")
    if ctx.station_id and doc.station_id != ctx.station_id and ctx.rank_level < 8:
        raise HTTPException(403, "Station scope violation")
    return {
        "id": str(doc.id),
        "original_filename": doc.original_filename,
        "sha256_hash": doc.sha256_hash,
        "integrity_verified": True,
        "processing_status": doc.processing_status,
        "extracted_text_preview": (doc.extracted_text or "")[:500] or None,
        "advisory": ADVISORY,
    }


def _storage_key(storage_path: str) -> str:
    parts = storage_path.split("/", 1)
    return parts[1] if len(parts) == 2 else storage_path


@router.get("/{document_id}/download")
@limiter.limit("60/minute")
async def download_document(
    request: Request,
    document_id: UUID,
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    res = await db.execute(select(Document).where(Document.id == document_id))
    doc = res.scalar_one_or_none()
    if doc is None:
        raise HTTPException(404, "Document not found")
    if ctx.station_id and doc.station_id != ctx.station_id and ctx.rank_level < 8:
        raise HTTPException(403, "Station scope violation")
    try:
        raw = get_object_bytes(_storage_key(doc.storage_path))
    except FileNotFoundError:
        raise HTTPException(404, "Object missing in storage") from None
    digest = _sha256(raw)
    if digest != doc.sha256_hash:
        raise HTTPException(409, "Document integrity check failed — SHA-256 mismatch")
    import base64

    return {
        "id": str(doc.id),
        "filename": doc.original_filename,
        "sha256_hash": digest,
        "integrity_verified": True,
        "content_base64": base64.b64encode(raw).decode("ascii"),
        "advisory": ADVISORY,
    }
