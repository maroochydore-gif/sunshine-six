// Runs the built apps-script/Code.js the way Google Apps Script does: a fresh script run for every request,
// with stand-ins for SpreadsheetApp, DriveApp, MailApp and friends. Data persists only through the fake sheet.
import { props, mail, triggers, sheets, run, call } from "./fake-google.mjs";

let pass = 0, failN = 0;
const ok = (c, label, extra = "") => { if (c) { pass++; console.log("PASS", label); } else { failN++; console.log("FAIL", label, extra); } };

ok(String(run("setup")).startsWith("Setup done. Now"), "setup runs and finds the admin password");
ok(props.SESSION_SECRET && props.SESSION_SECRET.length >= 64, "setup creates a session secret");
ok(triggers.includes("sunshineSixTimer"), "setup adds the 10 minute timer");
ok(sheets.get("_db")?.isHidden(), "data tab is created and hidden");
ok(JSON.parse(run("doGet").text).ok, "health check answers");

let r = call("GET", "/public");
ok(r.status === 200 && r.body.settings, "public info loads", JSON.stringify(r).slice(0, 200));
r = call("POST", "/admin/login", { email: "maroochydore@studiopilates.com", password: "nope" });
ok(r.status === 401, "wrong admin password rejected");
r = call("POST", "/admin/login", { email: "maroochydore@studiopilates.com", password: "gas-test-pw-1", name: "Tash" });
ok(r.status === 200 && r.body.token, "admin login works", JSON.stringify(r));
const A = r.body.token;
r = call("GET", "/admin/data", null, A);
ok(r.status === 200 && r.body.settings, "admin data loads in a new run (token survives)");
r = call("PUT", "/admin/settings", { ...r.body.settings, registrationOpen: true, previewDate: r.body.settings.startDate }, A);
ok(r.status === 200, "settings save");

const reg = { firstName: "Gussie", email: "gussie@example.com", mobile: "0412 000 111", clientType: "member", privacyAccepted: true, classDays: ["Mon"], classTimes: ["Morning (7 to 10am)"], instagram: "", leaderboardConsent: true, photoConsent: true };
r = call("POST", "/register", reg);
ok(r.status === 200 && r.body.token, "participant signs up", JSON.stringify(r));
ok(mail.length === 1 && mail[0].to === "gussie@example.com" && mail[0].htmlBody.includes("https://maroochydore-gif.github.io/sunshine-six/#/home"), "welcome email sent with the GitHub Pages link", JSON.stringify(mail[0] || {}).slice(0, 300));
r = call("POST", "/register", reg);
ok(r.status === 409, "duplicate sign-up blocked (data persisted in sheet)");
r = call("POST", "/login", { email: "gussie@example.com", mobile: "0412000111" });
ok(r.status === 200, "participant logs in");
const P = r.body.token;
r = call("GET", "/me", null, P);
ok(r.status === 200, "dashboard loads", JSON.stringify(r).slice(0, 200));

// photo mission + private file
const mission = (r.body.missions || []).find((m) => m.kind === "always" && m.category === "photo") || (r.body.missions || [])[0];
const png = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
r = call("POST", "/me/submit", { missionId: mission?.id, photo: png, ownPhotoConfirmed: true, shareConsent: false }, P);
ok(r.status === 200 && r.body.id, "photo mission submits", JSON.stringify(r).slice(0, 300));
r = call("GET", "/admin/data", null, A);
const sub = (r.body.submissions || [])[0] || {};
ok(sub && sub.photo, "admin sees the submission");
r = call("GET", "/file/" + encodeURIComponent(sub.photo), null, A);
ok(r.status === 200 && "data:" + r.body.type + ";base64," + r.body.data === png, "photo comes back from Drive intact");
r = call("GET", "/file/" + encodeURIComponent(sub.photo), null, null);
ok(r.status === 403, "photo is private without a login");

// lots of data, big values, then deletion
r = call("POST", "/admin/demo/load", {}, A);
ok(r.status === 200, "demo data loads", JSON.stringify(r).slice(0, 200));
r = call("GET", "/admin/data", null, A);
const n = (r.body.participants || []).length;
ok(n > 5, "demo participants persist", String(n));
r = call("POST", "/admin/scorecards/generate", { week: 1 }, A);
ok(r.status === 200, "scorecard snapshot saves");
r = call("POST", "/admin/sheet/sync", {}, A);
ok(r.status === 200 && r.body.ok, "report tabs written", JSON.stringify(r));
ok(sheets.get("Participants") && sheets.get("Summary") && !sheets.get("Sheet1"), "Participants and Summary tabs exist, blank Sheet1 removed");
r = call("POST", "/admin/demo/clear", {}, A);
ok(r.status === 200 && r.body.removed > 0, "demo data clears", JSON.stringify(r));
r = call("GET", "/admin/data", null, A);
ok((r.body.participants || []).length === 1 && r.body.participants[0].email === "gussie@example.com", "only the real participant is left");
r = call("GET", "/me", null, P);
ok(r.status === 200, "participant still works after clean-up");

// a value bigger than one cell
r = call("PUT", "/admin/settings", { welcomeEmailBody: "Hello {client_name}! " + "x".repeat(4900) }, A);
ok(r.status === 200, "large settings save");
const big = "y".repeat(120000);
r = call("POST", "/admin/missions", { title: "Big one", kind: "weekly", week: 1, category: "text", points: 5, description: big.slice(0, 3000), published: true }, A);
ok(r.status === 200 || r.status === 400, "mission save answers", JSON.stringify(r).slice(0, 200));

r = call("POST", "/admin/restore", { data: { data: { "imp/BIGTEST": { id: "BIGTEST", note: big } } } }, A);
ok(r.status === 200 && r.body.restored === 1, "record over the cell limit saves", JSON.stringify(r));
const bigRow = sheets.get("_db").cells().find((row) => row && row[0] === "~imp/BIGTEST");
ok(bigRow && bigRow.filter((v) => v).length >= 4, "big record is split across several cells");
r = call("GET", "/admin/backup", null, A);
ok(r.body.data["imp/BIGTEST"]?.note === big, "big record reads back intact in a new run");

run("sunshineSixTimer");
ok(true, "timer runs without errors");
r = call("GET", "/nope");
ok(r.status === 404, "unknown route returns 404");

// Data tab: every stored cell starts with "~", so Sheets can't change it
const cells = sheets.get("_db").cells().slice(1).flat().filter((v) => v !== "" && v != null);
ok(cells.every((v) => typeof v === "string" && v.startsWith("~")), "all stored cells are protected text");

console.log(`\n${pass} passed, ${failN} failed`);
process.exit(failN ? 1 : 0);
