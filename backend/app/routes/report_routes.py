import base64
import json
import os
import uuid
from flask import Blueprint, request, jsonify, current_app
from flask_jwt_extended import verify_jwt_in_request, jwt_required
from werkzeug.utils import secure_filename
from app.db import query_all, query_one, execute_query
from app.ai.priority_model import analyzer
from app.utils.auth_utils import get_current_user_id
from app.utils.validators import (
    clean_str,
    parse_float,
    parse_int,
    VALID_EMERGENCY_TYPES,
    VALID_SEVERITIES,
    VALID_REPORT_STATUSES,
)

report_bp = Blueprint("reports", __name__, url_prefix="/api/reports")

ALLOWED_IMAGE_EXTENSIONS = {"png", "jpg", "jpeg", "webp", "gif"}


def _allowed_file(filename: str) -> bool:
    return "." in filename and filename.rsplit(".", 1)[1].lower() in ALLOWED_IMAGE_EXTENSIONS


def _save_base64_photo(data_url: str) -> str | None:
    if not data_url or not data_url.startswith("data:image/"):
        return None
    try:
        header, encoded = data_url.split(",", 1)
        mime_part = header.split(";")[0].split("/")[-1].lower()
        ext = "jpg" if mime_part == "jpeg" else mime_part
        if ext not in ALLOWED_IMAGE_EXTENSIONS:
            return None
        raw_bytes = base64.b64decode(encoded)
        if len(raw_bytes) > 4 * 1024 * 1024:
            return None
        os.makedirs(current_app.config["UPLOAD_FOLDER"], exist_ok=True)
        filename = f"report_{uuid.uuid4().hex[:12]}.{ext}"
        dest = os.path.join(current_app.config["UPLOAD_FOLDER"], filename)
        with open(dest, "wb") as f:
            f.write(raw_bytes)
        return f"/uploads/{filename}"
    except Exception:
        return None


def _serialize_report(row: dict) -> dict:
    demand = row.get("ai_estimated_demand")
    if isinstance(demand, str):
        try:
            demand = json.loads(demand)
        except Exception:
            demand = None

    return {
        "id": row["id"],
        "user_id": row.get("user_id"),
        "reporter_name": row.get("reporter_name") or "Anonymous Citizen",
        "reporter_phone": row.get("reporter_phone") or "",
        "emergency_type": row["emergency_type"],
        "location": row["location"],
        "latitude": float(row["latitude"]) if row.get("latitude") is not None else None,
        "longitude": float(row["longitude"]) if row.get("longitude") is not None else None,
        "description": row["description"],
        "severity": row["severity"],
        "affected_people": int(row.get("affected_people") or 1),
        "photo_path": row.get("photo_path"),
        "status": row["status"],
        "ai_priority_score": float(row["ai_priority_score"]) if row.get("ai_priority_score") is not None else None,
        "ai_priority_label": row.get("ai_priority_label"),
        "ai_estimated_demand": demand,
        "admin_notes": row.get("admin_notes") or "",
        "client_offline_id": row.get("client_offline_id"),
        "created_at": row["created_at"].isoformat() if row.get("created_at") else None,
        "updated_at": row["updated_at"].isoformat() if row.get("updated_at") else None,
    }


@report_bp.route("", methods=["GET"])
def list_reports():
    status = clean_str(request.args.get("status"), 30)
    severity = clean_str(request.args.get("severity"), 30)
    emergency_type = clean_str(request.args.get("emergency_type"), 50)

    sql = "SELECT * FROM emergency_reports WHERE 1=1"
    params = []

    if status and status in VALID_REPORT_STATUSES:
        sql += " AND status = %s"
        params.append(status)
    if severity and severity in VALID_SEVERITIES:
        sql += " AND severity = %s"
        params.append(severity)
    if emergency_type and emergency_type in VALID_EMERGENCY_TYPES:
        sql += " AND emergency_type = %s"
        params.append(emergency_type)

    sql += " ORDER BY COALESCE(ai_priority_score, 0) DESC, created_at DESC"
    rows = query_all(sql, tuple(params))
    return jsonify({"reports": [_serialize_report(r) for r in rows], "count": len(rows)}), 200


@report_bp.route("/my", methods=["GET"])
@jwt_required()
def list_my_reports():
    user_id = get_current_user_id()
    rows = query_all(
        "SELECT * FROM emergency_reports WHERE user_id = %s ORDER BY created_at DESC",
        (user_id,),
    )
    return jsonify({"reports": [_serialize_report(r) for r in rows], "count": len(rows)}), 200


