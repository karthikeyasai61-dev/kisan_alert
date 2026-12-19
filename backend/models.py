from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    JSON,
    String,
    Text,
)
from sqlalchemy.orm import relationship

from backend.database import Base


def utcnow():
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(120), nullable=False)
    email = Column(String(180), unique=True, index=True, nullable=False)
    mobile = Column(String(20), unique=True, index=True, nullable=True)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(20), nullable=False, default="farmer", index=True)  # farmer | officer | admin
    language = Column(String(10), nullable=False, default="en")  # en | te | hi
    is_active = Column(Boolean, default=True, nullable=False)
    onboarding_completed = Column(Boolean, default=False, nullable=False)
    reset_token = Column(String(120), nullable=True)
    reset_token_expires = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    farmer_profile = relationship("FarmerProfile", back_populates="user", uselist=False, cascade="all, delete-orphan")
    notifications = relationship("Notification", back_populates="user", cascade="all, delete-orphan")


class FarmerProfile(Base):
    __tablename__ = "farmer_profiles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    state = Column(String(80), nullable=False, default="Telangana")
    district = Column(String(80), nullable=False, default="Nalgonda")
    village = Column(String(120), nullable=True)
    latitude = Column(Float, nullable=True, default=17.05)
    longitude = Column(Float, nullable=True, default=79.27)
    preferred_language = Column(String(10), nullable=False, default="en")
    total_land_acres = Column(Float, nullable=False, default=2.5)
    water_availability = Column(String(40), nullable=False, default="moderate")  # abundant | moderate | limited | rainfed
    soil_type = Column(String(40), nullable=False, default="loamy")
    soil_ph = Column(Float, nullable=True)
    fcm_token = Column(String(255), nullable=True)
    sms_opt_in = Column(Boolean, default=True, nullable=False)
    alert_preferences_json = Column(JSON, default=dict, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    user = relationship("User", back_populates="farmer_profile")
    farms = relationship("Farm", back_populates="farmer", cascade="all, delete-orphan")


class Farm(Base):
    __tablename__ = "farms"

    id = Column(Integer, primary_key=True, index=True)
    farmer_id = Column(Integer, ForeignKey("farmer_profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(120), nullable=False)
    state = Column(String(80), nullable=False)
    district = Column(String(80), nullable=False)
    village = Column(String(120), nullable=True)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    total_area_acres = Column(Float, nullable=False)
    soil_type = Column(String(40), nullable=False)
    soil_ph = Column(Float, nullable=True)
    water_source = Column(String(60), nullable=False, default="borewell")
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    farmer = relationship("FarmerProfile", back_populates="farms")
    fields = relationship("Field", back_populates="farm", cascade="all, delete-orphan")
    crops = relationship("CropRecord", back_populates="farm", cascade="all, delete-orphan")


class Field(Base):
    __tablename__ = "fields"

    id = Column(Integer, primary_key=True, index=True)
    farm_id = Column(Integer, ForeignKey("farms.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(100), nullable=False)
    area_acres = Column(Float, nullable=False)
    soil_type = Column(String(40), nullable=False)
    soil_ph = Column(Float, nullable=True)
    irrigation_type = Column(String(40), nullable=False, default="drip")
    sensor_moisture_pct = Column(Float, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    farm = relationship("Farm", back_populates="fields")


class CropRecord(Base):
    __tablename__ = "crop_records"

    id = Column(Integer, primary_key=True, index=True)
    farm_id = Column(Integer, ForeignKey("farms.id", ondelete="CASCADE"), nullable=False, index=True)
    field_id = Column(Integer, ForeignKey("fields.id", ondelete="SET NULL"), nullable=True)
    crop_name = Column(String(80), nullable=False, index=True)
    variety = Column(String(80), nullable=True)
    sowing_date = Column(String(20), nullable=False)
    expected_harvest_date = Column(String(20), nullable=True)
    growth_stage = Column(String(40), nullable=False, default="vegetative")
    area_acres = Column(Float, nullable=False, default=1.0)
    health_status = Column(String(30), nullable=False, default="healthy")
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    farm = relationship("Farm", back_populates="crops")


class SoilRecord(Base):
    __tablename__ = "soil_records"

    id = Column(Integer, primary_key=True, index=True)
    farm_id = Column(Integer, ForeignKey("farms.id", ondelete="CASCADE"), nullable=False, index=True)
    ph = Column(Float, nullable=False)
    nitrogen_kg_ha = Column(Float, nullable=True)
    phosphorus_kg_ha = Column(Float, nullable=True)
    potassium_kg_ha = Column(Float, nullable=True)
    organic_carbon_pct = Column(Float, nullable=True)
    recorded_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class CropRecommendation(Base):
    __tablename__ = "crop_recommendations"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    farm_id = Column(Integer, ForeignKey("farms.id", ondelete="SET NULL"), nullable=True)
    inputs_json = Column(JSON, nullable=False)
    recommendations_json = Column(JSON, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class DiseaseDiagnosis(Base):
    __tablename__ = "disease_diagnoses"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    farm_id = Column(Integer, ForeignKey("farms.id", ondelete="SET NULL"), nullable=True)
    crop_name = Column(String(80), nullable=False)
    image_path = Column(String(255), nullable=False)
    disease_name = Column(String(120), nullable=False)
    confidence = Column(Float, nullable=False)
    severity = Column(String(30), nullable=False)
    status = Column(String(30), nullable=False, default="diagnosed")
    symptoms_json = Column(JSON, default=list, nullable=False)
    causes_json = Column(JSON, default=list, nullable=False)
    management_json = Column(JSON, default=list, nullable=False)
    prevention_json = Column(JSON, default=list, nullable=False)
    references_json = Column(JSON, default=list, nullable=False)
    officer_notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class PestPrediction(Base):
    __tablename__ = "pest_predictions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    farm_id = Column(Integer, ForeignKey("farms.id", ondelete="SET NULL"), nullable=True)
    crop_name = Column(String(80), nullable=False)
    pest_name = Column(String(120), nullable=False)
    risk_level = Column(String(20), nullable=False)  # Low | Medium | High
    degree_days = Column(Float, nullable=False)
    temperature_c = Column(Float, nullable=False)
    weather_summary = Column(String(255), nullable=False)
    explanation = Column(Text, nullable=False)
    monitoring_actions_json = Column(JSON, default=list, nullable=False)
    predicted_for_date = Column(String(20), nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class IrrigationAdvisory(Base):
    __tablename__ = "irrigation_advisories"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    farm_id = Column(Integer, ForeignKey("farms.id", ondelete="SET NULL"), nullable=True)
    crop_name = Column(String(80), nullable=False)
    growth_stage = Column(String(40), nullable=False)
    soil_type = Column(String(40), nullable=False)
    water_needed_mm = Column(Float, nullable=False)
    timing_advice = Column(String(255), nullable=False)
    rainfall_forecast_mm = Column(Float, nullable=False)
    seven_day_outlook_json = Column(JSON, default=list, nullable=False)
    next_reminder_at = Column(String(40), nullable=False)
    explanation = Column(Text, nullable=False)
    sensor_used = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class WeatherRecord(Base):
    __tablename__ = "weather_records"

    id = Column(Integer, primary_key=True, index=True)
    district = Column(String(80), nullable=False, index=True)
    state = Column(String(80), nullable=False)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    temperature_c = Column(Float, nullable=False)
    condition = Column(String(80), nullable=False)
    humidity_pct = Column(Float, nullable=False)
    rainfall_mm = Column(Float, nullable=False)
    wind_kmh = Column(Float, nullable=False)
    forecast_json = Column(JSON, default=list, nullable=False)
    warnings_json = Column(JSON, default=list, nullable=False)
    source = Column(String(80), nullable=False, default="Open-Meteo")
    fetched_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class Notification(Base):
    __tablename__ = "notifications"
    __table_args__ = (
        Index("ix_notifications_user_created", "user_id", "created_at"),
    )

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    category = Column(String(40), nullable=False, index=True)  # weather, pest_risk, disease, irrigation, fertilizer, field_operations, sowing, harvest, extreme_weather, market_changes
    severity = Column(String(20), nullable=False, default="info")  # info | warning | critical
    title = Column(String(200), nullable=False)
    message = Column(Text, nullable=False)
    title_te = Column(String(250), nullable=True)
    message_te = Column(Text, nullable=True)
    title_hi = Column(String(250), nullable=True)
    message_hi = Column(Text, nullable=True)
    channel = Column(String(30), nullable=False, default="in_app")  # in_app | push | sms
    is_read = Column(Boolean, default=False, nullable=False)
    delivered_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    user = relationship("User", back_populates="notifications")


class MarketPrice(Base):
    __tablename__ = "market_prices"
    __table_args__ = (
        Index("ix_market_commodity_state", "commodity", "state"),
    )

    id = Column(Integer, primary_key=True, index=True)
    commodity = Column(String(80), nullable=False, index=True)
    state = Column(String(80), nullable=False)
    district = Column(String(80), nullable=False)
    market_name = Column(String(120), nullable=False)
    min_price = Column(Float, nullable=False)
    max_price = Column(Float, nullable=False)
    modal_price = Column(Float, nullable=False)
    unit = Column(String(30), nullable=False, default="₹/quintal")
    source = Column(String(120), nullable=False, default="Agmarknet (data.gov.in)")
    data_type = Column(String(30), nullable=False, default="historical")  # live | historical | sample
    price_date = Column(String(20), nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class HarvestScenario(Base):
    __tablename__ = "harvest_scenarios"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    crop_name = Column(String(80), nullable=False)
    land_area_acres = Column(Float, nullable=False)
    estimated_yield_quintals = Column(Float, nullable=False)
    harvest_date = Column(String(20), nullable=False)
    current_mandi_price = Column(Float, nullable=False)
    expected_selling_price = Column(Float, nullable=False)
    expenses_json = Column(JSON, nullable=False)
    scenarios_json = Column(JSON, nullable=False)
    best_scenario = Column(String(80), nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class ExpertConsultation(Base):
    __tablename__ = "expert_consultations"

    id = Column(Integer, primary_key=True, index=True)
    farmer_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    officer_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    crop_name = Column(String(80), nullable=False)
    category = Column(String(40), nullable=False)
    question = Column(Text, nullable=False)
    ai_response = Column(Text, nullable=True)
    ai_sources_json = Column(JSON, default=list, nullable=False)
    officer_response = Column(Text, nullable=True)
    status = Column(String(30), nullable=False, default="ai_answered")  # open | ai_answered | officer_verified
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)


class OfficerAdvisory(Base):
    __tablename__ = "officer_advisories"

    id = Column(Integer, primary_key=True, index=True)
    officer_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    title = Column(String(200), nullable=False)
    crop_name = Column(String(80), nullable=False)
    district = Column(String(80), nullable=False)
    state = Column(String(80), nullable=False)
    severity = Column(String(20), nullable=False, default="info")
    content = Column(Text, nullable=False)
    references_json = Column(JSON, default=list, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class GovernmentScheme(Base):
    __tablename__ = "government_schemes"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(200), nullable=False)
    name_te = Column(String(250), nullable=True)
    name_hi = Column(String(250), nullable=True)
    department = Column(String(180), nullable=False)
    state = Column(String(80), nullable=False, default="All India")
    category = Column(String(60), nullable=False)
    description = Column(Text, nullable=False)
    eligibility = Column(Text, nullable=False)
    benefits = Column(Text, nullable=False)
    documents_json = Column(JSON, default=list, nullable=False)
    application_process = Column(Text, nullable=False)
    official_url = Column(String(255), nullable=False)
    last_verified_date = Column(String(20), nullable=False)


class VoiceInteraction(Base):
    __tablename__ = "voice_interactions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    language = Column(String(10), nullable=False)
    query_text = Column(Text, nullable=False)
    detected_language = Column(String(10), nullable=False)
    response_text = Column(Text, nullable=False)
    sources_json = Column(JSON, default=list, nullable=False)
    response_time_ms = Column(Integer, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class AuditLog(Base):
    __tablename__ = "audit_logs"
    __table_args__ = (
        Index("ix_audit_created", "created_at"),
    )

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, nullable=True, index=True)
    user_role = Column(String(20), nullable=True)
    action = Column(String(100), nullable=False, index=True)
    resource = Column(String(100), nullable=False)
    resource_id = Column(String(60), nullable=True)
    status_code = Column(Integer, nullable=False, default=200)
    details_json = Column(JSON, default=dict, nullable=False)
    ip_address = Column(String(64), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
