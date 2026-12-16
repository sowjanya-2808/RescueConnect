import os
from flask import Flask, jsonify, send_from_directory
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from app.config import Config
from app.db import DatabaseConnectionError, check_db_health
from app.ai.priority_model import analyzer


def create_app(config_class=Config):
    app = Flask(__name__)
    app.config.from_object(config_class)

    os.makedirs(app.config["UPLOAD_FOLDER"], exist_ok=True)

    CORS(
        app,
        resources={r"/api/*": {"origins": app.config["CORS_ORIGINS"]}, r"/uploads/*": {"origins": "*"}},
        supports_credentials=True,
    )
    jwt = JWTManager(app)

    @jwt.unauthorized_loader
    def _unauthorized(reason):
        return jsonify({"error": "Unauthorized", "message": "Authentication token is required."}), 401

    @jwt.invalid_token_loader
    def _invalid_token(reason):
        return jsonify({"error": "Unauthorized", "message": "Invalid authentication token."}), 401

    @jwt.expired_token_loader
    def _expired_token(jwt_header, jwt_payload):
        return jsonify({"error": "Unauthorized", "message": "Session expired. Please log in again."}), 401

    @app.errorhandler(DatabaseConnectionError)
def _handle_db_error(err):
    return (
        jsonify(
            {
                "error": "Database Unavailable",
                "message": str(err),
                "hint": "Check your Supabase PostgreSQL connection settings.",
            }
        ),
        503,
    )
    def _handle_db_error(err):
        return (
            jsonify(
                {
                    "error": "Database Unavailable",
                    "message": str(err),
                    "hint": "Ensure MySQL is running and database/schema_and_seed.sql has been imported.",
                }
            ),
            503,
        )

    @app.errorhandler(413)
    def _handle_too_large(err):
        return jsonify({"error": "Payload Too Large", "message": "Uploaded file exceeds 5 MB limit."}), 413

    # Warm up scikit-learn emergency prioritization model
    analyzer.train()

    from app.routes.auth_routes import auth_bp
    from app.routes.resource_routes import resource_bp
    from app.routes.report_routes import report_bp
    from app.routes.donor_routes import donor_bp
    from app.routes.shelter_routes import shelter_bp
    from app.routes.volunteer_routes import volunteer_bp
    from app.routes.admin_routes import admin_bp
    from app.routes.ai_routes import ai_bp

    app.register_blueprint(auth_bp)
    app.register_blueprint(resource_bp)
    app.register_blueprint(report_bp)
    app.register_blueprint(donor_bp)
    app.register_blueprint(shelter_bp)
    app.register_blueprint(volunteer_bp)
    app.register_blueprint(admin_bp)
    app.register_blueprint(ai_bp)

    @app.route("/api/health", methods=["GET"])
    def health_check():
        db_ok, db_error = check_db_health()
        return (
            jsonify(
                {
                    "status": "ok",
                    "service": "RescueConnect API",
                    "database_connected": db_ok,
                    "database_error": db_error,
                    "ai_model_ready": analyzer._trained,
                }
            ),
            200,
        )

    @app.route("/uploads/<path:filename>", methods=["GET"])
    def serve_upload(filename):
        return send_from_directory(app.config["UPLOAD_FOLDER"], filename)

    return app
