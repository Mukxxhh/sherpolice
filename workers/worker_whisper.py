"""Whisper worker — Redis voice queue with faster-whisper."""

from __future__ import annotations

import asyncio
import json
import logging
import os

import redis.asyncio as redis

logging.basicConfig(level=os.environ.get("LOG_LEVEL", "INFO"))
log = logging.getLogger("sher.whisper_worker")

VOICE_QUEUE = "sher:voice:jobs"
VOICE_RESULT_PREFIX = "sher:voice:result:"
VOICE_RESULT_TTL = 3600


def _transcribe(audio_path: str) -> tuple[str, str]:
    try:
        from faster_whisper import WhisperModel

        model = WhisperModel(os.environ.get("WHISPER_MODEL_SIZE", "base"), device="cpu")
        segments, _ = model.transcribe(audio_path, language="te")
        text = " ".join(s.text for s in segments).strip()
        return text or "[No speech detected]", "completed"
    except ImportError:
        return (
            "[Whisper: faster-whisper not installed — queue OK, transcription unavailable in this image]",
            "degraded",
        )
    except FileNotFoundError:
        return f"[Audio file not found: {audio_path}]", "failed"
    except Exception as exc:
        return f"[Whisper error: {exc}]", "failed"


async def _set_result(r: redis.Redis, job_id: str, status: str, transcript: str | None, error: str | None = None) -> None:
    await r.set(
        f"{VOICE_RESULT_PREFIX}{job_id}",
        json.dumps({"job_id": job_id, "status": status, "transcript": transcript, "error": error}),
        ex=VOICE_RESULT_TTL,
    )


async def main() -> None:
    url = os.environ["REDIS_URL"]
    r = redis.from_url(url, decode_responses=True)
    log.info("SHER whisper-worker started (faster-whisper)")
    while True:
        try:
            raw = await r.brpop(VOICE_QUEUE, timeout=5)
            if raw:
                _, payload = raw
                job = json.loads(payload)
                job_id = job.get("job_id", "")
                audio_path = job.get("audio_path", "")
                await _set_result(r, job_id, "processing", None)
                transcript, status = _transcribe(audio_path)
                await _set_result(r, job_id, status, transcript)
                log.info("voice job %s status=%s len=%s", job_id, status, len(transcript or ""))
            else:
                await asyncio.sleep(1)
        except Exception as exc:
            log.warning("whisper loop: %s", exc)
            await asyncio.sleep(5)


if __name__ == "__main__":
    asyncio.run(main())
