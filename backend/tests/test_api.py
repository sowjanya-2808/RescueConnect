from datetime import datetime, date
import json
import pytest
from app import create_app
from app.utils.auth_utils import hash_password


class FakeDbStore:
    """In-memory relational store mimicking MySQL tables for deterministic API tests."""

    def __init__(self):
        self.users = [
            {
                "id": 1,
                "full_name": "Admin User",
                "email": "admin@rescueconnect.org",
                "password_hash": hash_password("Admin@123"),
                "phone": "+91-98000-10001",
                "city": "Bengaluru",
                "blood_group": "O+",
                "role": "admin",
                "created_at": datetime.utcnow(),
            }
        ]
        self.resources = [
            {
                "id": 1,
                "name": "Victoria Trauma Hospital",
                "category": "Hospital",
                "location": "KR Market Road",
                "city": "Bengaluru",
                "latitude": 12.9634,
                "longitude": 77.5742,
                "contact_phone": "+91-80-2670-1150",
                "contact_email": "er@victoria.org",
                "availability_status": "Available",
                "available_units": 40,
                "description": "24/7 Trauma Care",
                "updated_at": datetime.utcnow(),
            },
            {
                "id": 2,
                "name": "City Red Cross Blood Bank",
                "category": "Blood Bank",
                "location": "Race Course Road",
                "city": "Bengaluru",
                "latitude": 12.9821,
                "longitude": 77.5828,
                "contact_phone": "+91-80-2226-8435",
                "contact_email": "blood@redcross.org",
                "availability_status": "Available",
                "available_units": 120,
                "description": "Blood bank",
                "updated_at": datetime.utcnow(),
            },
        ]
        self.shelters = [
            {
                "id": 1,
                "name": "Kanteerava Shelter",
                "location": "Kasturba Road",
                "city": "Bengaluru",
                "latitude": 12.9698,
                "longitude": 77.5936,
                "total_capacity": 400,
                "available_spaces": 145,
                "contact_phone": "+91-80-2221-4090",
                "facilities": "Water, First Aid",
                "status": "Open",
                "updated_at": datetime.utcnow(),
            }
        ]
        self.donors = [
            {
                "id": 1,
                "user_id": None,
                "full_name": "Consented Donor",
                "blood_group": "O-",
                "city": "Bengaluru",
                "location": "Jayanagar",
                "phone": "+91-99999-11111",
                "email": "consent@example.org",
                "consent_to_share": True,
                "is_available": True,
                "last_donation_date": date(2026, 7, 1),
            },
            {
                "id": 2,
                "user_id": None,
                "full_name": "Private Donor",
                "blood_group": "O-",
                "city": "Bengaluru",
                "location": "Malleshwaram",
                "phone": "+91-99999-22222",
                "email": "private@example.org",
                "consent_to_share": False,
                "is_available": True,
                "last_donation_date": date(2026, 6, 15),
            },
        ]
        self.reports = []
        self.volunteers = []
        self.tasks = [
            {
                "id": 1,
                "title": "Deliver Water Packs",
                "description": "Deliver clean water packets to affected colony",
                "location": "Bellandur",
                "city": "Bengaluru",
                "urgency": "High",
                "required_skills": "Logistics",
                "status": "Open",
                "assigned_volunteer_id": None,
                "related_report_id": None,
                "created_at": datetime.utcnow(),
                "updated_at": datetime.utcnow(),
            }
        ]


