import secrets
from io import BytesIO
from pathlib import Path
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
from PIL import Image, ImageOps


def compress_image_for_upload(
    fileobj: BinaryIO, filename: str, content_type: str
) -> tuple[BytesIO, str, str]:
    fileobj.seek(0)
    with Image.open(fileobj) as source_image:
        expected_format = {
            "image/jpeg": "JPEG",
            "image/png": "PNG",
        }.get(content_type)
        if source_image.format != expected_format:
            raise ValueError("Uploaded file does not match its content type")

        image = ImageOps.exif_transpose(source_image)
        image.thumbnail((1600, 1600), Image.Resampling.LANCZOS)
        has_transparency = "A" in image.getbands() or "transparency" in image.info

        output = BytesIO()
        if has_transparency:
            image.save(output, format="PNG", optimize=True)
            output_content_type = "image/png"
            output_extension = ".png"
        else:
            if image.mode != "RGB":
                image = image.convert("RGB")
            image.save(
                output,
                format="JPEG",
                quality=82,
                optimize=True,
                progressive=True,
            )
            output_content_type = "image/jpeg"
            output_extension = ".jpg"

    output.seek(0)
    output_filename = f"{Path(filename).stem}{output_extension}"
    return output, output_filename, output_content_type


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
