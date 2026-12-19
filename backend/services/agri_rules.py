from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional


CROP_DATABASE: List[Dict[str, Any]] = [
    {
        "crop_name": "Paddy (Rice)",
        "seasons": ["Kharif", "Rabi"],
        "soils": ["clay", "loamy", "alluvial"],
        "ph_range": (5.5, 7.5),
        "temp_range": (20, 36),
        "min_rainfall_mm": 600,
        "water_need": "High",
        "water_levels": ["abundant", "moderate"],
        "duration_days": "120–135 days",
        "expense_per_acre_inr": 19500,
        "yield_range_qtl_per_acre": "20–26 quintals/acre (illustrative estimate)",
        "avg_price_per_qtl": 2300,
        "risks": ["Brown Planthopper in humid weather", "Leaf Blast under excess nitrogen"],
        "image_url": "https://images.unsplash.com/photo-1536617621572-1d5f1e6269a0?auto=format&fit=crop&w=800&q=80",
    },
    {
        "crop_name": "Cotton",
        "seasons": ["Kharif"],
        "soils": ["black", "loamy", "clay"],
        "ph_range": (6.0, 8.2),
        "temp_range": (21, 38),
        "min_rainfall_mm": 450,
        "water_need": "Moderate",
        "water_levels": ["abundant", "moderate", "limited"],
        "duration_days": "150–170 days",
        "expense_per_acre_inr": 24000,
        "yield_range_qtl_per_acre": "8–12 quintals/acre (illustrative estimate)",
        "avg_price_per_qtl": 7100,
        "risks": ["Pink Bollworm after 60 days", "Bacterial blight during heavy rain"],
        "image_url": "https://images.unsplash.com/photo-1594902106150-358a517c7a0c?auto=format&fit=crop&w=800&q=80",
    },
    {
        "crop_name": "Maize",
        "seasons": ["Kharif", "Rabi"],
        "soils": ["loamy", "sandy", "red", "black"],
        "ph_range": (5.8, 7.8),
        "temp_range": (18, 35),
        "min_rainfall_mm": 400,
        "water_need": "Moderate",
        "water_levels": ["abundant", "moderate", "limited"],
        "duration_days": "95–110 days",
        "expense_per_acre_inr": 15500,
        "yield_range_qtl_per_acre": "18–24 quintals/acre (illustrative estimate)",
        "avg_price_per_qtl": 2225,
        "risks": ["Fall Armyworm in early vegetative stage", "Waterlogging in heavy clay"],
        "image_url": "https://images.unsplash.com/photo-1551754655-cd27e38d2076?auto=format&fit=crop&w=800&q=80",
    },
    {
        "crop_name": "Groundnut",
        "seasons": ["Kharif", "Rabi", "Zaid"],
        "soils": ["sandy", "red", "loamy"],
        "ph_range": (6.0, 7.5),
        "temp_range": (22, 35),
        "min_rainfall_mm": 350,
        "water_need": "Low to Moderate",
        "water_levels": ["moderate", "limited", "rainfed"],
        "duration_days": "105–120 days",
        "expense_per_acre_inr": 17000,
        "yield_range_qtl_per_acre": "7–10 quintals/acre (illustrative estimate)",
        "avg_price_per_qtl": 6377,
        "risks": ["Tikka leaf spot", "Pod rot in poorly drained soil"],
        "image_url": "https://images.unsplash.com/photo-1595855759920-86582396756a?auto=format&fit=crop&w=800&q=80",
    },
    {
        "crop_name": "Red Gram (Tur / Arhar)",
        "seasons": ["Kharif"],
        "soils": ["red", "black", "loamy"],
        "ph_range": (5.5, 8.0),
        "temp_range": (20, 38),
        "min_rainfall_mm": 350,
        "water_need": "Low",
        "water_levels": ["limited", "rainfed", "moderate"],
        "duration_days": "150–175 days",
        "expense_per_acre_inr": 12500,
        "yield_range_qtl_per_acre": "5–8 quintals/acre (illustrative estimate)",
        "avg_price_per_qtl": 7550,
        "risks": ["Pod borer during flowering", "Wilt in waterlogged patches"],
        "image_url": "https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=800&q=80",
    },
    {
        "crop_name": "Chilli",
        "seasons": ["Kharif", "Rabi"],
        "soils": ["black", "loamy", "red"],
        "ph_range": (6.0, 7.5),
        "temp_range": (20, 34),
        "min_rainfall_mm": 400,
        "water_need": "Moderate",
        "water_levels": ["abundant", "moderate"],
        "duration_days": "140–160 days",
        "expense_per_acre_inr": 36000,
        "yield_range_qtl_per_acre": "12–18 quintals/acre (dry chilli estimate)",
        "avg_price_per_qtl": 14500,
        "risks": ["Thrips and mites in dry spells", "Powdery mildew"],
        "image_url": "https://images.unsplash.com/photo-1588252303782-cb80119abd6d?auto=format&fit=crop&w=800&q=80",
    },
    {
        "crop_name": "Wheat",
        "seasons": ["Rabi"],
        "soils": ["loamy", "alluvial", "clay"],
        "ph_range": (6.0, 7.8),
        "temp_range": (12, 26),
        "min_rainfall_mm": 250,
        "water_need": "Moderate",
        "water_levels": ["abundant", "moderate"],
        "duration_days": "115–130 days",
        "expense_per_acre_inr": 16000,
        "yield_range_qtl_per_acre": "16–22 quintals/acre (illustrative estimate)",
        "avg_price_per_qtl": 2275,
        "risks": ["Terminal heat stress if sown late", "Yellow rust in cool humid pockets"],
        "image_url": "https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=800&q=80",
    },
    {
        "crop_name": "Chickpea (Bengal Gram)",
        "seasons": ["Rabi"],
        "soils": ["black", "loamy", "clay"],
        "ph_range": (6.0, 8.0),
        "temp_range": (15, 28),
        "min_rainfall_mm": 200,
        "water_need": "Low",
        "water_levels": ["limited", "rainfed", "moderate"],
        "duration_days": "100–115 days",
        "expense_per_acre_inr": 13000,
        "yield_range_qtl_per_acre": "6–9 quintals/acre (illustrative estimate)",
        "avg_price_per_qtl": 5440,
        "risks": ["Helicoverpa pod borer", "Fusarium wilt"],
        "image_url": "https://images.unsplash.com/photo-1625246333195-78d9c38ad449?auto=format&fit=crop&w=800&q=80",
    },
]