@pytest.fixture
def client(monkeypatch):
    store = FakeDbStore()

    def fake_query_one(sql, params=()):
        s = " ".join(sql.lower().split())
        if "select 1 as ok" in s:
            return {"ok": 1}
        if "select count(*) as cnt from users" in s:
            return {"cnt": len(store.users)}
        if "from users where email" in s:
            return next((u for u in store.users if u["email"] == params[0]), None)
        if "from users where id" in s:
            return next((u for u in store.users if u["id"] == params[0]), None)
        if "from blood_donors where user_id" in s:
            return next((d for d in store.donors if d.get("user_id") == params[0]), None)
        if "from volunteers where user_id" in s:
            return next((v for v in store.volunteers if v.get("user_id") == params[0]), None)
        if "from volunteers where id" in s:
            return next((v for v in store.volunteers if v["id"] == params[0]), None)
        if "from resources where id" in s:
            return next((r for r in store.resources if r["id"] == params[0]), None)
        if "from shelters where id" in s:
            return next((sh for sh in store.shelters if sh["id"] == params[0]), None)
        if "from emergency_reports where client_offline_id" in s:
            return next((rep for rep in store.reports if rep.get("client_offline_id") == params[0]), None)
        if "from emergency_reports where id" in s:
            return next((rep for rep in store.reports if rep["id"] == params[0]), None)
        if "from volunteer_tasks vt" in s and "where vt.id" in s:
            t = next((x for x in store.tasks if x["id"] == params[0]), None)
            if not t:
                return None
            vol = next((v for v in store.volunteers if v["id"] == t.get("assigned_volunteer_id")), None)
            return {**t, "assigned_volunteer_name": vol["full_name"] if vol else None}
        if "from volunteer_tasks where id" in s:
            return next((t for t in store.tasks if t["id"] == params[0]), None)
        return None

    def fake_query_all(sql, params=()):
        s = " ".join(sql.lower().split())
        if "from resources" in s:
            rows = list(store.resources)
            idx = 0
            if "and category = %s" in s:
                cat = params[idx]
                idx += 1
                rows = [r for r in rows if r["category"] == cat]
            return rows
        if "from shelters" in s:
            return list(store.shelters)
        if "from blood_donors" in s:
            rows = list(store.donors)
            if "and blood_group = %s" in s:
                rows = [d for d in rows if d["blood_group"] == params[0]]
            return rows
        if "from emergency_reports" in s:
            if "where user_id = %s" in s:
                return [r for r in store.reports if r.get("user_id") == params[0]]
            return list(store.reports)
        if "from volunteer_tasks" in s:
            res = []
            for t in store.tasks:
                vol = next((v for v in store.volunteers if v["id"] == t.get("assigned_volunteer_id")), None)
                res.append({**t, "assigned_volunteer_name": vol["full_name"] if vol else None})
            return res
        if "from volunteers" in s:
            return list(store.volunteers)
        return []

    def fake_execute(sql, params=(), return_last_id=False):
        s = " ".join(sql.lower().split())
        if s.startswith("insert into users"):
            new_id = len(store.users) + 1
            store.users.append(
                {
                    "id": new_id,
                    "full_name": params[0],
                    "email": params[1],
                    "password_hash": params[2],
                    "phone": params[3],
                    "city": params[4],
                    "blood_group": params[5],
                    "role": params[6],
                    "created_at": datetime.utcnow(),
                }
            )
            return new_id if return_last_id else 1

        if s.startswith("insert into volunteers"):
            new_id = len(store.volunteers) + 1
            store.volunteers.append(
                {
                    "id": new_id,
                    "user_id": params[0],
                    "full_name": params[1],
                    "phone": params[2],
                    "city": params[3],
                    "skills": params[4],
                    "availability_status": "Available",
                    "verified": True,
                    "created_at": datetime.utcnow(),
                }
            )
            return new_id if return_last_id else 1

        if s.startswith("update users set role = 'volunteer'"):
            for u in store.users:
                if u["id"] == params[0]:
                    u["role"] = "volunteer"
            return 1

        if s.startswith("insert into emergency_reports"):
            new_id = len(store.reports) + 1
            store.reports.append(
                {
                    "id": new_id,
                    "user_id": params[0],
                    "reporter_name": params[1],
                    "reporter_phone": params[2],
                    "emergency_type": params[3],
                    "location": params[4],
                    "latitude": params[5],
                    "longitude": params[6],
                    "description": params[7],
                    "severity": params[8],
                    "affected_people": params[9],
                    "photo_path": params[10],
                    "status": "Pending",
                    "ai_priority_score": params[11],
                    "ai_priority_label": params[12],
                    "ai_estimated_demand": json.loads(params[13]),
                    "admin_notes": "",
                    "client_offline_id": params[14],
                    "created_at": datetime.utcnow(),
                    "updated_at": datetime.utcnow(),
                }
            )
            return new_id if return_last_id else 1

        if s.startswith("update emergency_reports set status"):
            for r in store.reports:
                if r["id"] == params[3]:
                    r["status"] = params[0]
                    r["severity"] = params[1]
                    r["admin_notes"] = params[2]
            return 1

        if s.startswith("update shelters set available_spaces"):
            for sh in store.shelters:
                if sh["id"] == params[2]:
                    sh["available_spaces"] = params[0]
                    sh["status"] = params[1]
            return 1

        if s.startswith("update volunteer_tasks set assigned_volunteer_id"):
            for t in store.tasks:
                if t["id"] == params[1]:
                    t["assigned_volunteer_id"] = params[0]
                    t["status"] = "Assigned"
            return 1

        if s.startswith("update volunteer_tasks set status"):
            for t in store.tasks:
                if t["id"] == params[1]:
                    t["status"] = params[0]
            return 1

        if s.startswith("update volunteers set availability_status"):
            for v in store.volunteers:
                if v["id"] == params[0] or (len(params) > 1 and v["id"] == params[1]):
                    v["availability_status"] = params[0] if len(params) > 1 else "On Mission"
            return 1

        if s.startswith("insert into resources"):
            new_id = len(store.resources) + 1
            store.resources.append(
                {
                    "id": new_id,
                    "name": params[0],
                    "category": params[1],
                    "location": params[2],
                    "city": params[3],
                    "latitude": params[4],
                    "longitude": params[5],
                    "contact_phone": params[6],
                    "contact_email": params[7],
                    "availability_status": params[8],
                    "available_units": params[9],
                    "description": params[10],
                    "updated_at": datetime.utcnow(),
                }
            )
            return new_id if return_last_id else 1

        if s.startswith("delete from resources"):
            store.resources = [r for r in store.resources if r["id"] != params[0]]
            return 1

        return 1

    # Patch route modules' imported db helpers
    for mod_path in [
        "app.routes.auth_routes",
        "app.routes.resource_routes",
        "app.routes.report_routes",
        "app.routes.donor_routes",
        "app.routes.shelter_routes",
        "app.routes.volunteer_routes",
        "app.routes.admin_routes",
        "app.routes.ai_routes",
    ]:
        monkeypatch.setattr(f"{mod_path}.query_one", fake_query_one, raising=False)
        monkeypatch.setattr(f"{mod_path}.query_all", fake_query_all, raising=False)
        monkeypatch.setattr(f"{mod_path}.execute_query", fake_execute, raising=False)

    monkeypatch.setattr("app.check_db_health", lambda: (True, None))

    flask_app = create_app()
    flask_app.config["TESTING"] = True
    with flask_app.test_client() as test_client:
        yield test_client


