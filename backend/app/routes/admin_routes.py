from flask import Blueprint, request, jsonify
from app.db import query_all, query_one, execute_query
from app.ai.priority_model import analyzer
from app.utils.auth_utils import role_required
from app.utils.validators import (
    clean_str,
    parse_float,
    parse_int,
    parse_bool,
    is_valid_phone,
    VALID_RESOURCE_CATEGORIES,
    VALID_RESOURCE_AVAILABILITY,
    VALID_REPORT_STATUSES,
    VALID_SEVERITIES,
    VALID_VOLUNTEER_STATUSES,
    VALID_SHELTER_STATUSES,
)
from app.routes.resource_routes import _serialize_resource
from app.routes.report_routes import _serialize_report
from app.routes.shelter_routes import _serialize_shelter, _compute_shelter_status
from app.routes.volunteer_routes import _serialize_volunteer, _serialize_task

admin_bp = Blueprint("admin", __name__, url_prefix="/api/admin")


@admin_bp.route("/stats", methods=["GET"])
@role_required("admin")
def get_admin_stats():
    reports = query_all("SELECT * FROM emergency_reports")
    resources = query_all("SELECT category, availability_status FROM resources")
    shelters = query_all("SELECT total_capacity, available_spaces, status FROM shelters")
    donors = query_all("SELECT consent_to_share, is_available FROM blood_donors")
    volunteers = query_all("SELECT availability_status FROM volunteers")
    tasks = query_all("SELECT status FROM volunteer_tasks")
    users_count_row = query_one("SELECT COUNT(*) AS cnt FROM users")

    report_by_status = {"Pending": 0, "In Progress": 0, "Resolved": 0, "Dismissed": 0}
    report_by_severity = {"Critical": 0, "High": 0, "Medium": 0, "Low": 0}
    for r in reports:
        report_by_status[r["status"]] = report_by_status.get(r["status"], 0) + 1
        report_by_severity[r["severity"]] = report_by_severity.get(r["severity"], 0) + 1

    ai_summary = analyzer.analyze_batch_demand(reports)

    total_shelter_capacity = sum(int(s["total_capacity"]) for s in shelters)
    total_shelter_available = sum(int(s["available_spaces"]) for s in shelters)

    return (
        jsonify(
            {
                "overview": {
                    "total_users": int(users_count_row["cnt"]) if users_count_row else 0,
                    "total_resources": len(resources),
                    "available_resources": sum(1 for r in resources if r["availability_status"] == "Available"),
                    "total_reports": len(reports),
                    "pending_reports": report_by_status["Pending"],
                    "in_progress_reports": report_by_status["In Progress"],
                    "resolved_reports": report_by_status["Resolved"],
                    "total_shelters": len(shelters),
                    "total_shelter_capacity": total_shelter_capacity,
                    "total_shelter_available": total_shelter_available,
                    "total_donors": len(donors),
                    "consented_donors": sum(1 for d in donors if d["consent_to_share"]),
                    "total_volunteers": len(volunteers),
                    "available_volunteers": sum(1 for v in volunteers if v["availability_status"] == "Available"),
                    "open_tasks": sum(1 for t in tasks if t["status"] == "Open"),
                },
                "reports_by_status": report_by_status,
                "reports_by_severity": report_by_severity,
                "ai_demand_summary": ai_summary,
            }
        ),
        200,
    )


# --- Resource Management ---
@admin_bp.route("/resources", methods=["POST"])
@role_required("admin")
def create_resource():
    data = request.get_json(silent=True) or {}
    name = clean_str(data.get("name"), 150)
    category = clean_str(data.get("category"), 50)
    location = clean_str(data.get("location"), 255)
    city = clean_str(data.get("city"), 100)
    latitude = parse_float(data.get("latitude"))
    longitude = parse_float(data.get("longitude"))
    contact_phone = clean_str(data.get("contact_phone"), 40)
    contact_email = clean_str(data.get("contact_email"), 150) or None
    availability_status = clean_str(data.get("availability_status") or "Available", 30)
    available_units = parse_int(data.get("available_units"), 0)
    description = clean_str(data.get("description"), 1000)

    if len(name) < 2 or len(location) < 3 or len(city) < 2:
        return jsonify({"error": "Validation Error", "message": "Name, location, and city are required."}), 400
    if category not in VALID_RESOURCE_CATEGORIES:
        return jsonify({"error": "Validation Error", "message": "Invalid resource category."}), 400
    if latitude is None or longitude is None:
        return jsonify({"error": "Validation Error", "message": "Valid latitude and longitude are required."}), 400
    if not is_valid_phone(contact_phone):
        return jsonify({"error": "Validation Error", "message": "Valid contact phone is required."}), 400
    if availability_status not in VALID_RESOURCE_AVAILABILITY:
        return jsonify({"error": "Validation Error", "message": "Invalid availability status."}), 400

    res_id = execute_query(
        """
        INSERT INTO resources (
            name, category, location, city, latitude, longitude,
            contact_phone, contact_email, availability_status, available_units, description
        )
        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
        """,
        (
            name,
            category,
            location,
            city,
            latitude,
            longitude,
            contact_phone,
            contact_email,
            availability_status,
            max(0, available_units or 0),
            description,
        ),
        return_last_id=True,
    )
    created = query_one("SELECT * FROM resources WHERE id = %s", (res_id,))
    return jsonify({"message": "Resource created.", "resource": _serialize_resource(created)}), 201


