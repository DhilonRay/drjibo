# Dr. Jibo — Pediatric Telehealth & AI Child Health Helper

**Live Demo:** [drjibo.vercel.app](https://drjibo.vercel.app) · **Created by:** [Dhilon Ray](https://dhilonray.github.io/) (Founder & CEO, [NeoSaver](https://neosaverbd.com/))

Dr. Jibo (`drjibo`) is a pediatric telehealth web and Android application built with **React 19**, **Vite**, **Express**, **Firebase**, and **Gemini AI** to help parents discover pediatric specialists, book video or in-clinic visits, and access general AI-assisted child health guidance.

---

## Key Features

- **Pediatric Specialist Directory:** Browse kids' specialists by focus area, availability, and language.
- **Appointment Booking & Child Profiles:** Book online video calls or in-clinic visits with saved child profiles synced in Cloud Firestore.
- **Online Video Consultation Room:** Calm consultation interface with camera/mic preview, live notes, and vital readings.
- **Jibo AI Helper (`/api/chat`):** General child health guidance powered by Gemini (`@google/genai`) with emergency red-flag alerts and doctor suggestions (built-in fallback guidance when `GEMINI_API_KEY` is unset).
- **Google Sign-In & Cloud Sync:** Firebase Authentication and owner-scoped Cloud Firestore persistence for visits, child profiles, AI history, and call logs.
- **Super Admin CMS & Doctor Signup Portal:** Doctor onboarding applications, directory management, and monthly analytics.
- **Android App:** Companion Android build under `android-app/` (v2.2.0) with mobile bottom navigation and Google Sign-In handoff.

---

## Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite 6, Lucide Icons, custom responsive CSS |
| **Backend & AI** | Node.js (Express 5), Vercel Serverless (`/api/chat.js`), `@google/genai` (Gemini) |
| **Auth & Database** | Firebase Authentication (Google Sign-In), Cloud Firestore |
| **Mobile** | Android (`android-app/`, Gradle, minSdk 21 / targetSdk 35) |
| **Hosting** | Vercel (`https://drjibo.vercel.app`) |

---

## Local Development

```bash
npm install      # or bun install
npm run build
npm start        # runs Express on http://localhost:8080 (serves dist/ + /api/chat)
```

For Vite HMR during development:

```bash
npm run dev      # runs on http://localhost:5173 and proxies /api to :8080
```

## Environment Variables

Copy `.env.example` to `.env` and configure (see Vercel **Project Settings → Environment Variables** for deployment):

- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`
- `VITE_FIREBASE_DATABASE_ID` *(use `(default)` for free Spark plan, or your named DB)*
- `GEMINI_API_KEY` *(optional — enables live Gemini responses on `/api/chat`; without it, built-in pediatric triage guidance is used)*

For Android release builds, set `DRJIBO_KEYSTORE_PATH`, `DRJIBO_STORE_PASSWORD`, `DRJIBO_KEY_ALIAS`, and `DRJIBO_KEY_PASSWORD` in your environment.

## Notes

- General AI guidance is informational only and never replaces professional medical diagnosis.
- Custom domain `drjibo.com` can be attached in Vercel **Settings → Domains** and added to **Firebase Authentication → Settings → Authorized domains**.
- `/doctors` falls back to static `src/data/doctors.js` until seeded in Firestore; deploy `firestore.rules` before enabling production doctor/payment workflows.

---

## Author

**Dhilon Ray** — Founder & CEO, [NeoSaver](https://neosaverbd.com/) · Khulna, Bangladesh

- Website: [dhilonray.github.io](https://dhilonray.github.io/)
- GitHub: [@DhilonRay](https://github.com/DhilonRay)
- LinkedIn: [linkedin.com/in/dhilonray](https://www.linkedin.com/in/dhilonray/)
- X: [@dhilon_ray](https://x.com/dhilon_ray)
- Email: [roydhilon@gmail.com](mailto:roydhilon@gmail.com)
