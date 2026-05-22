"""Redis job queue for OCR / voice workers."""

from __future__ import annotations

import json
import logging

import redis.asyncio as redis

from app.core.config import get_settings

log = logging.getLogger(__name__)
OCR_QUEUE = "sher:ocr:jobs"
VOICE_QUEUE = "sher:voice:jobs"
VOICE_RESULT_PREFIX = "sher:voice:result:"
VOICE_RESULT_TTL = 3600


async def get_redis() -> redis.Redis:
    return redis.from_url(get_settings().redis_url, decode_responses=True)


async def enqueue_ocr(document_id: str, storage_path: str, station_id: str) -> str:
    r = await get_redis()
    job = {"document_id": document_id, "storage_path": storage_path, "station_id": station_id}
    await r.lpush(OCR_QUEUE, json.dumps(job))
    log.info("Enqueued OCR job for document %s", document_id)
    return document_id


async def enqueue_voice(job_id: str, audio_path: str, officer_badge: str) -> str:
    r = await get_redis()
    job = {"job_id": job_id, "audio_path": audio_path, "badge": officer_badge}
    await r.lpush(VOICE_QUEUE, json.dumps(job))
    await r.set(
        f"{VOICE_RESULT_PREFIX}{job_id}",
        json.dumps({"job_id": job_id, "status": "queued", "transcript": None}),
        ex=VOICE_RESULT_TTL,
    )
    return job_id


async def set_voice_result(job_id: str, status: str, transcript: str | None = None, error: str | None = None) -> None:
    r = await get_redis()
    await r.set(
        f"{VOICE_RESULT_PREFIX}{job_id}",
        json.dumps({"job_id": job_id, "status": status, "transcript": transcript, "error": error}),
        ex=VOICE_RESULT_TTL,
    )


async def get_voice_result(job_id: str) -> dict | None:
    r = await get_redis()
    raw = await r.get(f"{VOICE_RESULT_PREFIX}{job_id}")
    if not raw:
        return None
    return json.loads(raw)
