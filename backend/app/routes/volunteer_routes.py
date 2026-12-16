from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required
from app.db import query_all, query_one, execute_query
from app.utils.auth_utils import get_current_user_id
from app.utils.validators import (
    clean_str,
    is_valid_phone,
    VALID_VOLUNTEER_STATUSES,
    VALID_TASK_STATUSES,
)

volunteer_bp = Blueprint("volunteers", __name__, url_prefix="/api/volunteers")


def _serialize_volunteer(row: dict) -> dict:
    return {
        "id": row["id"],
        "user_id": row["user_id"],
        "full_name": row["full_name"],
        "phone": row["phone"],
        "city": row["city"],
        "skills": row["skills"],
        "availability_status": row["availability_status"],
        "verified": bool(row.get("verified")),
        "created_at": row["created_at"].isoformat() if row.get("created_at") else None,
    }


def _serialize_task(row: dict) -> dict:
    return {
        "id": row["id"],
        "title": row["title"],
        "description": row["description"],
        "location": row["location"],
        "city": row["city"],
        "urgency": row["urgency"],
        "required_skills": row.get("required_skills") or "",
        "status": row["status"],
        "assigned_volunteer_id": row.get("assigned_volunteer_id"),
        "assigned_volunteer_name": row.get("assigned_volunteer_name"),
        "related_report_id": row.get("related_report_id"),
        "created_at": row["created_at"].isoformat() if row.get("created_at") else None,
        "updated_at": row["updated_at"].isoformat() if row.get("updated_at") else None,
    }


@volunteer_bp.route("", methods=["GET"])
def list_volunteers():
    city = clean_str(request.args.get("city"), 100)
    status = clean_str(request.args.get("availability_status"), 30)

    sql = "SELECT * FROM volunteers WHERE 1=1"
    params = []

    if city:
        sql += " AND LOWER(city) LIKE %s"
        params.append(f"%{city.lower()}%")
    if status and status in VALID_VOLUNTEER_STATUSES:
        sql += " AND availability_status = %s"
        params.append(status)

    sql += """
    ORDER BY
        CASE availability_status
            WHEN 'Available' THEN 1
            WHEN 'On Mission' THEN 2
            WHEN 'Unavailable' THEN 3
            ELSE 4
        END,
        full_name ASC
"""
    rows = query_all(sql, tuple(params))
    return jsonify({"volunteers": [_serialize_volunteer(r) for r in rows], "count": len(rows)}), 200


@volunteer_bp.route("/register", methods=["POST"])
@jwt_required()
def register_volunteer():
    user_id = get_current_user_id()
    user_row = query_one("SELECT * FROM users WHERE id = %s", (user_id,))
    if not user_row:
        return jsonify({"error": "Not Found", "message": "User not found."}), 404

    data = request.get_json(silent=True) or {}
    full_name = clean_str(data.get("full_name") or user_row["full_name"], 120)
    phone = clean_str(data.get("phone") or user_row.get("phone"), 30)
    city = clean_str(data.get("city") or user_row.get("city"), 100)
    skills = clean_str(data.get("skills"), 255)
    availability_status = clean_str(data.get("availability_status") or "Available", 30)

    if len(skills) < 3:
        return jsonify({"error": "Validation Error", "message": "Please list your rescue or support skills."}), 400
    if len(city) < 2:
        return jsonify({"error": "Validation Error", "message": "City is required."}), 400
    if not is_valid_phone(phone):
        return jsonify({"error": "Validation Error", "message": "Valid phone number is required."}), 400
    if availability_status not in VALID_VOLUNTEER_STATUSES:
        return jsonify({"error": "Validation Error", "message": "Invalid availability status."}), 400

    existing = query_one("SELECT id FROM volunteers WHERE user_id = %s", (user_id,))
    if existing:
        execute_query(
            """
            UPDATE volunteers
            SET full_name = %s, phone = %s, city = %s, skills = %s, availability_status = %s
            WHERE user_id = %s
            """,
            (full_name, phone, city, skills, availability_status, user_id),
        )
    else:
        execute_query(
            """
            INSERT INTO volunteers (user_id, full_name, phone, city, skills, availability_status, verified)
            VALUES (%s, %s, %s, %s, %s, %s, TRUE)
            """,
            (user_id, full_name, phone, city, skills, availability_status),
        )

    # Promote regular user to volunteer (never alter admin role)
    if user_row["role"] == "user":
        execute_query("UPDATE users SET role = 'volunteer' WHERE id = %s", (user_id,))

    saved = query_one("SELECT * FROM volunteers WHERE user_id = %s", (user_id,))
    return jsonify({"message": "Volunteer profile registered successfully.", "volunteer": _serialize_volunteer(saved)}), 200


