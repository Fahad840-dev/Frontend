# EV Care web app

One Expo Router web build serves owners, mechanics, workshops, roadside partners, station operators and administrators. Use Node.js 24 and npm in this directory.

For the prepared two-repository workspace, run node run-local.mjs from the parent folder and use http://localhost:8082. The standalone instructions below use different ports.

## Run locally

1. Start the EV Care API on port 8000. Copy .env.example to .env on a fresh checkout and enter the same Neon Auth URL used by the API.
2. In Neon Auth enable email/password and Google. Enable email OTP for verification codes. Add http://localhost:8081 and the production web origin to trusted domains. For custom Google credentials, register the callback URI displayed by Neon in the Google OAuth client. The browser returns to the web origin after sign-in.
3. Run `npm ci` and `npm run web`. Open http://localhost:8081. Use two separate browser profiles for the owner and provider.

## Try stations and GPS

As a station operator, add a charging connector, a swapping network, or both. Specify the EV types and contact details. As an owner, open Charging stations, select a service or connector and choose Report a problem on a station card. The admin workspace lists reports and review history.

On an approved active job, start the journey or work, then choose Share current position or Start live sharing. Allow precise GPS access over HTTPS or localhost. Automatic updates pause in hidden tabs and send a fresh reading on reconnect while the page is active. Leaving the jobs page stops sharing. The owner can open the journey to see the last reported position. Get directions opens Google Maps for navigation.

## Check and deploy

```sh
npm run typecheck
node --test scripts/web-regression.cjs
npm run build:web
node scripts/check-release.mjs
npm run test:web-navigation
node scripts/web-navigation.mjs --stations
node scripts/web-navigation.mjs --mechanic
node scripts/web-navigation.mjs --verification
```

Navigation tests use a temporary browser profile and mock API responses. Set CHROME_BIN to a Chromium executable if Edge on Windows or chromium on Linux is unavailable.

## AWS deployment handoff

Use the Expo app under `src/app`. The separate `web/src` mechanic prototype stores sample appointments in the browser. The active staff routes use the shared API.

1. Deploy the [backend](https://github.com/Fahad840-dev/Backend) first. Its Compose defaults are for development. Use private PostgreSQL storage with persistent volumes and unique credentials. Set CORS_ORIGINS and NEON_AUTH_TRUSTED_ORIGIN to the public HTTPS web origin. Register that origin with Neon Auth and confirm the API returns ready at `/ready`.
2. Set EXPO_PUBLIC_API_URL to the HTTPS API base, EXPO_PUBLIC_NEON_AUTH_URL to the Neon Auth base URL and EXPO_PUBLIC_AUTH_WEB_ORIGIN to the HTTPS site origin. These values are public and embedded during the build. Rebuild after changing them.
3. Run `npm ci`, `npm run build:web` and `node scripts/check-release.mjs`. Serve `dist/` over HTTPS. Configure the web server to return `index.html` for client routes such as `/garage` and `/workspace`. Route API requests separately.

Run `node scripts/check-release.mjs --live` with the production variables in the shell to check readiness, CORS and deep links. Also test registration, verification, sign-out, email login and Google login with real accounts on the published domain. If sign-in fails, check the trusted origins and that both repositories use the same Auth project.
