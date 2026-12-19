from datetime import datetime, timedelta, timezone
from sqlalchemy.orm import Session

from backend.models import (
    CropRecord,
    ExpertConsultation,
    Farm,
    FarmerProfile,
    GovernmentScheme,
    MarketPrice,
    Notification,
    OfficerAdvisory,
    User,
)
from backend.security import hash_password


def seed_initial_data(db: Session) -> None:
    if db.query(User).first():
        return

    now = datetime.now(timezone.utc)

    # 1. Seed Users (Farmer, Agriculture Officer, Admin)
    farmer_user = User(
        name="Ramesh Reddy",
        email="farmer@kisanalert.in",
        mobile="+919876543210",
        password_hash=hash_password("Farmer@123"),
        role="farmer",
        language="en",
        onboarding_completed=True,
    )
    officer_user = User(
        name="Dr. Lakshmi Narayana",
        email="officer@kisanalert.in",
        mobile="+919876543211",
        password_hash=hash_password("Officer@123"),
        role="officer",
        language="en",
        onboarding_completed=True,
    )
    admin_user = User(
        name="Kisan Alert Admin",
        email="admin@kisanalert.in",
        mobile="+919876543212",
        password_hash=hash_password("Admin@123"),
        role="admin",
        language="en",
        onboarding_completed=True,
    )
    db.add_all([farmer_user, officer_user, admin_user])
    db.flush()

    # 2. Farmer Profile & Farms
    profile = FarmerProfile(
        user_id=farmer_user.id,
        state="Telangana",
        district="Nalgonda",
        village="Miryalaguda",
        latitude=16.8742,
        longitude=79.5665,
        preferred_language="en",
        total_land_acres=4.5,
        water_availability="moderate",
        soil_type="loamy",
        soil_ph=6.7,
        sms_opt_in=True,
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

    farm1 = Farm(
        farmer_id=profile.id,
        name="Nagarjuna Canal Plot",
        state="Telangana",
        district="Nalgonda",
        village="Miryalaguda",
        latitude=16.8742,
        longitude=79.5665,
        total_area_acres=3.0,
        soil_type="loamy",
        soil_ph=6.7,
        water_source="canal",
    )
    farm2 = Farm(
        farmer_id=profile.id,
        name="Red Soil Upland Field",
        state="Telangana",
        district="Nalgonda",
        village="Miryalaguda",
        latitude=16.8810,
        longitude=79.5720,
        total_area_acres=1.5,
        soil_type="red",
        soil_ph=6.4,
        water_source="borewell",
    )
    db.add_all([farm1, farm2])
    db.flush()

    # 3. Crop Records
    crops = [
        CropRecord(
            farm_id=farm1.id,
            crop_name="Paddy (Rice)",
            variety="MTU-1010",
            sowing_date=(now - timedelta(days=45)).strftime("%Y-%m-%d"),
            expected_harvest_date=(now + timedelta(days=80)).strftime("%Y-%m-%d"),
            growth_stage="vegetative",
            area_acres=3.0,
            health_status="healthy",
            notes="Transplanted with recommended spacing.",
        ),
        CropRecord(
            farm_id=farm2.id,
            crop_name="Cotton",
            variety="Bt-Hybrid",
            sowing_date=(now - timedelta(days=65)).strftime("%Y-%m-%d"),
            expected_harvest_date=(now + timedelta(days=95)).strftime("%Y-%m-%d"),
            growth_stage="flowering",
            area_acres=1.5,
            health_status="watch",
            notes="Monitor for pink bollworm pheromone trap catches.",
        ),
    ]
    db.add_all(crops)

    # 4. Notifications across categories (with Telugu & Hindi translations)
    notifs = [
        Notification(
            user_id=farmer_user.id,
            category="irrigation",
            severity="warning",
            title="Irrigation Recommended for Paddy",
            message="Maintain 3 cm water level in Nagarjuna Canal Plot during active tillering.",
            title_te="వరి పంటకు నీటి తడి సూచన",
            message_te="నాగార్జున కాలువ పొలంలో వరి పిలకల దశలో 3 సెం.మీ నీరు నిల్వ ఉంచండి.",
            title_hi="धान की सिंचाई की सलाह",
            message_hi="कल्ले निकलने की अवस्था में खेत में 3 सेमी पानी बनाए रखें।",
            channel="in_app",
        ),
        Notification(
            user_id=farmer_user.id,
            category="pest_risk",
            severity="warning",
            title="Pink Bollworm Monitoring Alert",
            message="Cotton crop is at 65 days. Inspect rosette flowers and check pheromone traps.",
            title_te="గులాబీ రంగు పురుగు పర్యవేక్షణ హెచ్చరిక",
            message_te="పత్తి పంట 65 రోజుల దశలో ఉంది. లింగాకర్షక బుట్టలను తనిఖీ చేయండి.",
            title_hi="गुलाबी सुंडी निगरानी चेतावनी",
            message_hi="कपास की फसल 65 दिन की हो गई है। फेरोमोन ट्रैप की जांच करें।",
            channel="in_app",
        ),
        Notification(
            user_id=farmer_user.id,
            category="market_changes",
            severity="info",
            title="Suryapet & Miryalaguda Mandi Update",
            message="Paddy Grade-A historical reference modal price recorded at ₹2,320/quintal.",
            title_te="సూర్యాపేట మరియు మిర్యాలగూడ మార్కెట్ అప్‌డేట్",
            message_te="వరి గ్రేడ్-A మోడల్ ధర క్వింటాల్‌కు ₹2,320 వద్ద నమోదైంది.",
            title_hi="मंडी भाव अपडेट",
            message_hi="धान ग्रेड-ए का संदर्भ मंडी भाव ₹2,320/क्विंटल दर्ज किया गया।",
            channel="in_app",
        ),
    ]
    db.add_all(notifs)

    # 5. Verified Government Schemes
    schemes = [
        GovernmentScheme(
            name="Pradhan Mantri Kisan Samman Nidhi (PM-KISAN)",
            name_te="ప్రధానమంత్రి కిసాన్ సమ్మాన్ నిధి (PM-KISAN)",
            name_hi="प्रधानमंत्री किसान सम्मान निधि (PM-KISAN)",
            department="Ministry of Agriculture & Farmers Welfare, Govt. of India",
            state="All India",
            category="Income Support",
            description="Direct income support of ₹6,000 per year in three equal installments of ₹2,000 to eligible landholding farmer families.",
            eligibility="Landholding farmer families with cultivable land records (subject to statutory exclusion criteria).",
            benefits="₹6,000 per annum transferred directly to Aadhaar-seeded bank accounts via DBT.",
            documents_json=["Aadhaar Card", "Land Ownership Records (RoR / Pattadar Passbook)", "Bank Account Passbook"],
            application_process="Apply online via pmkisan.gov.in Farmer Corner or through nearest CSC / Village Revenue Officer.",
            official_url="https://pmkisan.gov.in/",
            last_verified_date="2026-10-01",
        ),
        GovernmentScheme(
            name="Pradhan Mantri Fasal Bima Yojana (PMFBY)",
            name_te="ప్రధానమంత్రి ఫసల్ బీమా యోజన (పంట బీమా)",
            name_hi="प्रधानमंत्री फसल बीमा योजना (PMFBY)",
            department="Ministry of Agriculture & Farmers Welfare, Govt. of India",
            state="All India",
            category="Crop Insurance",
            description="Comprehensive crop insurance against natural calamities, pests, and diseases from pre-sowing to post-harvest.",
            eligibility="All farmers growing notified crops in notified areas (loanee and non-loanee farmers).",
            benefits="Subsidized farmer premium (2% Kharif, 1.5% Rabi, 5% commercial/horticultural crops); full claim coverage.",
            documents_json=["Aadhaar Card", "Bank Passbook", "Land Record / Tenancy Agreement", "Sowing Certificate"],
            application_process="Enroll via pmfby.gov.in, bank branch, or CSC before seasonal cutoff date.",
            official_url="https://pmfby.gov.in/",
            last_verified_date="2026-10-01",
        ),
        GovernmentScheme(
            name="Soil Health Card Scheme",
            name_te="నేల ఆరోగ్య కార్డు పథకం",
            name_hi="मृदा स्वास्थ्य कार्ड योजना",
            department="Department of Agriculture & Farmers Welfare",
            state="All India",
            category="Soil & Inputs",
            description="Provides crop-wise nutrient and fertilizer recommendations based on laboratory soil testing.",
            eligibility="All farmers across India.",
            benefits="Free soil testing for 12 parameters (N, P, K, pH, EC, OC, micronutrients) and dosage guidance.",
            documents_json=["Aadhaar Card", "Land Survey Number"],
            application_process="Submit soil sample through local Krishi Vigyan Kendra (KVK) or State Agriculture Department.",
            official_url="https://soilhealth.dac.gov.in/",
            last_verified_date="2026-10-01",
        ),
        GovernmentScheme(
            name="e-NAM (National Agriculture Market)",
            name_te="ఇ-నామ్ (జాతీయ వ్యవసాయ మార్కెట్)",
            name_hi="ई-नाम (राष्ट्रीय कृषि बाजार)",
            department="Small Farmers Agribusiness Consortium (SFAC)",
            state="All India",
            category="Market Access",
            description="Pan-India electronic trading portal networking existing APMC mandis for transparent price discovery.",
            eligibility="Farmers, FPOs, and licensed traders registered at e-NAM enabled mandis.",
            benefits="Transparent online auction, quality assaying, and direct bank payment.",
            documents_json=["Aadhaar Card", "Bank Account Details", "Mobile Number"],
            application_process="Register online at enam.gov.in or at the APMC mandi gate.",
            official_url="https://www.enam.gov.in/",
            last_verified_date="2026-10-01",
        ),
    ]
    db.add_all(schemes)

    # 6. Historical / Reference Market Prices (clearly labeled data_type="historical")
    today_str = now.strftime("%Y-%m-%d")
    yesterday_str = (now - timedelta(days=1)).strftime("%Y-%m-%d")
    prices = [
        MarketPrice(commodity="Paddy (Rice)", state="Telangana", district="Nalgonda", market_name="Miryalaguda APMC", min_price=2180, max_price=2360, modal_price=2320, data_type="historical", price_date=today_str),
        MarketPrice(commodity="Paddy (Rice)", state="Telangana", district="Suryapet", market_name="Suryapet Mandi", min_price=2150, max_price=2340, modal_price=2290, data_type="historical", price_date=today_str),
        MarketPrice(commodity="Paddy (Rice)", state="Andhra Pradesh", district="Guntur", market_name="Tenali Mandi", min_price=2200, max_price=2390, modal_price=2310, data_type="historical", price_date=yesterday_str),
        MarketPrice(commodity="Cotton", state="Telangana", district="Warangal", market_name="Enumamula Market", min_price=6850, max_price=7420, modal_price=7180, data_type="historical", price_date=today_str),
        MarketPrice(commodity="Cotton", state="Telangana", district="Adilabad", market_name="Adilabad APMC", min_price=6780, max_price=7310, modal_price=7090, data_type="historical", price_date=today_str),
        MarketPrice(commodity="Chilli", state="Andhra Pradesh", district="Guntur", market_name="Guntur Mirchi Yard", min_price=12500, max_price=16800, modal_price=14900, data_type="historical", price_date=today_str),
        MarketPrice(commodity="Maize", state="Telangana", district="Karimnagar", market_name="Karimnagar APMC", min_price=2080, max_price=2310, modal_price=2225, data_type="historical", price_date=today_str),
        MarketPrice(commodity="Groundnut", state="Andhra Pradesh", district="Anantapur", market_name="Anantapur Mandi", min_price=5900, max_price=6650, modal_price=6340, data_type="historical", price_date=today_str),
        MarketPrice(commodity="Red Gram (Tur / Arhar)", state="Telangana", district="Tandur", market_name="Tandur APMC", min_price=7200, max_price=7850, modal_price=7560, data_type="historical", price_date=today_str),
        MarketPrice(commodity="Wheat", state="Punjab", district="Ludhiana", market_name="Khanna Mandi", min_price=2225, max_price=2350, modal_price=2275, data_type="historical", price_date=today_str),
    ]
    db.add_all(prices)

    # 7. Officer Advisory & Consultation
    advisory = OfficerAdvisory(
        officer_id=officer_user.id,
        title="Kharif Paddy Blast & BPH Surveillance Advisory",
        crop_name="Paddy (Rice)",
        district="Nalgonda",
        state="Telangana",
        severity="warning",
        content="Due to high evening humidity, farmers are advised to avoid excess urea top-dressing and inspect lower rice tillers for Brown Planthopper nymphs.",
        references_json=["ICAR-IIRR Bulletin", "PJTSAU District Agro-Advisory"],
    )
    consultation = ExpertConsultation(
        farmer_id=farmer_user.id,
        officer_id=officer_user.id,
        crop_name="Paddy (Rice)",
        category="irrigation",
        question="My paddy is 45 days old. Should I drain water before applying fertilizer?",
        ai_response="Yes. Draining excess standing water to a thin film (1–2 cm) before top-dressing nitrogen improves fertilizer uptake and reduces leaching. Re-irrigate lightly after 24–48 hours.",
        ai_sources_json=["ICAR-IIRR Rice Nutrient Management Guide"],
        officer_response="Confirmed by Agriculture Officer: Maintain 1–2 cm water during urea application and ensure potash is applied if not done at basal stage.",
        status="officer_verified",
    )
    db.add_all([advisory, consultation])
    db.commit()