def recommend_crops(
    soil_type: str,
    soil_ph: Optional[float],
    season: str,
    rainfall_mm: float,
    temperature_c: float,
    water_availability: str,
    land_area_acres: float,
    budget_inr: float,
    preferred_crops: List[str],
) -> List[Dict[str, Any]]:
    soil_norm = soil_type.strip().lower()
    water_norm = water_availability.strip().lower()
    pref_set = {p.strip().lower() for p in preferred_crops}
    results = []

    for crop in CROP_DATABASE:
        score = 35
        reasons = []

        if season in crop["seasons"]:
            score += 22
            reasons.append(f"Well-suited for {season} season.")
        else:
            score -= 18
            reasons.append(f"Off-season for {season} (typically grown in {', '.join(crop['seasons'])}).")

        if soil_norm in crop["soils"]:
            score += 18
            reasons.append(f"Compatible with {soil_type} soil.")
        else:
            score -= 8

        if soil_ph is not None:
            ph_min, ph_max = crop["ph_range"]
            if ph_min <= soil_ph <= ph_max:
                score += 10
                reasons.append(f"Soil pH {soil_ph} is within optimal {ph_min}–{ph_max}.")
            else:
                score -= 10
                reasons.append(f"Soil pH {soil_ph} is outside ideal {ph_min}–{ph_max}.")

        t_min, t_max = crop["temp_range"]
        if t_min <= temperature_c <= t_max:
            score += 8
        else:
            score -= 8

        if water_norm in crop["water_levels"]:
            score += 10
            reasons.append(f"Matches {water_availability} water availability.")
        else:
            score -= 12
            reasons.append(f"Requires {crop['water_need']} water, which may strain {water_availability} supply.")

        est_total_expense = round(crop["expense_per_acre_inr"] * land_area_acres)
        if est_total_expense <= budget_inr:
            score += 5
        else:
            score -= 5
            reasons.append(f"Estimated input cost (₹{est_total_expense:,}) exceeds stated budget (₹{int(budget_inr):,}).")

        if any(p in crop["crop_name"].lower() for p in pref_set):
            score += 6

        score = max(15, min(98, score))
        est_min_rev = round(crop["avg_price_per_qtl"] * 6 * land_area_acres)
        est_max_rev = round(crop["avg_price_per_qtl"] * 18 * land_area_acres)

        results.append(
            {
                "crop_name": crop["crop_name"],
                "image_url": crop["image_url"],
                "suitability_score": score,
                "suitable_season": ", ".join(crop["seasons"]),
                "soil_compatibility": "High" if soil_norm in crop["soils"] else "Moderate",
                "growth_duration": crop["duration_days"],
                "water_requirement": crop["water_need"],
                "estimated_expenses_inr": est_total_expense,
                "potential_yield_range": crop["yield_range_qtl_per_acre"],
                "potential_market_value_inr": f"₹{est_min_rev:,} – ₹{est_max_rev:,} (indicative only, not guaranteed)",
                "risks": crop["risks"],
                "explanation": " ".join(reasons),
            }
        )

    results.sort(key=lambda x: x["suitability_score"], reverse=True)
    return results[:5]


