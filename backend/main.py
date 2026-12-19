from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone
import json
from pathlib import Path
import secrets
from typing import Optional
import uuid

from fastapi import Depends, FastAPI, File, Form, HTTPException, Request, UploadFile, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy import func
from sqlalchemy.orm import Session

from backend.config import CORS_ORIGINS, UPLOAD_DIR
from backend.database import Base, SessionLocal, engine, get_db
from backend.ml.disease_model import get_model_bundle, predict_disease
from backend.models import (
    AuditLog,
    CropRecommendation,
    CropRecord,
    DiseaseDiagnosis,
    ExpertConsultation,
    Farm,
    FarmerProfile,
    Field,
    GovernmentScheme,
    HarvestScenario,
    IrrigationAdvisory,
    MarketPrice,
    Notification,
    OfficerAdvisory,
    PestPrediction,
    User,
    VoiceInteraction,
)
from backend.schemas import (
    AdminRoleUpdateRequest,
    AlertBroadcastRequest,
    ConsultationCreateRequest,
    CropCreateRequest,
    CropRecommendationRequest,
    FarmCreateRequest,
    FieldCreateRequest,
    ForgotPasswordRequest,
    HarvestScenarioRequest,
    IrrigationRequest,
    LoginRequest,
    OfficerAdvisoryRequest,
    OfficerConsultationReplyRequest,
    OnboardingRequest,
    PestPredictionRequest,
    ProfileUpdateRequest,
    RegisterRequest,
    ResetPasswordRequest,
    VoiceQueryRequest,
)
from backend.security import (
    create_access_token,
    get_current_user,
    hash_password,
    log_audit,
    rate_limiter,
    require_role,
    verify_password,
)
from backend.seed import seed_initial_data
from backend.services.agri_rules import (
    compute_irrigation_advisory,
    predict_pest_risk,
    recommend_crops,
)
from backend.services.external_integrations import (
    fetch_open_meteo_weather,
    generate_agri_rag_response,
    get_integration_status,
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_initial_data(db)
    finally:
        db.close()
    get_model_bundle()
    yield


app = FastAPI(
    title="Kisan Alert API",
    version="1.0.0",
    description="AI-Powered Multilingual Smart Farming Platform API",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def rate_limit_middleware(request: Request, call_next):
    if request.url.path.startswith("/api/"):
        client_ip = request.client.host if request.client else "unknown"
        try:
            rate_limiter.check(client_ip)
        except HTTPException as exc:
            from fastapi.responses import JSONResponse

            return JSONResponse(status_code=exc.status_code, content={"detail": exc.detail})
    return await call_next(request)


app.mount("/uploads", StaticFiles(directory=str(UPLOAD_DIR)), name="uploads")


@app.get("/api/health")
def health_check():
    bundle = get_model_bundle()
    return {
        "status": "ok",
        "service": "Kisan Alert API",
        "disease_model_accuracy_pct": round(bundle["test_accuracy"] * 100, 1),
        "integrations": get_integration_status(),
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


# ==================== AUTHENTICATION ====================


@app.post("/api/auth/register", status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, request: Request, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email == payload.email.lower()).first()
    if existing:
        raise HTTPException(status_code=409, detail="An account with this email already exists.")
    if payload.mobile:
        existing_mob = db.query(User).filter(User.mobile == payload.mobile).first()
        if existing_mob:
            raise HTTPException(status_code=409, detail="An account with this mobile number already exists.")

    # Public self-registration is restricted to farmer or officer; admin requires seeded/admin promotion
    assigned_role = payload.role if payload.role in ("farmer", "officer") else "farmer"

    user = User(
        name=payload.name.strip(),
        email=payload.email.lower().strip(),
        mobile=payload.mobile.strip() if payload.mobile else None,
        password_hash=hash_password(payload.password),
        role=assigned_role,
        language=payload.language,
        onboarding_completed=(assigned_role != "farmer"),
    )
    db.add(user)
    db.flush()

    if assigned_role == "farmer":
        profile = FarmerProfile(
            user_id=user.id,
            preferred_language=payload.language,
            alert_preferences_json={
                "weather": True,
                "pest_risk": True,
                "disease": True,
                "irrigation": True,
                "market_changes": True,
            },
        )
        db.add(profile)
        db.flush()
        db.add(
            Notification(
                user_id=user.id,
                category="sowing",
                severity="info",
                title="Welcome to Kisan Alert",
                message="Complete your farm profile to receive personalised crop, weather, and mandi alerts.",
                title_te="కిసాన్ అలర్ట్‌కు స్వాగతం",
                message_te="వ్యక్తిగత పంట, వాతావరణ మరియు మార్కెట్ అలర్ట్‌ల కోసం మీ పొలం ప్రొఫైల్‌ను పూర్తి చేయండి.",
                title_hi="किसान अलर्ट में आपका स्वागत है",
                message_hi="व्यक्तिगत फसल, मौसम और मंडी अलर्ट पाने के लिए अपनी खेत प्रोफ़ाइल पूरी करें।",
                channel="in_app",
            )
        )

    db.commit()
    db.refresh(user)
    token = create_access_token(user.id, user.role, user.email)
    log_audit(
        db,
        action="USER_REGISTER",
        resource="/api/auth/register",
        user_id=user.id,
        user_role=user.role,
        status_code=201,
        ip_address=request.client.host if request.client else None,
    )
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": _serialize_user(user),
    }


@app.post("/api/auth/login")
def login(payload: LoginRequest, request: Request, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email.lower().strip()).first()
    if not user or not verify_password(payload.password, user.password_hash):
        log_audit(
            db,
            action="LOGIN_FAILED",
            resource="/api/auth/login",
            status_code=401,
            details={"email": payload.email.lower()},
            ip_address=request.client.host if request.client else None,
        )
        raise HTTPException(status_code=401, detail="Invalid email or password.")
    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account is deactivated. Contact administrator.")

    token = create_access_token(user.id, user.role, user.email)
    log_audit(
        db,
        action="USER_LOGIN",
        resource="/api/auth/login",
        user_id=user.id,
        user_role=user.role,
        status_code=200,
        ip_address=request.client.host if request.client else None,
    )
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": _serialize_user(user),
    }


@app.post("/api/auth/logout")
def logout(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    log_audit(db, action="USER_LOGOUT", resource="/api/auth/logout", user_id=current_user.id, user_role=current_user.role)
    return {"message": "Logged out successfully"}


@app.post("/api/auth/forgot-password")
def forgot_password(payload: ForgotPasswordRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email.lower().strip()).first()
    if not user:
        return {"message": "If an account exists for that email, a password reset token has been generated."}
    token = secrets.token_urlsafe(24)
    user.reset_token = token
    user.reset_token_expires = datetime.now(timezone.utc) + timedelta(minutes=30)
    db.commit()
    return {
        "message": "Password reset token generated (valid for 30 minutes).",
        "demo_reset_token": token,
    }


@app.post("/api/auth/reset-password")
def reset_password(payload: ResetPasswordRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.reset_token == payload.token).first()
    if not user or not user.reset_token_expires or user.reset_token_expires < datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="Invalid or expired reset token.")
    user.password_hash = hash_password(payload.new_password)
    user.reset_token = None
    user.reset_token_expires = None
    db.commit()
    return {"message": "Password reset successful. You may now log in."}


@app.get("/api/auth/me")
def get_me(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    profile = db.query(FarmerProfile).filter(FarmerProfile.user_id == current_user.id).first()
    return {
        "user": _serialize_user(current_user),
        "farmer_profile": _serialize_profile(profile) if profile else None,
    }


# ==================== FARMER ONBOARDING, PROFILE & FARMS ====================


@app.post("/api/farmer/onboarding")
def complete_onboarding(
    payload: OnboardingRequest,
    current_user: User = Depends(require_role("farmer", "admin")),
    db: Session = Depends(get_db),
):
    current_user.name = payload.name.strip()
    if payload.mobile:
        current_user.mobile = payload.mobile.strip()
    current_user.language = payload.preferred_language
    current_user.onboarding_completed = True

    profile = db.query(FarmerProfile).filter(FarmerProfile.user_id == current_user.id).first()
    if not profile:
        profile = FarmerProfile(user_id=current_user.id)
        db.add(profile)

    profile.state = payload.state
    profile.district = payload.district
    profile.village = payload.village
    profile.latitude = payload.latitude or 17.385
    profile.longitude = payload.longitude or 78.4867
    profile.preferred_language = payload.preferred_language
    profile.total_land_acres = payload.land_area
    profile.soil_type = payload.soil_type
    profile.soil_ph = payload.soil_ph
    profile.water_availability = payload.water_availability
    db.flush()

    farm = Farm(
        farmer_id=profile.id,
        name=f"{payload.district} Primary Farm",
        state=payload.state,
        district=payload.district,
        village=payload.village,
        latitude=profile.latitude,
        longitude=profile.longitude,
        total_area_acres=payload.land_area,
        soil_type=payload.soil_type,
        soil_ph=payload.soil_ph,
        water_source=payload.water_availability,
    )
    db.add(farm)
    db.flush()

    sowing = payload.sowing_date or datetime.now(timezone.utc).strftime("%Y-%m-%d")
    for crop in payload.current_crops:
        if crop.strip():
            db.add(
                CropRecord(
                    farm_id=farm.id,
                    crop_name=crop.strip(),
                    sowing_date=sowing,
                    growth_stage="vegetative",
                    area_acres=round(payload.land_area / max(1, len(payload.current_crops)), 2),
                    health_status="healthy",
                )
            )

    db.commit()
    return {"message": "Onboarding completed", "user": _serialize_user(current_user), "farm_id": farm.id}


@app.put("/api/farmer/profile")
def update_profile(
    payload: ProfileUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if payload.name:
        current_user.name = payload.name.strip()
    if payload.mobile is not None:
        current_user.mobile = payload.mobile
    if payload.language:
        current_user.language = payload.language

    profile = db.query(FarmerProfile).filter(FarmerProfile.user_id == current_user.id).first()
    if profile:
        for field in (
            "state",
            "district",
            "village",
            "latitude",
            "longitude",
            "total_land_acres",
            "water_availability",
            "soil_type",
            "soil_ph",
            "sms_opt_in",
            "alert_preferences_json",
        ):
            val = getattr(payload, field)
            if val is not None:
                setattr(profile, field, val)
        if payload.language:
            profile.preferred_language = payload.language

    db.commit()
    return {"user": _serialize_user(current_user), "farmer_profile": _serialize_profile(profile) if profile else None}


@app.get("/api/farmer/dashboard")
async def farmer_dashboard(
    current_user: User = Depends(require_role("farmer", "admin")),
    db: Session = Depends(get_db),
):
    profile = db.query(FarmerProfile).filter(FarmerProfile.user_id == current_user.id).first()
    farms = db.query(Farm).filter(Farm.farmer_id == profile.id).all() if profile else []
    farm_ids = [f.id for f in farms]
    crops = db.query(CropRecord).filter(CropRecord.farm_id.in_(farm_ids)).all() if farm_ids else []
    unread_notifs = (
        db.query(Notification)
        .filter(Notification.user_id == current_user.id, Notification.is_read == False)
        .order_by(Notification.created_at.desc())
        .limit(5)
        .all()
    )
    recent_diagnoses = (
        db.query(DiseaseDiagnosis)
        .filter(DiseaseDiagnosis.user_id == current_user.id)
        .order_by(DiseaseDiagnosis.created_at.desc())
        .limit(3)
        .all()
    )
    recent_pests = (
        db.query(PestPrediction)
        .filter(PestPrediction.user_id == current_user.id)
        .order_by(PestPrediction.created_at.desc())
        .limit(3)
        .all()
    )
    market_snapshot = db.query(MarketPrice).order_by(MarketPrice.updated_at.desc()).limit(4).all()

    lat = profile.latitude if profile and profile.latitude else 16.8742
    lon = profile.longitude if profile and profile.longitude else 79.5665
    district = profile.district if profile else "Nalgonda"
    weather = await fetch_open_meteo_weather(lat, lon, district)

    tasks = []
    if crops:
        tasks.append(f"Inspect {crops[0].crop_name} ({crops[0].growth_stage} stage) for leaf spots and moisture.")
    if weather.get("warnings"):
        tasks.append(weather["warnings"][0])
    else:
        tasks.append("Review 7-day irrigation schedule and check mandi prices.")

    return {
        "farmer_name": current_user.name,
        "location": f"{profile.village + ', ' if profile and profile.village else ''}{profile.district if profile else 'Nalgonda'}, {profile.state if profile else 'Telangana'}",
        "weather": weather,
        "farms_count": len(farms),
        "crops": [_serialize_crop(c) for c in crops],
        "unread_notifications_count": db.query(Notification).filter(Notification.user_id == current_user.id, Notification.is_read == False).count(),
        "notifications": [_serialize_notification(n) for n in unread_notifs],
        "recent_diagnoses": [_serialize_diagnosis(d) for d in recent_diagnoses],
        "recent_pests": [_serialize_pest(p) for p in recent_pests],
        "market_snapshot": [_serialize_market(m) for m in market_snapshot],
        "todays_tasks": tasks,
    }


@app.get("/api/farmer/farms")
def list_farms(current_user: User = Depends(require_role("farmer", "admin")), db: Session = Depends(get_db)):
    profile = db.query(FarmerProfile).filter(FarmerProfile.user_id == current_user.id).first()
    if not profile:
        return {"farms": []}
    farms = db.query(Farm).filter(Farm.farmer_id == profile.id).all()
    out = []
    for f in farms:
        out.append(
            {
                "id": f.id,
                "name": f.name,
                "state": f.state,
                "district": f.district,
                "village": f.village,
                "latitude": f.latitude,
                "longitude": f.longitude,
                "total_area_acres": f.total_area_acres,
                "soil_type": f.soil_type,
                "soil_ph": f.soil_ph,
                "water_source": f.water_source,
                "fields": [
                    {
                        "id": fld.id,
                        "name": fld.name,
                        "area_acres": fld.area_acres,
                        "soil_type": fld.soil_type,
                        "irrigation_type": fld.irrigation_type,
                        "sensor_moisture_pct": fld.sensor_moisture_pct,
                    }
                    for fld in f.fields
                ],
                "crops": [_serialize_crop(c) for c in f.crops],
            }
        )
    return {"farms": out}


@app.post("/api/farmer/farms", status_code=status.HTTP_201_CREATED)
def create_farm(
    payload: FarmCreateRequest,
    current_user: User = Depends(require_role("farmer", "admin")),
    db: Session = Depends(get_db),
):
    profile = db.query(FarmerProfile).filter(FarmerProfile.user_id == current_user.id).first()
    if not profile:
        profile = FarmerProfile(user_id=current_user.id, state=payload.state, district=payload.district)
        db.add(profile)
        db.flush()

    farm = Farm(
        farmer_id=profile.id,
        name=payload.name,
        state=payload.state,
        district=payload.district,
        village=payload.village,
        latitude=payload.latitude or profile.latitude,
        longitude=payload.longitude or profile.longitude,
        total_area_acres=payload.total_area_acres,
        soil_type=payload.soil_type,
        soil_ph=payload.soil_ph,
        water_source=payload.water_source,
    )
    db.add(farm)
    db.commit()
    db.refresh(farm)
    return {"farm": {"id": farm.id, "name": farm.name, "district": farm.district, "state": farm.state, "total_area_acres": farm.total_area_acres}}


@app.post("/api/farmer/farms/{farm_id}/fields", status_code=status.HTTP_201_CREATED)
def create_field(
    farm_id: int,
    payload: FieldCreateRequest,
    current_user: User = Depends(require_role("farmer", "admin")),
    db: Session = Depends(get_db),
):
    farm = db.query(Farm).filter(Farm.id == farm_id).first()
    if not farm:
        raise HTTPException(status_code=404, detail="Farm not found")
    field = Field(
        farm_id=farm.id,
        name=payload.name,
        area_acres=payload.area_acres,
        soil_type=payload.soil_type,
        soil_ph=payload.soil_ph,
        irrigation_type=payload.irrigation_type,
        sensor_moisture_pct=payload.sensor_moisture_pct,
    )
    db.add(field)
    db.commit()
    db.refresh(field)
    return {"field": {"id": field.id, "name": field.name, "area_acres": field.area_acres}}


@app.post("/api/farmer/crops", status_code=status.HTTP_201_CREATED)
def add_crop(
    payload: CropCreateRequest,
    current_user: User = Depends(require_role("farmer", "admin")),
    db: Session = Depends(get_db),
):
    farm = db.query(Farm).filter(Farm.id == payload.farm_id).first()
    if not farm:
        raise HTTPException(status_code=404, detail="Farm not found")
    crop = CropRecord(
        farm_id=payload.farm_id,
        field_id=payload.field_id,
        crop_name=payload.crop_name,
        variety=payload.variety,
        sowing_date=payload.sowing_date,
        expected_harvest_date=payload.expected_harvest_date,
        growth_stage=payload.growth_stage,
        area_acres=payload.area_acres,
        notes=payload.notes,
    )
    db.add(crop)
    db.commit()
    db.refresh(crop)
    return {"crop": _serialize_crop(crop)}


@app.get("/api/farmer/history")
def farmer_history(
    current_user: User = Depends(require_role("farmer", "admin")),
    db: Session = Depends(get_db),
):
    diagnoses = db.query(DiseaseDiagnosis).filter(DiseaseDiagnosis.user_id == current_user.id).order_by(DiseaseDiagnosis.created_at.desc()).limit(20).all()
    pests = db.query(PestPrediction).filter(PestPrediction.user_id == current_user.id).order_by(PestPrediction.created_at.desc()).limit(20).all()
    irrigations = db.query(IrrigationAdvisory).filter(IrrigationAdvisory.user_id == current_user.id).order_by(IrrigationAdvisory.created_at.desc()).limit(20).all()
    recommendations = db.query(CropRecommendation).filter(CropRecommendation.user_id == current_user.id).order_by(CropRecommendation.created_at.desc()).limit(10).all()
    return {
        "diagnoses": [_serialize_diagnosis(d) for d in diagnoses],
        "pests": [_serialize_pest(p) for p in pests],
        "irrigations": [
            {
                "id": i.id,
                "crop_name": i.crop_name,
                "water_needed_mm": i.water_needed_mm,
                "timing_advice": i.timing_advice,
                "created_at": i.created_at.isoformat(),
            }
            for i in irrigations
        ],
        "recommendations": [
            {
                "id": r.id,
                "inputs": r.inputs_json,
                "recommendations": r.recommendations_json,
                "created_at": r.created_at.isoformat(),
            }
            for r in recommendations
        ],
    }


# ==================== AI AGRICULTURAL MODULES ====================


@app.post("/api/ai/crop-recommendation")
def crop_recommendation(
    payload: CropRecommendationRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    recs = recommend_crops(
        soil_type=payload.soil_type,
        soil_ph=payload.soil_ph,
        season=payload.season,
        rainfall_mm=payload.rainfall_mm,
        temperature_c=payload.temperature_c,
        water_availability=payload.water_availability,
        land_area_acres=payload.land_area_acres,
        budget_inr=payload.budget_inr,
        preferred_crops=payload.preferred_crops,
    )
    record = CropRecommendation(
        user_id=current_user.id,
        farm_id=payload.farm_id,
        inputs_json=payload.model_dump(),
        recommendations_json=recs,
    )
    db.add(record)
    db.commit()
    return {
        "recommendations": recs,
        "disclaimer": "Estimates are based on ICAR/State Agricultural University agro-climatic rules and do not guarantee crop yield or profit.",
        "generated_at": datetime.now(timezone.utc).isoformat(),
    }


@app.post("/api/ai/disease-detection")
async def disease_detection(
    request: Request,
    crop_name: str = Form(...),
    farm_id: Optional[int] = Form(default=None),
    image: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    image_bytes = await image.read()
    try:
        result = predict_disease(image_bytes, crop_name)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    ext = Path(image.filename or "leaf.jpg").suffix.lower()
    if ext not in (".jpg", ".jpeg", ".png", ".webp"):
        ext = ".jpg"
    filename = f"leaf_{current_user.id}_{uuid.uuid4().hex[:10]}{ext}"
    save_path = UPLOAD_DIR / filename
    save_path.write_bytes(image_bytes)

    diagnosis = DiseaseDiagnosis(
        user_id=current_user.id,
        farm_id=farm_id,
        crop_name=crop_name,
        image_path=f"/uploads/{filename}",
        disease_name=result["disease_name"],
        confidence=result["confidence"],
        severity=result["severity"],
        status=result["status"],
        symptoms_json=result["symptoms"],
        causes_json=result["causes"],
        management_json=result["management"],
        prevention_json=result["prevention"],
        references_json=result["references"],
    )
    db.add(diagnosis)

    if result["status"] == "diagnosed" and result["severity"] in ("Moderate", "High"):
        db.add(
            Notification(
                user_id=current_user.id,
                category="disease",
                severity="warning" if result["severity"] == "Moderate" else "critical",
                title=f"Disease Detected: {result['disease_name']}",
                message=f"{crop_name} scan detected {result['disease_name']} ({result['confidence']}% confidence). Review management steps.",
                channel="in_app",
            )
        )

    db.commit()
    db.refresh(diagnosis)
    log_audit(
        db,
        action="DISEASE_SCAN",
        resource="/api/ai/disease-detection",
        user_id=current_user.id,
        user_role=current_user.role,
        resource_id=str(diagnosis.id),
        ip_address=request.client.host if request.client else None,
    )
    return {"diagnosis": _serialize_diagnosis(diagnosis), "model_accuracy_pct": result["model_accuracy_pct"]}


@app.post("/api/ai/pest-prediction")
async def pest_prediction(
    payload: PestPredictionRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    profile = db.query(FarmerProfile).filter(FarmerProfile.user_id == current_user.id).first()
    temp = payload.temperature_c
    hum = payload.humidity_pct
    rain = payload.rainfall_mm

    if temp is None or hum is None or rain is None:
        lat = profile.latitude if profile and profile.latitude else 16.8742
        lon = profile.longitude if profile and profile.longitude else 79.5665
        weather = await fetch_open_meteo_weather(lat, lon, profile.district if profile else "Nalgonda")
        temp = temp if temp is not None else weather["temperature_c"]
        hum = hum if hum is not None else weather["humidity_pct"]
        rain = rain if rain is not None else weather["rainfall_mm"]

    result = predict_pest_risk(
        crop_name=payload.crop_name,
        pest_name=payload.pest_name,
        temperature_c=temp,
        humidity_pct=hum,
        rainfall_mm=rain,
        days_since_sowing=payload.days_since_sowing,
    )
    record = PestPrediction(
        user_id=current_user.id,
        farm_id=payload.farm_id,
        crop_name=result["crop_name"],
        pest_name=result["pest_name"],
        risk_level=result["risk_level"],
        degree_days=result["degree_days"],
        temperature_c=result["temperature_c"],
        weather_summary=result["weather_summary"],
        explanation=result["explanation"],
        monitoring_actions_json=result["monitoring_actions"],
        predicted_for_date=result["predicted_for_date"],
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return {"prediction": _serialize_pest(record)}


@app.post("/api/ai/irrigation")
async def irrigation_advisory(
    payload: IrrigationRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    weather = await fetch_open_meteo_weather(payload.latitude, payload.longitude)
    result = compute_irrigation_advisory(
        crop_name=payload.crop_name,
        growth_stage=payload.growth_stage,
        soil_type=payload.soil_type,
        forecast_days=weather["forecast"],
        water_availability=payload.water_availability,
        sensor_moisture_pct=payload.sensor_moisture_pct,
    )
    record = IrrigationAdvisory(
        user_id=current_user.id,
        farm_id=payload.farm_id,
        crop_name=result["crop_name"],
        growth_stage=result["growth_stage"],
        soil_type=result["soil_type"],
        water_needed_mm=result["water_needed_mm"],
        timing_advice=result["timing_advice"],
        rainfall_forecast_mm=result["rainfall_forecast_mm"],
        seven_day_outlook_json=result["seven_day_outlook"],
        next_reminder_at=result["next_reminder_at"],
        explanation=result["explanation"],
        sensor_used=result["sensor_used"],
    )
    db.add(record)
    db.commit()
    return {"advisory": result, "weather_source": weather["source"]}


# ==================== WEATHER, ALERTS, MARKET, HARVEST ====================


@app.get("/api/weather")
async def get_weather(
    latitude: float = 16.8742,
    longitude: float = 79.5665,
    district: str = "Nalgonda",
    current_user: User = Depends(get_current_user),
):
    weather = await fetch_open_meteo_weather(latitude, longitude, district)
    return weather


@app.get("/api/notifications")
def list_notifications(
    category: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    cutoff = datetime.now(timezone.utc) - timedelta(days=30)
    query = db.query(Notification).filter(
        Notification.user_id == current_user.id,
        Notification.created_at >= cutoff,
    )
    if category and category != "all":
        query = query.filter(Notification.category == category)
    items = query.order_by(Notification.created_at.desc()).limit(100).all()
    return {
        "notifications": [_serialize_notification(n) for n in items],
        "unread_count": sum(1 for n in items if not n.is_read),
    }


@app.patch("/api/notifications/{notif_id}/read")
def mark_notification_read(
    notif_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    notif = db.query(Notification).filter(Notification.id == notif_id, Notification.user_id == current_user.id).first()
    if not notif:
        raise HTTPException(status_code=404, detail="Notification not found")
    notif.is_read = True
    db.commit()
    return {"message": "Marked as read"}


@app.post("/api/notifications/mark-all-read")
def mark_all_read(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    db.query(Notification).filter(Notification.user_id == current_user.id, Notification.is_read == False).update({"is_read": True})
    db.commit()
    return {"message": "All notifications marked as read"}


@app.get("/api/market/prices")
def get_market_prices(
    commodity: Optional[str] = None,
    state: Optional[str] = None,
    search: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(MarketPrice)
    if commodity and commodity != "All":
        query = query.filter(MarketPrice.commodity.ilike(f"%{commodity}%"))
    if state and state != "All":
        query = query.filter(MarketPrice.state.ilike(f"%{state}%"))
    if search:
        query = query.filter(
            (MarketPrice.market_name.ilike(f"%{search}%"))
            | (MarketPrice.district.ilike(f"%{search}%"))
            | (MarketPrice.commodity.ilike(f"%{search}%"))
        )
    rows = query.order_by(MarketPrice.modal_price.desc()).all()
    return {
        "prices": [_serialize_market(r) for r in rows],
        "data_notice": "Market prices shown are verified Agmarknet historical/reference records unless DATA_GOV_API_KEY is configured for live sync.",
    }


@app.post("/api/harvest/scenarios")
def calculate_harvest_scenarios(
    payload: HarvestScenarioRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    qty = payload.estimated_yield_quintals
    base_expenses = payload.harvesting_expense + payload.transport_expense + payload.other_expenses
    total_expenses_a = base_expenses
    gross_a = round(qty * payload.current_mandi_price, 2)
    net_a = round(gross_a - total_expenses_a, 2)

    total_expenses_b = base_expenses + payload.storage_expense
    gross_b = round(qty * payload.expected_selling_price, 2)
    net_b = round(gross_b - total_expenses_b, 2)

    alt_price = payload.alternate_market_price or round(payload.current_mandi_price * 1.07, 2)
    alt_transport = round(payload.transport_expense * 1.35, 2)
    total_expenses_c = payload.harvesting_expense + alt_transport + payload.other_expenses
    gross_c = round(qty * alt_price, 2)
    net_c = round(gross_c - total_expenses_c, 2)

    scenarios = [
        {
            "key": "A",
            "name": "Sell Immediately (Local Mandi)",
            "price_per_qtl": payload.current_mandi_price,
            "gross_revenue": gross_a,
            "total_expenses": total_expenses_a,
            "net_profit": net_a,
            "break_even_price": round(total_expenses_a / qty, 2),
        },
        {
            "key": "B",
            "name": "Store & Sell Later",
            "price_per_qtl": payload.expected_selling_price,
            "gross_revenue": gross_b,
            "total_expenses": total_expenses_b,
            "net_profit": net_b,
            "break_even_price": round(total_expenses_b / qty, 2),
        },
        {
            "key": "C",
            "name": f"Alternate Market ({payload.alternate_market_name})",
            "price_per_qtl": alt_price,
            "gross_revenue": gross_c,
            "total_expenses": total_expenses_c,
            "net_profit": net_c,
            "break_even_price": round(total_expenses_c / qty, 2),
        },
    ]
    best = max(scenarios, key=lambda s: s["net_profit"])

    record = HarvestScenario(
        user_id=current_user.id,
        crop_name=payload.crop_name,
        land_area_acres=payload.land_area_acres,
        estimated_yield_quintals=qty,
        harvest_date=payload.harvest_date,
        current_mandi_price=payload.current_mandi_price,
        expected_selling_price=payload.expected_selling_price,
        expenses_json={
            "harvesting": payload.harvesting_expense,
            "transport": payload.transport_expense,
            "storage": payload.storage_expense,
            "other": payload.other_expenses,
        },
        scenarios_json=scenarios,
        best_scenario=best["name"],
    )
    db.add(record)
    db.commit()

    return {
        "total_production_quintals": qty,
        "scenarios": scenarios,
        "best_scenario": best["name"],
        "disclaimer": "All profit, revenue, and break-even figures are calculated estimates based strictly on your entered assumptions.",
    }


# ==================== EXPERT ADVISORS, SCHEMES & VOICE ====================


@app.get("/api/consultations")
def list_consultations(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    query = db.query(ExpertConsultation)
    if current_user.role == "farmer":
        query = query.filter(ExpertConsultation.farmer_id == current_user.id)
    items = query.order_by(ExpertConsultation.created_at.desc()).all()
    return {
        "consultations": [
            {
                "id": c.id,
                "farmer_id": c.farmer_id,
                "crop_name": c.crop_name,
                "category": c.category,
                "question": c.question,
                "ai_response": c.ai_response,
                "ai_sources": c.ai_sources_json,
                "officer_response": c.officer_response,
                "status": c.status,
                "created_at": c.created_at.isoformat(),
            }
            for c in items
        ]
    }


@app.post("/api/consultations", status_code=status.HTTP_201_CREATED)
async def create_consultation(
    payload: ConsultationCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    profile = db.query(FarmerProfile).filter(FarmerProfile.user_id == current_user.id).first()
    context = f"{profile.district}, {profile.state}, Soil: {profile.soil_type}" if profile else "Indian farm"
    rag = await generate_agri_rag_response(payload.question, current_user.language, context)

    item = ExpertConsultation(
        farmer_id=current_user.id,
        crop_name=payload.crop_name,
        category=payload.category,
        question=payload.question,
        ai_response=rag["response_text"],
        ai_sources_json=rag["sources"],
        status="ai_answered",
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return {
        "consultation": {
            "id": item.id,
            "crop_name": item.crop_name,
            "category": item.category,
            "question": item.question,
            "ai_response": item.ai_response,
            "ai_sources": item.ai_sources_json,
            "officer_response": item.officer_response,
            "status": item.status,
            "created_at": item.created_at.isoformat(),
        }
    }


@app.get("/api/schemes")
def list_schemes(
    state: Optional[str] = None,
    category: Optional[str] = None,
    db: Session = Depends(get_db),
):
    query = db.query(GovernmentScheme)
    if state and state != "All":
        query = query.filter((GovernmentScheme.state == "All India") | (GovernmentScheme.state.ilike(f"%{state}%")))
    if category and category != "All":
        query = query.filter(GovernmentScheme.category == category)
    schemes = query.all()
    return {
        "schemes": [
            {
                "id": s.id,
                "name": s.name,
                "name_te": s.name_te,
                "name_hi": s.name_hi,
                "department": s.department,
                "state": s.state,
                "category": s.category,
                "description": s.description,
                "eligibility": s.eligibility,
                "benefits": s.benefits,
                "documents": s.documents_json,
                "application_process": s.application_process,
                "official_url": s.official_url,
                "last_verified_date": s.last_verified_date,
            }
            for s in schemes
        ]
    }


@app.post("/api/voice/query")
async def voice_query(
    payload: VoiceQueryRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    profile = db.query(FarmerProfile).filter(FarmerProfile.user_id == current_user.id).first()
    context = f"{profile.district}, {profile.state}, Soil: {profile.soil_type}" if profile else "Indian farm"
    rag = await generate_agri_rag_response(payload.query_text, payload.language, context)

    record = VoiceInteraction(
        user_id=current_user.id,
        language=payload.language,
        query_text=payload.query_text,
        detected_language=rag["detected_language"],
        response_text=rag["response_text"],
        sources_json=rag["sources"],
        response_time_ms=rag["response_time_ms"],
    )
    db.add(record)
    db.commit()
    return rag


@app.get("/api/voice/history")
def voice_history(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    items = (
        db.query(VoiceInteraction)
        .filter(VoiceInteraction.user_id == current_user.id)
        .order_by(VoiceInteraction.created_at.desc())
        .limit(20)
        .all()
    )
    return {
        "history": [
            {
                "id": i.id,
                "language": i.detected_language,
                "query_text": i.query_text,
                "response_text": i.response_text,
                "sources": i.sources_json,
                "response_time_ms": i.response_time_ms,
                "created_at": i.created_at.isoformat(),
            }
            for i in items
        ]
    }


# ==================== AGRICULTURE OFFICER ROUTES ====================


@app.get("/api/officer/dashboard")
def officer_dashboard(
    current_user: User = Depends(require_role("officer", "admin")),
    db: Session = Depends(get_db),
):
    farmers_count = db.query(User).filter(User.role == "farmer").count()
    crops = db.query(CropRecord).all()
    crop_dist: dict[str, int] = {}
    for c in crops:
        crop_dist[c.crop_name] = crop_dist.get(c.crop_name, 0) + 1

    disease_reports = db.query(DiseaseDiagnosis).order_by(DiseaseDiagnosis.created_at.desc()).limit(25).all()
    pest_reports = db.query(PestPrediction).order_by(PestPrediction.created_at.desc()).limit(25).all()
    pending_consultations = (
        db.query(ExpertConsultation)
        .filter(ExpertConsultation.status != "officer_verified")
        .order_by(ExpertConsultation.created_at.desc())
        .all()
    )
    advisories = db.query(OfficerAdvisory).order_by(OfficerAdvisory.created_at.desc()).limit(20).all()

    return {
        "assigned_farmers_count": farmers_count,
        "crop_distribution": [{"name": k, "count": v} for k, v in crop_dist.items()],
        "disease_reports": [_serialize_diagnosis(d) for d in disease_reports],
        "pest_reports": [_serialize_pest(p) for p in pest_reports],
        "pending_consultations": [
            {
                "id": c.id,
                "crop_name": c.crop_name,
                "category": c.category,
                "question": c.question,
                "ai_response": c.ai_response,
                "status": c.status,
                "created_at": c.created_at.isoformat(),
            }
            for c in pending_consultations
        ],
        "advisories": [
            {
                "id": a.id,
                "title": a.title,
                "crop_name": a.crop_name,
                "district": a.district,
                "state": a.state,
                "severity": a.severity,
                "content": a.content,
                "references": a.references_json,
                "created_at": a.created_at.isoformat(),
            }
            for a in advisories
        ],
    }


@app.get("/api/officer/farmers")
def officer_farmers(
    current_user: User = Depends(require_role("officer", "admin")),
    db: Session = Depends(get_db),
):
    farmers = db.query(User).filter(User.role == "farmer").all()
    out = []
    for f in farmers:
        prof = f.farmer_profile
        out.append(
            {
                "id": f.id,
                "name": f.name,
                "email": f.email,
                "mobile": f.mobile,
                "language": f.language,
                "district": prof.district if prof else "—",
                "state": prof.state if prof else "—",
                "total_land_acres": prof.total_land_acres if prof else 0,
                "farms_count": len(prof.farms) if prof else 0,
            }
        )
    return {"farmers": out}


@app.post("/api/officer/consultations/{consultation_id}/reply")
def officer_reply_consultation(
    consultation_id: int,
    payload: OfficerConsultationReplyRequest,
    current_user: User = Depends(require_role("officer", "admin")),
    db: Session = Depends(get_db),
):
    item = db.query(ExpertConsultation).filter(ExpertConsultation.id == consultation_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Consultation not found")
    item.officer_id = current_user.id
    item.officer_response = payload.officer_response
    item.status = "officer_verified"
    db.commit()
    return {"message": "Verified officer response saved"}


@app.post("/api/officer/advisories", status_code=status.HTTP_201_CREATED)
def publish_advisory(
    payload: OfficerAdvisoryRequest,
    current_user: User = Depends(require_role("officer", "admin")),
    db: Session = Depends(get_db),
):
    advisory = OfficerAdvisory(
        officer_id=current_user.id,
        title=payload.title,
        crop_name=payload.crop_name,
        district=payload.district,
        state=payload.state,
        severity=payload.severity,
        content=payload.content,
        references_json=payload.references,
    )
    db.add(advisory)
    db.commit()
    db.refresh(advisory)
    return {"advisory": {"id": advisory.id, "title": advisory.title}}


# ==================== ADMINISTRATOR ROUTES ====================


@app.get("/api/admin/analytics")
def admin_analytics(
    current_user: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    total_farmers = db.query(User).filter(User.role == "farmer").count()
    active_farmers = db.query(User).filter(User.role == "farmer", User.is_active == True).count()
    total_officers = db.query(User).filter(User.role == "officer").count()
    active_farms = db.query(Farm).count()
    disease_reports = db.query(DiseaseDiagnosis).count()
    pest_warnings = db.query(PestPrediction).filter(PestPrediction.risk_level.in_(["Medium", "High"])).count()
    alerts_generated = db.query(Notification).count()

    crop_rows = db.query(CropRecord.crop_name, func.count(CropRecord.id)).group_by(CropRecord.crop_name).all()
    crop_distribution = [{"name": row[0], "count": row[1]} for row in crop_rows]

    recent_logs = db.query(AuditLog).order_by(AuditLog.created_at.desc()).limit(15).all()

    return {
        "metrics": {
            "total_farmers": total_farmers,
            "active_farmers": active_farmers,
            "total_officers": total_officers,
            "active_farms": active_farms,
            "disease_reports": disease_reports,
            "pest_warnings": pest_warnings,
            "alerts_generated": alerts_generated,
        },
        "crop_distribution": crop_distribution,
        "integrations": get_integration_status(),
        "recent_audit_logs": [_serialize_audit(l) for l in recent_logs],
    }


@app.get("/api/admin/users")
def admin_list_users(
    role: Optional[str] = None,
    current_user: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    query = db.query(User)
    if role:
        query = query.filter(User.role == role)
    users = query.order_by(User.created_at.desc()).all()
    return {"users": [_serialize_user(u) for u in users]}


@app.patch("/api/admin/users/{user_id}/role")
def admin_update_user_role(
    user_id: int,
    payload: AdminRoleUpdateRequest,
    request: Request,
    current_user: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    old_role = user.role
    user.role = payload.role
    if payload.is_active is not None:
        user.is_active = payload.is_active
    db.commit()
    log_audit(
        db,
        action="ROLE_CHANGE",
        resource=f"/api/admin/users/{user_id}/role",
        user_id=current_user.id,
        user_role=current_user.role,
        resource_id=str(user_id),
        details={"old_role": old_role, "new_role": payload.role},
        ip_address=request.client.host if request.client else None,
    )
    return {"user": _serialize_user(user)}


@app.post("/api/admin/alerts/broadcast")
def admin_broadcast_alerts(
    payload: AlertBroadcastRequest,
    request: Request,
    current_user: User = Depends(require_role("admin", "officer")),
    db: Session = Depends(get_db),
):
    if payload.target_user_ids:
        target_ids = payload.target_user_ids
    else:
        target_ids = [row[0] for row in db.query(User.id).filter(User.role == "farmer", User.is_active == True).all()]

    now = datetime.now(timezone.utc)
    objects = [
        Notification(
            user_id=uid,
            category=payload.category,
            severity=payload.severity,
            title=payload.title,
            message=payload.message,
            title_te=payload.title_te,
            message_te=payload.message_te,
            title_hi=payload.title_hi,
            message_hi=payload.message_hi,
            channel=payload.channel,
            delivered_at=now,
            created_at=now,
        )
        for uid in target_ids
    ]
    db.bulk_save_objects(objects)
    db.commit()
    log_audit(
        db,
        action="ALERT_BROADCAST",
        resource="/api/admin/alerts/broadcast",
        user_id=current_user.id,
        user_role=current_user.role,
        details={"count": len(objects), "category": payload.category},
        ip_address=request.client.host if request.client else None,
    )
    return {"dispatched_count": len(objects), "delivered_at": now.isoformat()}


@app.get("/api/admin/audit-logs")
def admin_audit_logs(
    current_user: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    logs = db.query(AuditLog).order_by(AuditLog.created_at.desc()).limit(100).all()
    return {"audit_logs": [_serialize_audit(l) for l in logs]}


# ==================== SERIALIZERS ====================


def _serialize_user(u: User) -> dict:
    return {
        "id": u.id,
        "name": u.name,
        "email": u.email,
        "mobile": u.mobile,
        "role": u.role,
        "language": u.language,
        "is_active": u.is_active,
        "onboarding_completed": u.onboarding_completed,
        "created_at": u.created_at.isoformat() if u.created_at else None,
    }


def _serialize_profile(p: FarmerProfile) -> dict:
    return {
        "id": p.id,
        "state": p.state,
        "district": p.district,
        "village": p.village,
        "latitude": p.latitude,
        "longitude": p.longitude,
        "preferred_language": p.preferred_language,
        "total_land_acres": p.total_land_acres,
        "water_availability": p.water_availability,
        "soil_type": p.soil_type,
        "soil_ph": p.soil_ph,
        "sms_opt_in": p.sms_opt_in,
        "alert_preferences_json": p.alert_preferences_json,
    }


def _serialize_crop(c: CropRecord) -> dict:
    return {
        "id": c.id,
        "farm_id": c.farm_id,
        "crop_name": c.crop_name,
        "variety": c.variety,
        "sowing_date": c.sowing_date,
        "expected_harvest_date": c.expected_harvest_date,
        "growth_stage": c.growth_stage,
        "area_acres": c.area_acres,
        "health_status": c.health_status,
        "notes": c.notes,
    }


def _serialize_diagnosis(d: DiseaseDiagnosis) -> dict:
    return {
        "id": d.id,
        "crop_name": d.crop_name,
        "image_path": d.image_path,
        "disease_name": d.disease_name,
        "confidence": d.confidence,
        "severity": d.severity,
        "status": d.status,
        "symptoms": d.symptoms_json,
        "causes": d.causes_json,
        "management": d.management_json,
        "prevention": d.prevention_json,
        "references": d.references_json,
        "created_at": d.created_at.isoformat(),
    }


def _serialize_pest(p: PestPrediction) -> dict:
    return {
        "id": p.id,
        "crop_name": p.crop_name,
        "pest_name": p.pest_name,
        "risk_level": p.risk_level,
        "degree_days": p.degree_days,
        "temperature_c": p.temperature_c,
        "weather_summary": p.weather_summary,
        "explanation": p.explanation,
        "monitoring_actions": p.monitoring_actions_json,
        "predicted_for_date": p.predicted_for_date,
        "created_at": p.created_at.isoformat(),
    }


def _serialize_notification(n: Notification) -> dict:
    return {
        "id": n.id,
        "category": n.category,
        "severity": n.severity,
        "title": n.title,
        "message": n.message,
        "title_te": n.title_te,
        "message_te": n.message_te,
        "title_hi": n.title_hi,
        "message_hi": n.message_hi,
        "channel": n.channel,
        "is_read": n.is_read,
        "created_at": n.created_at.isoformat(),
    }


def _serialize_market(m: MarketPrice) -> dict:
    return {
        "id": m.id,
        "commodity": m.commodity,
        "state": m.state,
        "district": m.district,
        "market_name": m.market_name,
        "min_price": m.min_price,
        "max_price": m.max_price,
        "modal_price": m.modal_price,
        "unit": m.unit,
        "source": m.source,
        "data_type": m.data_type,
        "price_date": m.price_date,
        "updated_at": m.updated_at.isoformat(),
    }


def _serialize_audit(a: AuditLog) -> dict:
    return {
        "id": a.id,
        "user_id": a.user_id,
        "user_role": a.user_role,
        "action": a.action,
        "resource": a.resource,
        "resource_id": a.resource_id,
        "status_code": a.status_code,
        "details": a.details_json,
        "ip_address": a.ip_address,
        "created_at": a.created_at.isoformat(),
    }
