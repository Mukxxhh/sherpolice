"""Tier 1 RAG — station documents only (Qdrant + document text)."""

from __future__ import annotations

import logging
import uuid

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.tables import Document
from app.services.qdrant_client import search_vectors

log = logging.getLogger(__name__)
ADVISORY = "Tier 1 — answers from this station's documents only. Not legal advice."


async def search_station_docs(
    db: AsyncSession,
    station_id: uuid.UUID,
    query: str,
    limit: int = 5,
) -> dict:
    """Strict station scope — never cross-station or informer records."""
    stmt = (
        select(Document)
        .where(
            Document.station_id == station_id,
            Document.processing_status == "completed",
            Document.extracted_text.isnot(None),
        )
        .order_by(Document.created_at.desc())
        .limit(limit)
    )
    if query.strip():
        like = f"%{query.strip()[:100]}%"
        stmt = stmt.where(Document.extracted_text.ilike(like))

    rows = (await db.execute(stmt)).scalars().all()
    qdrant_hits = await search_vectors(station_id, query, limit)

    chunks = [
        {
            "document_id": str(d.id),
            "filename": d.original_filename,
            "excerpt": (d.extracted_text or "")[:800],
            "sha256": d.sha256_hash,
        }
        for d in rows
    ]
    return {
        "tier": 1,
        "station_id": str(station_id),
        "chunks": chunks,
        "vector_hits": qdrant_hits,
        "advisory": ADVISORY,
        "note": "Informer records are excluded from AI/RAG by policy.",
    }
