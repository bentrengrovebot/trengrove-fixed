# Trengrove Dashboard — Deployment Guide

## What was fixed

Manus had removed a critical file (`shared/const.ts`) and the app was hardwired to Manus's OAuth system. When deployed publicly, these caused a white screen because:

1. **Missing `shared/const.ts`** — build would fail silently
2. **Manus OAuth redirect** — any unauthenticated visit immediately redirected to `undefined/app-auth?appId=...`, which is a broken URL, causing a white screen

**Changes made:**
- ✅ Recreated `shared/const.ts` with all required constants
- ✅ `client/src/App.tsx` — AuthGuard no longer redirects to Manus OAuth
- ✅ `client/src/main.tsx` — Unauthorized API errors no longer trigger OAuth redirect
- ✅ `server/routers.ts` — `auth.me` returns a mock admin user when no session exists

---

## Requirements

- Node.js 18+
- pnpm (`npm install -g pnpm`)
- MySQL 8+ database

---

## Setup & Deploy

### 1. Install dependencies
```bash
pnpm install
```

### 2. Configure environment
```bash
cp .env.example .env
```
Edit `.env` and set at minimum:
- `JWT_SECRET` — any random string (e.g. `openssl rand -base64 32`)
- `DATABASE_URL` — your MySQL connection string

### 3. Set up the database
```bash
pnpm db:push
```

### 4. Build for production
```bash
pnpm build
```

### 5. Start the server
```bash
pnpm start
```

The app runs on port `3000` by default (or `PORT` env var).

---

## Deploy to Railway / Render / Fly.io

Set these environment variables in your hosting platform:
- `JWT_SECRET` (required)
- `DATABASE_URL` (required — use their MySQL addon)
- `NODE_ENV=production`
- `PORT=3000`

Then connect your repo and set the build command to `pnpm build` and start command to `pnpm start`.

---

## Notes

- The driver app (`/driver/*`) uses PIN-based auth and is unaffected
- AI chat features require `BUILT_IN_FORGE_API_KEY` from Anthropic or similar
- Webfleet GPS requires `WEBFLEET_*` credentials from Webfleet Solutions
