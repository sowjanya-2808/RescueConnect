from flask import Blueprint, request, jsonify
from app.ai.priority_model import analyzer
from app.db import query_all
from app.utils.validators import clean_str, parse_int, VALID_EMERGENCY_TYPES, VALID_SEVERITIES

ai_bp = Blueprint("ai", __name__, url_prefix="/api/ai")


@ai_bp.route("/analyze", methods=["POST"])
def analyze_emergency():
    data = request.get_json(silent=True) or {}
    emergency_type = clean_str(data.get("emergency_type") or "Other", 50)
    severity = clean_str(data.get("severity") or "Medium", 20)
    affected_people = parse_int(data.get("affected_people"), 1)
    description = clean_str(data.get("description"), 2000)

    if emergency_type not in VALID_EMERGENCY_TYPES:
        emergency_type = "Other"
    if severity not in VALID_SEVERITIES:
        severity = "Medium"
    if affected_people is None or affected_people < 1:
        affected_people = 1

    result = analyzer.analyze(emergency_type, severity, affected_people, description)
    return jsonify({"analysis": result, "model": "Scikit-learn RandomForestClassifier + Ridge MultiOutputRegressor"}), 200


@ai_bp.route("/summary", methods=["GET"])
def ai_demand_summary():
    reports = query_all("SELECT emergency_type, severity, affected_people, description, status FROM emergency_reports")
    summary = analyzer.analyze_batch_demand(reports)
    return jsonify({"summary": summary}), 200