@admin_bp.route("/resources/<int:resource_id>", methods=["PUT"])
@role_required("admin")
def update_resource(resource_id: int):
    existing = query_one("SELECT * FROM resources WHERE id = %s", (resource_id,))
    if not existing:
        return jsonify({"error": "Not Found", "message": "Resource not found."}), 404

    data = request.get_json(silent=True) or {}
    name = clean_str(data.get("name"), 150) or existing["name"]
    category = clean_str(data.get("category"), 50) or existing["category"]
    location = clean_str(data.get("location"), 255) or existing["location"]
    city = clean_str(data.get("city"), 100) or existing["city"]
    latitude = parse_float(data.get("latitude"), float(existing["latitude"]))
    longitude = parse_float(data.get("longitude"), float(existing["longitude"]))
    contact_phone = clean_str(data.get("contact_phone"), 40) or existing["contact_phone"]
    availability_status = clean_str(data.get("availability_status"), 30) or existing["availability_status"]
    available_units = parse_int(data.get("available_units"), int(existing["available_units"]))
    description = clean_str(data.get("description"), 1000) if "description" in data else existing["description"]

    if category not in VALID_RESOURCE_CATEGORIES:
        return jsonify({"error": "Validation Error", "message": "Invalid resource category."}), 400
    if availability_status not in VALID_RESOURCE_AVAILABILITY:
        return jsonify({"error": "Validation Error", "message": "Invalid availability status."}), 400

    execute_query(
        """
        UPDATE resources
        SET name = %s, category = %s, location = %s, city = %s,
            latitude = %s, longitude = %s, contact_phone = %s,
            availability_status = %s, available_units = %s, description = %s
        WHERE id = %s
        """,
        (
            name,
            category,
            location,
            city,
            latitude,
            longitude,
            contact_phone,
            availability_status,
            max(0, available_units),
            description,
            resource_id,
        ),
    )
    updated = query_one("SELECT * FROM resources WHERE id = %s", (resource_id,))
    return jsonify({"message": "Resource updated.", "resource": _serialize_resource(updated)}), 200


@admin_bp.route("/resources/<int:resource_id>", methods=["DELETE"])
@role_required("admin")
def delete_resource(resource_id: int):
    existing = query_one("SELECT id FROM resources WHERE id = %s", (resource_id,))
    if not existing:
        return jsonify({"error": "Not Found", "message": "Resource not found."}), 404
    execute_query("DELETE FROM resources WHERE id = %s", (resource_id,))
    return jsonify({"message": "Resource deleted."}), 200


# --- Report Review ---
@admin_bp.route("/reports", methods=["GET"])
@role_required("admin")
def admin_list_reports():
    rows = query_all(
        "SELECT * FROM emergency_reports ORDER BY COALESCE(ai_priority_score, 0) DESC, created_at DESC"
    )
    return jsonify({"reports": [_serialize_report(r) for r in rows], "count": len(rows)}), 200


@admin_bp.route("/reports/<int:report_id>", methods=["PUT"])
@role_required("admin")
def admin_update_report(report_id: int):
    existing = query_one("SELECT * FROM emergency_reports WHERE id = %s", (report_id,))
    if not existing:
        return jsonify({"error": "Not Found", "message": "Emergency report not found."}), 404

    data = request.get_json(silent=True) or {}
    status = clean_str(data.get("status"), 30) or existing["status"]
    severity = clean_str(data.get("severity"), 20) or existing["severity"]
    admin_notes = clean_str(data.get("admin_notes"), 1000) if "admin_notes" in data else (existing.get("admin_notes") or "")

    if status not in VALID_REPORT_STATUSES:
        return jsonify({"error": "Validation Error", "message": "Invalid report status."}), 400
    if severity not in VALID_SEVERITIES:
        return jsonify({"error": "Validation Error", "message": "Invalid severity."}), 400

    execute_query(
        "UPDATE emergency_reports SET status = %s, severity = %s, admin_notes = %s WHERE id = %s",
        (status, severity, admin_notes, report_id),
    )
    updated = query_one("SELECT * FROM emergency_reports WHERE id = %s", (report_id,))
    return jsonify({"message": "Emergency report updated.", "report": _serialize_report(updated)}), 200