PEST_RULES: Dict[str, Dict[str, Any]] = {
    "Brown Planthopper": {
        "crops": ["Paddy (Rice)", "Rice", "Paddy"],
        "t_base": 10.0,
        "opt_min": 25.0,
        "opt_max": 31.0,
        "humidity_threshold": 75.0,
        "gdd_medium": 350.0,
        "gdd_high": 520.0,
        "actions": [
            "Inspect base of rice tillers above water line for nymphs and adults.",
            "Drain standing water for 2–3 days if infestation exceeds 10 hoppers/hill.",
            "Avoid synthetic pyrethroids which trigger hopper resurgence.",
        ],
    },
    "Pink Bollworm": {
        "crops": ["Cotton"],
        "t_base": 12.0,
        "opt_min": 26.0,
        "opt_max": 34.0,
        "humidity_threshold": 60.0,
        "gdd_medium": 420.0,
        "gdd_high": 650.0,
        "actions": [
            "Install pheromone traps (4–5/acre) to monitor male moth catches.",
            "Check rosette flowers and green bolls for entry holes.",
            "Destroy infested bolls and follow ICAR-CICR ETL (8 moths/trap/night for 3 consecutive days).",
        ],
    },
    "Fall Armyworm": {
        "crops": ["Maize", "Sorghum"],
        "t_base": 10.9,
        "opt_min": 24.0,
        "opt_max": 32.0,
        "humidity_threshold": 65.0,
        "gdd_medium": 280.0,
        "gdd_high": 460.0,
        "actions": [
            "Scout maize whorls early morning for pinhole damage and sawdust-like frass.",
            "Apply sand + lime (9:1) or recommended neem-based formulation in whorls at early stage.",
        ],
    },
    "Fruit Borer": {
        "crops": ["Tomato", "Chickpea (Bengal Gram)", "Red Gram (Tur / Arhar)"],
        "t_base": 11.0,
        "opt_min": 22.0,
        "opt_max": 30.0,
        "humidity_threshold": 60.0,
        "gdd_medium": 320.0,
        "gdd_high": 500.0,
        "actions": [
            "Set up bird perches (10/acre) and pheromone traps.",
            "Hand-pick and destroy bored fruits/pods during early incidence.",
        ],
    },
}


