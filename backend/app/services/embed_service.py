"""Text embeddings: Ollama nomic-embed-text → sentence-transformers → deterministic hash fallback."""

from __future__ import annotations

import hashlib
import logging
import re

import httpx

from app.core.config import get_settings

log = logging.getLogger(__name__)

VECTOR_SIZE = 768
OLLAMA_MODEL = "nomic-embed-text"
ST_MODEL = "sentence-transformers/all-MiniLM-L6-v2"


def _hash_embed(text: str, dim: int = VECTOR_SIZE) -> list[float]:
    tokens = re.findall(r"\w+", (text or "").lower())[:512]
    vec = [0.0] * dim
    if not tokens:
        return vec
    for tok in tokens:
        h = int(hashlib.sha256(tok.encode()).hexdigest(), 16)
        for i in range(8):
            idx = (h >> (i * 8)) % dim
            vec[idx] += 1.0
    norm = sum(x * x for x in vec) ** 0.5 or 1.0
    return [x / norm for x in vec]


def _pad_or_truncate(vec: list[float], dim: int = VECTOR_SIZE) -> list[float]:
    if len(vec) == dim:
        return vec
    if len(vec) > dim:
        return vec[:dim]
    return vec + [0.0] * (dim - len(vec))


async def _ollama_embed(text: str) -> list[float] | None:
    settings = get_settings()
    host = settings.ollama_host.rstrip("/")
    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            res = await client.post(
                f"{host}/api/embeddings",
                json={"model": OLLAMA_MODEL, "prompt": text[:8000]},
            )
            if res.status_code != 200:
                log.debug("Ollama embed HTTP %s", res.status_code)
                return None
            emb = res.json().get("embedding")
            if isinstance(emb, list) and emb:
                return _pad_or_truncate([float(x) for x in emb])
    except httpx.HTTPError as exc:
        log.debug("Ollama embed unreachable: %s", exc)
    return None


def _sentence_transformers_embed(text: str) -> list[float] | None:
    try:
        from sentence_transformers import SentenceTransformer

        model = SentenceTransformer(ST_MODEL)
        vec = model.encode(text[:8000], normalize_embeddings=True)
        return _pad_or_truncate([float(x) for x in vec.tolist()])
    except ImportError:
        return None
    except Exception as exc:
        log.debug("sentence-transformers embed failed: %s", exc)
        return None


async def embed_text_async(text: str) -> tuple[list[float], str]:
    """Returns (vector, provider_name)."""
    ollama = await _ollama_embed(text)
    if ollama:
        return ollama, "ollama-nomic"
    st = _sentence_transformers_embed(text)
    if st:
        return st, "sentence-transformers"
    return _hash_embed(text), "hash-fallback"


def embed_text(text: str) -> list[float]:
    """Sync entry for tests and sync callers — tries ST then hash (no Ollama in sync path)."""
    st = _sentence_transformers_embed(text)
    if st:
        return st
    return _hash_embed(text)
