import io
import time
from PIL import Image
import numpy as np
import pytest
from fastapi.testclient import TestClient

from backend.database import Base, SessionLocal, engine
from backend.main import app
from backend.ml.disease_model import get_model_bundle
from backend.models import User
from backend.security import hash_password, rate_limiter


@pytest.fixture(scope="module")
def client():
    Base.metadata.create_all(bind=engine)
    rate_limiter.reset()
    with TestClient(app) as c:
        yield c


def _make_sample_leaf_bytes() -> bytes:
    arr = np.zeros((128, 128, 3), dtype=np.uint8)
    # Green leaf background with brownish spot lesions
    arr[:, :] = [55, 145, 50]
    arr[30:70, 40:80] = [115, 70, 35]
    img = Image.fromarray(arr, mode="RGB")
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def test_ml_model_accuracy_exceeds_85_percent():
    bundle = get_model_bundle()
    assert bundle["test_accuracy"] >= 0.85


def test_nfr3_full_e2e_farmer_journey(client: TestClient):
    email = f"e2e_farmer_{int(time.time())}@kisanalert.in"
    # 1. Register
    reg = client.post(
        "/api/auth/register",
        json={
            "name": "E2E Farmer",
            "email": email,
            "password": "Password123!",
            "language": "te",
            "role": "farmer",
        },
    )
    assert reg.status_code == 201
    # 2. Login
    login = client.post("/api/auth/login", json={"email": email, "password": "Password123!"})
    assert login.status_code == 200
    token = login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # 3. Create Farm
    farm_res = client.post(
        "/api/farmer/farms",
        headers=headers,
        json={
            "name": "E2E Canal Plot",
            "state": "Telangana",
            "district": "Nalgonda",
            "total_area_acres": 3.5,
            "soil_type": "loamy",
            "water_source": "canal",
        },
    )
    assert farm_res.status_code == 201
    farm_id = farm_res.json()["farm"]["id"]

    # 4. Add Crop
    crop_res = client.post(
        "/api/farmer/crops",
        headers=headers,
        json={
            "farm_id": farm_id,
            "crop_name": "Paddy (Rice)",
            "sowing_date": "2026-07-01",
            "growth_stage": "vegetative",
            "area_acres": 2.0,
        },
    )
    assert crop_res.status_code == 201

    # 5. Receive Alert (welcome alert created on registration)
    notif_res = client.get("/api/notifications", headers=headers)
    assert notif_res.status_code == 200
    assert len(notif_res.json()["notifications"]) >= 1

    # 6. Upload Leaf -> Get Diagnosis
    leaf_bytes = _make_sample_leaf_bytes()
    diag_res = client.post(
        "/api/ai/disease-detection",
        headers=headers,
        data={"crop_name": "Paddy (Rice)", "farm_id": str(farm_id)},
        files={"image": ("leaf.png", leaf_bytes, "image/png")},
    )
    assert diag_res.status_code == 200
    diag = diag_res.json()["diagnosis"]
    assert diag["disease_name"]
    assert diag["confidence"] > 0


def test_rbac_returns_403_for_unauthorized_roles(client: TestClient):
    login = client.post("/api/auth/login", json={"email": "farmer@kisanalert.in", "password": "Farmer@123"})
    assert login.status_code == 200
    headers = {"Authorization": f"Bearer {login.json()['access_token']}"}

    assert client.get("/api/admin/analytics", headers=headers).status_code == 403
    assert client.get("/api/officer/dashboard", headers=headers).status_code == 403


def test_ai_modules_and_multilingual_voice(client: TestClient):
    login = client.post("/api/auth/login", json={"email": "farmer@kisanalert.in", "password": "Farmer@123"})
    headers = {"Authorization": f"Bearer {login.json()['access_token']}"}

    # Crop recommendation
    rec = client.post(
        "/api/ai/crop-recommendation",
        headers=headers,
        json={"soil_type": "loamy", "season": "Kharif", "land_area_acres": 2.0, "budget_inr": 50000},
    )
    assert rec.status_code == 200
    assert len(rec.json()["recommendations"]) > 0

    # Two pests prediction
    for pest, crop in [("Brown Planthopper", "Paddy (Rice)"), ("Pink Bollworm", "Cotton")]:
        p = client.post(
            "/api/ai/pest-prediction",
            headers=headers,
            json={"crop_name": crop, "pest_name": pest, "temperature_c": 29.0, "humidity_pct": 80.0, "rainfall_mm": 5.0},
        )
        assert p.status_code == 200
        assert p.json()["prediction"]["risk_level"] in ("Low", "Medium", "High")

    # Harvest Scenario Planner
    hv = client.post(
        "/api/harvest/scenarios",
        headers=headers,
        json={
            "crop_name": "Paddy (Rice)",
            "land_area_acres": 3,
            "estimated_yield_quintals": 60,
            "harvest_date": "2026-11-10",
            "current_mandi_price": 2300,
            "expected_selling_price": 2550,
            "harvesting_expense": 15000,
            "transport_expense": 5000,
            "storage_expense": 6000,
        },
    )
    assert hv.status_code == 200
    assert len(hv.json()["scenarios"]) == 3

    # Multilingual Voice RAG (< 5 seconds)
    for lang, q in [("te", "నా వరి పంటకు ఎప్పుడు నీరు పెట్టాలి?"), ("hi", "धान की सिंचाई कब करें?"), ("en", "How to check mandi prices?")]:
        v = client.post("/api/voice/query", headers=headers, json={"query_text": q, "language": lang})
        assert v.status_code == 200
        assert v.json()["response_time_ms"] < 5000


def test_nfr1_1000_farmer_alerts_under_60_seconds(client: TestClient):
    db = SessionLocal()
    try:
        existing_count = db.query(User).filter(User.role == "farmer").count()
        needed = max(0, 1000 - existing_count)
        if needed > 0:
            pw_hash = hash_password("Bench@123")
            bulk_farmers = [
                User(
                    name=f"Bench Farmer {i}",
                    email=f"bench_farmer_{i}_{int(time.time())}@kisanalert.in",
                    password_hash=pw_hash,
                    role="farmer",
                    language="en",
                    is_active=True,
                )
                for i in range(needed)
            ]
            db.bulk_save_objects(bulk_farmers)
            db.commit()
    finally:
        db.close()

    admin_login = client.post("/api/auth/login", json={"email": "admin@kisanalert.in", "password": "Admin@123"})
    assert admin_login.status_code == 200
    admin_headers = {"Authorization": f"Bearer {admin_login.json()['access_token']}"}

    start = time.perf_counter()
    res = client.post(
        "/api/admin/alerts/broadcast",
        headers=admin_headers,
        json={
            "category": "extreme_weather",
            "severity": "critical",
            "title": "NFR-1 Benchmark Alert",
            "message": "Heavy rainfall warning across districts.",
        },
    )
    elapsed = time.perf_counter() - start
    assert res.status_code == 200
    assert res.json()["dispatched_count"] >= 1000
    assert elapsed < 60.0


def test_rate_limiting_returns_429(client: TestClient):
    rate_limiter.reset()
    original_max = rate_limiter.max_requests
    rate_limiter.max_requests = 5
    try:
        codes = [client.get("/api/health").status_code for _ in range(7)]
        assert 429 in codes
    finally:
        rate_limiter.max_requests = original_max
        rate_limiter.reset()
