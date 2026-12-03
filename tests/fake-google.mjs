// Stand-ins for the Google services Apps Script provides, used by the tests and the local preview.
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { createHmac, createHash, randomUUID } from "node:crypto";

const CODE = readFileSync(new URL("../apps-script/Code.js", import.meta.url), "utf8");

// ---------- fake Google services (shared state across runs) ----------
export const props = { ADMIN_PASSWORD: "gas-test-pw-1" };
export const mail = [];
export const drive = new Map();
export const triggers = [];
function makeSheet(name) {
  let cells = []; // rows of values
  let hidden = false;
  let maxRows = 1000, maxCols = 26;
  const sh = {
    name, cells: () => cells, isHidden: () => hidden,
    getName: () => name,
    getLastRow: () => { for (let r = cells.length; r > 0; r--) if ((cells[r - 1] || []).some((v) => v !== "" && v != null)) return r; return 0; },
    getLastColumn: () => { let m = 0; cells.forEach((row) => row.forEach((v, c) => { if (v !== "" && v != null) m = Math.max(m, c + 1); })); return m; },
    getMaxRows: () => maxRows, getMaxColumns: () => maxCols,
    insertRowsAfter: (_a, n) => { maxRows += n; },
    insertColumnsAfter: (_a, n) => { maxCols += n; },
    hideSheet: () => { hidden = true; }, setFrozenRows() {}, autoResizeColumns() {}, getBandings: () => [],
    clearContents: () => { cells = []; },
    getRange(r, c, nr = 1, nc = 1) {
      if (r + nr - 1 > maxRows || c + nc - 1 > maxCols) throw new Error(`Range out of bounds ${r},${c},${nr},${nc} (max ${maxRows}x${maxCols})`);
      const rng = {
        setValues(v) {
          if (v.length !== nr || v.some((row) => row.length !== nc)) throw new Error("setValues size mismatch");
          v.forEach((row, i) => row.forEach((val, j) => {
            if (typeof val === "string" && val.length > 50000) throw new Error("cell over 50000 characters");
            (cells[r - 1 + i] ||= [])[c - 1 + j] = val;
          }));
          return rng;
        },
        getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => {
          const v = (cells[r - 1 + i] || [])[c - 1 + j];
          if (v === undefined || v === null) return "";
          // Sheets turns number-like text into numbers: make sure the app never relies on that.
          if (typeof v === "string" && /^-?\d+(\.\d+)?$/.test(v)) return Number(v);
          return v;
        })),
        clearContent: () => { for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) if (cells[r - 1 + i]) cells[r - 1 + i][c - 1 + j] = ""; return rng; },
        setBackground: () => rng, setFontColor: () => rng, setFontWeight: () => rng, setNumberFormat: () => rng,
        applyRowBanding: () => ({ setFirstRowColor() { return this; }, setSecondRowColor() { return this; } }),
      };
      return rng;
    },
  };
  return sh;
}
export const sheets = new Map([["Sheet1", makeSheet("Sheet1")]]);
const ss = {
  getId: () => "SHEET123", getUrl: () => "https://docs.google.com/spreadsheets/d/SHEET123",
  getSheetByName: (n) => sheets.get(n) || null,
  insertSheet: (n) => { const s = makeSheet(n); sheets.set(n, s); return s; },
  getSheets: () => [...sheets.values()],
  deleteSheet: (s) => sheets.delete(s.getName()),
};
const toSigned = (buf) => Array.from(buf, (x) => (x > 127 ? x - 256 : x));
const toBuf = (arr) => Buffer.from(arr.map((x) => x & 255));
function google() {
  return {
    SpreadsheetApp: { getActiveSpreadsheet: () => ss, openById: () => ss, flush() {}, BandingTheme: { LIGHT_GREY: 1 } },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => props[k] ?? null, setProperty: (k, v) => { props[k] = String(v); } }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    MailApp: { sendEmail: (m) => mail.push(m), getRemainingDailyQuota: () => 100 },
    ContentService: { MimeType: { JSON: "json" }, createTextOutput: (t) => ({ text: t, setMimeType() { return this; } }) },
    DriveApp: {
      createFolder: () => ({ getId: () => "FOLDER1", createFile: (b) => { const id = "F" + drive.size; drive.set(id, b); return { getId: () => id }; } }),
      getFolderById: () => google().DriveApp.createFolder(),
      getFileById: (id) => ({ getBlob: () => drive.get(id) }),
    },
    Utilities: {
      getUuid: () => randomUUID(), sleep() {},
      DigestAlgorithm: { SHA_256: "sha256" }, MacAlgorithm: { HMAC_SHA_256: "sha256" },
      computeDigest: (_a, s) => toSigned(createHash("sha256").update(String(s)).digest()),
      computeHmacSignature: (_a, value, key) => toSigned(createHmac("sha256", toBuf(key)).update(toBuf(value)).digest()),
      base64Encode: (bytes) => toBuf(bytes).toString("base64"),
      base64Decode: (s) => toSigned(Buffer.from(s, "base64")),
      newBlob: (bytes, type, name) => ({ getBytes: () => bytes, type, name }),
    },
    ScriptApp: { getProjectTriggers: () => triggers, deleteTrigger() {}, newTrigger: (f) => ({ timeBased: () => ({ everyMinutes: () => ({ create: () => triggers.push(f) }) }) }) },
    Logger: { log() {} },
    console: { log() {}, error: (...a) => console.error("[script error]", ...a) },
  };
}

// A fresh script run, like each Apps Script execution.
export function run(fn, arg) {
  const ctx = vm.createContext(google());
  vm.runInContext(CODE, ctx);
  return ctx[fn](arg);
}
export function call(method, path, body, token) {
  const res = run("doPost", { postData: { contents: JSON.stringify({ method, path, body, token, base: "https://maroochydore-gif.github.io/sunshine-six" }) } });
  return JSON.parse(res.text);
}

