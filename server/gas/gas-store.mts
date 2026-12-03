// Stores the app's records in a hidden "_db" tab of the Google Sheet: one row per record
// (column A = key, columns B onwards = the record as JSON, split into pieces under the 50,000 character cell limit).
// Photos and mission images go into a Google Drive folder. Every request runs under a script lock, so reads and writes never clash.
import type { KV } from "../store.mts";
declare const SpreadsheetApp: any, DriveApp: any, PropertiesService: any, Utilities: any;

export const DB_SHEET = "_db";
const CHUNK = 40000;
const P = "~"; // every stored cell starts with this, so Sheets never turns a value into a number, date or formula

export type SheetKV = KV & { flush(): void };

export function dbSheet(ss: any) {
  let sh = ss.getSheetByName(DB_SHEET);
  if (!sh) {
    sh = ss.insertSheet(DB_SHEET);
    sh.getRange(1, 1, 1, 2).setValues([["key", "data: managed by the Sunshine Six app, please don't edit or delete this tab"]]);
    sh.setFrozenRows(1);
    sh.hideSheet();
  }
  return sh;
}

export function uploadFolder() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty("UPLOAD_FOLDER_ID");
  if (id) {
    try {
      return DriveApp.getFolderById(id);
    } catch (e) {}
  }
  const f = DriveApp.createFolder("Sunshine Six uploads (app photos, please keep)");
  props.setProperty("UPLOAD_FOLDER_ID", f.getId());
  return f;
}

export function sheetKV(ss: any): SheetKV {
  const sh = dbSheet(ss);
  const lastRow = sh.getLastRow();
  const lastCol = Math.max(sh.getLastColumn(), 2);
  const map = new Map<string, string>(); // key -> JSON text
  const rowOf = new Map<string, number>(); // key -> sheet row
  if (lastRow > 1) {
    const vals = sh.getRange(2, 1, lastRow - 1, lastCol).getValues();
    vals.forEach((row: any[], i: number) => {
      const k = String(row[0]);
      if (!k.startsWith(P)) return;
      let j = "";
      for (let c = 1; c < row.length; c++) {
        const v = String(row[c]);
        if (!v) break;
        j += v.startsWith(P) ? v.slice(1) : v;
      }
      map.set(k.slice(1), j);
      rowOf.set(k.slice(1), i + 2);
    });
  }
  const changed = new Set<string>();
  let deleted = false;
  const rowFor = (k: string) => {
    const j = map.get(k)!;
    const parts: string[] = [];
    for (let i = 0; i < j.length; i += CHUNK) parts.push(P + j.slice(i, i + CHUNK));
    return [P + k, ...parts];
  };
  const write = (r: number, rows: any[][], minWidth: number) => {
    if (!rows.length) return;
    const width = Math.max(minWidth, ...rows.map((x) => x.length));
    const data = rows.map((x) => x.concat(new Array(width - x.length).fill("")));
    if (sh.getMaxColumns() < width) sh.insertColumnsAfter(sh.getMaxColumns(), width - sh.getMaxColumns());
    if (sh.getMaxRows() < r + data.length - 1) sh.insertRowsAfter(sh.getMaxRows(), r + data.length - 1 - sh.getMaxRows());
    sh.getRange(r, 1, data.length, width).setValues(data);
  };

  const kv: SheetKV = {
    async get(k) {
      const v = map.get(k);
      return v === undefined ? null : JSON.parse(v);
    },
    async set(k, v, o) {
      if (o?.onlyIfNew && map.has(k)) return false;
      map.set(k, JSON.stringify(v));
      changed.add(k);
      return true;
    },
    async del(k) {
      if (map.delete(k)) deleted = true;
      changed.delete(k);
    },
    async list(p) {
      return [...map.keys()].filter((k) => k.startsWith(p)).sort();
    },
    async getBin(k) {
      const ref = await kv.get(`sys/file/${k}`);
      if (!ref) return null;
      try {
        const blob = DriveApp.getFileById(ref.id).getBlob();
        return { b64: Utilities.base64Encode(blob.getBytes()), type: ref.type };
      } catch (e) {
        return null;
      }
    },
    async setBin(k, b64, type) {
      const ext = type.split("/")[1] || "jpg";
      const blob = Utilities.newBlob(Utilities.base64Decode(b64), type, k.replace(/[^\w-]+/g, "_") + "." + ext);
      const file = uploadFolder().createFile(blob);
      await kv.set(`sys/file/${k}`, { id: file.getId(), type });
    },
    flush() {
      if (!changed.size && !deleted) return;
      const smallUpdate = !deleted && changed.size <= 25;
      if (smallUpdate) {
        // Update existing rows in place and append new ones at the bottom.
        const fresh: string[] = [];
        for (const k of changed) {
          const r = rowOf.get(k);
          if (r) {
            const row = rowFor(k);
            write(r, [row], lastCol);
          } else fresh.push(k);
        }
        if (fresh.length) write(Math.max(sh.getLastRow(), 1) + 1, fresh.map(rowFor), 2);
      } else {
        // Many changes or deletions: rewrite the whole tab in one go.
        const keys = [...map.keys()].sort();
        const rows = keys.map(rowFor);
        const width = Math.max(2, lastCol, ...rows.map((x) => x.length));
        write(2, rows, width);
        const used = sh.getLastRow();
        if (used > rows.length + 1) sh.getRange(rows.length + 2, 1, used - rows.length - 1, Math.max(width, sh.getLastColumn())).clearContent();
      }
      changed.clear();
      deleted = false;
      SpreadsheetApp.flush();
    },
  };
  return kv;
}
