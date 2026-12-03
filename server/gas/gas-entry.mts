// Google Apps Script entry points for Sunshine Six. Built into apps-script/Code.gs by `npm run build`.
import { installShims, settle } from "./shims.mts";
installShims();

import handler, { scheduledSheetSync } from "../api.mts";
import { setDB } from "../store.mts";
import { setPlatform, type Platform } from "../platform.mts";
import { sheetKV, dbSheet, uploadFolder, DB_SHEET } from "./gas-store.mts";

declare const SpreadsheetApp: any, PropertiesService: any, LockService: any, MailApp: any, ContentService: any, ScriptApp: any, Logger: any;

function spreadsheet() {
  const props = PropertiesService.getScriptProperties();
  let ss: any = null;
  try {
    ss = SpreadsheetApp.getActiveSpreadsheet();
  } catch (e) {}
  if (ss) {
    if (props.getProperty("SHEET_ID") !== ss.getId()) props.setProperty("SHEET_ID", ss.getId());
    return ss;
  }
  const id = props.getProperty("SHEET_ID");
  if (!id) throw new Error("Open the Sunshine Six Google Sheet, then Extensions > Apps Script, and run setup once.");
  return SpreadsheetApp.openById(id);
}

// ---- the report tabs (same layout as before, hot espresso theme) ----
function writeTab(ss: any, name: string, rows: any[][]) {
  if (name === DB_SHEET) return;
  let sh = ss.getSheetByName(name);
  const isNew = !sh;
  if (!sh) sh = ss.insertSheet(name);
  sh.clearContents();
  if (!rows.length) return;
  const width = rows.reduce((m, r) => Math.max(m, r.length), 1);
  const data = rows.map((r) => {
    const a = r.slice();
    while (a.length < width) a.push("");
    return a;
  });
  if (sh.getMaxColumns() < width) sh.insertColumnsAfter(sh.getMaxColumns(), width - sh.getMaxColumns());
  if (sh.getMaxRows() < data.length + 1) sh.insertRowsAfter(sh.getMaxRows(), data.length + 1 - sh.getMaxRows());
  sh.getRange(1, 1, data.length, width).setValues(data);
  const head = name === "Summary" ? sh.getRange(1, 1, 1, 2) : sh.getRange(1, 1, 1, width);
  head.setBackground("#2a1f1a").setFontColor("#f7f2eb").setFontWeight("bold");
  if (name !== "Summary") {
    sh.setFrozenRows(1);
    if (data.length > 1) {
      const body = sh.getRange(2, 1, data.length - 1, width);
      body.setBackground(null).setFontColor("#2a1f1a");
      sh.getBandings().forEach((b: any) => b.remove());
      body.applyRowBanding(SpreadsheetApp.BandingTheme.LIGHT_GREY, false, false).setFirstRowColor("#fffdf9").setSecondRowColor("#f1e7da");
    }
  } else if (data.length > 1) {
    sh.getRange(2, 1, data.length - 1, 1).setFontWeight("bold").setFontColor("#964a2e");
  }
  if (isNew) sh.autoResizeColumns(1, width);
}

function platformFor(ss: any): Platform {
  const props = PropertiesService.getScriptProperties();
  return {
    env: (k) => props.getProperty(k) || "",
    writeTabs(tabs) {
      try {
        tabs.forEach((t) => writeTab(ss, t.name, t.rows || []));
        const blank = ss.getSheetByName("Sheet1");
        if (blank && blank.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(blank);
        return { ok: true };
      } catch (e) {
        return { ok: false, error: String(e) };
      }
    },
    sendEmail(m) {
      try {
        MailApp.sendEmail({ to: m.to, subject: m.subject, htmlBody: m.html, body: m.text, name: m.name, replyTo: m.replyTo });
        return { ok: true };
      } catch (e) {
        return { ok: false, error: "Email failed: " + String(e) };
      }
    },
    sheetUrl: () => ss.getUrl(),
  };
}

const out = (obj: any) => ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);

function withLock<T>(fn: () => T): T {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    return fn();
  } finally {
    lock.releaseLock();
  }
}

/** Every app request arrives here as { method, path, token, body, base }. */
export function doPost(e: any) {
  let env: any = {};
  try {
    env = JSON.parse((e && e.postData && e.postData.contents) || "{}");
  } catch (err) {}
  try {
    const result = withLock(() => {
      const ss = spreadsheet();
      const kv = sheetKV(ss);
      setDB(kv);
      setPlatform(platformFor(ss));
      const method = String(env.method || "GET").toUpperCase();
      const path = "/" + String(env.path || "/").replace(/^\/+/, "");
      const req: any = {
        method,
        url: "https://sunshine-six.app/api" + path,
        headers: {
          get(n: string) {
            n = n.toLowerCase();
            if (n === "authorization") return env.token ? "Bearer " + env.token : null;
            if (n === "x-app-base") return env.base || null;
            return null;
          },
        },
        json() {
          return env.body === undefined || env.body === null ? Promise.reject(new Error("No body")) : Promise.resolve(env.body);
        },
      };
      const res: any = settle(handler(req));
      kv.flush();
      const text: string = settle(res.text());
      return { status: res.status, body: text ? JSON.parse(text) : {} };
    });
    return out(result);
  } catch (err) {
    console.error(err);
    const busy = /lock/i.test(String(err));
    return out({ status: busy ? 503 : 500, body: { error: busy ? "The studio app is busy. Please try again in a moment." : "Something went wrong. Please try again." } });
  }
}

export function doGet() {
  return out({ ok: true, service: "Sunshine Six is running" });
}

/** Runs every 10 minutes: retries queued welcome emails and refreshes the report tabs. */
export function timer() {
  withLock(() => {
    const ss = spreadsheet();
    const kv = sheetKV(ss);
    setDB(kv);
    setPlatform(platformFor(ss));
    const r = settle(scheduledSheetSync());
    kv.flush();
    console.log("Sunshine Six timer", JSON.stringify(r));
  });
}

/** Run once from the Apps Script editor (choose "setup" in the function menu, then Run) and allow the permissions. */
export function setup() {
  const props = PropertiesService.getScriptProperties();
  const ss = spreadsheet();
  dbSheet(ss);
  uploadFolder();
  if (!props.getProperty("SESSION_SECRET")) {
    let s = "";
    for (let i = 0; i < 3; i++) s += (globalThis as any).Utilities.getUuid().replace(/-/g, "");
    props.setProperty("SESSION_SECRET", s);
  }
  for (const t of ScriptApp.getProjectTriggers()) if (t.getHandlerFunction() === "sunshineSixTimer") ScriptApp.deleteTrigger(t);
  ScriptApp.newTrigger("sunshineSixTimer").timeBased().everyMinutes(10).create();
  MailApp.getRemainingDailyQuota();
  const msg = props.getProperty("ADMIN_PASSWORD")
    ? "Setup done. Now click Deploy > New deployment > Web app (Execute as: Me, Who has access: Anyone)."
    : "Setup done, but ADMIN_PASSWORD is missing. Add it in Project Settings > Script properties, then deploy.";
  Logger.log(msg);
  return msg;
}