def predict_pest_risk(
    crop_name: str,
    pest_name: str,
    temperature_c: float,
    humidity_pct: float,
    rainfall_mm: float,
    days_since_sowing: int,
) -> Dict[str, Any]:
    rule = PEST_RULES.get(pest_name, PEST_RULES["Brown Planthopper"])
    daily_gdd = max(0.0, temperature_c - rule["t_base"])
    # Estimate cumulative GDD over active window (capped at 35-day generation window)
    active_days = min(max(days_since_sowing, 10), 40)
    accumulated_gdd = round(daily_gdd * active_days, 1)

    in_temp_band = rule["opt_min"] <= temperature_c <= rule["opt_max"]
    high_humidity = humidity_pct >= rule["humidity_threshold"]

    if accumulated_gdd >= rule["gdd_high"] and (in_temp_band or high_humidity):
        risk_level = "High"
    elif accumulated_gdd >= rule["gdd_medium"] or (in_temp_band and high_humidity):
        risk_level = "Medium"
    else:
        risk_level = "Low"

    explanation = (
        f"Calculated Growing Degree Days (GDD) = {accumulated_gdd} °C-days "
        f"(base {rule['t_base']}°C, current {temperature_c}°C, {active_days}-day window). "
        f"Humidity is {humidity_pct}% (threshold {rule['humidity_threshold']}%). "
        f"Risk classified as {risk_level} using documented degree-day thresholds."
    )

    return {
        "crop_name": crop_name,
        "pest_name": pest_name,
        "risk_level": risk_level,
        "degree_days": accumulated_gdd,
        "temperature_c": temperature_c,
        "weather_summary": f"{temperature_c}°C, {humidity_pct}% RH, {rainfall_mm} mm rain",
        "explanation": explanation,
        "monitoring_actions": rule["actions"],
        "predicted_for_date": datetime.now(timezone.utc).strftime("%Y-%m-%d"),
    }


CROP_KC = {
    "initial": 0.45,
    "vegetative": 0.80,
    "flowering": 1.15,
    "maturity": 0.65,
}

SOIL_RETENTION_FACTOR = {
    "sandy": 1.15,
    "red": 1.05,
    "loamy": 1.0,
    "black": 0.90,
    "clay": 0.85,
    "alluvial": 0.95,
}


def compute_irrigation_advisory(
    crop_name: str,
    growth_stage: str,
    soil_type: str,
    forecast_days: List[Dict[str, Any]],
    water_availability: str,
    sensor_moisture_pct: Optional[float],
) -> Dict[str, Any]:
    kc = CROP_KC.get(growth_stage.lower(), 0.85)
    soil_factor = SOIL_RETENTION_FACTOR.get(soil_type.lower(), 1.0)
    next_3_rain = sum(float(d.get("rain_mm", 0.0)) for d in forecast_days[:3])
    next_7_rain = sum(float(d.get("rain_mm", 0.0)) for d in forecast_days[:7])
    avg_temp = (
        sum(float(d.get("temp_max", 30.0)) for d in forecast_days[:3]) / max(1, len(forecast_days[:3]))
    )

    # Reference ET0 approximation (Hargreaves-inspired simplified daily ET0 ~ 4.2 to 6.5 mm/day)
    daily_et0 = max(3.5, min(7.0, 0.18 * avg_temp))
    three_day_crop_need = daily_et0 * kc * 3 * soil_factor
    net_water_needed = max(0.0, round(three_day_crop_need - next_3_rain, 1))

    sensor_used = sensor_moisture_pct is not None
    if sensor_used and sensor_moisture_pct is not None and sensor_moisture_pct > 65.0:
        net_water_needed = max(0.0, round(net_water_needed * 0.4, 1))

    if next_3_rain >= 20.0 or net_water_needed < 5.0:
        timing = "Skip irrigation for the next 48–72 hours; expected rainfall covers crop demand."
        reminder_days = 3
    elif water_availability.lower() == "limited":
        timing = "Apply light deficit irrigation in early morning (5:30–8:00 AM) to minimize evaporation."
        reminder_days = 2
    else:
        timing = "Irrigate tomorrow morning (6:00–9:00 AM) for optimal root uptake."
        reminder_days = 1

    sensor_note = (
        f"Soil sensor reading ({sensor_moisture_pct}% moisture) factored into calculation."
        if sensor_used
        else "No field soil-moisture sensor connected; advisory uses weather forecast, crop stage (Kc), and soil retention."
    )

    return {
        "crop_name": crop_name,
        "growth_stage": growth_stage,
        "soil_type": soil_type,
        "water_needed_mm": net_water_needed,
        "timing_advice": timing,
        "rainfall_forecast_mm": round(next_7_rain, 1),
        "seven_day_outlook": forecast_days[:7],
        "next_reminder_at": (datetime.now(timezone.utc) + timedelta(days=reminder_days)).strftime("%Y-%m-%d 06:00 IST"),
        "explanation": f"Estimated 3-day crop ET demand is {round(three_day_crop_need, 1)} mm vs {round(next_3_rain, 1)} mm expected rain. {sensor_note}",
        "sensor_used": sensor_used,
    }
