from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required
from app.db import query_all, query_one, execute_query
from app.utils.auth_utils import get_current_user_id
from app.utils.validators import (
    clean_str,
    parse_bool,
    is_valid_phone,
    VALID_BLOOD_GROUPS,
)

donor_bp = Blueprint("donors", __name__, url_prefix="/api/donors")


def _serialize_donor(row: dict) -> dict:
    has_consent = bool(row.get("consent_to_share"))
    return {
        "id": row["id"],
        "full_name": row["full_name"],
        "blood_group": row["blood_group"],
        "city": row["city"],
        "location": row.get("location") or row["city"],
        "consent_to_share": has_consent,
        "is_available": bool(row.get("is_available")),
        # Enforce privacy: expose phone and email ONLY when donor gave explicit consent
        "phone": row["phone"] if has_consent else None,
        "email": row.get("email") if has_consent else None,
        "contact_notice": (
            "Verified donor contact shared with consent"
            if has_consent
            else "Contact hidden — donor has not opted in to public contact sharing"
        ),
        "last_donation_date": (
            row["last_donation_date"].isoformat() if row.get("last_donation_date") else None
        ),
    }


@donor_bp.route("", methods=["GET"])
def search_donors():
    blood_group = clean_str(request.args.get("blood_group"), 5)
    city = clean_str(request.args.get("city"), 100)
    available_only = parse_bool(request.args.get("available_only"), True)

    sql = "SELECT * FROM blood_donors WHERE 1=1"
    params = []

    if blood_group and blood_group != "All":
        if blood_group not in VALID_BLOOD_GROUPS:
            return jsonify({"error": "Validation Error", "message": "Invalid blood group."}), 400
        sql += " AND blood_group = %s"
        params.append(blood_group)

    if city:
        sql += " AND (LOWER(city) LIKE %s OR LOWER(location) LIKE %s)"
        like_city = f"%{city.lower()}%"
        params.extend([like_city, like_city])

    if available_only:
        sql += " AND is_available = TRUE"

    sql += " ORDER BY consent_to_share DESC, blood_group ASC, full_name ASC"
    rows = query_all(sql, tuple(params))
    return jsonify({"donors": [_serialize_donor(r) for r in rows], "count": len(rows)}), 200


@donor_bp.route("/profile", methods=["POST"])
@jwt_required()
def upsert_donor_profile():
    user_id = get_current_user_id()
    data = request.get_json(silent=True) or {}

    user_row = query_one("SELECT * FROM users WHERE id = %s", (user_id,))
    if not user_row:
        return jsonify({"error": "Not Found", "message": "User not found."}), 404

    blood_group = clean_str(data.get("blood_group") or user_row.get("blood_group"), 5)
    city = clean_str(data.get("city") or user_row.get("city"), 100)
    location = clean_str(data.get("location") or city, 255)
    phone = clean_str(data.get("phone") or user_row.get("phone"), 30)
    consent_to_share = parse_bool(data.get("consent_to_share"), False)
    is_available = parse_bool(data.get("is_available"), True)

    if blood_group not in VALID_BLOOD_GROUPS:
        return jsonify({"error": "Validation Error", "message": "Valid blood group is required."}), 400
    if len(city) < 2:
        return jsonify({"error": "Validation Error", "message": "City is required."}), 400
    if not is_valid_phone(phone):
        return jsonify({"error": "Validation Error", "message": "Valid phone number is required."}), 400

    existing = query_one("SELECT id FROM blood_donors WHERE user_id = %s", (user_id,))
    if existing:
        execute_query(
            """
            UPDATE blood_donors
            SET full_name = %s, blood_group = %s, city = %s, location = %s,
                phone = %s, email = %s, consent_to_share = %s, is_available = %s
            WHERE user_id = %s
            """,
            (
                user_row["full_name"],
                blood_group,
                city,
                location,
                phone,
                user_row["email"],
                consent_to_share,
                is_available,
                user_id,
            ),
        )
    else:
        execute_query(
            """
            INSERT INTO blood_donors (
                user_id, full_name, blood_group, city, location,
                phone, email, consent_to_share, is_available
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
            """,
            (
                user_id,
                user_row["full_name"],
                blood_group,
                city,
                location,
                phone,
                user_row["email"],
                consent_to_share,
                is_available,
            ),
        )

    execute_query("UPDATE users SET blood_group = %s WHERE id = %s", (blood_group, user_id))
    saved = query_one("SELECT * FROM blood_donors WHERE user_id = %s", (user_id,))
    return jsonify({"message": "Blood donor profile saved.", "donor": _serialize_donor(saved)}), 200
