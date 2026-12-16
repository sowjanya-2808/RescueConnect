
import psycopg
from psycopg.rows import dict_row
from flask import current_app


class DatabaseConnectionError(Exception):
    """Raised when the PostgreSQL database cannot be reached."""


def get_db_connection():
    try:
        database_url = current_app.config.get("DATABASE_URL")

        if database_url:
            return psycopg.connect(
                database_url,
                row_factory=dict_row,
                connect_timeout=10,
            )

        return psycopg.connect(
            host=current_app.config["DB_HOST"],
            port=current_app.config["DB_PORT"],
            dbname=current_app.config["DB_NAME"],
            user=current_app.config["DB_USER"],
            password=current_app.config["DB_PASSWORD"],
            sslmode=current_app.config["DB_SSLMODE"],
            row_factory=dict_row,
            connect_timeout=10,
        )

    except psycopg.Error as exc:
        raise DatabaseConnectionError(
            f"Unable to connect to PostgreSQL database: {exc}"
        ) from exc


def query_all(sql, params=None):
    conn = get_db_connection()
    try:
        with conn.cursor() as cursor:
            cursor.execute(sql, params or ())
            return cursor.fetchall()
    finally:
        conn.close()


def query_one(sql, params=None):
    conn = get_db_connection()
    try:
        with conn.cursor() as cursor:
            cursor.execute(sql, params or ())
            return cursor.fetchone()
    finally:
        conn.close()


def execute_query(sql, params=None, return_last_id=False):
    conn = get_db_connection()

    try:
        with conn.cursor() as cursor:
            if return_last_id:
                cursor.execute(sql + " RETURNING id", params or ())
                row = cursor.fetchone()
                result = row["id"] if row else None
            else:
                cursor.execute(sql, params or ())
                result = cursor.rowcount

        conn.commit()
        return result

    except Exception:
        conn.rollback()
        raise

    finally:
        conn.close()


def check_db_health():
    try:
        row = query_one("SELECT 1 AS ok")
        return bool(row and row.get("ok") == 1), None
    except Exception as exc:
        return False, str(exc)
