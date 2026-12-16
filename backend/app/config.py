
import os
from datetime import timedelta
from dotenv import load_dotenv

BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
load_dotenv(os.path.join(BASE_DIR, ".env"))


class Config:
    SECRET_KEY = os.getenv(
        "SECRET_KEY", "rescueconnect-dev-secret-key"
    )
    JWT_SECRET_KEY = os.getenv(
        "JWT_SECRET_KEY", "rescueconnect-dev-jwt-secret-key"
    )
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(hours=24)

    DATABASE_URL = os.getenv("DATABASE_URL", "")

    DB_HOST = os.getenv("DB_HOST", "")
    DB_PORT = int(os.getenv("DB_PORT", "5432"))
    DB_NAME = os.getenv("DB_NAME", "postgres")
    DB_USER = os.getenv("DB_USER", "")
    DB_PASSWORD = os.getenv("DB_PASSWORD", "")
    DB_SSLMODE = os.getenv("DB_SSLMODE", "require")

    CORS_ORIGINS = [
        origin.strip()
        for origin in os.getenv(
            "CORS_ORIGINS",
            "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173",
        ).split(",")
        if origin.strip()
    ]

    UPLOAD_FOLDER = os.path.join(
        BASE_DIR, os.getenv("UPLOAD_FOLDER", "uploads")
    )
    MAX_CONTENT_LENGTH = (
        int(os.getenv("MAX_CONTENT_LENGTH_MB", "5")) * 1024 * 1024
    )
