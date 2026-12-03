// End-to-end API test against the real handler with an in-memory store.
import { memoryKV } from "./store.bundle.mjs";
globalThis.__SS_KV = memoryKV();
// Note: api.bundle.mjs has its own copy of the test platform (emails and sheet tabs are recorded, not sent).
process.env.ADMIN_PASSWORD = "local-test-pw-123";
process.env.SESSION_SECRET = "local-test-secret";
const { default: handler } = await import("./api.bundle.mjs");

let pass = 0, failN = 0;
const ok = (cond, label, extra = "") => { if (cond) { pass++; console.log("PASS", label); } else { failN++; console.log("FAIL", label, extra); } };
async function call(method, path, body, token) {
  const headers = { "content-type": "application/json" };
  if (token) headers.authorization = "Bearer " + token;
  const res = await handler(new Request("https://example.test/api" + path, { method, headers, body: body ? JSON.stringify(body) : undefined }), { waitUntil: (p) => p });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

let r = await call("GET", "/public");
ok(r.status === 200, "public info loads", JSON.stringify(r.data).slice(0, 200));

// Admin account
r = await call("POST", "/admin/login", { email: "maroochydore@studiopilates.com", password: "wrong" });
ok(r.status === 401, "admin login rejects wrong password");
r = await call("POST", "/admin/login", { email: "someone@else.com", password: "local-test-pw-123" });
ok(r.status === 401, "admin login rejects non-admin email");
r = await call("POST", "/admin/login", { email: "Maroochydore@StudioPilates.com", password: "local-test-pw-123", name: "Tash" });
ok(r.status === 200 && r.data.token, "admin login works for maroochydore@studiopilates.com", JSON.stringify(r.data));
const A = r.data.token;
r = await call("GET", "/admin/data");
ok(r.status === 401, "admin data blocked without login");
r = await call("GET", "/admin/data", null, A);
ok(r.status === 200, "admin data loads", JSON.stringify(r.data).slice(0, 200));
const settings = r.data.settings || r.data.s;

// Open registration for testing in case the preview date/closed flag blocks it
if (settings) {
  r = await call("PUT", "/admin/settings", { ...settings, registrationOpen: true }, A);
  ok(r.status === 200, "admin can save settings", JSON.stringify(r.data).slice(0, 200));
}

// Participant flow
const reg = { firstName: "Testy", email: "testy@example.com", mobile: "0412 345 678", clientType: "member", privacyAccepted: true,
  classDays: ["Mon", "Wed"], classTimes: ["Morning (7 to 10am)"], instagram: "@testy", leaderboardConsent: true, photoConsent: true };
r = await call("POST", "/register", reg);
ok(r.status === 200 && r.data.token, "participant can sign up", JSON.stringify(r.data));
r = await call("POST", "/register", reg);
ok(r.status === 409, "duplicate sign-up blocked");
r = await call("POST", "/register", { ...reg, email: "bad", mobile: "0499 999 999" });
ok(r.status === 400, "bad email rejected");
r = await call("POST", "/login", { email: "testy@example.com", mobile: "0412345678" });
ok(r.status === 200 && r.data.token, "participant can log in");
const P = r.data.token;
r = await call("POST", "/login", { email: "testy@example.com", mobile: "0400000000" });
ok(r.status === 401, "login with wrong mobile rejected");
r = await call("GET", "/me", null, P);
ok(r.status === 200, "participant dashboard loads", JSON.stringify(r.data).slice(0, 200));
r = await call("PUT", "/me", { classDays: ["Tue"] }, P);
ok(r.status === 200, "participant can update profile", JSON.stringify(r.data).slice(0, 200));
r = await call("GET", "/me", null, "garbage.token");
ok(r.status === 401, "bad participant token rejected");
r = await call("GET", "/admin/data", null, P);
ok(r.status === 401, "participant token can't open admin");

// Admin tools
r = await call("POST", "/demo/load".replace("/demo", "/admin/demo"), {}, A);
ok(r.status === 200, "demo data loads", JSON.stringify(r.data).slice(0, 200));
r = await call("GET", "/admin/data", null, A);
const pid = (r.data.participants || []).find((p) => p.email === "testy@example.com")?.id;
ok(r.status === 200 && pid, "admin sees the new participant");
r = await call("POST", `/admin/attendance/${pid}/add`, { date: settings?.startDate || "2026-12-08", time: "07:00", className: "Reformer", reason: "Confirmed in Mindbody" }, A);
ok(r.status === 200, "admin can add attendance", JSON.stringify(r.data).slice(0, 200));
r = await call("POST", "/admin/import/preview", { rows: [{ name: "Testy", email: "testy@example.com", date: "08/12/2026", time: "7:00 AM", className: "Reformer" }], confirmAttendedOnly: true }, A);
ok(r.status === 200, "Mindbody import preview works", JSON.stringify(r.data).slice(0, 200));
r = await call("GET", "/admin/scorecards", null, A);
ok(r.status === 200, "scorecards load", JSON.stringify(r.data).slice(0, 150));
r = await call("POST", "/admin/messages/generate", { trigger: "scorecard", week: 1 }, A);
ok(r.status === 200 || r.status === 400, "message generator responds cleanly", JSON.stringify(r.data).slice(0, 200));
r = await call("GET", "/admin/email/preview", null, A);
ok(r.status === 200, "welcome email preview works", JSON.stringify(r.data).slice(0, 150));
r = await call("GET", "/admin/sheet/info", null, A);
ok(r.status === 200, "Google Sheet info loads", String(r.status));
r = await call("POST", "/admin/sheet/sync", {}, A);
ok(r.status === 200 && r.data.ok, "sheet sync writes the report tabs", JSON.stringify(r.data).slice(0, 200));
r = await call("GET", "/admin/backup", null, A);
ok(r.status === 200 && r.data.data, "backup export works");
const backup = r.data;
r = await call("POST", "/admin/demo/clear", {}, A);
ok(r.status === 200, "demo data clears", JSON.stringify(r.data).slice(0, 200));
r = await call("GET", "/me", null, P);
ok(r.status === 200, "real participant still there after demo clear");
r = await call("POST", "/admin/restore", { data: backup }, A);
ok(r.status === 200 && r.data.restored > 0, "backup restore works", JSON.stringify(r.data));
r = await call("POST", "/admin/demo/clear", {}, A);
r = await call("GET", "/nope");
ok(r.status === 404, "unknown route returns 404");

const { scheduledSheetSync } = await import("./api.bundle.mjs");
const s = await scheduledSheetSync();
ok(s && !String(JSON.stringify(s)).includes("Error"), "scheduled sheet sync runs", JSON.stringify(s));

console.log(`\n${pass} passed, ${failN} failed`);
process.exit(failN ? 1 : 0);
