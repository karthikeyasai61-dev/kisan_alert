# Kisan Alert — AI-Powered Multilingual Smart Farming Platform

**Team The Debuggers (`HWA26-S5SB`) · HackWithAditya 2026**

Kisan Alert is a full-stack, multilingual (**English, తెలుగు, हिंदी**) smart farming web platform for Indian farmers, Agriculture Officers, and Administrators, powered by **React + TypeScript + Tailwind CSS**, **Node.js + Express**, and **Firebase Firestore**.

---

## One-Command Setup & Run (NFR-4)

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables (see below)
cp .env.example .env

# 3. Start both Node.js API (port 8000) and Vite Frontend (port 5174) in one command
npm start
```

- **Frontend**: `http://localhost:5174`
- **Backend API**: `http://localhost:8000/api/health`

---

## Environment Variables (`.env`)

| Variable | Purpose |
| :--- | :--- |
| `PORT` | Backend API port (default `8000`) |
| `JWT_SECRET` | Secret for signing JWT auth tokens |
| `FIREBASE_SERVICE_ACCOUNT_PATH` | Path to Firebase Admin SDK JSON (never committed to Git) |
| `FIREBASE_PROJECT_ID` | Firebase project ID |
| `GEMINI_API_KEY` | Gemini Vision (leaf disease) & Gemini 2.5 Flash Voice Assistant |
| `GROQ_API_KEY` | Groq Whisper STT (`whisper-large-v3-turbo`) & Llama-3.1 fallback |
| `SARVAM_API_KEY` | Sarvam AI (`saarika:v2.5` STT & `bulbul:v3` TTS for Telugu/Hindi/English) |
| `ELEVENLABS_API_KEY` | Optional ElevenLabs `eleven_multilingual_v2` TTS fallback |

---

## One-Page Architecture Diagram

```mermaid
flowchart LR
  Farmer["Farmer / Officer / Admin\n(360px Mobile & Desktop React UI)\ni18next: EN / TE / HI"] -->|"HTTPS + JWT + FormData"| API["Node.js + Express API\nRate Limit (429) · RBAC (403) · Audit Logs"]
  API -->|"Users, Profiles, Crops,\nNotifications, Audit Logs"| DB["Firebase Firestore\n(Cloud + Local Fallback)"]
  API -->|"Agri Rules Engine\n(server/agriEngine.js)"| Engine["Crop Rec · Degree-Day Pest Risk\nIrrigation · 1,000-Farmer Alerts"]
  API -->|"Live Weather"| Meteo["Open-Meteo API"]
  API -->|"Voice STT & TTS\n(EN / TE / HI)"| Speech["Sarvam AI (Saarika + Bulbul v3)\nGroq Whisper · ElevenLabs"]
  API -->|"Leaf Vision & Grounded RAG"| LLM["Gemini 2.5 Flash + ICAR/Agmarknet/Schemes"]
```

---

## Automated Tests & Benchmarks (NFR-1, NFR-2, NFR-3)

Run all unit, benchmark, accuracy, and end-to-end integration tests with coverage in one command:

```bash
npm test
```

This runs `node --test --experimental-test-coverage tests/node/*.test.mjs`, verifying:
- **NFR-1**: Generating personalised multilingual alerts for **1,000 farmers** in under 1 minute.
- **R2 Disease Benchmark**: **≥ 85% accuracy** across a 20-sample labelled crop/leaf benchmark (including low-confidence blurry photo rejection).
- **R3 Voice 30-Question Evaluation**: **≥ 85% accuracy** across 30 English, Telugu, and Hindi questions (weather, irrigation, disease, pest, mandi prices, schemes) with official source citations in **< 5 seconds**.
- **NFR-3 & R4 E2E Integration**: Register → Login → `403` Role Check → Onboarding → Notifications → Voice Mandi/Schemes → Admin Audit Logs → `429` Rate Limit.

```bash
# Type-check & build production frontend bundle
npm run build
```

---

## Demo Accounts

| Role | Email | Password |
| :--- | :--- | :--- |
| Farmer | `farmer@kisanalert.in` | `Farmer@123` |
| Agriculture Officer | `officer@kisanalert.in` | `Officer@123` |
| Administrator | `admin@kisanalert.in` | `Admin@123` |
