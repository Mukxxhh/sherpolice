"""LLM routing: Groq → Ollama → DegradedLLMClient."""

from __future__ import annotations

import logging
from dataclasses import dataclass

import httpx

from app.core.config import get_settings

log = logging.getLogger(__name__)

ADVISORY = "Advisory only — IO/SHO is legally responsible for all decisions."


@dataclass
class LlmResponse:
    text: str
    provider: str
    degraded: bool
    advisory: str = ADVISORY


class DegradedLLMClient:
    """Rule-based fallback when no LLM is available."""

    def complete(self, prompt: str, system: str = "") -> LlmResponse:
        snippet = (prompt or "")[:200].replace("\n", " ")
        return LlmResponse(
            text=(
                f"[Degraded mode] AI providers unavailable. Query received: «{snippet}…». "
                "Use law reference, playbooks, and station documents. Verify all sections in Bare Act."
            ),
            provider="degraded",
            degraded=True,
        )


async def _groq_chat(messages: list[dict[str, str]]) -> str | None:
    settings = get_settings()
    if not settings.groq_api_key:
        return None
    async with httpx.AsyncClient(timeout=60.0) as client:
        res = await client.post(
            "https://api.groq.com/openai/v1/chat/completions",
            headers={
                "Authorization": f"Bearer {settings.groq_api_key}",
                "Content-Type": "application/json",
            },
            json={
                "model": "llama-3.3-70b-versatile",
                "messages": messages,
                "max_tokens": 1024,
                "temperature": 0.2,
            },
        )
        if res.status_code != 200:
            log.warning("Groq error %s: %s", res.status_code, res.text[:200])
            return None
        data = res.json()
        return data["choices"][0]["message"]["content"]


async def _ollama_chat(messages: list[dict[str, str]]) -> str | None:
    settings = get_settings()
    host = settings.ollama_host.rstrip("/")
    async with httpx.AsyncClient(timeout=120.0) as client:
        try:
            res = await client.post(
                f"{host}/api/chat",
                json={"model": "qwen2.5:7b", "messages": messages, "stream": False},
            )
            if res.status_code != 200:
                return None
            return res.json().get("message", {}).get("content")
        except httpx.HTTPError as exc:
            log.warning("Ollama unreachable: %s", exc)
            return None


async def complete_chat(prompt: str, system: str = "") -> LlmResponse:
    messages: list[dict[str, str]] = []
    if system:
        messages.append({"role": "system", "content": system})
    messages.append({"role": "user", "content": prompt})

    text = await _groq_chat(messages)
    if text:
        return LlmResponse(text=text, provider="groq", degraded=False)

    text = await _ollama_chat(messages)
    if text:
        return LlmResponse(text=text, provider="ollama", degraded=False)

    return DegradedLLMClient().complete(prompt, system)
