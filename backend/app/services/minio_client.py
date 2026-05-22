"""MinIO object storage for station documents."""

from __future__ import annotations

import io
from functools import lru_cache

from minio import Minio
from minio.error import S3Error

from app.core.config import get_settings


@lru_cache
def get_minio() -> Minio:
    s = get_settings()
    endpoint = s.minio_endpoint.replace("http://", "").replace("https://", "")
    return Minio(
        endpoint,
        access_key=s.minio_root_user,
        secret_key=s.minio_root_password,
        secure=s.minio_secure or s.minio_endpoint.startswith("https"),
    )


def ensure_bucket() -> None:
    s = get_settings()
    client = get_minio()
    if not client.bucket_exists(s.minio_bucket):
        client.make_bucket(s.minio_bucket)


def put_object(key: str, data: bytes, content_type: str) -> str:
    ensure_bucket()
    s = get_settings()
    client = get_minio()
    client.put_object(
        s.minio_bucket,
        key,
        io.BytesIO(data),
        length=len(data),
        content_type=content_type,
    )
    return f"{s.minio_bucket}/{key}"


def get_object_bytes(key: str) -> bytes:
    s = get_settings()
    client = get_minio()
    try:
        resp = client.get_object(s.minio_bucket, key)
        try:
            return resp.read()
        finally:
            resp.close()
            resp.release_conn()
    except S3Error as exc:
        code = getattr(exc, "code", "") or ""
        if "NoSuchKey" in code or "NoSuchBucket" in code:
            raise FileNotFoundError(key) from exc
        raise RuntimeError(f"MinIO error [{code}] for key {key}: {exc}") from exc