@report_bp.route("", methods=["POST"])
def create_report():
    verify_jwt_in_request(optional=True)
    user_id = get_current_user_id()

    if request.content_type and "multipart/form-data" in request.content_type:
        payload = request.form
    else:
        payload = request.get_json(silent=True) or {}

    emergency_type = clean_str(payload.get("emergency_type"), 50)
    location = clean_str(payload.get("location"), 255)
    description = clean_str(payload.get("description"), 2000)
    severity = clean_str(payload.get("severity") or "Medium", 20)
    affected_people = parse_int(payload.get("affected_people"), 1)
    latitude = parse_float(payload.get("latitude"))
    longitude = parse_float(payload.get("longitude"))
    reporter_name = clean_str(payload.get("reporter_name"), 120)
    reporter_phone = clean_str(payload.get("reporter_phone"), 30)
    client_offline_id = clean_str(payload.get("client_offline_id"), 100) or None

    if emergency_type not in VALID_EMERGENCY_TYPES:
        return jsonify({"error": "Validation Error", "message": "Invalid emergency type."}), 400
    if len(location) < 3:
        return jsonify({"error": "Validation Error", "message": "Location must be at least 3 characters."}), 400
    if len(description) < 10:
        return jsonify({"error": "Validation Error", "message": "Description must be at least 10 characters."}), 400
    if severity not in VALID_SEVERITIES:
        return jsonify({"error": "Validation Error", "message": "Invalid severity level."}), 400
    if affected_people is None or affected_people < 1 or affected_people > 100000:
        return jsonify({"error": "Validation Error", "message": "Affected people must be between 1 and 100,000."}), 400

    # Idempotency check for offline sync retries
    if client_offline_id:
        existing = query_one(
            "SELECT * FROM emergency_reports WHERE client_offline_id = %s",
            (client_offline_id,),
        )
        if existing:
            return jsonify({"message": "Report already synchronized.", "report": _serialize_report(existing), "duplicate": True}), 200

    if user_id and not reporter_name:
        user_row = query_one("SELECT full_name, phone FROM users WHERE id = %s", (user_id,))
        if user_row:
            reporter_name = user_row["full_name"]
            if not reporter_phone:
                reporter_phone = user_row.get("phone") or ""

    photo_path = None
    if "photo" in request.files:
        file_obj = request.files["photo"]
        if file_obj and file_obj.filename:
            if not _allowed_file(file_obj.filename):
                return jsonify({"error": "Validation Error", "message": "Unsupported image format. Use PNG, JPG, WEBP, or GIF."}), 400
            os.makedirs(current_app.config["UPLOAD_FOLDER"], exist_ok=True)
            safe_name = secure_filename(file_obj.filename)
            unique_name = f"report_{uuid.uuid4().hex[:10]}_{safe_name}"
            file_obj.save(os.path.join(current_app.config["UPLOAD_FOLDER"], unique_name))
            photo_path = f"/uploads/{unique_name}"
    elif payload.get("photo_data"):
        photo_path = _save_base64_photo(payload.get("photo_data"))

    ai_result = analyzer.analyze(emergency_type, severity, affected_people, description)

    report_id = execute_query(
        """
        INSERT INTO emergency_reports (
            user_id, reporter_name, reporter_phone, emergency_type,
            location, latitude, longitude, description, severity,
            affected_people, photo_path, status, ai_priority_score,
            ai_priority_label, ai_estimated_demand, client_offline_id
        )
        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, 'Pending', %s, %s, %s, %s)
        """,
        (
            user_id,
            reporter_name or "Anonymous Citizen",
            reporter_phone or None,
            emergency_type,
            location,
            latitude,
            longitude,
            description,
            severity,
            affected_people,
            photo_path,
            ai_result["priority_score"],
            ai_result["priority_label"],
            json.dumps(ai_result["estimated_demand"]),
            client_offline_id,
        ),
        return_last_id=True,
    )

    created = query_one("SELECT * FROM emergency_reports WHERE id = %s", (report_id,))
    return (
        jsonify(
            {
                "message": "Emergency report submitted successfully.",
                "report": _serialize_report(created),
                "ai_analysis": ai_result,
            }
        ),
        201,
    )
