# EV Care Frontend

Expo Router app for EV Care (owners, mechanics, and partner garages) on Android and web.

- Live web portal (Vercel): https://evcare-web.vercel.app
- Public Android download page: https://evcare-web.vercel.app/download
- Backend API (Vercel FastAPI): https://evcare-api.vercel.app
- Database: Neon PostgreSQL
- Auth: Neon Auth (Managed Better Auth); trusted web origin `https://evcare-web.vercel.app`

## Prerequisites

- Node.js 20+ and npm
- Backend running locally on port 8000 with `--host 0.0.0.0` (see [`../Backend/README.md`](../Backend/README.md))
- A Neon project with Neon Auth enabled (Email/Password and Google providers)
- EAS CLI (`npx eas-cli`) and an Expo account with access to `ev-care` (project `cae96096-7749-4e02-bffd-62b5c7eb6e00`)

## 1. Configure environment

Copy `.env.example` to `.env` and fill in your Neon Auth values:

```bash
cp .env.example .env
```

| Variable | Required | Description |
| --- | --- | --- |
| `EXPO_PUBLIC_NEON_AUTH_URL` | yes | Neon Auth base URL for the branch/database, ending in `/auth` |
| `EXPO_PUBLIC_API_URL` | production | Backend base URL. **Leave unset locally** so the app auto-detects the API. |
| `EXPO_PUBLIC_APP_VARIANT` | no | `owner` (default, Android) or `staff` (web portal) |

Local auto-detection (`src/lib/api.ts`): the app reads the Metro/LAN dev host for physical devices (`http://<PC-LAN-IP>:8000`), falls back to `http://10.0.2.2:8000` on Android emulators, and `http://localhost:8000` on web/iOS simulator. Do not leave `EXPO_PUBLIC_API_URL=http://localhost:8000` on a physical phone — `localhost` resolves to the phone itself. Production EAS builds and Vercel web builds set `EXPO_PUBLIC_API_URL=https://evcare-api.vercel.app`.

The backend must listen on all interfaces for a physical phone to reach it:

```powershell
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Keep the phone and PC on the same Wi-Fi and allow Windows Firewall access to ports `8000` and `8081` if needed.

## 2. Install and run locally (Development Client)

Expo Go cannot run the native Neon Auth / custom app redirect flow reliably, so local Android development uses a custom **Development Client** with Fast Refresh.

```bash
npm install
```

First time only (or after adding native modules), build and install the development client APK on your phone/emulator:

```bash
npm run build:dev        # eas build --profile development --platform android
```

Install the resulting APK from the EAS link, then start Metro for the development client:

```bash
npm run dev:client       # start Metro for the installed dev client (scan QR / choose device)
npm run dev:android      # or open directly on an Android emulator / USB device
```

Editing JS/TS now hot-reloads instantly. Rebuild the development client only when native dependencies or app config plugins change.

### Staff web portal locally

```bash
npm run web:staff        # http://localhost:8081, EXPO_PUBLIC_APP_VARIANT=staff
```

Other commands: `npm start` (plain Expo start), `npm run android` (Expo Go fallback, limited), `npm run ios`.

## 3. Automated Android production releases

`.github/workflows/android-release.yml` runs on every push to `main` (and via **Actions → Android Production Release → Run workflow**):

1. Installs dependencies and authenticates EAS using the GitHub secret `EXPO_TOKEN`.
2. Runs `eas build --platform android --profile production --non-interactive --wait --json`. The `production` profile auto-increments the Android `versionCode` (remote) and builds an installable APK for `com.evcare.owner`.
3. Downloads the finished APK and publishes a GitHub Release tagged `android-build-<versionCode>` with asset `ev-care-owner.apk` (latest release flag set).

The API's `GET /app/android/latest` endpoint reads EAS build status live, prefers the permanent GitHub Release asset URL when it exists (HEAD-checked), and falls back to Expo's artifact URL (which expires after roughly 14 days). The public `/download` page polls this endpoint every 20 seconds, and the owner app shows an in-app update banner when the latest release has a higher `versionCode` than the installed build.

Required GitHub secret (repo `Fahad840-dev/Frontend`): `EXPO_TOKEN` — an Expo personal access token created at https://expo.dev/settings/access-tokens.

## Checks

```bash
npm run typecheck   # tsc --noEmit
npm run build:web   # staff static export to dist/
```

## Project structure

```text
.github/workflows/
  android-release.yml   # push to main -> EAS production APK -> GitHub Release
src/
  app/                  # Expo Router routes
    index.tsx           # Auth gate + dashboard
    download.tsx        # public Android APK download / update status page
    auth/native.tsx     # web sign-in bridge for the Android app (Google -> evcare:// deep link)
    reset-password.tsx  # password reset form for Neon Auth email links
    request-mechanic.js # owner requests a mechanic
    tracking.js         # owner tracks mechanic request
    mechanic-requests.js# mechanic job list
    partner-matching.js # owner finds partner garages
    partner-dashboard.js# partner garage jobs
    partner-garage.js   # partner registers garage
  components/           # AuthScreen, DashboardScreen, RequestCard, icons, widgets
  screens/              # owner/, mechanic/, partner/ screens
  lib/                  # auth.ts, neonWeb.ts, api.ts, session.ts, variant.ts
  services/             # API wrapper functions
```

## Roles

- `ev_owner`: add vehicles, post service requests, request/track a mechanic, partner matching, SOS.
- `mechanic`: accept/decline assigned mechanic requests and update status. Signup option `service_center` is normalized to `mechanic`.
- `partner`: register a garage, manage availability, respond to matching requests, share GPS.

Owners need a saved vehicle before creating a service request. Partners need to register a garage before using the partner dashboard.

## Deploy (Vercel)

`vercel.json` exports the static SPA to `dist/` and rewrites all paths to `/index.html`, including `/download`.

```bash
npm run build:web
vercel --prod --yes --scope umt-fyp
```

Set these Vercel Production environment variables before building: `EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_NEON_AUTH_URL` (and optionally `EXPO_PUBLIC_AUTH_WEB_ORIGIN`). Set the same Neon Auth variables in the EAS `production` environment for the Android APK.

After deploying to a new domain, add it to the backend `CORS_ORIGINS` and to the Neon Auth trusted origins (and as the Google OAuth callback origin `{NEON_AUTH_BASE_URL}/callback/google` when using your own Google client), then redeploy the backend.