@volunteer_bp.route("/tasks", methods=["GET"])
def list_tasks():
    status = clean_str(request.args.get("status"), 30)
    city = clean_str(request.args.get("city"), 100)

    sql = """
        SELECT vt.*, v.full_name AS assigned_volunteer_name
        FROM volunteer_tasks vt
        LEFT JOIN volunteers v ON vt.assigned_volunteer_id = v.id
        WHERE 1=1
    """
    params = []

    if status and status != "All":
        if status not in VALID_TASK_STATUSES:
            return jsonify({"error": "Validation Error", "message": "Invalid task status."}), 400
        sql += " AND vt.status = %s"
        params.append(status)

    if city:
        sql += " AND LOWER(vt.city) LIKE %s"
        params.append(f"%{city.lower()}%")

    sql += """
    ORDER BY
        CASE vt.status
            WHEN 'Open' THEN 1
            WHEN 'Assigned' THEN 2
            WHEN 'In Progress' THEN 3
            WHEN 'Completed' THEN 4
            ELSE 5
        END,
        CASE vt.urgency
            WHEN 'Critical' THEN 1
            WHEN 'High' THEN 2
            WHEN 'Medium' THEN 3
            WHEN 'Low' THEN 4
            ELSE 5
        END,
        vt.created_at DESC
"""
    rows = query_all(sql, tuple(params))
    return jsonify({"tasks": [_serialize_task(r) for r in rows], "count": len(rows)}), 200


@volunteer_bp.route("/tasks/<int:task_id>/accept", methods=["POST"])
@jwt_required()
def accept_task(task_id: int):
    user_id = get_current_user_id()
    volunteer = query_one("SELECT * FROM volunteers WHERE user_id = %s", (user_id,))
    if not volunteer:
        return jsonify({"error": "Forbidden", "message": "You must register as a volunteer before accepting rescue tasks."}), 403

    task = query_one("SELECT * FROM volunteer_tasks WHERE id = %s", (task_id,))
    if not task:
        return jsonify({"error": "Not Found", "message": "Rescue task not found."}), 404

    if task["status"] != "Open":
        return jsonify({"error": "Conflict", "message": "This task is already assigned or completed."}), 409

    execute_query(
        "UPDATE volunteer_tasks SET assigned_volunteer_id = %s, status = 'Assigned' WHERE id = %s",
        (volunteer["id"], task_id),
    )
    execute_query(
        "UPDATE volunteers SET availability_status = 'On Mission' WHERE id = %s",
        (volunteer["id"],),
    )

    updated = query_one(
        """
        SELECT vt.*, v.full_name AS assigned_volunteer_name
        FROM volunteer_tasks vt
        LEFT JOIN volunteers v ON vt.assigned_volunteer_id = v.id
        WHERE vt.id = %s
        """,
        (task_id,),
    )
    return jsonify({"message": "Rescue task accepted.", "task": _serialize_task(updated)}), 200


@volunteer_bp.route("/tasks/<int:task_id>/status", methods=["PUT"])
@jwt_required()
def update_task_status(task_id: int):
    user_id = get_current_user_id()
    user_row = query_one("SELECT role FROM users WHERE id = %s", (user_id,))
    volunteer = query_one("SELECT id FROM volunteers WHERE user_id = %s", (user_id,))
    task = query_one("SELECT * FROM volunteer_tasks WHERE id = %s", (task_id,))

    if not task:
        return jsonify({"error": "Not Found", "message": "Task not found."}), 404

    is_admin = user_row and user_row["role"] == "admin"
    is_assignee = volunteer and task.get("assigned_volunteer_id") == volunteer["id"]
    if not (is_admin or is_assignee):
        return jsonify({"error": "Forbidden", "message": "Only the assigned volunteer or an admin can update this task."}), 403

    data = request.get_json(silent=True) or {}
    new_status = clean_str(data.get("status"), 30)
    if new_status not in VALID_TASK_STATUSES:
        return jsonify({"error": "Validation Error", "message": "Invalid task status."}), 400

    execute_query("UPDATE volunteer_tasks SET status = %s WHERE id = %s", (new_status, task_id))
    if new_status == "Completed" and task.get("assigned_volunteer_id"):
        execute_query(
            "UPDATE volunteers SET availability_status = 'Available' WHERE id = %s",
            (task["assigned_volunteer_id"],),
        )

    updated = query_one(
        """
        SELECT vt.*, v.full_name AS assigned_volunteer_name
        FROM volunteer_tasks vt
        LEFT JOIN volunteers v ON vt.assigned_volunteer_id = v.id
        WHERE vt.id = %s
        """,
        (task_id,),
    )
    return jsonify({"message": "Task status updated.", "task": _serialize_task(updated)}), 200
