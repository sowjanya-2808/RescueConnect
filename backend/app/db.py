import pymysql
from pymysql.cursors import DictCursor
from flask import current_app


class DatabaseConnectionError(Exception):
    """Raised when the MySQL database cannot be reached or queried."""


def get_db_connection():
    try:
        return pymysql.connect(
            host=current_app.config["MYSQL_HOST"],
            port=current_app.config["MYSQL_PORT"],
            user=current_app.config["MYSQL_USER"],
            password=current_app.config["MYSQL_PASSWORD"],
            database=current_app.config["MYSQL_DATABASE"],
            charset="utf8mb4",
            cursorclass=DictCursor,
            connect_timeout=5,
            read_timeout=10,
            write_timeout=10,
            autocommit=False,
        )
    except pymysql.MySQLError as exc:
        raise DatabaseConnectionError(
            f"Unable to connect to MySQL database '{current_app.config['MYSQL_DATABASE']}': {exc}"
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
            affected = cursor.execute(sql, params or ())
            last_id = cursor.lastrowid
        conn.commit()
        return last_id if return_last_id else affected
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
