from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class RegisterRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    email: str = Field(..., min_length=5, max_length=180)
    mobile: Optional[str] = Field(default=None, max_length=20)
    password: str = Field(..., min_length=6, max_length=128)
    language: str = Field(default="en", pattern="^(en|te|hi)$")
    role: str = Field(default="farmer", pattern="^(farmer|officer|admin)$")


class LoginRequest(BaseModel):
    email: str
    password: str


class ForgotPasswordRequest(BaseModel):
    email: str


class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str = Field(..., min_length=6, max_length=128)


class ProfileUpdateRequest(BaseModel):
    name: Optional[str] = None
    mobile: Optional[str] = None
    language: Optional[str] = Field(default=None, pattern="^(en|te|hi)$")
    state: Optional[str] = None
    district: Optional[str] = None
    village: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    total_land_acres: Optional[float] = None
    water_availability: Optional[str] = None
    soil_type: Optional[str] = None
    soil_ph: Optional[float] = None
    sms_opt_in: Optional[bool] = None
    alert_preferences_json: Optional[Dict[str, Any]] = None


class OnboardingRequest(BaseModel):
    name: str
    mobile: Optional[str] = None
    preferred_language: str = Field(default="en", pattern="^(en|te|hi)$")
    state: str
    district: str
    village: Optional[str] = ""
    latitude: Optional[float] = 17.385
    longitude: Optional[float] = 78.4867
    land_area: float = Field(..., gt=0)
    soil_type: str
    soil_ph: Optional[float] = None
    water_availability: str
    current_crops: List[str] = Field(default_factory=list)
    sowing_date: Optional[str] = None


class FarmCreateRequest(BaseModel):
    name: str
    state: str
    district: str
    village: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    total_area_acres: float = Field(..., gt=0)
    soil_type: str
    soil_ph: Optional[float] = None
    water_source: str = "borewell"


class FieldCreateRequest(BaseModel):
    name: str
    area_acres: float = Field(..., gt=0)
    soil_type: str
    soil_ph: Optional[float] = None
    irrigation_type: str = "drip"
    sensor_moisture_pct: Optional[float] = None


class CropCreateRequest(BaseModel):
    farm_id: int
    field_id: Optional[int] = None
    crop_name: str
    variety: Optional[str] = None
    sowing_date: str
    expected_harvest_date: Optional[str] = None
    growth_stage: str = "vegetative"
    area_acres: float = Field(default=1.0, gt=0)
    notes: Optional[str] = None


class CropRecommendationRequest(BaseModel):
    farm_id: Optional[int] = None
    state: str = "Telangana"
    district: str = "Nalgonda"
    soil_type: str = "loamy"
    soil_ph: Optional[float] = 6.8
    season: str = "Kharif"
    rainfall_mm: float = 750.0
    temperature_c: float = 28.0
    water_availability: str = "moderate"
    land_area_acres: float = 2.5
    budget_inr: float = 45000.0
    preferred_crops: List[str] = Field(default_factory=list)


class PestPredictionRequest(BaseModel):
    farm_id: Optional[int] = None
    crop_name: str
    pest_name: str
    temperature_c: Optional[float] = None
    humidity_pct: Optional[float] = None
    rainfall_mm: Optional[float] = None
    days_since_sowing: int = 45


class IrrigationRequest(BaseModel):
    farm_id: Optional[int] = None
    crop_name: str
    growth_stage: str = "vegetative"
    soil_type: str = "loamy"
    latitude: float = 17.05
    longitude: float = 79.27
    water_availability: str = "moderate"
    sensor_moisture_pct: Optional[float] = None


class HarvestScenarioRequest(BaseModel):
    crop_name: str
    land_area_acres: float = Field(..., gt=0)
    estimated_yield_quintals: float = Field(..., gt=0)
    harvest_date: str
    current_mandi_price: float = Field(..., gt=0)
    expected_selling_price: float = Field(..., gt=0)
    harvesting_expense: float = Field(default=0, ge=0)
    transport_expense: float = Field(default=0, ge=0)
    storage_expense: float = Field(default=0, ge=0)
    other_expenses: float = Field(default=0, ge=0)
    alternate_market_name: str = "Guntur Mandi"
    alternate_market_price: Optional[float] = None


class ConsultationCreateRequest(BaseModel):
    crop_name: str
    category: str = "general"
    question: str = Field(..., min_length=5)


class OfficerConsultationReplyRequest(BaseModel):
    officer_response: str = Field(..., min_length=5)


class OfficerAdvisoryRequest(BaseModel):
    title: str
    crop_name: str
    district: str
    state: str
    severity: str = "info"
    content: str
    references: List[str] = Field(default_factory=list)


class VoiceQueryRequest(BaseModel):
    query_text: str = Field(..., min_length=2)
    language: str = Field(default="en", pattern="^(en|te|hi)$")


class AlertBroadcastRequest(BaseModel):
    category: str
    severity: str = "warning"
    title: str
    message: str
    title_te: Optional[str] = None
    message_te: Optional[str] = None
    title_hi: Optional[str] = None
    message_hi: Optional[str] = None
    channel: str = "in_app"
    target_user_ids: Optional[List[int]] = None


class AdminRoleUpdateRequest(BaseModel):
    role: str = Field(..., pattern="^(farmer|officer|admin)$")
    is_active: Optional[bool] = None
