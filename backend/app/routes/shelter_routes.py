from flask import Blueprint, request, jsonify
from app.db import query_all, query_one, execute_query
from app.utils.auth_utils import role_required
from app.utils.validators import clean_str, parse_int, VALID_SHELTER_STATUSES

shelter_bp = Blueprint("shelters", __name__, url_prefix="/api/shelters")


def _serialize_shelter(row: dict) -> dict:
    total = int(row["total_capacity"])
    available = int(row["available_spaces"])
    occupied = max(0, total - available)
    return {
        "id": row["id"],
        "name": row["name"],
        "location": row["location"],
        "city": row["city"],
        "latitude": float(row["latitude"]),
        "longitude": float(row["longitude"]),
        "total_capacity": total,
        "available_spaces": available,
        "occupied_spaces": occupied,
        "occupancy_percent": round((occupied / total) * 100, 1) if total > 0 else 0.0,
        "contact_phone": row["contact_phone"],
        "facilities": row.get("facilities") or "",
        "status": row["status"],
        "updated_at": row["updated_at"].isoformat() if row.get("updated_at") else None,
    }


def _compute_shelter_status(available_spaces: int, total_capacity: int, requested_status: str | None) -> str:
    if requested_status == "Closed":
        return "Closed"
    if available_spaces <= 0:
        return "Full"
    if total_capacity > 0 and (available_spaces / total_capacity) <= 0.15:
        return "Near Full"
    return "Open"


@shelter_bp.route("", methods=["GET"])
def list_shelters():
    city = clean_str(request.args.get("city"), 100)
    status = clean_str(request.args.get("status"), 30)
    search = clean_str(request.args.get("search"), 100)

    sql = "SELECT * FROM shelters WHERE 1=1"
    params = []

    if city:
        sql += " AND LOWER(city) LIKE %s"
        params.append(f"%{city.lower()}%")

    if status and status != "All":
        if status not in VALID_SHELTER_STATUSES:
            return jsonify({"error": "Validation Error", "message": "Invalid shelter status."}), 400
        sql += " AND status = %s"
        params.append(status)

    if search:
        like_term = f"%{search.lower()}%"
        sql += " AND (LOWER(name) LIKE %s OR LOWER(location) LIKE %s OR LOWER(city) LIKE %s)"
        params.extend([like_term, like_term, like_term])

    sql += " ORDER BY available_spaces DESC, name ASC"
    rows = query_all(sql, tuple(params))
    return jsonify({"shelters": [_serialize_shelter(r) for r in rows], "count": len(rows)}), 200


@shelter_bp.route("/<int:shelter_id>/availability", methods=["PUT"])
@role_required("admin")
def update_shelter_availability(shelter_id: int):
    shelter = query_one("SELECT * FROM shelters WHERE id = %s", (shelter_id,))
    if not shelter:
        return jsonify({"error": "Not Found", "message": "Shelter not found."}), 404

    data = request.get_json(silent=True) or {}
    available_spaces = parse_int(data.get("available_spaces"))
    requested_status = clean_str(data.get("status"), 30) or None

    if available_spaces is None or available_spaces < 0:
        return jsonify({"error": "Validation Error", "message": "Available spaces must be a non-negative integer."}), 400

    total_capacity = int(shelter["total_capacity"])
    if available_spaces > total_capacity:
        return jsonify({"error": "Validation Error", "message": f"Available spaces cannot exceed total capacity ({total_capacity})."}), 400

    if requested_status and requested_status not in VALID_SHELTER_STATUSES:
        return jsonify({"error": "Validation Error", "message": "Invalid shelter status."}), 400

    new_status = _compute_shelter_status(available_spaces, total_capacity, requested_status)

    execute_query(
        "UPDATE shelters SET available_spaces = %s, status = %s WHERE id = %s",
        (available_spaces, new_status, shelter_id),
    )
    updated = query_one("SELECT * FROM shelters WHERE id = %s", (shelter_id,))
    return jsonify({"message": "Shelter availability updated.", "shelter": _serialize_shelter(updated)}), 200
