from flask import Blueprint, request, jsonify
from app.db import query_all, query_one
from app.utils.validators import clean_str, VALID_RESOURCE_CATEGORIES

resource_bp = Blueprint("resources", __name__, url_prefix="/api/resources")


def _serialize_resource(row: dict) -> dict:
    return {
        "id": row["id"],
        "name": row["name"],
        "category": row["category"],
        "location": row["location"],
        "city": row["city"],
        "latitude": float(row["latitude"]),
        "longitude": float(row["longitude"]),
        "contact_phone": row["contact_phone"],
        "contact_email": row.get("contact_email"),
        "availability_status": row["availability_status"],
        "available_units": int(row.get("available_units") or 0),
        "description": row.get("description") or "",
        "updated_at": row["updated_at"].isoformat() if row.get("updated_at") else None,
    }


@resource_bp.route("", methods=["GET"])
def list_resources():
    category = clean_str(request.args.get("category"), 50)
    city = clean_str(request.args.get("city"), 100)
    availability = clean_str(request.args.get("availability_status"), 30)
    search = clean_str(request.args.get("search"), 100)

    sql = "SELECT * FROM resources WHERE 1=1"
    params = []

    if category and category != "All":
        if category not in VALID_RESOURCE_CATEGORIES:
            return jsonify({"error": "Validation Error", "message": "Invalid resource category."}), 400
        sql += " AND category = %s"
        params.append(category)

    if city:
        sql += " AND LOWER(city) LIKE %s"
        params.append(f"%{city.lower()}%")

    if availability:
        sql += " AND availability_status = %s"
        params.append(availability)

    if search:
        like_term = f"%{search.lower()}%"
        sql += " AND (LOWER(name) LIKE %s OR LOWER(location) LIKE %s OR LOWER(city) LIKE %s OR LOWER(description) LIKE %s)"
        params.extend([like_term, like_term, like_term, like_term])

    sql += """
    ORDER BY
        CASE availability_status
            WHEN 'Available' THEN 1
            WHEN 'Limited' THEN 2
            WHEN 'Full' THEN 3
            WHEN 'Unavailable' THEN 4
            ELSE 5
        END,
        name ASC
    """
    rows = query_all(sql, tuple(params))
    return jsonify({"resources": [_serialize_resource(r) for r in rows], "count": len(rows)}), 200


@resource_bp.route("/<int:resource_id>", methods=["GET"])
def get_resource(resource_id: int):
    row = query_one("SELECT * FROM resources WHERE id = %s", (resource_id,))
    if not row:
        return jsonify({"error": "Not Found", "message": "Resource not found."}), 404
    return jsonify({"resource": _serialize_resource(row)}), 200