def test_health_and_ai_endpoints(client):
    health = client.get("/api/health")
    assert health.status_code == 200
    assert health.get_json()["ai_model_ready"] is True

    ai_resp = client.post(
        "/api/ai/analyze",
        json={
            "emergency_type": "Flood",
            "severity": "Critical",
            "affected_people": 60,
            "description": "Flash flood submerged houses elderly stranded on rooftops",
        },
    )
    assert ai_resp.status_code == 200
    analysis = ai_resp.get_json()["analysis"]
    assert analysis["priority_label"] in {"Critical", "High"}
    assert analysis["priority_score"] > 60
    assert analysis["estimated_demand"]["food_water_packs"] >= 60


def test_public_admin_registration_blocked(client):
    resp = client.post(
        "/api/auth/register",
        json={
            "full_name": "Evil Actor",
            "email": "evil@example.com",
            "password": "Password123",
            "role": "admin",
        },
    )
    assert resp.status_code == 403


def test_auth_reports_donors_shelters_volunteers_admin_flow(client):
    # Register citizen
    reg = client.post(
        "/api/auth/register",
        json={
            "full_name": "Test Citizen",
            "email": "citizen@example.com",
            "password": "Password123",
            "phone": "+91-98765-43210",
            "city": "Bengaluru",
            "blood_group": "A+",
            "role": "user",
        },
    )
    assert reg.status_code == 201
    citizen_token = reg.get_json()["access_token"]

    # Resources filter
    res_list = client.get("/api/resources?category=Hospital")
    assert res_list.status_code == 200
    assert res_list.get_json()["count"] == 1

    # Blood donor consent enforcement
    donors_resp = client.get("/api/donors?blood_group=O-")
    assert donors_resp.status_code == 200
    donors = donors_resp.get_json()["donors"]
    assert len(donors) == 2
    consented = next(d for d in donors if d["full_name"] == "Consented Donor")
    private = next(d for d in donors if d["full_name"] == "Private Donor")
    assert consented["phone"] == "+91-99999-11111"
    assert private["phone"] is None
    assert private["email"] is None

    # Submit emergency report with offline idempotency
    report_payload = {
        "emergency_type": "Building Collapse",
        "location": "Market Square",
        "severity": "Critical",
        "affected_people": 12,
        "description": "Multi-story roof collapsed people trapped inside",
        "client_offline_id": "offline_test_001",
    }
    rep1 = client.post(
        "/api/reports",
        json=report_payload,
        headers={"Authorization": f"Bearer {citizen_token}"},
    )
    assert rep1.status_code == 201
    report_id = rep1.get_json()["report"]["id"]

    # Retry same offline ID -> idempotent
    rep2 = client.post("/api/reports", json=report_payload)
    assert rep2.status_code == 200
    assert rep2.get_json()["duplicate"] is True

    # Citizen cannot update shelter availability (admin only)
    forbidden_shelter = client.put(
        "/api/shelters/1/availability",
        json={"available_spaces": 50},
        headers={"Authorization": f"Bearer {citizen_token}"},
    )
    assert forbidden_shelter.status_code == 403

    # Volunteer registration & task acceptance
    vol_reg = client.post(
        "/api/volunteers/register",
        json={"skills": "First Aid, Rescue", "city": "Bengaluru", "phone": "+91-98765-43210"},
        headers={"Authorization": f"Bearer {citizen_token}"},
    )
    assert vol_reg.status_code == 200

    accept = client.post(
        "/api/volunteers/tasks/1/accept",
        headers={"Authorization": f"Bearer {citizen_token}"},
    )
    assert accept.status_code == 200
    assert accept.get_json()["task"]["status"] == "Assigned"

    # Admin login & operations
    admin_login = client.post(
        "/api/auth/login",
        json={"email": "admin@rescueconnect.org", "password": "Admin@123"},
    )
    assert admin_login.status_code == 200
    admin_token = admin_login.get_json()["access_token"]

    shelter_upd = client.put(
        "/api/shelters/1/availability",
        json={"available_spaces": 25},
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert shelter_upd.status_code == 200
    assert shelter_upd.get_json()["shelter"]["status"] == "Near Full"

    report_upd = client.put(
        f"/api/admin/reports/{report_id}",
        json={"status": "In Progress", "admin_notes": "USAR dispatched"},
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert report_upd.status_code == 200
    assert report_upd.get_json()["report"]["status"] == "In Progress"

    stats_resp = client.get(
        "/api/admin/stats",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert stats_resp.status_code == 200
    assert stats_resp.get_json()["ai_demand_summary"]["active_report_count"] >= 1
