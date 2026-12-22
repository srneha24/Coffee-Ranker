import secrets
from typing import BinaryIO

import boto3
from botocore.config import Config
from conf.settings import (
    NEON_ACCESS_KEY_ID,
    NEON_BUCKET,
    NEON_OBJECT_STORAGE_ENDPOINT_URL,
    NEON_REGION,
    NEON_SECRET_ACCESS_KEY,
)


def upload_file_to_bucket(
    fileobj: BinaryIO, file_path: str, filename: str, content_type: str
) -> str:
    client = boto3.client(
        "s3",
        endpoint_url=NEON_OBJECT_STORAGE_ENDPOINT_URL,
        region_name=NEON_REGION,
        aws_access_key_id=NEON_ACCESS_KEY_ID,
        aws_secret_access_key=NEON_SECRET_ACCESS_KEY,
        config=Config(
            signature_version="s3v4",
            s3={"addressing_style": "path"},
            request_checksum_calculation="when_required",
        ),
    )
    key = f"{file_path}{secrets.token_urlsafe(8)}-{filename}"
    client.upload_fileobj(
        fileobj, NEON_BUCKET, key, ExtraArgs={"ContentType": content_type}
    )
    return key


def get_file_url(key: str, client=None) -> str:
    if not client:
        client = boto3.client(
            "s3",
            endpoint_url=NEON_OBJECT_STORAGE_ENDPOINT_URL,
            region_name=NEON_REGION,
            aws_access_key_id=NEON_ACCESS_KEY_ID,
            aws_secret_access_key=NEON_SECRET_ACCESS_KEY,
            config=Config(
                signature_version="s3v4",
                s3={"addressing_style": "path"},
                request_checksum_calculation="when_required",
            ),
        )

    return client.generate_presigned_url(
        "get_object", Params={"Bucket": NEON_BUCKET, "Key": key}, ExpiresIn=604800
    )
