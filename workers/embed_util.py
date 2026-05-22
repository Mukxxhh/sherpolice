"""Shared embedding + Qdrant helpers for workers (mirrors backend embed_service)."""

from __future__ import annotations

import hashlib
import os
import re

import httpx

COLLECTION = "sher_station_docs"
VECTOR_SIZE = 768
OLLAMA_MODEL = "nomic-embed-text"


def _hash_embed(text: str) -> list[float]:
    tokens = re.findall(r"\w+", (text or "").lower())[:512]
    vec = [0.0] * VECTOR_SIZE
    if not tokens:
        return vec
    for tok in tokens:
        h = int(hashlib.sha256(tok.encode()).hexdigest(), 16)
        for i in range(8):
            idx = (h >> (i * 8)) % VECTOR_SIZE
            vec[idx] += 1.0
    norm = sum(x * x for x in vec) ** 0.5 or 1.0
    return [x / norm for x in vec]


async def _ollama_embed(text: str) -> list[float] | None:
    host = os.environ.get("OLLAMA_HOST", "http://ollama:11434").rstrip("/")
    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            res = await client.post(
                f"{host}/api/embeddings",
                json={"model": OLLAMA_MODEL, "prompt": text[:8000]},
            )
            if res.status_code != 200:
                return None
            emb = res.json().get("embedding")
            if isinstance(emb, list) and emb:
                v = [float(x) for x in emb]
                if len(v) < VECTOR_SIZE:
                    v.extend([0.0] * (VECTOR_SIZE - len(v)))
                return v[:VECTOR_SIZE]
    except httpx.HTTPError:
        return None
    return None


async def embed_text(text: str) -> list[float]:
    ollama = await _ollama_embed(text)
    if ollama:
        return ollama
    try:
        from sentence_transformers import SentenceTransformer

        model = SentenceTransformer("sentence-transformers/all-MiniLM-L6-v2")
        v = model.encode(text[:8000], normalize_embeddings=True)
        out = [float(x) for x in v.tolist()]
        if len(out) < VECTOR_SIZE:
            out.extend([0.0] * (VECTOR_SIZE - len(out)))
        return out[:VECTOR_SIZE]
    except Exception:
        return _hash_embed(text)


def _headers() -> dict[str, str]:
    key = os.environ.get("QDRANT_API_KEY", "")
    h = {"Content-Type": "application/json"}
    if key:
        h["api-key"] = key
    return h


async def ensure_collection() -> bool:
    base = os.environ.get("QDRANT_URL", "http://qdrant:6333").rstrip("/")
    async with httpx.AsyncClient(timeout=15.0) as client:
        r = await client.get(f"{base}/collections/{COLLECTION}", headers=_headers())
        if r.status_code == 200:
            return True
        if r.status_code != 404:
            return False
        c = await client.put(
            f"{base}/collections/{COLLECTION}",
            headers=_headers(),
            json={"vectors": {"size": VECTOR_SIZE, "distance": "Cosine"}},
        )
        return c.status_code in (200, 201)


async def upsert_document_point(
    *,
    document_id: str,
    station_id: str,
    text: str,
    filename: str,
    sha256: str,
) -> bool:
    if not await ensure_collection():
        return False
    vector = await embed_text(text)
    base = os.environ.get("QDRANT_URL", "http://qdrant:6333").rstrip("/")
    payload = {
        "points": [
            {
                "id": document_id,
                "vector": vector,
                "payload": {
                    "document_id": document_id,
                    "station_id": station_id,
                    "filename": filename,
                    "sha256": sha256,
                    "excerpt": (text or "")[:500],
                },
            }
        ]
    }
    async with httpx.AsyncClient(timeout=30.0) as client:
        res = await client.put(f"{base}/collections/{COLLECTION}/points", json=payload, headers=_headers())
        return res.status_code in (200, 201)
