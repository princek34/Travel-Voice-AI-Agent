# 🚀 Free Demo App Testing & Shareable Link Guide (₹0 Student Setup)

Voyager AI is now a **single-link installable Progressive Web App (PWA)** — testers can open **ONE HTTPS link** on Android, iPhone, or Desktop, use voice + live Gemini chat, download visual PDF trip cards, and click **"Add to Home Screen / Install App"**.

---

## Option 1: Permanent Free Online Link on Render (Recommended — 2 Minutes, No Card!)

1. Go to **https://render.com** and sign in with **GitHub**.
2. Click **New + → Blueprint** (or **New + → Web Service**).
3. Select your GitHub repo: **`princek34/Travel-Voice-AI-Agent`**.
4. Render detects [`render.yaml`](./render.yaml) and [`Dockerfile`](./Dockerfile) automatically.
5. Paste your **`GEMINI_API_KEY`** in the Environment Variables prompt (never commit it to GitHub!).
6. Click **Apply / Deploy**.
7. Wait ~3–5 minutes. You'll get a permanent shareable HTTPS link like:
   ```
   https://voyager-ai-travel-demo.onrender.com
   ```
8. Send that link to any friend or tester!
   - **Android Chrome:** Tap `⋮ → Install app` (or the Install banner) to install like a real app.
   - **iPhone Safari:** Tap `Share → Add to Home Screen`.
   - **Desktop Chrome/Edge:** Click the Install icon in the address bar.

> **Free Tier Tip:** Render free instances sleep after ~15 minutes of inactivity; the very first load after sleep takes ~30–60s to wake up. All chat/image/weather/currency APIs stay **100% free** (Gemini Free Tier + Open-Meteo + Frankfurter ECB + Wikipedia/Wikimedia Commons).

---

## Option 2: Instant 10-Second Testing Link from Your Laptop (No Deployment)

1. Build the production frontend once:
   ```powershell
   cd frontend
   npm run build
   cd ..
   ```
2. Start the single-link server (serves UI + API + WebSocket on port `8000`):
   ```powershell
   .\.venv\Scripts\python.exe -m uvicorn backend.app.main:app --host 0.0.0.0 --port 8000
   ```
3. In a second terminal, expose a free temporary HTTPS link with **Cloudflare Quick Tunnel** (no account required):
   ```powershell
   cloudflared tunnel --url http://localhost:8000
   ```
   Send the printed `https://xxxx.trycloudflare.com` link to testers!

---

## Option 3: Package as an Installable Android `.apk` Later (Capacitor)

When you're ready to generate an Android APK pointing to your deployed Render URL:
```bash
cd frontend
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap init "Voyager AI" "com.princek34.voyagerai" --web-dir dist
npx cap add android
```
Set `server.url` in `capacitor.config.ts` to your Render HTTPS URL, then run `npx cap sync android && npx cap open android` in Android Studio to build the free APK!
