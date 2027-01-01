# Dr. Jibo — Pediatric Telehealth & AI Child Health Helper

A pediatric-focused health tech web app where parents can:
- Browse verified kids' specialists by focus area, availability, and language
- Book online video calls or in-clinic visits with saved child profiles
- Join a calm online video consultation room with camera/mic preview, live notes, and vital readings
- Ask **Jibo AI Helper** general child health questions with emergency red-flag alerts and instant doctor suggestions
- Sign in with Google (Firebase Auth) and sync visits, child profiles, AI history, and call logs in Cloud Firestore

## Local Development

```bash
bun install      # or npm install
npm run build
npm start        # runs Express on http://localhost:8080 (serves dist/ + /api/chat)
```

For Vite HMR during development:
```bash
npm run dev      # runs on http://localhost:5173 and proxies /api to :8080
```

## Deploying to Vercel (`drjibo`)

This repository includes `vercel.json` and the serverless endpoint `/api/chat.js`.

1. Push this folder to GitHub (e.g., `drjibo`) and import it in Vercel.
2. In Vercel **Settings → Domains**, add `drjibo.com` and `www.drjibo.com`, and configure the DNS records Vercel shows you at **Hostmight**.
3. Add these Environment Variables in **Vercel Project Settings → Environment Variables** (see `.env.example`):
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_STORAGE_BUCKET`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - `VITE_FIREBASE_APP_ID`
   - `VITE_FIREBASE_DATABASE_ID` (use `(default)` for free Spark plan, or your named DB)
   - `GEMINI_API_KEY` *(optional — enables live Gemini 2.5 Flash responses on `/api/chat`; without it, `/api/chat` uses built-in pediatric triage guidance)*
4. Add `drjibo.com` and `www.drjibo.com` to **Firebase Authentication → Settings → Authorized domains**.
5. Deploy `firestore.rules` to your Firestore database (audited to **4/5**).

## Notes
- `/doctors` currently reads from static `src/data/doctors.js`. Before enabling real payments or a doctor portal, seed `/doctors/{doctorId}` in Firestore and enforce catalog-verified fees/metadata in `firestore.rules` or via a server-side booking endpoint.
- General AI guidance is informational only and never replaces professional medical diagnosis.