# --- Shelter Management ---
@admin_bp.route("/shelters", methods=["POST"])
@role_required("admin")
def admin_create_shelter():
    data = request.get_json(silent=True) or {}
    name = clean_str(data.get("name"), 150)
    location = clean_str(data.get("location"), 255)
    city = clean_str(data.get("city"), 100)
    latitude = parse_float(data.get("latitude"))
    longitude = parse_float(data.get("longitude"))
    total_capacity = parse_int(data.get("total_capacity"))
    available_spaces = parse_int(data.get("available_spaces"))
    contact_phone = clean_str(data.get("contact_phone"), 40)
    facilities = clean_str(data.get("facilities"), 255)

    if len(name) < 2 or len(location) < 3 or len(city) < 2:
        return jsonify({"error": "Validation Error", "message": "Name, location, and city are required."}), 400
    if latitude is None or longitude is None:
        return jsonify({"error": "Validation Error", "message": "Valid coordinates are required."}), 400
    if total_capacity is None or total_capacity <= 0:
        return jsonify({"error": "Validation Error", "message": "Total capacity must be positive."}), 400
    if available_spaces is None or available_spaces < 0 or available_spaces > total_capacity:
        return jsonify({"error": "Validation Error", "message": "Available spaces must be between 0 and total capacity."}), 400
    if not is_valid_phone(contact_phone):
        return jsonify({"error": "Validation Error", "message": "Valid contact phone is required."}), 400

    status = _compute_shelter_status(available_spaces, total_capacity, clean_str(data.get("status"), 30) or None)
    shelter_id = execute_query(
        """
        INSERT INTO shelters (
            name, location, city, latitude, longitude, total_capacity,
            available_spaces, contact_phone, facilities, status
        )
        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
        """,
        (name, location, city, latitude, longitude, total_capacity, available_spaces, contact_phone, facilities, status),
        return_last_id=True,
    )
    created = query_one("SELECT * FROM shelters WHERE id = %s", (shelter_id,))
    return jsonify({"message": "Shelter added.", "shelter": _serialize_shelter(created)}), 201


# --- Volunteer & Task Management ---
@admin_bp.route("/volunteers", methods=["GET"])
@role_required("admin")
def admin_list_volunteers():
    rows = query_all("SELECT * FROM volunteers ORDER BY created_at DESC")
    return jsonify({"volunteers": [_serialize_volunteer(r) for r in rows], "count": len(rows)}), 200


@admin_bp.route("/volunteers/<int:volunteer_id>", methods=["PUT"])
@role_required("admin")
def admin_update_volunteer(volunteer_id: int):
    existing = query_one("SELECT * FROM volunteers WHERE id = %s", (volunteer_id,))
    if not existing:
        return jsonify({"error": "Not Found", "message": "Volunteer not found."}), 404

    data = request.get_json(silent=True) or {}
    availability_status = clean_str(data.get("availability_status"), 30) or existing["availability_status"]
    verified = parse_bool(data.get("verified"), bool(existing["verified"]))
    skills = clean_str(data.get("skills"), 255) or existing["skills"]

    if availability_status not in VALID_VOLUNTEER_STATUSES:
        return jsonify({"error": "Validation Error", "message": "Invalid volunteer status."}), 400

    execute_query(
        "UPDATE volunteers SET availability_status = %s, verified = %s, skills = %s WHERE id = %s",
        (availability_status, verified, skills, volunteer_id),
    )
    updated = query_one("SELECT * FROM volunteers WHERE id = %s", (volunteer_id,))
    return jsonify({"message": "Volunteer updated.", "volunteer": _serialize_volunteer(updated)}), 200


@admin_bp.route("/tasks", methods=["POST"])
@role_required("admin")
def admin_create_task():
    data = request.get_json(silent=True) or {}
    title = clean_str(data.get("title"), 160)
    description = clean_str(data.get("description"), 1500)
    location = clean_str(data.get("location"), 255)
    city = clean_str(data.get("city"), 100)
    urgency = clean_str(data.get("urgency") or "High", 20)
    required_skills = clean_str(data.get("required_skills"), 255)
    related_report_id = parse_int(data.get("related_report_id"))

    if len(title) < 4 or len(description) < 8 or len(location) < 3 or len(city) < 2:
        return jsonify({"error": "Validation Error", "message": "Title, description, location, and city are required."}), 400
    if urgency not in VALID_SEVERITIES:
        return jsonify({"error": "Validation Error", "message": "Invalid urgency level."}), 400

    task_id = execute_query(
        """
        INSERT INTO volunteer_tasks (
            title, description, location, city, urgency, required_skills, status, related_report_id
        )
        VALUES (%s, %s, %s, %s, %s, %s, 'Open', %s)
        """,
        (title, description, location, city, urgency, required_skills, related_report_id),
        return_last_id=True,
    )
    created = query_one(
        """
        SELECT vt.*, v.full_name AS assigned_volunteer_name
        FROM volunteer_tasks vt
        LEFT JOIN volunteers v ON vt.assigned_volunteer_id = v.id
        WHERE vt.id = %s
        """,
        (task_id,),
    )
    return jsonify({"message": "Rescue task created.", "task": _serialize_task(created)}), 201


@admin_bp.route("/tasks/<int:task_id>", methods=["DELETE"])
@role_required("admin")
def admin_delete_task(task_id: int):
    existing = query_one("SELECT id FROM volunteer_tasks WHERE id = %s", (task_id,))
    if not existing:
        return jsonify({"error": "Not Found", "message": "Task not found."}), 404
    execute_query("DELETE FROM volunteer_tasks WHERE id = %s", (task_id,))
    return jsonify({"message": "Task deleted."}), 200
