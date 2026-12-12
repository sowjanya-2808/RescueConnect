from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token, jwt_required, get_jwt
from app.db import query_one, execute_query
from app.utils.auth_utils import hash_password, verify_password, get_current_user_id
from app.utils.validators import (
    is_valid_email,
    is_valid_phone,
    clean_str,
    parse_bool,
    VALID_BLOOD_GROUPS,
    PUBLIC_REGISTRATION_ROLES,
)

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


def _serialize_user(user_row: dict) -> dict:
    return {
        "id": user_row["id"],
        "full_name": user_row["full_name"],
        "email": user_row["email"],
        "phone": user_row.get("phone") or "",
        "city": user_row.get("city") or "",
        "blood_group": user_row.get("blood_group"),
        "role": user_row["role"],
        "created_at": user_row["created_at"].isoformat() if user_row.get("created_at") else None,
    }


@auth_bp.route("/register", methods=["POST"])
def register():
    data = request.get_json(silent=True) or {}
    full_name = clean_str(data.get("full_name"), 120)
    email = clean_str(data.get("email"), 150).lower()
    password = data.get("password") or ""
    phone = clean_str(data.get("phone"), 30)
    city = clean_str(data.get("city"), 100)
    blood_group = clean_str(data.get("blood_group"), 5) or None
    requested_role = clean_str(data.get("role") or "user", 20).lower()

    if requested_role not in PUBLIC_REGISTRATION_ROLES:
        return (
            jsonify(
                {
                    "error": "Forbidden",
                    "message": "Public registration is only permitted for 'user' or 'volunteer' roles. Admin accounts cannot be self-registered.",
                }
            ),
            403,
        )

    if len(full_name) < 2:
        return jsonify({"error": "Validation Error", "message": "Full name must be at least 2 characters."}), 400
    if not is_valid_email(email):
        return jsonify({"error": "Validation Error", "message": "Please provide a valid email address."}), 400
    if len(password) < 6:
        return jsonify({"error": "Validation Error", "message": "Password must be at least 6 characters."}), 400
    if phone and not is_valid_phone(phone):
        return jsonify({"error": "Validation Error", "message": "Please provide a valid phone number."}), 400
    if blood_group and blood_group not in VALID_BLOOD_GROUPS:
        return jsonify({"error": "Validation Error", "message": "Invalid blood group selected."}), 400

    existing = query_one("SELECT id FROM users WHERE email = %s", (email,))
    if existing:
        return jsonify({"error": "Conflict", "message": "An account with this email already exists."}), 409

    pw_hash = hash_password(password)
    user_id = execute_query(
        """
        INSERT INTO users (full_name, email, password_hash, phone, city, blood_group, role)
        VALUES (%s, %s, %s, %s, %s, %s, %s)
        """,
        (full_name, email, pw_hash, phone or None, city or None, blood_group, requested_role),
        return_last_id=True,
    )

    if requested_role == "volunteer":
        skills = clean_str(data.get("skills"), 255) or "First Aid, Community Support"
        execute_query(
            """
            INSERT INTO volunteers (user_id, full_name, phone, city, skills, availability_status, verified)
            VALUES (%s, %s, %s, %s, %s, 'Available', TRUE)
            """,
            (user_id, full_name, phone or "Not provided", city or "General", skills),
        )

    donor_consent = parse_bool(data.get("donor_consent"), False)
    if blood_group and phone:
        execute_query(
            """
            INSERT INTO blood_donors (user_id, full_name, blood_group, city, location, phone, email, consent_to_share, is_available)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, TRUE)
            """,
            (user_id, full_name, blood_group, city or "General", city or "General", phone, email, donor_consent),
        )

    user_row = query_one("SELECT * FROM users WHERE id = %s", (user_id,))
    token = create_access_token(
        identity=str(user_id),
        additional_claims={"role": user_row["role"], "email": user_row["email"]},
    )
    return jsonify({"message": "Registration successful.", "access_token": token, "user": _serialize_user(user_row)}), 201


