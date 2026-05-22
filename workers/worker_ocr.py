"""OCR worker — Redis queue + Tesseract + DB update + Qdrant embed."""

from __future__ import annotations

import asyncio
import hashlib
import json
import logging
import os
import uuid
from decimal import Decimal

import redis.asyncio as redis

from embed_util import upsert_document_point

logging.basicConfig(level=os.environ.get("LOG_LEVEL", "INFO"))
log = logging.getLogger("sher.ocr_worker")

OCR_QUEUE = "sher:ocr:jobs"
USE_SURYA = os.environ.get("OCR_ENGINE", "tesseract").lower() == "surya"


def _tesseract_ocr(image_bytes: bytes) -> tuple[str, float]:
    try:
        import pytesseract
        from PIL import Image
        import io

        img = Image.open(io.BytesIO(image_bytes))
        text = pytesseract.image_to_string(img, lang="eng+tel")
        return text.strip(), 0.75
    except ImportError:
        return "[OCR: install pytesseract + Tesseract for production]", 0.0
    except Exception as exc:
        return f"[OCR error: {exc}]", 0.0


def _surya_stub(image_bytes: bytes) -> tuple[str, float]:
    digest = hashlib.sha256(image_bytes).hexdigest()[:12]
    return f"[Surya stub] document hash {digest} — wire surya OCR in production.", 0.5


async def _update_document_db(
    document_id: str,
    *,
    extracted_text: str,
    confidence: float,
    status: str,
    error: str | None = None,
    is_embedded: bool = False,
) -> None:
    dsn = os.environ.get("DATABASE_URL", "")
    if not dsn:
        log.warning("DATABASE_URL not set — skipping DB update")
        return
    try:
        import asyncpg

        sync_dsn = dsn.replace("postgresql+psycopg_async://", "postgresql://").replace(
            "postgresql+asyncpg://", "postgresql://"
        )
        conn = await asyncpg.connect(sync_dsn)
        try:
            await conn.execute(
                """
                UPDATE documents
                SET extracted_text = $2,
                    ocr_confidence = $3,
                    processing_status = $4,
                    processing_error = $5,
                    is_embedded = $6
                WHERE id = $1::uuid
                """,
                document_id,
                extracted_text,
                Decimal(str(round(confidence, 2))),
                status,
                error,
                is_embedded,
            )
        finally:
            await conn.close()
    except Exception as exc:
        log.exception("DB update failed for document %s: %s", document_id, exc)


async def process_job(job: dict) -> None:
    document_id = job.get("document_id")
    storage_path = job.get("storage_path", "")
    station_id = job.get("station_id", "")
    log.info(
        "Processing OCR document_id=%s path=%s engine=%s",
        document_id,
        storage_path,
        "surya" if USE_SURYA else "tesseract",
    )

    await _update_document_db(document_id, extracted_text="", confidence=0.0, status="processing")

    try:
        from minio import Minio

        endpoint = os.environ.get("MINIO_ENDPOINT", "http://minio:9000").replace("http://", "").replace("https://", "")
        client = Minio(
            endpoint,
            access_key=os.environ["MINIO_ROOT_USER"],
            secret_key=os.environ["MINIO_ROOT_PASSWORD"],
            secure="https" in os.environ.get("MINIO_ENDPOINT", ""),
        )
        bucket = os.environ.get("MINIO_BUCKET", "sher-documents")
        resp = client.get_object(bucket, storage_path)
        data = resp.read()
        resp.close()
        resp.release_conn()
    except Exception as exc:
        log.warning("MinIO fetch failed: %s", exc)
        await _update_document_db(
            document_id,
            extracted_text="",
            confidence=0.0,
            status="failed",
            error=str(exc),
        )
        return

    if USE_SURYA:
        text, conf = _surya_stub(data)
    else:
        text, conf = _tesseract_ocr(data)

    sha256 = hashlib.sha256(data).hexdigest()
    embedded = await upsert_document_point(
        document_id=str(document_id),
        station_id=str(station_id),
        text=text,
        filename=storage_path.split("/")[-1] if storage_path else "document",
        sha256=sha256,
    )

    await _update_document_db(
        document_id,
        extracted_text=text,
        confidence=conf,
        status="completed",
        is_embedded=embedded,
    )
    log.info("OCR done document_id=%s chars=%s conf=%.2f embedded=%s", document_id, len(text), conf, embedded)


async def main() -> None:
    url = os.environ["REDIS_URL"]
    r = redis.from_url(url, decode_responses=True)
    log.info("SHER ocr-worker started (engine=%s)", "surya" if USE_SURYA else "tesseract")
    while True:
        try:
            raw = await r.brpop(OCR_QUEUE, timeout=5)
            if raw:
                _, payload = raw
                job = json.loads(payload)
                await process_job(job)
            else:
                await asyncio.sleep(1)
        except Exception as exc:
            log.warning("ocr loop error: %s", exc)
            await asyncio.sleep(5)


if __name__ == "__main__":
    asyncio.run(main())
