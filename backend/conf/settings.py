import os
from datetime import timedelta

from dotenv import load_dotenv

load_dotenv()


# CONFIG
JWT_SECRET = os.getenv("JWT_SECRET")
JWT_ALGO = "HS256"
ACCESS_TTL = timedelta(minutes=60)
REFRESH_TTL = timedelta(days=7)
PUBLIC_PATHS = {"/health", "/docs", "/redoc", "/openapi.json"}
ENVIRONMENT = os.getenv("ENVIRONMENT")


# URLs
ADMIN_PANEL_URL = os.getenv("ADMIN_PANEL_URL")

# DATABASE
DB_HOST = os.getenv("DB_HOST")
DB_PORT = os.getenv("DB_PORT")
DB_USER = os.getenv("DB_USER")
DB_PASSWORD = os.getenv("DB_PASSWORD")
DB_NAME = os.getenv("DB_NAME")

# NEON
NEON_OBJECT_STORAGE_ENDPOINT_URL = os.getenv("NEON_OBJECT_STORAGE_ENDPOINT_URL")
NEON_ACCESS_KEY_ID = os.getenv("NEON_ACCESS_KEY_ID")
NEON_SECRET_ACCESS_KEY = os.getenv("NEON_SECRET_ACCESS_KEY")
NEON_REGION = os.getenv("NEON_REGION")
NEON_BUCKET = os.getenv("NEON_BUCKET")
