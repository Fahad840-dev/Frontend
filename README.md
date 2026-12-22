# EV Care Frontend

Expo Router app for EV Care (owners, mechanics, and partner garages) running on web, Android, and iOS.

- Live web app (Vercel): https://evcare-web.vercel.app
- Backend API (Vercel FastAPI): https://evcare-api.vercel.app
- Database: Neon PostgreSQL
- Firebase authorized domain: `https://evcare-web.vercel.app`

## Prerequisites

- Node.js 20+ and npm
- Backend running locally at `http://localhost:8000` for local development (see [`../Backend/README.md`](../Backend/README.md))
- A Firebase project with **Email/Password** sign-in enabled

## 1. Configure environment

Copy `.env.example` to `.env` and fill in your Firebase Web app values:

```bash
cp .env.example .env
```

| Variable | Required | Description |
| --- | --- | --- |
| `EXPO_PUBLIC_FIREBASE_API_KEY` | yes | Firebase Web API key |
| `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN` | yes | `<project-id>.firebaseapp.com` |
| `EXPO_PUBLIC_FIREBASE_PROJECT_ID` | yes | Firebase project ID |
| `EXPO_PUBLIC_FIREBASE_APP_ID` | yes | Firebase Web app ID |
| `EXPO_PUBLIC_API_URL` | production | Backend base URL. Leave unset locally to auto-detect. |

Local auto-detection (`src/lib/api.ts`): web uses `http://localhost:8000`, Android emulator uses `http://10.0.2.2:8000`, and Expo Go on a phone uses `http://<PC-LAN-IP>:8000`. For production, set `EXPO_PUBLIC_API_URL=https://evcare-api.vercel.app`.

## 2. Install and run

```bash
npm install
npm run web        # http://localhost:8081
```

Other commands: `npm start` (choose platform), `npm run android`, `npm run ios`.

For a physical phone, keep it on the same Wi-Fi as your PC or set `EXPO_PUBLIC_API_URL=http://<PC-LAN-IP>:8000`. When opening the web app from another LAN device, add `http://<PC-LAN-IP>:8081` to the backend `CORS_ORIGINS`.

## Checks

```bash
npm run typecheck   # tsc --noEmit
npm run build:web   # static export to dist/
```

## Project structure

```text
src/
  app/                  # Expo Router routes
    index.tsx           # Auth gate + dashboard
    request-mechanic.js # owner requests a mechanic
    tracking.js         # owner tracks mechanic request
    mechanic-requests.js# mechanic job list
    partner-matching.js # owner finds partner garages
    partner-dashboard.js# partner garage jobs
    partner-garage.js   # partner registers garage
  components/           # AuthScreen, DashboardScreen, RequestCard, icons, widgets
  screens/              # owner/, mechanic/, partner/ screens
  lib/                  # firebase.ts, api.ts, session.ts
  services/             # API wrapper functions
```

## Roles

- `ev_owner`: add vehicles, post service requests, request/track a mechanic, partner matching, SOS.
- `mechanic`: accept/decline assigned mechanic requests and update status. Signup option `service_center` is normalized to `mechanic`.
- `partner`: register a garage, manage availability, respond to matching requests, share GPS.

Owners need a saved vehicle before creating a service request. Partners need to register a garage before using the partner dashboard.

## Deploy (Vercel)

`vercel.json` exports the static SPA to `dist/` and rewrites all paths to `/index.html`.

```bash
npm run build:web
vercel --prod --yes
```

Set these Vercel Production environment variables before building: `EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_FIREBASE_API_KEY`, `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN`, `EXPO_PUBLIC_FIREBASE_PROJECT_ID`, `EXPO_PUBLIC_FIREBASE_APP_ID`.

After deploying to a new domain, add it to Firebase Authentication -> Settings -> Authorized domains and to the backend `CORS_ORIGINS`, then redeploy the backend.
