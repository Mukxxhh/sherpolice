"""Qdrant vector store — sher_station_docs collection (768-dim embeddings)."""

from __future__ import annotations

import logging
import uuid
from typing import Any

import httpx

from app.core.config import get_settings
from app.services.embed_service import VECTOR_SIZE, embed_text_async, embed_text

log = logging.getLogger(__name__)

COLLECTION = "sher_station_docs"


def _headers() -> dict[str, str]:
    settings = get_settings()
    h: dict[str, str] = {"Content-Type": "application/json"}
    if settings.qdrant_api_key:
        h["api-key"] = settings.qdrant_api_key
    return h


async def ensure_collection() -> bool:
    settings = get_settings()
    base = settings.qdrant_url.rstrip("/")
    async with httpx.AsyncClient(timeout=15.0) as client:
        r = await client.get(f"{base}/collections/{COLLECTION}", headers=_headers())
        if r.status_code == 200:
            return True
        if r.status_code != 404:
            log.warning("Qdrant get collection %s", r.status_code)
            return False
        create = await client.put(
            f"{base}/collections/{COLLECTION}",
            headers=_headers(),
            json={"vectors": {"size": VECTOR_SIZE, "distance": "Cosine"}},
        )
        return create.status_code in (200, 201)


async def upsert_document_point(
    *,
    document_id: uuid.UUID,
    station_id: uuid.UUID,
    text: str,
    filename: str,
    sha256: str,
) -> str | None:
    if not await ensure_collection():
        return None
    settings = get_settings()
    vector, provider = await embed_text_async(text)
    point_id = str(document_id)
    payload = {
        "points": [
            {
                "id": point_id,
                "vector": vector,
                "payload": {
                    "document_id": point_id,
                    "station_id": str(station_id),
                    "filename": filename,
                    "sha256": sha256,
                    "excerpt": (text or "")[:500],
                    "embed_provider": provider,
                },
            }
        ]
    }
    async with httpx.AsyncClient(timeout=30.0) as client:
        url = f"{settings.qdrant_url.rstrip('/')}/collections/{COLLECTION}/points"
        res = await client.put(url, json=payload, headers=_headers())
        if res.status_code not in (200, 201):
            log.warning("Qdrant upsert %s: %s", res.status_code, res.text[:200])
            return None
    return point_id


async def search_vectors(
    station_id: uuid.UUID,
    query: str,
    limit: int = 5,
) -> list[dict[str, Any]]:
    settings = get_settings()
    vector, _ = await embed_text_async(query)
    body = {
        "vector": vector,
        "limit": limit,
        "filter": {"must": [{"key": "station_id", "match": {"value": str(station_id)}}]},
        "with_payload": True,
    }
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            url = f"{settings.qdrant_url.rstrip('/')}/collections/{COLLECTION}/points/search"
            res = await client.post(url, json=body, headers=_headers())
            if res.status_code == 404:
                await ensure_collection()
                return []
            if res.status_code != 200:
                log.warning("Qdrant search %s", res.status_code)
                return []
            return [h.get("payload") or {} for h in res.json().get("result", [])]
    except httpx.HTTPError as exc:
        log.warning("Qdrant unreachable: %s", exc)
        return []


# Re-export for tests
__all__ = ["COLLECTION", "VECTOR_SIZE", "embed_text", "ensure_collection", "search_vectors", "upsert_document_point"]
