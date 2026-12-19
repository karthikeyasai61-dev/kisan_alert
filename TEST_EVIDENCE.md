# Kisan Alert — Phase-2 Test & Benchmark Evidence

**Team:** The Debuggers (`HWA26-S5SB`) · **Seat:** 107 · **HackWithAditya 2026**  
**Backend Stack:** Node.js + Express + Firebase Firestore (`firebase_firestore_cloud`)  
**Frontend Stack:** React + TypeScript + Tailwind CSS + Vite

---

## 1. Automated Test & Benchmark Run (`npm test`)

Command executed:
```bash
npm test
# Runs: node --test --experimental-test-coverage tests/node/*.test.mjs
```

### Observed Results (`6/6` Passed · `0` Failed · Exit Code `0`)

| Requirement | Test Case | Measured Result | Threshold | Status |
| :--- | :--- | :--- | :--- | :--- |
| **NFR-1** | Alert generation for 1,000 farmers | **1,178 alerts in 5.01 ms** | `< 60,000 ms` (1 min) | **PASS** |
| **R2** | Leaf disease detection benchmark (20 labelled samples incl. 4 blurry low-confidence photos) | **20/20 (100.0%)** | `>= 85%` | **PASS** |
| **R2** | Degree-day pest risk prediction (Paddy & Cotton) | `>= 2` pests with GDD weather rules | Documented rules | **PASS** |
| **R1 / Core** | Crop Recommendation & Smart Irrigation schedule | Crop- & soil-specific advisories | Grounded rules | **PASS** |
| **R3** | 30-question multilingual voice RAG (10 EN + 10 TE + 10 HI) | **30/30 (100.0%)**, max latency **1.81 ms** | `>= 85%`, `< 5,000 ms` | **PASS** |
| **NFR-3 & R4** | End-to-End HTTP Integration (Register `201` → `403` RBAC → Onboarding → Alerts → Crop Rec → Pest → Irrigation → Market → Schemes → Voice w/ Sources → Admin Audit Logs → `429` Rate Limit) | All assertions passed (`31.37s`) | Full flow + `403` + `429` + Audit | **PASS** |

### Code Coverage (`node --test --experimental-test-coverage`)
- `server/agriEngine.js`: **85.58%** line coverage (`>= 60%` target)

---

## 2. Production Frontend Build (`npm run build`)

Command executed:
```bash
npm run build
# Runs: tsc --noEmit && vite build
```
- **Result:** Exited with code `0` (`✓ 3331 modules transformed`, TypeScript type-check clean).

---

## 3. Live Multilingual Voice & TTS Verification (`Sarvam AI + ElevenLabs + Groq Whisper`)

Verified `POST /api/voice/tts` with `SARVAM_API_KEY` (`bulbul:v3`):
- **Telugu (`te-IN`)**: `HTTP 200`, `audio/wav`, `127,992` bytes
- **Hindi (`hi-IN`)**: `HTTP 200`, `audio/wav`, `120,466` bytes
- **English (`en-IN`)**: `HTTP 200`, `audio/wav`, `124,230` bytes