@auth_bp.route("/login", methods=["POST"])
def login():
    data = request.get_json(silent=True) or {}
    email = clean_str(data.get("email"), 150).lower()
    password = data.get("password") or ""

    if not is_valid_email(email) or not password:
        return jsonify({"error": "Validation Error", "message": "Email and password are required."}), 400

    user_row = query_one("SELECT * FROM users WHERE email = %s", (email,))
    if not user_row or not verify_password(password, user_row["password_hash"]):
        return jsonify({"error": "Unauthorized", "message": "Invalid email or password."}), 401

    token = create_access_token(
        identity=str(user_row["id"]),
        additional_claims={"role": user_row["role"], "email": user_row["email"]},
    )
    return jsonify({"message": "Login successful.", "access_token": token, "user": _serialize_user(user_row)}), 200


@auth_bp.route("/me", methods=["GET"])
@jwt_required()
def get_me():
    user_id = get_current_user_id()
    user_row = query_one("SELECT * FROM users WHERE id = %s", (user_id,))
    if not user_row:
        return jsonify({"error": "Not Found", "message": "User account not found."}), 404

    donor_row = query_one(
        "SELECT id, blood_group, consent_to_share, is_available, last_donation_date FROM blood_donors WHERE user_id = %s",
        (user_id,),
    )
    volunteer_row = query_one(
        "SELECT id, skills, availability_status, verified FROM volunteers WHERE user_id = %s",
        (user_id,),
    )
    return (
        jsonify(
            {
                "user": _serialize_user(user_row),
                "donor_profile": {
                    **donor_row,
                    "consent_to_share": bool(donor_row["consent_to_share"]),
                    "is_available": bool(donor_row["is_available"]),
                    "last_donation_date": (
                        donor_row["last_donation_date"].isoformat()
                        if donor_row.get("last_donation_date")
                        else None
                    ),
                }
                if donor_row
                else None,
                "volunteer_profile": {
                    **volunteer_row,
                    "verified": bool(volunteer_row["verified"]),
                }
                if volunteer_row
                else None,
            }
        ),
        200,
    )


@auth_bp.route("/profile", methods=["PUT"])
@jwt_required()
def update_profile():
    user_id = get_current_user_id()
    data = request.get_json(silent=True) or {}

    user_row = query_one("SELECT * FROM users WHERE id = %s", (user_id,))
    if not user_row:
        return jsonify({"error": "Not Found", "message": "User not found."}), 404

    full_name = clean_str(data.get("full_name"), 120) or user_row["full_name"]
    phone = clean_str(data.get("phone"), 30)
    city = clean_str(data.get("city"), 100)
    blood_group = clean_str(data.get("blood_group"), 5) or user_row.get("blood_group")

    if len(full_name) < 2:
        return jsonify({"error": "Validation Error", "message": "Full name must be at least 2 characters."}), 400
    if phone and not is_valid_phone(phone):
        return jsonify({"error": "Validation Error", "message": "Invalid phone number format."}), 400
    if blood_group and blood_group not in VALID_BLOOD_GROUPS:
        return jsonify({"error": "Validation Error", "message": "Invalid blood group."}), 400

    execute_query(
        """
        UPDATE users
        SET full_name = %s, phone = %s, city = %s, blood_group = %s
        WHERE id = %s
        """,
        (full_name, phone or None, city or None, blood_group, user_id),
    )

    if "donor_consent" in data or "is_donor_available" in data:
        donor_row = query_one("SELECT id FROM blood_donors WHERE user_id = %s", (user_id,))
        consent = parse_bool(data.get("donor_consent"), False)
        avail = parse_bool(data.get("is_donor_available"), True)
        if donor_row:
            execute_query(
                """
                UPDATE blood_donors
                SET full_name = %s, blood_group = %s, city = %s, phone = %s,
                    consent_to_share = %s, is_available = %s
                WHERE user_id = %s
                """,
                (
                    full_name,
                    blood_group or "O+",
                    city or "General",
                    phone or user_row.get("phone") or "Not provided",
                    consent,
                    avail,
                    user_id,
                ),
            )
        elif blood_group:
            execute_query(
                """
                INSERT INTO blood_donors (user_id, full_name, blood_group, city, location, phone, email, consent_to_share, is_available)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
                """,
                (
                    user_id,
                    full_name,
                    blood_group,
                    city or "General",
                    city or "General",
                    phone or user_row.get("phone") or "Not provided",
                    user_row["email"],
                    consent,
                    avail,
                ),
            )

    updated = query_one("SELECT * FROM users WHERE id = %s", (user_id,))
    return jsonify({"message": "Profile updated successfully.", "user": _serialize_user(updated)}), 200
