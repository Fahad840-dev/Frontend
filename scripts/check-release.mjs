import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { parseEnv } from "node:util";

const web = (process.env.EXPO_PUBLIC_AUTH_WEB_ORIGIN || "").replace(/\/+$/, "");
if (process.argv.includes("--live")) assert(web.startsWith("https://"), "Set EXPO_PUBLIC_AUTH_WEB_ORIGIN for live checks");
const local = {};
if (!process.argv.includes("--live") && !process.env.VERCEL) {
  for (const name of [".env",".env.production",".env.local",".env.production.local"]) {
    if (existsSync(name)) Object.assign(local,parseEnv(readFileSync(name,"utf8")));
  }
}
const api = (process.env.EXPO_PUBLIC_API_URL || local.EXPO_PUBLIC_API_URL || "").replace(/\/+$/, "");
assert(api, "Set EXPO_PUBLIC_API_URL before exporting the release");
const auth = process.env.EXPO_PUBLIC_NEON_AUTH_URL || local.EXPO_PUBLIC_NEON_AUTH_URL;
const routes = ["garage","stations","tracking","partner-garage","reset-password","download","workspace","jobs","history","statements","accounts","rules","station-map","maintenance","invoices","station","applications", "request-mechanic", "partner-matching", "mechanic-requests", "partner-dashboard", "roadside", "pricing"];
const assets = "dist/_expo/static/js/web/";
const files = readdirSync(assets);
const index = readFileSync("dist/index.html", "utf8");
for (const route of routes) {
  assert(files.some(name => name.startsWith(route + "-")), "Missing route " + route);
}
const entry = index.match(/src="([^"]+\/entry-[^"]+\.js)"/)?.[1];
assert(entry && files.includes(entry.split("/").pop()), "Missing entry script");
const bundle = files.map(name => readFileSync(assets + name, "utf8")).join("\n");
assert(bundle.includes(api), "Missing production API URL");
if (auth) assert(bundle.includes(auth), "Missing configured Neon Auth URL");
assert(bundle.includes("/auth/roles/switch"), "Missing role switcher");
assert(!bundle.includes("Try a demo booking") && !bundle.includes("Demo stations"), "Demo UI still bundled");
assert(bundle.includes("/admin/pending-staff"), "Missing staff approval code");
assert(bundle.includes("https://") && /https:\/\/[^"\s]+\/auth["']/.test(bundle), "Missing auth URL");
assert(!bundle.includes("postgresql://"), "Database connection string in client bundle");
console.log("Export checked for dispatch routes, entry script and service URLs");

async function request(url, options = {}, expected = 200) {
  const res = await fetch(url, {redirect:"error",signal:AbortSignal.timeout(20000),...options});
  assert.equal(res.status, expected, url + " returned " + res.status);
  return res;
}
if (process.argv.includes("--live")) {
  const ready = await request(api + "/ready?release=" + Date.now(), {cache:"no-store"});
  assert.equal((await ready.json()).schema, "019_flexible_vehicle_profiles");
  await request(api + "/estimates/provider/offline", {method:"POST"}, 401);
  await request(api + "/stations/reports", {}, 401);
  const cors = await request(api + "/auth/sync", {
    method: "OPTIONS",
    headers: {Origin:web,"Access-Control-Request-Method":"POST","Access-Control-Request-Headers":"authorization,content-type"}
  });
  assert.equal(cors.headers.get("access-control-allow-origin"), web);
  for (const path of ["/admin/overview","/admin/accounts","/admin/rules","/maintenance","/auth/roles","/auth/admin/pending-staff","/notifications","/roadside/requests","/partner-matching/dashboard","/estimates"]) {
    await request(api + path, {}, 401);
  }
  const home = await (await request(web + "/")).text();
  const liveEntry = home.match(/src="([^"]+\/entry-[^"]+\.js)"/)?.[1];
  assert(liveEntry, "No production entry script");
  const script = await request(new URL(liveEntry,web));
  assert(script.headers.get("content-type")?.includes("javascript"), "Asset incorrectly rewritten");
  for (const path of routes) {
    const page = await (await request(web + "/" + path)).text();
    assert(page.includes(liveEntry), "Broken deep link " + path);
  }
  console.log("Live API schema, CORS, anonymous access checks and web deep links passed");
}
