"""Whisper worker — Redis voice queue."""

from __future__ import annotations

import asyncio
import json
import logging
import os

import redis.asyncio as redis

logging.basicConfig(level=os.environ.get("LOG_LEVEL", "INFO"))
log = logging.getLogger("sher.whisper_worker")

VOICE_QUEUE = "sher:voice:jobs"


def _transcribe_stub(audio_path: str) -> str:
  try:
    from faster_whisper import WhisperModel

    model = WhisperModel(os.environ.get("WHISPER_MODEL_SIZE", "base"), device="cpu")
    segments, _ = model.transcribe(audio_path, language="te")
    return " ".join(s.text for s in segments).strip()
  except ImportError:
    return f"[Whisper stub] audio at {audio_path} — install faster-whisper for production."
  except Exception as exc:
    return f"[Whisper error: {exc}]"


async def main() -> None:
    url = os.environ["REDIS_URL"]
    r = redis.from_url(url, decode_responses=True)
    log.info("SHER whisper-worker started")
    while True:
        try:
            raw = await r.brpop(VOICE_QUEUE, timeout=5)
            if raw:
                _, payload = raw
                job = json.loads(payload)
                transcript = _transcribe_stub(job.get("audio_path", ""))
                log.info("voice job %s transcript_len=%s", job.get("job_id"), len(transcript))
            else:
                await asyncio.sleep(1)
        except Exception as exc:
            log.warning("whisper loop: %s", exc)
            await asyncio.sleep(5)


if __name__ == "__main__":
    asyncio.run(main())
