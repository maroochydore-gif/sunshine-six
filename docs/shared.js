// Shared helpers for the participant and admin apps.
const APP_NAME = "Sunshine Six";

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

/** Web address of these pages, e.g. https://maroochydore-gif.github.io/sunshine-six */
const APP_BASE = location.origin + location.pathname.replace(/\/[^/]*$/, "");

/**
 * Calls the Sunshine Six back end (the Google Apps Script web app set in config.js).
 * Everything is sent as one plain-text POST so the browser can talk to Google directly.
 */
async function api(path, { method = "GET", body, token } = {}) {
  const url = window.SUNSHINE_SIX_API;
  if (!url) throw new Error("The app isn't connected to its Google Apps Script yet (config.js).");
  let res;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ method, path, body, token: token || undefined, base: APP_BASE }),
      redirect: "follow",
    });
  } catch (e) {
    throw new Error("Can't reach the server. Check your connection and try again.");
  }
  const reply = await res.json().catch(() => null);
  if (!reply || typeof reply.status !== "number") throw new Error("The server didn't answer properly. Please try again.");
  const data = reply.body || {};
  if (reply.status >= 400) {
    const err = new Error(data.error || "Something went wrong.");
    err.status = reply.status;
    throw err;
  }
  return data;
}

/** Photos and mission images: <img data-file="key"> is filled in automatically. */
const fileCache = new Map();
// The admin page keeps its login in A, the participant app in S (both defined by the page's own script).
const fileToken = () => (typeof A !== "undefined" && A.token) || (typeof S !== "undefined" && S.token) || "";
function fileSrc(key) {
  if (!fileCache.has(key)) {
    const p = api("/file/" + encodeURIComponent(key), { token: fileToken() }).then((f) => `data:${f.type};base64,${f.data}`);
    p.catch(() => fileCache.delete(key));
    fileCache.set(key, p);
  }
  return fileCache.get(key);
}
function hydrateFiles(root = document) {
  root.querySelectorAll("img[data-file]:not([data-loaded])").forEach((img) => {
    img.dataset.loaded = "1";
    fileSrc(img.dataset.file)
      .then((src) => {
        img.src = src;
        if (img.dataset.full !== undefined) img.dataset.full = src;
      })
      .catch(() => {});
  });
}
new MutationObserver(() => hydrateFiles()).observe(document.documentElement, { childList: true, subtree: true });

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
function fmtDate(ymd, withDay = false) {
  if (!ymd) return "";
  const [y, m, d] = ymd.slice(0, 10).split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return `${withDay ? DAYS[dt.getUTCDay()] + " " : ""}${d} ${MONTHS[m - 1]}${withDay ? "" : " " + y}`;
}
function fmtDateTime(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  return d.toLocaleString("en-AU", { timeZone: "Australia/Brisbane", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
}
function daysBetween(a, b) {
  return Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
}
function weekRange(w, s) {
  const start = new Date(Date.parse(s.startDate) + (w - 1) * 7 * 86400000).toISOString().slice(0, 10);
  let end = new Date(Date.parse(start) + 6 * 86400000).toISOString().slice(0, 10);
  if (end > s.endDate) end = s.endDate;
  return { start, end };
}

function toast(msg, ms = 2600) {
  let t = $("#toast");
  if (!t) {
    t = document.createElement("div");
    t.id = "toast";
    document.body.appendChild(t);
  }
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(t._h);
  t._h = setTimeout(() => t.classList.remove("show"), ms);
}

function ring(value, max, { size = 120, stroke = 10, label = "", sub = "", color = "var(--terra)", big = false } = {}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = max > 0 ? Math.min(value / max, 1) : 0;
  return `<div class="ring-wrap"><div class="ring ${big ? "big" : ""}" style="width:${size}px;height:${size}px">
    <svg width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--sand)" stroke-width="${stroke}"/>
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - pct)}" style="transition:stroke-dashoffset .8s"/></svg>
    <div class="val"><b>${value}<span style="font-size:.5em;color:var(--muted)">/${max}</span></b>${sub ? `<small>${esc(sub)}</small>` : ""}</div></div>
    ${label ? `<div class="ring-label">${esc(label)}</div>` : ""}</div>`;
}

/** Resize an image file in the browser so uploads stay small and fast on mobile data. */
function compressImage(file, maxDim = 1600, quality = 0.82) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith("image/")) return reject(new Error("Please choose an image file."));
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Couldn't read that file."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("That image couldn't be opened. Try a JPG or PNG."));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const cv = document.createElement("canvas");
        cv.width = Math.round(img.width * scale);
        cv.height = Math.round(img.height * scale);
        cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
        resolve(cv.toDataURL("image/jpeg", quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function downloadFile(name, content, type = "text/csv;charset=utf-8") {
  const blob = content instanceof Blob ? content : new Blob([content], { type });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 500);
}

function toCSV(rows, cols) {
  const q = (v) => {
    const s = v === null || v === undefined ? "" : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [cols.map((c) => q(c.label)).join(","), ...rows.map((r) => cols.map((c) => q(typeof c.get === "function" ? c.get(r) : r[c.get])).join(","))].join("\n");
}

/** Small RFC 4180 CSV parser (handles quotes, commas and newlines inside fields). */
function parseCSV(text) {
  const rows = [];
  let row = [], field = "", i = 0, q = false;
  text = text.replace(/^﻿/, "");
  while (i < text.length) {
    const c = text[i];
    if (q) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; } else q = false;
      } else field += c;
    } else if (c === '"') q = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field); rows.push(row); row = []; field = "";
    } else field += c;
    i++;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  return rows.filter((r) => r.some((x) => String(x).trim() !== ""));
}

function copyText(text) {
  if (navigator.clipboard) return navigator.clipboard.writeText(text).then(() => toast("Copied"));
  const ta = document.createElement("textarea");
  ta.value = text;
  document.body.appendChild(ta);
  ta.select();
  document.execCommand("copy");
  ta.remove();
  toast("Copied");
}

function modal(html, { wide = false } = {}) {
  const bg = document.createElement("div");
  bg.className = "modal-bg";
  bg.innerHTML = `<div class="modal" style="${wide ? "max-width:980px" : ""}"><button class="x" aria-label="Close">×</button>${html}</div>`;
  const close = () => {
    bg.remove();
    document.body.style.overflow = "";
  };
  bg.addEventListener("click", (e) => {
    if (e.target === bg || e.target.classList.contains("x")) close();
  });
  document.body.appendChild(bg);
  document.body.style.overflow = "hidden";
  return { el: bg.querySelector(".modal"), close };
}

const loadingHTML = `<div class="loading"><div class="spinner"></div>Loading…</div>`;
