// Sunshine Six back end for Google Apps Script (Studio Pilates Maroochydore).
// Generated from the server/ folder by `npm run build`. Paste this whole file into Code.gs in the Sunshine Six sheet's Apps Script.

var SunshineSix = (() => {
  var __defProp = Object.defineProperty;
  var __defProps = Object.defineProperties;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropDescs = Object.getOwnPropertyDescriptors;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getOwnPropSymbols = Object.getOwnPropertySymbols;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __propIsEnum = Object.prototype.propertyIsEnumerable;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __spreadValues = (a, b) => {
    for (var prop in b || (b = {}))
      if (__hasOwnProp.call(b, prop))
        __defNormalProp(a, prop, b[prop]);
    if (__getOwnPropSymbols)
      for (var prop of __getOwnPropSymbols(b)) {
        if (__propIsEnum.call(b, prop))
          __defNormalProp(a, prop, b[prop]);
      }
    return a;
  };
  var __spreadProps = (a, b) => __defProps(a, __getOwnPropDescs(b));
  var __objRest = (source, exclude) => {
    var target = {};
    for (var prop in source)
      if (__hasOwnProp.call(source, prop) && exclude.indexOf(prop) < 0)
        target[prop] = source[prop];
    if (source != null && __getOwnPropSymbols)
      for (var prop of __getOwnPropSymbols(source)) {
        if (exclude.indexOf(prop) < 0 && __propIsEnum.call(source, prop))
          target[prop] = source[prop];
      }
    return target;
  };
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
  var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
  var __async = (__this, __arguments, generator) => {
    return new Promise((resolve, reject) => {
      var fulfilled = (value) => {
        try {
          step(generator.next(value));
        } catch (e) {
          reject(e);
        }
      };
      var rejected = (value) => {
        try {
          step(generator.throw(value));
        } catch (e) {
          reject(e);
        }
      };
      var step = (x) => x.done ? resolve(x.value) : Promise.resolve(x.value).then(fulfilled, rejected);
      step((generator = generator.apply(__this, __arguments)).next());
    });
  };

  // server/gas/gas-entry.mts
  var gas_entry_exports = {};
  __export(gas_entry_exports, {
    doGet: () => doGet,
    doPost: () => doPost,
    setup: () => setup,
    timer: () => timer
  });

  // server/gas/shims.mts
  var queue = [];
  var head = 0;
  var draining = false;
  function enqueue(job) {
    queue.push(job);
    if (draining) return;
    draining = true;
    try {
      while (head < queue.length) {
        const j = queue[head];
        queue[head++] = void 0;
        j();
      }
    } finally {
      queue.length = 0;
      head = 0;
      draining = false;
    }
  }
  var PENDING = 0;
  var OK = 1;
  var BAD = 2;
  var SyncPromise = class _SyncPromise {
    constructor(exec) {
      __publicField(this, "st", PENDING);
      __publicField(this, "v");
      __publicField(this, "cbs", []);
      let called = false;
      const res = (v) => {
        if (called) return;
        called = true;
        this.adopt(v);
      };
      const rej = (e) => {
        if (called) return;
        called = true;
        this.settle(BAD, e);
      };
      try {
        exec(res, rej);
      } catch (e) {
        rej(e);
      }
    }
    adopt(v) {
      if (v === this) return this.settle(BAD, new TypeError("Promise resolved with itself"));
      if (v && (typeof v === "object" || typeof v === "function")) {
        let then;
        try {
          then = v.then;
        } catch (e) {
          return this.settle(BAD, e);
        }
        if (typeof then === "function") {
          let done = false;
          try {
            then.call(v, (x) => !done && (done = true, this.adopt(x)), (e) => !done && (done = true, this.settle(BAD, e)));
          } catch (e) {
            if (!done) this.settle(BAD, e);
          }
          return;
        }
      }
      this.settle(OK, v);
    }
    settle(st, v) {
      if (this.st !== PENDING) return;
      this.st = st;
      this.v = v;
      const cbs = this.cbs;
      this.cbs = [];
      for (const cb of cbs) enqueue(cb);
    }
    then(ok, bad) {
      return new _SyncPromise((res, rej) => {
        const run = () => {
          const fn = this.st === OK ? ok : bad;
          if (typeof fn !== "function") return this.st === OK ? res(this.v) : rej(this.v);
          try {
            res(fn(this.v));
          } catch (e) {
            rej(e);
          }
        };
        if (this.st === PENDING) this.cbs.push(run);
        else enqueue(run);
      });
    }
    catch(bad) {
      return this.then(null, bad);
    }
    finally(fn) {
      return this.then(
        (v) => _SyncPromise.resolve(fn()).then(() => v),
        (e) => _SyncPromise.resolve(fn()).then(() => {
          throw e;
        })
      );
    }
    static resolve(v) {
      return v instanceof _SyncPromise ? v : new _SyncPromise((r) => r(v));
    }
    static reject(e) {
      return new _SyncPromise((_, r) => r(e));
    }
    static all(items) {
      return new _SyncPromise((res, rej) => {
        const arr = Array.from(items);
        const out2 = new Array(arr.length);
        let left = arr.length;
        if (!left) return res(out2);
        arr.forEach(
          (it, i) => _SyncPromise.resolve(it).then((v) => {
            out2[i] = v;
            if (--left === 0) res(out2);
          }, rej)
        );
      });
    }
    static allSettled(items) {
      return _SyncPromise.all(Array.from(items).map((it) => _SyncPromise.resolve(it).then((value) => ({ status: "fulfilled", value }), (reason) => ({ status: "rejected", reason }))));
    }
    static race(items) {
      return new _SyncPromise((res, rej) => Array.from(items).forEach((it) => _SyncPromise.resolve(it).then(res, rej)));
    }
  };
  function settle(p) {
    let done = false, failed = false, val;
    SyncPromise.resolve(p).then(
      (v) => (done = true, val = v),
      (e) => (done = true, failed = true, val = e)
    );
    if (!done) throw new Error("Request didn't finish.");
    if (failed) throw val;
    return val;
  }
  function utf8Bytes(s) {
    const bin = unescape(encodeURIComponent(s));
    const out2 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out2[i] = bin.charCodeAt(i);
    return out2;
  }
  function bytesUtf8(b) {
    let bin = "";
    for (let i = 0; i < b.length; i++) bin += String.fromCharCode(b[i]);
    return decodeURIComponent(escape(bin));
  }
  var signed = (u) => Array.from(u, (x) => x > 127 ? x - 256 : x);
  var unsigned = (a) => Uint8Array.from(a, (x) => x & 255);
  var B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  function btoaShim(bin) {
    let out2 = "";
    for (let i = 0; i < bin.length; i += 3) {
      const a = bin.charCodeAt(i), b = bin.charCodeAt(i + 1), c = bin.charCodeAt(i + 2);
      const n = a << 16 | (b || 0) << 8 | (c || 0);
      out2 += B64[n >> 18 & 63] + B64[n >> 12 & 63] + (i + 1 < bin.length ? B64[n >> 6 & 63] : "=") + (i + 2 < bin.length ? B64[n & 63] : "=");
    }
    return out2;
  }
  function atobShim(s) {
    s = String(s).replace(/[^A-Za-z0-9+/]/g, "");
    let out2 = "";
    for (let i = 0; i < s.length; i += 4) {
      const n = B64.indexOf(s[i]) << 18 | B64.indexOf(s[i + 1]) << 12 | (B64.indexOf(s[i + 2]) & 63) << 6 | B64.indexOf(s[i + 3]) & 63;
      out2 += String.fromCharCode(n >> 16 & 255);
      if (i + 2 < s.length) out2 += String.fromCharCode(n >> 8 & 255);
      if (i + 3 < s.length) out2 += String.fromCharCode(n & 255);
    }
    return out2;
  }
  var URLShim = class {
    constructor(href, base) {
      __publicField(this, "href");
      __publicField(this, "origin");
      __publicField(this, "pathname");
      __publicField(this, "search");
      __publicField(this, "searchParams");
      if (!/^[a-z]+:\/\//i.test(href) && base) href = base.replace(/\/[^/]*$/, "/") + href.replace(/^\//, "");
      const m = String(href).match(/^([a-z]+:)\/\/([^/?#]+)([^?#]*)(\?[^#]*)?/i);
      if (!m) throw new TypeError("Invalid URL: " + href);
      this.href = href;
      this.origin = m[1].toLowerCase() + "//" + m[2];
      this.pathname = m[3] || "/";
      this.search = m[4] || "";
      const q = this.search.slice(1);
      this.searchParams = {
        get(k) {
          for (const part of q.split("&")) {
            if (!part) continue;
            const i = part.indexOf("=");
            const key = decodeURIComponent((i < 0 ? part : part.slice(0, i)).replace(/\+/g, " "));
            if (key === k) return i < 0 ? "" : decodeURIComponent(part.slice(i + 1).replace(/\+/g, " "));
          }
          return null;
        }
      };
    }
  };
  var ResponseShim = class {
    constructor(body, init = {}) {
      __publicField(this, "status");
      __publicField(this, "ok");
      __publicField(this, "headers");
      __publicField(this, "body");
      this.body = body == null ? "" : String(body);
      this.status = init.status || 200;
      this.ok = this.status < 400;
      this.headers = new Map(Object.entries(init.headers || {}));
    }
    text() {
      return SyncPromise.resolve(this.body);
    }
    json() {
      return SyncPromise.resolve(this.body).then((t) => JSON.parse(t));
    }
  };
  function installShims() {
    const g = globalThis;
    g.Promise = SyncPromise;
    g.URL = URLShim;
    g.Response = ResponseShim;
    g.btoa = btoaShim;
    g.atob = atobShim;
    g.TextEncoder = class {
      encode(s) {
        return utf8Bytes(String(s));
      }
    };
    g.TextDecoder = class {
      decode(b) {
        return bytesUtf8(new Uint8Array(b));
      }
    };
    g.setTimeout = (fn, ms) => {
      if (ms > 0) Utilities.sleep(Math.min(ms, 5e3));
      fn();
      return 0;
    };
    g.crypto = {
      getRandomValues(a) {
        let pool = [];
        while (pool.length < a.length) pool = pool.concat(Array.from(unsigned(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Utilities.getUuid() + Math.random()))));
        for (let i = 0; i < a.length; i++) a[i] = pool[i];
        return a;
      },
      subtle: {
        importKey(_f, raw) {
          return SyncPromise.resolve({ raw: new Uint8Array(raw) });
        },
        sign(_alg, key, data) {
          const sig = Utilities.computeHmacSignature(Utilities.MacAlgorithm.HMAC_SHA_256, signed(new Uint8Array(data)), signed(key.raw));
          return SyncPromise.resolve(unsigned(sig).buffer);
        }
      }
    };
  }

  // server/store.mts
  function memoryKV() {
    const m = /* @__PURE__ */ new Map();
    const b = /* @__PURE__ */ new Map();
    return {
      get(k) {
        return __async(this, null, function* () {
          const v = m.get(k);
          return v === void 0 ? null : JSON.parse(v);
        });
      },
      set(k, v, o) {
        return __async(this, null, function* () {
          if ((o == null ? void 0 : o.onlyIfNew) && m.has(k)) return false;
          m.set(k, JSON.stringify(v));
          return true;
        });
      },
      del(k) {
        return __async(this, null, function* () {
          m.delete(k);
        });
      },
      list(p) {
        return __async(this, null, function* () {
          return [...m.keys()].filter((k) => k.startsWith(p)).sort();
        });
      },
      getBin(k) {
        return __async(this, null, function* () {
          var _a2;
          return (_a2 = b.get(k)) != null ? _a2 : null;
        });
      },
      setBin(k, d, t) {
        return __async(this, null, function* () {
          b.set(k, { b64: d, type: t });
        });
      }
    };
  }
  var kv = null;
  function setDB(store) {
    kv = store;
  }
  function db() {
    if (globalThis.__SS_KV) return globalThis.__SS_KV;
    if (!kv) kv = memoryKV();
    return kv;
  }
  function getMany(keys) {
    return __async(this, null, function* () {
      const out2 = [];
      for (const k of keys) out2.push(yield db().get(k));
      return out2;
    });
  }
  function getPrefix(prefix) {
    return __async(this, null, function* () {
      const keys = yield db().list(prefix);
      return (yield getMany(keys)).filter((x) => x !== null);
    });
  }

  // server/platform.mts
  var testPlatform = {
    vars: {},
    sent: [],
    tabs: [],
    env(k) {
      var _a, _b;
      return this.vars[k] || ((_b = (_a = globalThis.process) == null ? void 0 : _a.env) == null ? void 0 : _b[k]) || "";
    },
    writeTabs(tabs) {
      this.tabs = tabs;
      return { ok: true };
    },
    sendEmail(m) {
      this.sent.push(m);
      return { ok: true };
    },
    sheetUrl() {
      return "";
    }
  };
  var current = testPlatform;
  function setPlatform(p) {
    current = p;
  }
  function plat() {
    return current;
  }

  // server/logic.mts
  var DEFAULT_SETTINGS = {
    studioName: "Studio Pilates Maroochydore",
    appUrl: "",
    startDate: "2026-12-07",
    endDate: "2027-01-16",
    finaleDate: "2027-01-16",
    weeks: 6,
    weeklyGoal: 2,
    pointsPerClass: 1,
    maxClassPointsPerWeek: 0,
    holidayPassWeeks: 6,
    registrationOpen: true,
    bookingUrl: "https://www.studiopilates.com/studios/maroochydore/",
    attendedStatuses: ["signed in", "signed-in", "attended", "checked in", "checked-in", "completed", "visited", "present"],
    instagramUrl: "https://www.instagram.com/studiopilates_maroochydore/",
    facebookUrl: "https://www.studiopilates.com/studios/maroochydore/",
    instagramHandle: "@studiopilates_maroochydore",
    sheetsWebhookUrl: "",
    adminEmails: ["maroochydore@studiopilates.com"],
    welcomeEmailEnabled: true,
    replyToEmail: "maroochydore@studiopilates.com",
    welcomeEmailSubject: "Welcome to Sunshine Six, {client_name}!",
    welcomeEmailBody: `Hi {client_name},

Welcome to Sunshine Six! We're so happy you're joining us for 6 weeks of summer at Studio Pilates Maroochydore.

Your goal is simple: 2 classes a week from {start_date} to {end_date}. That's 12 classes and one stronger you.{second_wind_note}

Here's how it works:
- Book and attend 2 classes each week (Monday to Sunday)
- Your progress updates each Monday from the studio's attendance records
- Try the optional weekly missions for bonus points on the leaderboard
- Win every week to earn your Sunshine Six Holiday Pass

Your participant ID is {participant_id}. Check your progress anytime on your dashboard. Just log in with this email and your mobile number.

Follow us on Instagram {instagram} so you never miss a mission.

We can't wait to see you in the studio.

Tash and the Studio Pilates Maroochydore team`,
    sheetsSecret: "",
    smsTemplates: {
      welcome: "Hi {client_name}, it's Tash from Studio Pilates Maroochydore. You're officially in Sunshine Six! 2 classes a week for 6 weeks. Track your progress here: {app_link} See you on the reformer!",
      scorecard: "Hi {client_name}, it's Tash from Studio Pilates Maroochydore. Your Sunshine Six week {week} scorecard: {classes}/2 classes{won_text}. Total classes: {total}. Weeks won: {weeks_won}/6. {encouragement} Book your week: {booking_link} See you on the reformer!",
      one_class: "Hi {client_name}, it's Tash from Studio Pilates Maroochydore. You're just 1 class away from winning Sunshine Six week {week}! Grab a spot before Sunday: {booking_link} See you on the reformer!",
      no_class: "Hi {client_name}, it's Tash from Studio Pilates Maroochydore. Sunshine Six week {week} is still wide open for you. Two classes is all it takes and we'd love to see you: {booking_link} See you on the reformer!",
      new_mission: "Hi {client_name}, it's Tash from Studio Pilates Maroochydore. This week's Sunshine Six mission is live: {mission_title}. Earn bonus points here: {app_link} See you on the reformer!",
      mission_approved: `Hi {client_name}, it's Tash from Studio Pilates Maroochydore. Your Sunshine Six mission "{mission_title}" is approved, +{points} points! See you on the reformer!`,
      holiday_pass: "Hi {client_name}, it's Tash from Studio Pilates Maroochydore. You've earned your Sunshine Six Holiday Pass! Thank you for showing up all summer. See you on the reformer!",
      completion: "Hi {client_name}, it's Tash from Studio Pilates Maroochydore. You did it! {total} classes and {weeks_won}/6 weeks won in Sunshine Six. Join us for the finale on Sat 16 Jan. See you on the reformer!"
    },
    integrations: { mindbody: "pending", sms: "pending", email: "pending" },
    previewDate: ""
  };
  var CLASS_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  var CLASS_TIMES = ["Early morning (5 to 7am)", "Morning (7 to 10am)", "Midday (10am to 2pm)", "Afternoon (2 to 5pm)", "Evening (5pm onwards)"];
  var DAY = 864e5;
  function parseYmd(s) {
    const [y, m, d] = s.split("-").map(Number);
    return Date.UTC(y, m - 1, d);
  }
  function ymd(ms) {
    return new Date(ms).toISOString().slice(0, 10);
  }
  function addDays(s, n) {
    return ymd(parseYmd(s) + n * DAY);
  }
  function todayStr(settings, now = Date.now()) {
    if (settings.previewDate && /^\d{4}-\d{2}-\d{2}$/.test(settings.previewDate)) return settings.previewDate;
    return ymd(now + 10 * 3600 * 1e3);
  }
  function weekOf(date, s) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
    if (date < s.startDate || date > s.endDate) return null;
    const w = Math.floor((parseYmd(date) - parseYmd(s.startDate)) / DAY / 7) + 1;
    return w >= 1 && w <= s.weeks ? w : null;
  }
  function currentWeek(s, today = todayStr(s)) {
    var _a;
    if (today < s.startDate) return 0;
    if (today > s.endDate) return s.weeks + 1;
    return (_a = weekOf(today, s)) != null ? _a : s.weeks + 1;
  }
  function weekRange(w, s) {
    const start = addDays(s.startDate, (w - 1) * 7);
    let end = addDays(start, 6);
    if (end > s.endDate) end = s.endDate;
    return { start, end };
  }
  function normEmail(e) {
    return String(e || "").trim().toLowerCase();
  }
  function normMobile(m) {
    let d = String(m || "").replace(/[^\d+]/g, "");
    if (d.startsWith("+61")) d = "0" + d.slice(3);
    else if (d.startsWith("61") && d.length === 11) d = "0" + d.slice(2);
    d = d.replace(/\D/g, "");
    if (d.length === 9 && d.startsWith("4")) d = "0" + d;
    return /^0\d{9}$/.test(d) ? d : "";
  }
  function parseDate(raw) {
    const s = String(raw || "").trim();
    if (!s) return "";
    let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (m) return `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`;
    m = s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})/);
    if (m) {
      const y = m[3].length === 2 ? "20" + m[3] : m[3];
      return `${y}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
    }
    const months = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
    m = s.match(/(\d{1,2})\s+([A-Za-z]{3})[A-Za-z]*\.?,?\s+(\d{4})/);
    if (m) {
      const mi = months.indexOf(m[2].toLowerCase());
      if (mi >= 0) return `${m[3]}-${String(mi + 1).padStart(2, "0")}-${m[1].padStart(2, "0")}`;
    }
    m = s.match(/([A-Za-z]{3})[A-Za-z]*\.?\s+(\d{1,2}),?\s+(\d{4})/);
    if (m) {
      const mi = months.indexOf(m[1].toLowerCase());
      if (mi >= 0) return `${m[3]}-${String(mi + 1).padStart(2, "0")}-${m[2].padStart(2, "0")}`;
    }
    return "";
  }
  function normTime(raw) {
    const s = String(raw || "").trim().toLowerCase();
    const m = s.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/);
    if (!m) return "";
    let h = Number(m[1]);
    const min = m[2] || "00";
    if (m[3] === "pm" && h < 12) h += 12;
    if (m[3] === "am" && h === 12) h = 0;
    return `${String(h).padStart(2, "0")}:${min}`;
  }
  function attendanceKey(date, time, className) {
    return `${date}|${normTime(time) || "--"}|${String(className || "class").trim().toLowerCase().replace(/\s+/g, " ")}`;
  }
  function computeStats(p, records, subs, adjs, missions, s, cw) {
    const weeks = [];
    for (let w = 1; w <= s.weeks; w++) {
      weeks.push({ week: w, eligible: w >= p.startWeek, classes: 0, won: false, classPoints: 0, missionPoints: 0, photoPoints: 0, adjustPoints: 0, points: 0, lastDate: "" });
    }
    let lastAttendance = "";
    for (const r of records) {
      const ws = weeks[r.week - 1];
      if (!ws || !ws.eligible) continue;
      ws.classes++;
      if (r.date > ws.lastDate) ws.lastDate = r.date;
      if (r.date > lastAttendance) lastAttendance = r.date;
    }
    for (const sub of subs) {
      if (sub.status !== "approved") continue;
      const ws = weeks[sub.week - 1];
      if (!ws || !ws.eligible) continue;
      const m = missions.get(sub.missionId);
      if ((m == null ? void 0 : m.category) === "photo") ws.photoPoints += sub.points;
      else ws.missionPoints += sub.points;
    }
    for (const a of adjs) {
      const ws = weeks[a.week - 1];
      if (!ws || !ws.eligible) continue;
      ws.adjustPoints += a.points;
    }
    let totalClasses = 0, weeksWon = 0, bonusTotal = 0;
    for (const ws of weeks) {
      ws.won = ws.eligible && ws.classes >= s.weeklyGoal;
      const counted = s.maxClassPointsPerWeek > 0 ? Math.min(ws.classes, s.maxClassPointsPerWeek) : ws.classes;
      ws.classPoints = counted * s.pointsPerClass;
      ws.points = ws.classPoints + ws.missionPoints + ws.photoPoints + ws.adjustPoints;
      totalClasses += ws.classes;
      if (ws.won) weeksWon++;
      bonusTotal += ws.missionPoints + ws.photoPoints + ws.adjustPoints;
    }
    const eligibleWeeks = weeks.filter((w) => w.eligible).length;
    const target = eligibleWeeks * s.weeklyGoal;
    let streak = 0;
    const last = Math.min(cw, s.weeks);
    let startFrom = last;
    if (last >= 1 && cw <= s.weeks && !weeks[last - 1].won) startFrom = last - 1;
    for (let w = startFrom; w >= 1; w--) {
      if (weeks[w - 1].won) streak++;
      else break;
    }
    const holidayPassRequired = Math.min(s.holidayPassWeeks, eligibleWeeks);
    return {
      weeks,
      totalClasses,
      weeksWon,
      eligibleWeeks,
      target,
      remaining: Math.max(0, target - totalClasses),
      streak,
      holidayPassRequired,
      holidayPass: holidayPassRequired > 0 && weeksWon >= holidayPassRequired,
      finisher: weeksWon >= s.weeks,
      bonusTotal,
      lastAttendance,
      thisWeek: cw >= 1 && cw <= s.weeks ? weeks[cw - 1] : null
    };
  }
  function weekMessage(ws, goal, cw, w) {
    if (!ws) return "";
    if (!ws.eligible) return "Before you joined";
    if (ws.won) return "WEEK WON!";
    if (w > cw) return "Coming up";
    const left = goal - ws.classes;
    if (w < cw) return ws.classes > 0 ? `${ws.classes}/${goal}, so close` : "A fresh start next week";
    if (left === 1) return "One more to go!";
    return "Your next class is waiting!";
  }
  function encouragement(st, cw) {
    const tw = st.thisWeek;
    if (st.finisher) return "Six weeks won. You're a Sunshine Six finisher!";
    if (tw == null ? void 0 : tw.won) return "Week won! Anything extra this week is bonus points.";
    if (tw && tw.classes === 1) return "One more class and this week is yours.";
    if (st.streak >= 2) return `${st.streak} weeks in a row. Keep the streak alive!`;
    if (cw === 0) return "The challenge starts soon. Book your first two classes now.";
    return "Two classes this week is all it takes. Your next class is waiting!";
  }
  function rankRows(rows) {
    const sorted = [...rows].sort((a, b) => b.points - a.points || b.classes - a.classes || a.firstName.localeCompare(b.firstName));
    let rank = 0, prev = null, prevC = null;
    return sorted.map((r, i) => {
      if (r.points !== prev || r.classes !== prevC) rank = i + 1;
      prev = r.points;
      prevC = r.classes;
      return __spreadProps(__spreadValues({}, r), { rank });
    });
  }
  function fillTemplate(t, vars) {
    return t.replace(/\{(\w+)\}/g, (m, k) => k in vars ? String(vars[k]) : m);
  }

  // server/api.mts
  var json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
  var HttpError = class extends Error {
    constructor(status, msg) {
      super(msg);
      __publicField(this, "status");
      this.status = status;
    }
  };
  var fail = (status, msg) => {
    throw new HttpError(status, msg);
  };
  function env(k) {
    return plat().env(k) || "";
  }
  function appBase(req) {
    const h = req.headers.get("x-app-base") || "";
    return /^https?:\/\/\S+$/.test(h) ? h.replace(/\/+$/, "") : new URL(req.url).origin;
  }
  var nowIso = () => (/* @__PURE__ */ new Date()).toISOString();
  var ALPH = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  function rid(n = 6) {
    const a = new Uint8Array(n);
    crypto.getRandomValues(a);
    return Array.from(a, (x) => ALPH[x % ALPH.length]).join("");
  }
  var clean = (v, max = 200) => String(v != null ? v : "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max);
  var b64url = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  var secretCache = "";
  function secret() {
    return __async(this, null, function* () {
      if (secretCache) return secretCache;
      const fromEnv = env("SESSION_SECRET");
      if (fromEnv) return secretCache = fromEnv;
      let s = yield db().get("sys/secret");
      if (!s) {
        yield db().set("sys/secret", { v: rid(40) }, { onlyIfNew: true });
        s = yield db().get("sys/secret");
      }
      return secretCache = s.v;
    });
  }
  function sign(payload) {
    return __async(this, null, function* () {
      const key = yield crypto.subtle.importKey("raw", new TextEncoder().encode(yield secret()), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
      return b64url(yield crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload)));
    });
  }
  function makeToken(kind, sub, days) {
    return __async(this, null, function* () {
      const exp = Date.now() + days * 864e5;
      const payload = `${kind}.${b64url(new TextEncoder().encode(sub))}.${exp}`;
      return `${payload}.${yield sign(payload)}`;
    });
  }
  function readToken(tok, kind) {
    return __async(this, null, function* () {
      if (!tok) return null;
      const parts = tok.split(".");
      if (parts.length !== 4 || parts[0] !== kind) return null;
      const payload = parts.slice(0, 3).join(".");
      if ((yield sign(payload)) !== parts[3]) return null;
      if (Number(parts[2]) < Date.now()) return null;
      const s = parts[1].replace(/-/g, "+").replace(/_/g, "/");
      return new TextDecoder().decode(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)));
    });
  }
  function bearer(req) {
    const h = req.headers.get("authorization") || "";
    if (h.startsWith("Bearer ")) return h.slice(7);
    return new URL(req.url).searchParams.get("t");
  }
  var cache = null;
  var invalidate = () => {
    cache = null;
  };
  function getSettings() {
    return __async(this, null, function* () {
      const saved = (yield db().get("settings")) || {};
      return __spreadProps(__spreadValues(__spreadValues({}, DEFAULT_SETTINGS), saved), { smsTemplates: __spreadValues(__spreadValues({}, DEFAULT_SETTINGS.smsTemplates), saved.smsTemplates || {}), integrations: __spreadValues(__spreadValues({}, DEFAULT_SETTINGS.integrations), saved.integrations || {}) });
    });
  }
  function ensureSeeded() {
    return __async(this, null, function* () {
      if (yield db().get("sys/seeded-v2")) return;
      if (!(yield db().set("sys/seeded-v2", { at: nowIso() }, { onlyIfNew: true }))) return;
      for (const m of starterMissions()) yield db().set(`m/${m.id}`, m, { onlyIfNew: true });
    });
  }
  function world() {
    return __async(this, null, function* () {
      if (cache && Date.now() - cache.at < 8e3) return cache.w;
      yield ensureSeeded();
      const [s, participants, attDocs, missions, subs, adjs] = yield Promise.all([
        getSettings(),
        getPrefix("p/"),
        getPrefix("att/"),
        getPrefix("m/"),
        getPrefix("s/"),
        getPrefix("adj/")
      ]);
      const today = todayStr(s);
      const w = {
        s,
        today,
        cw: currentWeek(s, today),
        participants: participants.sort((a, b) => a.registeredAt.localeCompare(b.registeredAt)),
        att: new Map(attDocs.map((d) => [d.pid, d.records || []])),
        missions: missions.sort((a, b) => a.kind === b.kind ? a.week - b.week : a.kind === "always" ? -1 : 1),
        missionMap: new Map(missions.map((m) => [m.id, m])),
        subs: subs.sort((a, b) => b.submittedAt.localeCompare(a.submittedAt)),
        adjs
      };
      cache = { at: Date.now(), w };
      return w;
    });
  }
  function statsFor(w, p) {
    return computeStats(
      p,
      w.att.get(p.id) || [],
      w.subs.filter((x) => x.pid === p.id),
      w.adjs.filter((x) => x.pid === p.id),
      w.missionMap,
      w.s,
      w.cw
    );
  }
  function board(w, week, opts = {}) {
    const rows = w.participants.filter((p) => p.status === "active" && week >= p.startWeek && (opts.includeHidden || p.leaderboardConsent)).map((p) => {
      const ws = statsFor(w, p).weeks[week - 1];
      return {
        pid: p.id,
        firstName: p.firstName,
        points: ws.points,
        classes: ws.classes,
        classPoints: ws.classPoints,
        missionPoints: ws.missionPoints,
        photoPoints: ws.photoPoints,
        adjustPoints: ws.adjustPoints,
        demo: !!p.demo,
        secondWind: p.startWeek > 1,
        consent: p.leaderboardConsent
      };
    }).filter((r) => r.points > 0);
    return rankRows(rows);
  }
  function weekWon(w, week) {
    const winners = w.participants.filter((p) => p.status === "active" && week >= p.startWeek && statsFor(w, p).weeks[week - 1].won);
    return {
      total: winners.length,
      names: winners.filter((p) => p.leaderboardConsent).map((p) => ({ firstName: p.firstName, demo: !!p.demo, secondWind: p.startWeek > 1 }))
    };
  }
  function missionState(w, m) {
    if (m.kind === "always") {
      const open = w.cw >= 1 && w.cw <= w.s.weeks;
      return { unlocked: w.cw >= 1, open, opensOn: w.s.startDate, deadline: w.s.endDate };
    }
    const r = weekRange(m.week, w.s);
    const deadline = m.deadline || r.end;
    const unlocked = w.today >= r.start;
    return { unlocked, open: unlocked && w.today <= deadline, opensOn: r.start, deadline };
  }
  function publicMission(w, m) {
    const st = missionState(w, m);
    const base = __spreadValues({ id: m.id, kind: m.kind, category: m.category, week: m.week, points: m.points, weeklyCap: m.weeklyCap, social: !!m.social, lead: !!m.lead }, st);
    if (!st.unlocked && m.kind === "weekly") return __spreadProps(__spreadValues({}, base), { locked: true, theme: "", title: "Unlocks soon", description: "", instructions: "", accepts: [], image: "" });
    return __spreadProps(__spreadValues({}, base), { locked: false, theme: m.theme, title: m.title, description: m.description, instructions: m.instructions, accepts: m.accepts, image: m.image || "" });
  }
  function audit(by, action, detail) {
    return __async(this, null, function* () {
      const key = `audit/${Date.now().toString().padStart(15, "0")}-${rid(4)}`;
      yield db().set(key, { at: nowIso(), by, action, detail });
    });
  }
  function saveAtt(pid, records) {
    return __async(this, null, function* () {
      records.sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));
      yield db().set(`att/${pid}`, { pid, records });
    });
  }
  function readImage(dataUrl, maxBytes = 45e5) {
    return __async(this, null, function* () {
      const m = String(dataUrl || "").match(/^data:(image\/(?:jpeg|png|webp|gif));base64,([A-Za-z0-9+/=]+)$/);
      if (!m) fail(400, "Please upload a JPG, PNG or WebP image.");
      if (Math.floor(m[2].length * 3 / 4) > maxBytes) fail(400, "That image is too large. Please choose a smaller photo.");
      return { b64: m[2], type: m[1] };
    });
  }
  function starterMissions() {
    const base = { published: true, weeklyCap: 0, deadline: "", image: "", social: false, lead: false };
    const tagNote = "Tag Studio Pilates Maroochydore on Instagram and Facebook so we can find it. Make sure your account or post is public, or send us a screenshot.";
    const photoRule = "Only photograph yourself, or friends who've said yes. Please never photograph other clients in class.";
    const m = (x) => __spreadValues(__spreadValues({}, base), x);
    return [
      // ---- Always on: social and referral missions, available every week ----
      m({
        id: "always-share",
        kind: "always",
        category: "photo",
        week: 0,
        theme: "Always on",
        social: true,
        title: "Studio Selfie, Tag Us",
        description: "Take a photo of yourself in the studio, post it on your Instagram and Facebook, and tag Studio Pilates Maroochydore.",
        instructions: `${photoRule} ${tagNote} Then paste your post link here or upload a screenshot.`,
        points: 2,
        weeklyCap: 2,
        accepts: ["photo", "link"]
      }),
      m({
        id: "always-comment",
        kind: "always",
        category: "mission",
        week: 0,
        theme: "Always on",
        social: true,
        title: "Comment and Connect",
        description: "Leave a comment on any of our Instagram or Facebook posts. Tell us about your class, cheer on the community or ask a question.",
        instructions: "Comment on any Studio Pilates Maroochydore post, then upload a screenshot of your comment or paste the post link.",
        points: 1,
        weeklyCap: 3,
        accepts: ["photo", "link"]
      }),
      m({
        id: "always-tag3",
        kind: "always",
        category: "mission",
        week: 0,
        theme: "Always on",
        social: true,
        title: "Tag 3 Friends or Family",
        description: "In the comments of one of our posts, tag 3 friends or family members who'd love Sunshine Six.",
        instructions: "Tag 3 people you think would enjoy reformer Pilates (just their @handles, nothing else needed). Upload a screenshot of your comment.",
        points: 2,
        weeklyCap: 1,
        accepts: ["photo", "link"]
      }),
      m({
        id: "always-story",
        kind: "always",
        category: "mission",
        week: 0,
        theme: "Always on",
        social: true,
        title: "Share Us to Your Story",
        description: "Share one of our Instagram or Facebook posts to your story so your friends can see what you're up to this summer.",
        instructions: "Share any Studio Pilates Maroochydore post to your story, then upload a screenshot before it disappears.",
        points: 1,
        weeklyCap: 2,
        accepts: ["photo"]
      }),
      m({
        id: "always-bring-friend",
        kind: "always",
        category: "mission",
        week: 0,
        theme: "Always on",
        lead: true,
        title: "Bring a Friend",
        description: "Bring a friend who's new to the studio to a class with you. This is the biggest bonus in Sunshine Six!",
        instructions: "Tell us your friend's first name, their mobile, and the class you did together. Only share their details if they're happy for the studio to contact them. Points are approved once your friend has attended.",
        points: 10,
        weeklyCap: 1,
        accepts: ["text", "photo"]
      }),
      // ---- Week 1: Kick-off ----
      m({
        id: "w1-starting-line",
        kind: "weekly",
        category: "photo",
        week: 1,
        theme: "Kick-off Week",
        social: true,
        title: "Your Starting Line",
        description: "Snap a post-class selfie to mark the start of your Sunshine Six.",
        instructions: `${photoRule} Upload it here, or post it and paste the link.`,
        points: 3,
        accepts: ["photo", "link"]
      }),
      m({
        id: "w1-follow-us",
        kind: "weekly",
        category: "mission",
        week: 1,
        theme: "Kick-off Week",
        social: true,
        title: "Follow Us on Both",
        description: "Follow Studio Pilates Maroochydore on Instagram and Facebook so you never miss a mission, class update or community shout-out.",
        instructions: "Follow both pages, then upload a screenshot showing you're following.",
        points: 2,
        accepts: ["photo"]
      }),
      m({
        id: "w1-hydration-hero",
        kind: "weekly",
        category: "mission",
        week: 1,
        theme: "Kick-off Week",
        title: "Hydration Hero",
        description: "Drink at least 1 litre of water a day for 5 days this week. Summer on the Coast is thirsty work!",
        instructions: "Tell us which 5 days you hit your litre. A photo of your bottle is a bonus.",
        points: 3,
        accepts: ["text", "photo"]
      }),
      // ---- Week 2: Better Together ----
      m({
        id: "w2-bring-a-friend",
        kind: "weekly",
        category: "photo",
        week: 2,
        theme: "Better Together",
        social: true,
        title: "Friends Who Reformer Together",
        description: "Do a class with a friend this week and capture the moment.",
        instructions: `Upload a photo of you and your friend after class. ${photoRule}`,
        points: 5,
        accepts: ["photo", "link"]
      }),
      m({
        id: "w2-green-plate",
        kind: "weekly",
        category: "mission",
        week: 2,
        theme: "Better Together",
        title: "Green Plate Day",
        description: "Fill half your plate with veggies or salad for every meal on one day this week.",
        instructions: "Share a photo of one of your green plates, or tell us what you ate.",
        points: 3,
        accepts: ["photo", "text"]
      }),
      m({
        id: "w2-step-it-up",
        kind: "weekly",
        category: "mission",
        week: 2,
        theme: "Better Together",
        title: "Step It Up",
        description: "Hit 8,000 steps on 3 days this week. A beach walk counts!",
        instructions: "Upload a screenshot of your step count, or tell us which days you did it.",
        points: 3,
        accepts: ["photo", "text"]
      }),
      // ---- Week 3: Festive Week ----
      m({
        id: "w3-red-green",
        kind: "weekly",
        category: "photo",
        week: 3,
        theme: "Festive Week",
        social: true,
        title: "Red and Green Day",
        description: "Wear red and green to class this week and bring the festive spirit to the reformer.",
        instructions: `Take a photo of your festive outfit at the studio. Post it and tag us for extra love. ${photoRule}`,
        points: 3,
        accepts: ["photo", "link"]
      }),
      m({
        id: "w3-festive-hydration",
        kind: "weekly",
        category: "mission",
        week: 3,
        theme: "Festive Week",
        title: "Festive Hydration",
        description: "Between the Christmas parties, drink at least 1 litre of water every day this week.",
        instructions: "Tell us how you went. Honesty is the best policy!",
        points: 3,
        accepts: ["text", "photo"]
      }),
      m({
        id: "w3-favourite-move",
        kind: "weekly",
        category: "mission",
        week: 3,
        theme: "Festive Week",
        title: "Favourite Reformer Move",
        description: "Tell us your favourite reformer exercise and why you love it.",
        instructions: "Write a few lines about your favourite move. Add a photo of yourself doing it if you like.",
        points: 3,
        accepts: ["text", "photo"]
      }),
      // ---- Week 4: Holiday Reset ----
      m({
        id: "w4-summer-fuel",
        kind: "weekly",
        category: "mission",
        week: 4,
        theme: "Holiday Reset",
        title: "Summer Fuel",
        description: "Share your go-to healthy summer snack, smoothie or salad.",
        instructions: "Write out the recipe or idea. We'll share our favourites with the Sunshine Six community.",
        points: 3,
        accepts: ["text", "photo"]
      }),
      m({
        id: "w4-move-outdoors",
        kind: "weekly",
        category: "photo",
        week: 4,
        theme: "Holiday Reset",
        title: "Move Outdoors",
        description: "Get 30 minutes of movement outdoors: a beach walk, swim, bike ride or paddle.",
        instructions: "Share a photo from your outdoor session (scenery counts!).",
        points: 3,
        accepts: ["photo", "text"]
      }),
      m({
        id: "w4-sleep-reset",
        kind: "weekly",
        category: "mission",
        week: 4,
        theme: "Holiday Reset",
        title: "Sleep Reset",
        description: "Get 7 or more hours of sleep on 3 nights this week. Recovery is part of getting stronger.",
        instructions: "Tell us which nights you nailed it.",
        points: 2,
        accepts: ["text"]
      }),
      // ---- Week 5: New Year Strong ----
      m({
        id: "w5-sunshine-yellow",
        kind: "weekly",
        category: "photo",
        week: 5,
        theme: "New Year Strong",
        social: true,
        title: "Sunshine Yellow Day",
        description: "Wear something yellow (or your brightest summer colour) to class for a Sunshine Six colour day.",
        instructions: `Snap your outfit at the studio and tag us if you post it. ${photoRule}`,
        points: 3,
        accepts: ["photo", "link"]
      }),
      m({
        id: "w5-studio-moment",
        kind: "weekly",
        category: "photo",
        week: 5,
        theme: "New Year Strong",
        social: true,
        title: "Sunshine Six Studio Moment",
        description: "Capture a moment at the studio that sums up your summer.",
        instructions: `${photoRule} Photos of yourself or the studio space are perfect.`,
        points: 3,
        accepts: ["photo", "link"]
      }),
      m({
        id: "w5-new-year-intention",
        kind: "weekly",
        category: "mission",
        week: 5,
        theme: "New Year Strong",
        title: "New Year Intention",
        description: "What's one healthy habit you're taking into 2027?",
        instructions: "Share your intention in a sentence or two.",
        points: 2,
        accepts: ["text"]
      }),
      // ---- Week 6: Finale ----
      m({
        id: "w6-all-white",
        kind: "weekly",
        category: "photo",
        week: 6,
        theme: "Finale Week",
        social: true,
        title: "Finale Colour Day: All White",
        description: "Wear white to class for finale week and celebrate how far you've come.",
        instructions: `Take a photo at the studio and tag us when you post. ${photoRule}`,
        points: 3,
        accepts: ["photo", "link"]
      }),
      m({
        id: "w6-water-streak",
        kind: "weekly",
        category: "mission",
        week: 6,
        theme: "Finale Week",
        title: "7-Day Water Streak",
        description: "Finish strong: 1 litre of water every day for 7 days straight.",
        instructions: "Tell us how your streak went.",
        points: 3,
        accepts: ["text", "photo"]
      }),
      m({
        id: "w6-reflection",
        kind: "weekly",
        category: "mission",
        week: 6,
        theme: "Finale Week",
        title: "What Sunshine Six Gave Me",
        description: "Six weeks done! Tell us what showing up all summer has meant for you.",
        instructions: "Write a short reflection. Add a progress photo of yourself if you'd like to.",
        points: 5,
        accepts: ["text", "photo"]
      })
    ];
  }
  var DEMO_NAMES = ["Jess", "Mia", "Sarah", "Olivia", "Chloe", "Emma", "Grace", "Hannah", "Lily", "Zoe", "Amelia", "Ruby", "Kate", "Lauren", "Tegan", "Brooke", "Megan", "Sophie", "Ella", "Holly", "Kristy", "Natalie", "Georgia", "Tom"];
  function loadDemo(by) {
    return __async(this, null, function* () {
      var _a;
      const w = yield world();
      const s = w.s;
      let n = 0;
      for (let i = 0; i < DEMO_NAMES.length; i++) {
        const id = `DEMO-${String(i + 1).padStart(2, "0")}`;
        if (yield db().get(`p/${id}`)) continue;
        const startWeek = i >= 20 ? 2 : 1;
        const p = {
          id,
          firstName: DEMO_NAMES[i],
          email: `${DEMO_NAMES[i].toLowerCase()}${i + 1}@demo.summersix`,
          mobile: `04000000${String(i + 10).padStart(2, "0")}`,
          clientType: i % 3 === 0 ? "pack" : "member",
          classDays: [CLASS_DAYS[i % 6], CLASS_DAYS[(i + 2) % 6]],
          classTimes: [CLASS_TIMES[i % 5]],
          instagram: "",
          leaderboardConsent: i % 9 !== 4,
          photoConsent: true,
          privacyAccepted: true,
          registeredAt: addDays(s.startDate, -3 + (startWeek - 1) * 7) + "T08:00:00.000Z",
          startWeek,
          status: "active",
          mindbodyTagged: false,
          demo: true
        };
        yield db().set(`p/${id}`, p);
        yield db().set(`idx/email/${p.email}`, { id });
        yield db().set(`idx/mobile/${p.mobile}`, { id });
        const pattern = [[3, 2], [2, 3], [2, 2], [2, 1], [1, 2], [3, 3], [2, 0], [0, 2], [4, 2], [1, 1], [2, 2], [3, 2]][i % 12];
        const records = [];
        pattern.forEach((count, wi) => {
          const wk = wi + 1;
          if (wk < startWeek) return;
          for (let c = 0; c < count; c++) {
            const date = addDays(s.startDate, wi * 7 + (i + c * 2) % 6);
            const time = ["06:00", "07:15", "09:30", "17:30"][(i + c) % 4];
            records.push({ key: attendanceKey(date, time, "Studio Pilates Reformer"), date, time, className: "Studio Pilates Reformer", week: wk, source: "demo", addedAt: nowIso(), by: "demo" });
          }
        });
        yield saveAtt(id, records);
        if (i < 8) {
          const sid = `DEMO-S${i + 1}`;
          const mid = i % 2 ? "w1-starting-line" : "always-share";
          const approved = i < 5;
          yield db().set(`s/${sid}`, {
            id: sid,
            pid: id,
            missionId: mid,
            week: 1,
            submittedAt: addDays(s.startDate, 1 + i % 4) + "T09:00:00.000Z",
            link: mid === "always-share" ? "https://www.instagram.com/p/DEMO" + i : "",
            text: mid === "w1-starting-line" ? "Post-class selfie (demo, no photo attached)" : "",
            ownPhotoConfirmed: true,
            shareConsent: i % 2 === 0,
            status: approved ? "approved" : "pending",
            points: approved ? ((_a = w.missionMap.get(mid)) == null ? void 0 : _a.points) || 1 : 0,
            reviewedAt: approved ? nowIso() : void 0,
            reviewedBy: approved ? "demo" : void 0,
            demo: true
          });
        }
        n++;
      }
      yield audit(by, "demo.load", { participants: n });
      invalidate();
      return n;
    });
  }
  function clearDemo(by) {
    return __async(this, null, function* () {
      var _a;
      const w = yield world();
      let n = 0;
      for (const p of w.participants.filter((x) => x.demo)) {
        yield db().del(`p/${p.id}`);
        yield db().del(`att/${p.id}`);
        yield db().del(`v/${p.id}`);
        const e = yield db().get(`idx/email/${p.email}`);
        if ((e == null ? void 0 : e.id) === p.id) yield db().del(`idx/email/${p.email}`);
        const m = yield db().get(`idx/mobile/${p.mobile}`);
        if ((m == null ? void 0 : m.id) === p.id) yield db().del(`idx/mobile/${p.mobile}`);
        n++;
      }
      for (const s of w.subs.filter((x) => x.demo || x.pid.startsWith("DEMO-"))) yield db().del(`s/${s.id}`);
      for (const a of w.adjs.filter((x) => x.demo || x.pid.startsWith("DEMO-"))) yield db().del(`adj/${a.id}`);
      for (const k of yield db().list("msg/")) {
        const m = yield db().get(k);
        if ((_a = m == null ? void 0 : m.pid) == null ? void 0 : _a.startsWith("DEMO-")) yield db().del(k);
      }
      yield audit(by, "demo.clear", { participants: n });
      invalidate();
      return n;
    });
  }
  function validateProfile(b, s, partial = false) {
    const out2 = {};
    if (!partial || "classDays" in b) {
      const days = Array.isArray(b.classDays) ? b.classDays.filter((d) => CLASS_DAYS.includes(d)) : [];
      if (!days.length) fail(400, "Please choose at least one usual class day.");
      out2.classDays = days;
    }
    if (!partial || "classTimes" in b) {
      const times = Array.isArray(b.classTimes) ? b.classTimes.filter((d) => CLASS_TIMES.includes(d)) : [];
      if (!times.length) fail(400, "Please choose at least one usual class time.");
      out2.classTimes = times;
    }
    if (!partial || "instagram" in b) {
      const ig = clean(b.instagram, 40).replace(/^@+/, "").replace(/^https?:\/\/(www\.)?instagram\.com\//i, "").replace(/\/.*$/, "");
      if (ig && !/^[A-Za-z0-9._]{1,30}$/.test(ig)) fail(400, "That Instagram handle doesn't look right.");
      out2.instagram = ig;
    }
    if (!partial || "leaderboardConsent" in b) out2.leaderboardConsent = !!b.leaderboardConsent;
    if (!partial || "photoConsent" in b) out2.photoConsent = !!b.photoConsent;
    return out2;
  }
  function register(req) {
    return __async(this, null, function* () {
      const b = yield req.json().catch(() => ({}));
      const w = yield world();
      const s = w.s;
      if (!s.registrationOpen) fail(403, "Registrations are closed.");
      if (w.cw > s.weeks) fail(403, "Sunshine Six has finished. Thanks for your interest!");
      const firstName = clean(b.firstName, 40);
      if (!firstName) fail(400, "Please enter your first name.");
      const email = normEmail(b.email);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) fail(400, "Please enter a valid email address.");
      const mobile = normMobile(b.mobile);
      if (!mobile) fail(400, "Please enter a valid Australian mobile number (04xx xxx xxx).");
      if (!["member", "pack"].includes(b.clientType)) fail(400, "Please tell us if you're a member or a pack holder.");
      if (!b.privacyAccepted) fail(400, "Please accept the privacy and photo information to join.");
      const prof = validateProfile(b, s);
      if (yield db().get(`idx/email/${email}`)) fail(409, "This email is already registered. Use Log in to see your dashboard.");
      if (yield db().get(`idx/mobile/${mobile}`)) fail(409, "This mobile number is already registered. Use Log in to see your dashboard.");
      let id = "";
      for (let i = 0; i < 5 && !id; i++) {
        const c = "SS-" + rid(5);
        if (yield db().set(`idx/id/${c}`, { at: nowIso() }, { onlyIfNew: true })) id = c;
      }
      if (!(yield db().set(`idx/email/${email}`, { id }, { onlyIfNew: true }))) fail(409, "This email is already registered. Use Log in to see your dashboard.");
      if (!(yield db().set(`idx/mobile/${mobile}`, { id }, { onlyIfNew: true }))) {
        yield db().del(`idx/email/${email}`);
        fail(409, "This mobile number is already registered. Use Log in to see your dashboard.");
      }
      const p = __spreadProps(__spreadValues({
        id,
        firstName,
        email,
        mobile,
        clientType: b.clientType
      }, prof), {
        privacyAccepted: true,
        registeredAt: nowIso(),
        startWeek: Math.min(Math.max(w.cw, 1), s.weeks),
        status: "active",
        mindbodyTagged: false,
        lastLoginAt: nowIso(),
        lastSeenAt: nowIso(),
        loginCount: 1
      });
      yield db().set(`p/${id}`, p);
      yield queueMessage(w, p, "welcome", 0, "system");
      if (s.welcomeEmailEnabled) {
        yield sendWelcomeEmail(p, appBase(req)).catch((e) => console.error("welcome email", e));
      }
      yield logEvent("registered", p, p.startWeek > 1 ? `Second Wind, starts week ${p.startWeek}` : "");
      invalidate();
      afterWrite();
      return json({ token: yield makeToken("p", id, 120), id, secondWind: p.startWeek > 1, startWeek: p.startWeek });
    });
  }
  function login(req) {
    return __async(this, null, function* () {
      const b = yield req.json().catch(() => ({}));
      const email = normEmail(b.email);
      const mobile = normMobile(b.mobile);
      const byEmail = yield db().get(`idx/email/${email}`);
      const byMobile = yield db().get(`idx/mobile/${mobile}`);
      if (!byEmail || !byMobile || byEmail.id !== byMobile.id) fail(401, "We couldn't find a registration with that email and mobile. Check both match what you signed up with.");
      const p = yield db().get(`p/${byEmail.id}`);
      if (!p) fail(401, "Registration not found.");
      yield db().set(`p/${p.id}`, __spreadProps(__spreadValues({}, p), { lastLoginAt: nowIso(), lastSeenAt: nowIso(), loginCount: (p.loginCount || 0) + 1 }));
      yield logEvent("login", p, "");
      invalidate();
      afterWrite();
      return json({ token: yield makeToken("p", p.id, 120) });
    });
  }
  function me(req) {
    return __async(this, null, function* () {
      const pid = yield readToken(bearer(req), "p");
      if (!pid) fail(401, "Please log in again.");
      const w = yield world();
      const p = w.participants.find((x) => x.id === pid);
      if (!p) fail(401, "Registration not found.");
      return { w, p };
    });
  }
  function scorecard(w, p, week) {
    var _a, _b;
    const st = statsFor(w, p);
    const ws = st.weeks[week - 1];
    const rows = board(w, week);
    const rank = p.leaderboardConsent ? (_b = (_a = rows.find((r) => r.pid === p.id)) == null ? void 0 : _a.rank) != null ? _b : null : null;
    const next = w.missions.find((m) => m.kind === "weekly" && m.week === week + 1 && m.published);
    const upto = st.weeks.slice(0, week);
    let streak = 0;
    for (let i = upto.length - 1; i >= 0; i--) {
      if (upto[i].won) streak++;
      else break;
    }
    const totalToDate = upto.reduce((a, x) => a + x.classes, 0);
    const wonToDate = upto.filter((x) => x.won).length;
    let message = "";
    if (!ws.eligible) message = "You joined after this week. Your Sunshine Six starts now!";
    else if (ws.won && streak >= 2) message = `Week won, and that's ${streak} in a row. You're on fire!`;
    else if (ws.won) message = "Week won! That's exactly how consistency is built.";
    else if (ws.classes === 1) message = "One class done. Let's lock in two this week.";
    else message = "New week, fresh start. Book your two classes now.";
    return {
      pid: p.id,
      firstName: p.firstName,
      mobile: p.mobile,
      email: p.email,
      week,
      range: weekRange(week, w.s),
      eligible: ws.eligible,
      classes: ws.classes,
      goal: w.s.weeklyGoal,
      won: ws.won,
      totalClasses: totalToDate,
      target: st.target,
      weeksWon: wonToDate,
      streak,
      bonusPoints: ws.missionPoints + ws.photoPoints + ws.adjustPoints,
      points: ws.points,
      rank,
      optedIn: p.leaderboardConsent,
      nextMission: next ? next.title : "",
      message,
      bookingUrl: w.s.bookingUrl,
      followUp: ws.eligible && ws.classes < w.s.weeklyGoal,
      demo: !!p.demo
    };
  }
  function meGet(req) {
    return __async(this, null, function* () {
      var _a, _b, _c;
      const { w, p } = yield me(req);
      const st = statsFor(w, p);
      const mySubs = w.subs.filter((x) => x.pid === p.id);
      const missions = w.missions.filter((m) => m.published).map((m) => {
        const pm = publicMission(w, m);
        const subs = mySubs.filter((x) => x.missionId === m.id).map((x) => ({ id: x.id, status: x.status, points: x.points, week: x.week, submittedAt: x.submittedAt, reviewNote: x.reviewNote || "", hasPhoto: !!x.photo, link: x.link || "", text: x.text || "" }));
        return __spreadProps(__spreadValues({}, pm), { mySubs: subs });
      });
      const lbWeek = Math.min(Math.max(w.cw, 1), w.s.weeks);
      const rows = board(w, lbWeek);
      const lastWeek = w.cw > w.s.weeks ? w.s.weeks : w.cw - 1;
      const seen = p.lastSeenAt ? Date.parse(p.lastSeenAt) : 0;
      if (Date.now() - seen > 30 * 60 * 1e3) {
        yield db().set(`p/${p.id}`, __spreadProps(__spreadValues({}, p), { lastSeenAt: nowIso() }));
        yield logEvent("app_visit", p, "");
        invalidate();
        afterWrite();
      }
      const imports = yield db().list("imp/");
      const lastUpdate = imports.length ? ((_a = yield db().get(imports.sort().pop())) == null ? void 0 : _a.at) || "" : "";
      const myAtt = (w.att.get(p.id) || []).filter((r) => r.week >= p.startWeek).map((r) => ({ date: r.date, time: r.time, className: r.className, week: r.week, source: r.source }));
      return json({
        attendance: myAtt,
        attendanceUpdatedAt: lastUpdate,
        participant: __spreadValues({}, p),
        stats: st,
        weekMessages: st.weeks.map((ws) => weekMessage(ws, w.s.weeklyGoal, w.cw, ws.week)),
        encouragement: encouragement(st, w.cw),
        cw: w.cw,
        today: w.today,
        missions,
        rank: p.leaderboardConsent ? (_c = (_b = rows.find((r) => r.pid === p.id)) == null ? void 0 : _b.rank) != null ? _c : null : null,
        scorecard: lastWeek >= 1 ? scorecard(w, p, lastWeek) : null,
        settings: publicSettings(w.s)
      });
    });
  }
  function meUpdate(req) {
    return __async(this, null, function* () {
      const { w, p } = yield me(req);
      const b = yield req.json().catch(() => ({}));
      const upd = validateProfile(b, w.s, true);
      if ("firstName" in b) {
        const fn = clean(b.firstName, 40);
        if (!fn) fail(400, "First name can't be empty.");
        upd.firstName = fn;
      }
      const np = __spreadValues(__spreadValues({}, p), upd);
      yield db().set(`p/${p.id}`, np);
      yield logEvent("profile_update", p, Object.keys(upd).join(", "));
      invalidate();
      afterWrite();
      return json({ ok: true });
    });
  }
  function meSubmit(req) {
    return __async(this, null, function* () {
      const { w, p } = yield me(req);
      if (p.status !== "active") fail(403, "Your participation is paused. Please chat to the studio.");
      const b = yield req.json().catch(() => ({}));
      const m = w.missionMap.get(clean(b.missionId, 60));
      if (!m || !m.published) fail(404, "Mission not found.");
      const st = missionState(w, m);
      if (!st.open) fail(403, st.unlocked ? "This mission's submission deadline has passed." : "This mission isn't open yet.");
      const week = m.kind === "weekly" ? m.week : weekOf(w.today, w.s);
      if (week < p.startWeek) fail(403, "This mission was before your Sunshine Six started.");
      if (!b.ownPhotoConfirmed) fail(400, "Please confirm the photo is of you, or of friends who gave permission.");
      const link = clean(b.link, 400);
      const text = clean(b.text, 2e3);
      if (link && !/^https?:\/\/\S+$/i.test(link)) fail(400, "Please paste a full link starting with https://");
      if (!link && !text && !b.photo) fail(400, "Please add a photo, a link or your answer.");
      const mine = w.subs.filter((x) => x.pid === p.id && x.missionId === m.id && x.status !== "rejected" && x.week === week);
      if (m.kind === "weekly" && mine.length) fail(409, "You've already submitted this mission. We'll review it soon.");
      if (m.kind === "always" && m.weeklyCap && mine.length >= m.weeklyCap) fail(409, `You've reached this week's limit of ${m.weeklyCap} for this mission.`);
      const id = "S-" + Date.now().toString(36).toUpperCase() + rid(3);
      let photo = "";
      if (b.photo) {
        const img = yield readImage(b.photo);
        photo = `sub/${id}`;
        yield db().setBin(photo, img.b64, img.type);
      }
      const sub = {
        id,
        pid: p.id,
        missionId: m.id,
        week,
        submittedAt: nowIso(),
        photo,
        link,
        text,
        ownPhotoConfirmed: true,
        shareConsent: !!b.shareConsent,
        status: "pending",
        points: 0
      };
      yield db().set(`s/${id}`, sub);
      yield logEvent("mission_submitted", p, m.title);
      invalidate();
      afterWrite();
      return json({ ok: true, id });
    });
  }
  function publicSettings(s) {
    return {
      studioName: s.studioName,
      startDate: s.startDate,
      endDate: s.endDate,
      finaleDate: s.finaleDate,
      weeks: s.weeks,
      weeklyGoal: s.weeklyGoal,
      pointsPerClass: s.pointsPerClass,
      registrationOpen: s.registrationOpen,
      bookingUrl: s.bookingUrl,
      instagramUrl: s.instagramUrl,
      facebookUrl: s.facebookUrl,
      instagramHandle: s.instagramHandle,
      holidayPassWeeks: s.holidayPassWeeks,
      previewDate: s.previewDate,
      classDays: CLASS_DAYS,
      classTimes: CLASS_TIMES
    };
  }
  function publicGet(req) {
    return __async(this, null, function* () {
      const w = yield world();
      const u = new URL(req.url);
      const def = Math.min(Math.max(w.cw, 1), w.s.weeks);
      const week = Math.min(Math.max(Number(u.searchParams.get("week")) || def, 1), w.s.weeks);
      const rows = board(w, week).filter((r) => r.rank <= 10);
      return json({
        settings: publicSettings(w.s),
        cw: w.cw,
        today: w.today,
        week,
        leaderboard: rows.map((_a) => {
          var _b = _a, { pid } = _b, r = __objRest(_b, ["pid"]);
          return r;
        }),
        weekWon: weekWon(w, week),
        missions: w.missions.filter((m) => m.published).map((m) => publicMission(w, m)),
        participants: w.participants.filter((p) => p.status === "active").length,
        demoActive: w.participants.some((p) => p.demo)
      });
    });
  }
  function adminLogin(req) {
    return __async(this, null, function* () {
      var _a;
      const b = yield req.json().catch(() => ({}));
      const pw = env("ADMIN_PASSWORD");
      if (!pw) fail(503, "Admin password isn't set yet. Add ADMIN_PASSWORD under Project Settings > Script properties in the Apps Script.");
      const s = yield getSettings();
      const email = normEmail(b.email);
      const allowed = (((_a = s.adminEmails) == null ? void 0 : _a.length) ? s.adminEmails : DEFAULT_SETTINGS.adminEmails).map(normEmail);
      const okPw = String(b.password || "") === pw;
      if (!allowed.includes(email) || !okPw) {
        yield new Promise((r) => setTimeout(r, 600));
        fail(401, "Incorrect email or password.");
      }
      const who = clean(b.name, 40);
      const name = who ? `${who} (${email})` : email;
      yield audit(name, "admin.login", { email });
      return json({ token: yield makeToken("a", name, 0.5), name, email });
    });
  }
  function admin(req) {
    return __async(this, null, function* () {
      const name = yield readToken(bearer(req), "a");
      if (!name) fail(401, "Admin session expired. Please log in again.");
      return name;
    });
  }
  function adminData() {
    return __async(this, null, function* () {
      const w = yield world();
      const participants = w.participants.map((p) => {
        const st = statsFor(w, p);
        const recs = w.att.get(p.id) || [];
        return __spreadProps(__spreadValues({}, p), {
          stats: st,
          sources: [...new Set(recs.map((r) => r.source))],
          attendance: recs
        });
      });
      const [imports, messages, auditKeys] = yield Promise.all([getPrefix("imp/"), getPrefix("msg/"), db().list("audit/")]);
      const recentAudit = (yield getMany(auditKeys.slice(-300))).filter(Boolean).reverse();
      const def = Math.min(Math.max(w.cw, 1), w.s.weeks);
      const boards = {};
      const won = {};
      for (let wk = 1; wk <= w.s.weeks; wk++) {
        boards[wk] = board(w, wk, { includeHidden: true });
        won[wk] = weekWon(w, wk);
      }
      return json({
        settings: w.s,
        cw: w.cw,
        today: w.today,
        defaultWeek: def,
        participants,
        missions: w.missions,
        submissions: w.subs.map((s) => {
          var _a, _b, _c;
          return __spreadProps(__spreadValues({}, s), { firstName: ((_a = w.participants.find((p) => p.id === s.pid)) == null ? void 0 : _a.firstName) || "?", missionTitle: ((_b = w.missionMap.get(s.missionId)) == null ? void 0 : _b.title) || "?", category: ((_c = w.missionMap.get(s.missionId)) == null ? void 0 : _c.category) || "mission" });
        }),
        adjustments: w.adjs,
        boards,
        weekWon: won,
        imports: imports.sort((a, b) => b.at.localeCompare(a.at)),
        messages: messages.sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
        audit: recentAudit,
        env: { adminConfigured: !!env("ADMIN_PASSWORD") },
        sheet: (yield db().get("sys/sheet")) || null,
        sheetUrl: plat().sheetUrl()
      });
    });
  }
  function adminUpdateParticipant(by, id, req) {
    return __async(this, null, function* () {
      const w = yield world();
      const p = w.participants.find((x) => x.id === id);
      if (!p) fail(404, "Participant not found.");
      const b = yield req.json().catch(() => ({}));
      const upd = validateProfile(b, w.s, true);
      if ("firstName" in b) upd.firstName = clean(b.firstName, 40) || p.firstName;
      if ("clientType" in b && ["member", "pack"].includes(b.clientType)) upd.clientType = b.clientType;
      if ("status" in b && ["active", "paused", "withdrawn"].includes(b.status)) upd.status = b.status;
      if ("startWeek" in b) upd.startWeek = Math.min(Math.max(Number(b.startWeek) || 1, 1), w.s.weeks);
      if ("mindbodyTagged" in b) upd.mindbodyTagged = !!b.mindbodyTagged;
      if ("notes" in b) upd.notes = clean(b.notes, 1e3);
      if ("email" in b) {
        const e = normEmail(b.email);
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e)) fail(400, "Invalid email.");
        if (e !== p.email) {
          if (!(yield db().set(`idx/email/${e}`, { id }, { onlyIfNew: true }))) fail(409, "Another participant already uses that email.");
          yield db().del(`idx/email/${p.email}`);
          upd.email = e;
        }
      }
      if ("mobile" in b) {
        const m = normMobile(b.mobile);
        if (!m) fail(400, "Invalid mobile.");
        if (m !== p.mobile) {
          if (!(yield db().set(`idx/mobile/${m}`, { id }, { onlyIfNew: true }))) fail(409, "Another participant already uses that mobile.");
          yield db().del(`idx/mobile/${p.mobile}`);
          upd.mobile = m;
        }
      }
      const changes = {};
      for (const k of Object.keys(upd)) if (JSON.stringify(p[k]) !== JSON.stringify(upd[k])) changes[k] = { from: p[k], to: upd[k] };
      yield db().set(`p/${id}`, __spreadValues(__spreadValues({}, p), upd));
      yield audit(by, "participant.update", { id, firstName: p.firstName, changes });
      invalidate();
      return json({ ok: true });
    });
  }
  function adminAddAttendance(by, pid, req) {
    return __async(this, null, function* () {
      const w = yield world();
      const p = w.participants.find((x) => x.id === pid);
      if (!p) fail(404, "Participant not found.");
      const b = yield req.json().catch(() => ({}));
      const date = parseDate(b.date);
      const week = weekOf(date, w.s);
      if (!week) fail(400, "That date is outside the Sunshine Six dates.");
      const reason = clean(b.reason, 300);
      if (!reason) fail(400, "Please give a reason. Manual corrections must match a confirmed Mindbody visit.");
      const time = normTime(b.time) || "";
      const className = clean(b.className, 80) || "Class";
      const key = attendanceKey(date, time, className);
      const recs = [...w.att.get(pid) || []];
      if (recs.some((r) => r.key === key)) fail(409, "That class is already recorded.");
      const rec = { key, date, time, className, week, source: "manual", addedAt: nowIso(), by, note: reason };
      recs.push(rec);
      yield saveAtt(pid, recs);
      yield audit(by, "attendance.add", { pid, firstName: p.firstName, date, time, className, reason });
      invalidate();
      return json({ ok: true });
    });
  }
  function adminRemoveAttendance(by, pid, req) {
    return __async(this, null, function* () {
      var _a;
      const w = yield world();
      const b = yield req.json().catch(() => ({}));
      const reason = clean(b.reason, 300);
      if (!reason) fail(400, "Please give a reason for removing this attendance.");
      const recs = w.att.get(pid) || [];
      const rec = recs.find((r) => r.key === b.key);
      if (!rec) fail(404, "Record not found.");
      yield saveAtt(pid, recs.filter((r) => r.key !== b.key));
      yield audit(by, "attendance.remove", { pid, firstName: (_a = w.participants.find((p) => p.id === pid)) == null ? void 0 : _a.firstName, record: rec, reason });
      invalidate();
      return json({ ok: true });
    });
  }
  function analyseImport(w, rows, opts) {
    const emailIdx = new Map(w.participants.map((p) => [p.email, p]));
    const mobileIdx = new Map(w.participants.map((p) => [p.mobile, p]));
    const seen = /* @__PURE__ */ new Set();
    const statuses = w.s.attendedStatuses.map((x) => x.toLowerCase());
    const out2 = rows.slice(0, 2e4).map((r, i) => {
      const date = parseDate(r.date || "");
      const base = { row: i + 2, name: clean(r.name, 60), email: normEmail(r.email || ""), mobile: normMobile(r.mobile || ""), rawDate: clean(r.date, 40), date, time: normTime(r.time || ""), className: clean(r.className, 80) || "Class", status: clean(r.status, 40) };
      if (!date) return __spreadProps(__spreadValues({}, base), { result: "error", reason: "Unreadable date" });
      if (opts.statusColumn) {
        const st = base.status.toLowerCase();
        if (!statuses.some((x) => st === x || st.includes(x))) return __spreadProps(__spreadValues({}, base), { result: "skipped", reason: `Not attended${base.status ? ` (${base.status})` : ""}` });
      }
      const week = weekOf(date, w.s);
      if (!week) return __spreadProps(__spreadValues({}, base), { result: "skipped", reason: "Outside Sunshine Six dates" });
      const p = base.email && emailIdx.get(base.email) || base.mobile && mobileIdx.get(base.mobile) || null;
      if (!p) return __spreadProps(__spreadValues({}, base), { week, result: "unmatched", reason: "Not a registered participant" });
      const matchedBy = base.email && emailIdx.get(base.email) ? "email" : "mobile";
      if (week < p.startWeek) return __spreadProps(__spreadValues({}, base), { week, pid: p.id, firstName: p.firstName, matchedBy, result: "skipped", reason: `Before they joined (week ${p.startWeek})` });
      const key = attendanceKey(date, base.time, base.className);
      const dupKey = p.id + "#" + key;
      if (seen.has(dupKey) || (w.att.get(p.id) || []).some((x) => x.key === key)) return __spreadProps(__spreadValues({}, base), { week, pid: p.id, firstName: p.firstName, matchedBy, result: "duplicate", reason: "Already recorded" });
      seen.add(dupKey);
      return __spreadProps(__spreadValues({}, base), { week, pid: p.id, firstName: p.firstName, matchedBy, key, result: "new", reason: "" });
    });
    const summary = { total: out2.length, new: 0, duplicate: 0, unmatched: 0, skipped: 0, error: 0 };
    for (const r of out2) summary[r.result]++;
    return { rows: out2, summary };
  }
  function adminImport(by, req, commit) {
    return __async(this, null, function* () {
      const w = yield world();
      const b = yield req.json().catch(() => ({}));
      if (!Array.isArray(b.rows)) fail(400, "No rows received.");
      const statusColumn = !!b.statusColumn;
      if (!statusColumn && !b.confirmAttendedOnly) fail(400, "Your file has no status column. Tick the box confirming it only contains attended (signed in) visits, not bookings.");
      const a = analyseImport(w, b.rows, { statusColumn });
      if (!commit) return json(a);
      const id = "IMP-" + Date.now().toString(36).toUpperCase();
      const byPid = /* @__PURE__ */ new Map();
      for (const r of a.rows) {
        if (r.result !== "new") continue;
        if (!byPid.has(r.pid)) byPid.set(r.pid, [...w.att.get(r.pid) || []]);
        byPid.get(r.pid).push({ key: r.key, date: r.date, time: r.time, className: r.className, week: r.week, source: b.source === "sync" ? "sync" : "import", importId: id, addedAt: nowIso(), by });
      }
      for (const [pid, recs] of byPid) yield saveAtt(pid, recs);
      const unmatched = a.rows.filter((r) => r.result === "unmatched").map((r) => ({ name: r.name, email: r.email, mobile: r.mobile, date: r.date }));
      yield db().set(`imp/${id}`, { id, at: nowIso(), by, fileName: clean(b.fileName, 120), summary: a.summary, participantsUpdated: byPid.size, unmatched: unmatched.slice(0, 500), source: b.source === "sync" ? "sync" : "import" });
      yield audit(by, "attendance.import", { id, fileName: clean(b.fileName, 120), summary: a.summary });
      invalidate();
      return json({ ok: true, id, summary: a.summary, participantsUpdated: byPid.size });
    });
  }
  function adminMissionSave(by, id, req) {
    return __async(this, null, function* () {
      const w = yield world();
      const b = yield req.json().catch(() => ({}));
      const existing = id ? w.missionMap.get(id) : null;
      if (id && !existing) fail(404, "Mission not found.");
      const kind = b.kind === "always" ? "always" : "weekly";
      const m = {
        id: (existing == null ? void 0 : existing.id) || "M-" + rid(6),
        kind,
        category: b.category === "photo" ? "photo" : "mission",
        week: kind === "weekly" ? Math.min(Math.max(Number(b.week) || 1, 1), w.s.weeks) : 0,
        theme: clean(b.theme, 60),
        title: clean(b.title, 80) || fail(400, "Please add a mission title."),
        description: clean(b.description, 1e3),
        instructions: clean(b.instructions, 2e3),
        points: Math.min(Math.max(Math.round(Number(b.points) || 0), 0), 100),
        weeklyCap: kind === "always" ? Math.min(Math.max(Math.round(Number(b.weeklyCap) || 0), 0), 20) : 0,
        deadline: parseDate(b.deadline || "") || "",
        accepts: (Array.isArray(b.accepts) ? b.accepts : []).filter((x) => ["photo", "link", "text"].includes(x)),
        image: (existing == null ? void 0 : existing.image) || "",
        published: !!b.published,
        social: !!b.social,
        lead: !!b.lead
      };
      if (!m.accepts.length) fail(400, "Choose at least one way to submit (photo, link or text).");
      yield db().set(`m/${m.id}`, m);
      yield audit(by, existing ? "mission.update" : "mission.create", { id: m.id, title: m.title, points: m.points });
      invalidate();
      return json({ ok: true, id: m.id });
    });
  }
  function adminMissionImage(by, id, req) {
    return __async(this, null, function* () {
      const w = yield world();
      const m = w.missionMap.get(id);
      if (!m) fail(404, "Mission not found.");
      const b = yield req.json().catch(() => ({}));
      const img = yield readImage(b.image);
      const key = `pub/mission-${id}-${Date.now()}`;
      yield db().setBin(key, img.b64, img.type);
      yield db().set(`m/${id}`, __spreadProps(__spreadValues({}, m), { image: key }));
      yield audit(by, "mission.image", { id });
      invalidate();
      return json({ ok: true });
    });
  }
  function adminReview(by, id, req) {
    return __async(this, null, function* () {
      var _a, _b;
      const w = yield world();
      const sub = w.subs.find((x) => x.id === id);
      if (!sub) fail(404, "Submission not found.");
      const b = yield req.json().catch(() => ({}));
      const status = b.status;
      if (!["approved", "rejected", "pending"].includes(status)) fail(400, "Invalid status.");
      const m = w.missionMap.get(sub.missionId);
      let points = 0;
      if (status === "approved") {
        points = Math.min(Math.max(Math.round(Number((_b = (_a = b.points) != null ? _a : m == null ? void 0 : m.points) != null ? _b : 0)), 0), 100);
        if ((m == null ? void 0 : m.kind) === "weekly" && w.subs.some((x) => x.id !== id && x.pid === sub.pid && x.missionId === sub.missionId && x.status === "approved")) fail(409, "This participant already has an approved entry for this mission.");
        if ((m == null ? void 0 : m.kind) === "always" && m.weeklyCap) {
          const n = w.subs.filter((x) => x.id !== id && x.pid === sub.pid && x.missionId === sub.missionId && x.week === sub.week && x.status === "approved").length;
          if (n >= m.weeklyCap) fail(409, `Weekly cap of ${m.weeklyCap} already reached for this participant.`);
        }
      }
      const upd = __spreadProps(__spreadValues({}, sub), { status, points, reviewNote: clean(b.note, 300), reviewedAt: nowIso(), reviewedBy: by });
      yield db().set(`s/${id}`, upd);
      yield audit(by, "submission.review", { id, pid: sub.pid, mission: m == null ? void 0 : m.title, from: sub.status, to: status, points });
      const p = w.participants.find((x) => x.id === sub.pid);
      if (status === "approved" && p) yield queueMessage(w, p, "mission_approved", sub.week, by, { mission_title: (m == null ? void 0 : m.title) || "", points });
      invalidate();
      return json({ ok: true });
    });
  }
  function adminAdjust(by, req) {
    return __async(this, null, function* () {
      const w = yield world();
      const b = yield req.json().catch(() => ({}));
      const p = w.participants.find((x) => x.id === b.pid);
      if (!p) fail(404, "Participant not found.");
      const week = Math.round(Number(b.week));
      if (!(week >= 1 && week <= w.s.weeks)) fail(400, "Invalid week.");
      const points = Math.round(Number(b.points));
      if (!points || Math.abs(points) > 100) fail(400, "Points must be between -100 and 100 and not zero.");
      const reason = clean(b.reason, 300);
      if (!reason) fail(400, "Please give a reason.");
      const a = { id: "ADJ-" + Date.now().toString(36).toUpperCase() + rid(3), pid: p.id, week, points, reason, by, at: nowIso() };
      yield db().set(`adj/${a.id}`, a);
      yield audit(by, "points.adjust", { pid: p.id, firstName: p.firstName, week, points, reason });
      invalidate();
      return json({ ok: true });
    });
  }
  function adminRemoveAdjust(by, id) {
    return __async(this, null, function* () {
      const a = yield db().get(`adj/${id}`);
      if (!a) fail(404, "Not found.");
      yield db().del(`adj/${id}`);
      yield audit(by, "points.remove", a);
      invalidate();
      return json({ ok: true });
    });
  }
  function adminSettings(by, req) {
    return __async(this, null, function* () {
      var _a;
      const w = yield world();
      const b = yield req.json().catch(() => ({}));
      const s = __spreadValues({}, w.s);
      const dates = ["startDate", "endDate", "finaleDate"];
      for (const k of dates) if (k in b) s[k] = parseDate(b[k]) || fail(400, `Invalid ${k}.`);
      if ("previewDate" in b) s.previewDate = b.previewDate ? parseDate(b.previewDate) || fail(400, "Invalid preview date.") : "";
      for (const k of ["weeklyGoal", "pointsPerClass", "maxClassPointsPerWeek", "holidayPassWeeks"]) if (k in b) s[k] = Math.max(0, Math.round(Number(b[k]) || 0));
      if (s.weeklyGoal < 1) s.weeklyGoal = 2;
      if ("registrationOpen" in b) s.registrationOpen = !!b.registrationOpen;
      if ("bookingUrl" in b) s.bookingUrl = clean(b.bookingUrl, 300);
      if ("appUrl" in b) s.appUrl = clean(b.appUrl, 300);
      if ("attendedStatuses" in b && Array.isArray(b.attendedStatuses)) s.attendedStatuses = b.attendedStatuses.map((x) => clean(x, 40).toLowerCase()).filter(Boolean);
      if ("smsTemplates" in b) {
        for (const [k, v] of Object.entries(b.smsTemplates || {})) if (k in DEFAULT_SETTINGS.smsTemplates) s.smsTemplates[k] = clean(v, 1e3);
      }
      for (const k of ["instagramUrl", "facebookUrl", "instagramHandle"]) if (k in b) s[k] = clean(b[k], 300);
      if ("welcomeEmailEnabled" in b) s.welcomeEmailEnabled = !!b.welcomeEmailEnabled;
      if ("welcomeEmailSubject" in b) s.welcomeEmailSubject = clean(b.welcomeEmailSubject, 200) || DEFAULT_SETTINGS.welcomeEmailSubject;
      if ("welcomeEmailBody" in b) s.welcomeEmailBody = String(b.welcomeEmailBody || "").replace(/\r/g, "").slice(0, 5e3) || DEFAULT_SETTINGS.welcomeEmailBody;
      if ("replyToEmail" in b) s.replyToEmail = normEmail(b.replyToEmail) || "maroochydore@studiopilates.com";
      if ("adminEmails" in b && Array.isArray(b.adminEmails)) {
        const list = [...new Set(b.adminEmails.map((x) => normEmail(x)).filter((x) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(x)))];
        if (!list.includes("maroochydore@studiopilates.com")) list.unshift("maroochydore@studiopilates.com");
        s.adminEmails = list.slice(0, 10);
      }
      if ("integrations" in b) {
        for (const k of ["mindbody", "sms", "email"]) if ((_a = b.integrations) == null ? void 0 : _a[k]) s.integrations[k] = b.integrations[k] === "configured" ? "configured" : "pending";
      }
      const _b = s, { smsTemplates } = _b, rest = __objRest(_b, ["smsTemplates"]);
      const saved = __spreadProps(__spreadValues({}, rest), { smsTemplates });
      const changed = Object.keys(b);
      yield db().set("settings", saved);
      yield audit(by, "settings.update", { fields: changed });
      invalidate();
      return json({ ok: true });
    });
  }
  function queueMessage(_0, _1, _2, _3, _4) {
    return __async(this, arguments, function* (w, p, trigger, week, by, extra = {}) {
      var _a, _b, _c;
      const st = statsFor(w, p);
      const t = w.s.smsTemplates[trigger];
      if (!t) return null;
      const sc = week >= 1 ? scorecard(w, p, week) : null;
      const vars = __spreadValues({
        client_name: p.firstName,
        week,
        classes: (_c = (_b = sc == null ? void 0 : sc.classes) != null ? _b : (_a = st.thisWeek) == null ? void 0 : _a.classes) != null ? _c : 0,
        won_text: (sc == null ? void 0 : sc.won) ? ", WEEK WON" : "",
        total: st.totalClasses,
        weeks_won: st.weeksWon,
        encouragement: (sc == null ? void 0 : sc.message) || encouragement(st, w.cw),
        booking_link: w.s.bookingUrl,
        app_link: w.s.appUrl || "",
        mission_title: "",
        points: ""
      }, extra);
      const id = `MSG-${Date.now().toString(36).toUpperCase()}${rid(3)}`;
      const msg = {
        id,
        pid: p.id,
        firstName: p.firstName,
        mobile: p.mobile,
        email: p.email,
        trigger,
        week,
        channel: "sms",
        text: fillTemplate(t, vars).replace(/\s+/g, " ").trim(),
        status: "draft",
        createdAt: nowIso(),
        createdBy: by
      };
      yield db().set(`msg/${id}`, msg);
      return msg;
    });
  }
  function adminGenerateMessages(by, req) {
    return __async(this, null, function* () {
      const w = yield world();
      const b = yield req.json().catch(() => ({}));
      const trigger = String(b.trigger || "");
      if (!(trigger in w.s.smsTemplates)) fail(400, "Unknown message type.");
      const week = Math.round(Number(b.week) || 0);
      const existing = (yield getPrefix("msg/")).filter((m) => m.trigger === trigger && m.week === week && m.status !== "cancelled");
      const already = new Set(existing.map((m) => m.pid));
      let n = 0;
      for (const p of w.participants) {
        if (p.status !== "active" || already.has(p.id)) continue;
        const st = statsFor(w, p);
        const ws = week >= 1 ? st.weeks[week - 1] : null;
        let ok = false;
        let extra = {};
        switch (trigger) {
          case "welcome":
            ok = true;
            break;
          case "scorecard":
            ok = !!ws && ws.eligible;
            break;
          case "one_class":
            ok = !!ws && ws.eligible && ws.classes === 1;
            break;
          case "no_class":
            ok = !!ws && ws.eligible && ws.classes === 0;
            break;
          case "new_mission": {
            const m = w.missions.find((x) => x.kind === "weekly" && x.week === week && x.published);
            ok = !!m && week >= p.startWeek;
            extra = { mission_title: (m == null ? void 0 : m.title) || "" };
            break;
          }
          case "holiday_pass":
            ok = st.holidayPass;
            break;
          case "completion":
            ok = st.weeksWon > 0;
            break;
          default:
            ok = false;
        }
        if (!ok) continue;
        yield queueMessage(w, p, trigger, week, by, extra);
        n++;
      }
      yield audit(by, "messages.generate", { trigger, week, count: n });
      return json({ ok: true, created: n });
    });
  }
  function adminMessageStatus(by, req) {
    return __async(this, null, function* () {
      const b = yield req.json().catch(() => ({}));
      const ids = Array.isArray(b.ids) ? b.ids : [];
      const status = b.status;
      if (!["approved", "sent", "cancelled", "draft"].includes(status)) fail(400, "Invalid status.");
      let n = 0;
      for (const id of ids.slice(0, 500)) {
        const m = yield db().get(`msg/${id}`);
        if (!m) continue;
        if (status === "sent" && m.status !== "approved") continue;
        const upd = __spreadProps(__spreadValues({}, m), { status });
        if (typeof b.text === "string" && ids.length === 1) upd.text = clean(b.text, 1e3);
        if (status === "approved") Object.assign(upd, { approvedBy: by, approvedAt: nowIso() });
        if (status === "sent") Object.assign(upd, { sentBy: by, sentAt: nowIso(), sentVia: "manual (integration pending)" });
        yield db().set(`msg/${id}`, upd);
        n++;
      }
      yield audit(by, "messages.status", { status, count: n });
      return json({ ok: true, updated: n });
    });
  }
  function adminScorecards(req) {
    return __async(this, null, function* () {
      const w = yield world();
      const week = Math.min(Math.max(Number(new URL(req.url).searchParams.get("week")) || 1, 1), w.s.weeks);
      const cards = w.participants.filter((p) => p.status === "active").map((p) => scorecard(w, p, week));
      const snap = yield db().get(`sc/${week}`);
      return json({ week, cards, snapshot: snap ? { at: snap.at, by: snap.by, count: snap.cards.length } : null });
    });
  }
  function adminScorecardSnapshot(by, req) {
    return __async(this, null, function* () {
      const w = yield world();
      const b = yield req.json().catch(() => ({}));
      const week = Math.min(Math.max(Number(b.week) || 1, 1), w.s.weeks);
      const cards = w.participants.filter((p) => p.status === "active").map((p) => scorecard(w, p, week));
      yield db().set(`sc/${week}`, { week, at: nowIso(), by, cards });
      yield audit(by, "scorecards.generate", { week, count: cards.length });
      return json({ ok: true, count: cards.length });
    });
  }
  function adminBackup() {
    return __async(this, null, function* () {
      const keys = (yield db().list("")).filter((k) => !k.startsWith("sys/"));
      const vals = yield getMany(keys);
      const out2 = {};
      keys.forEach((k, i) => out2[k] = vals[i]);
      return json({ exportedAt: nowIso(), data: out2 });
    });
  }
  function adminRestore(by, req) {
    return __async(this, null, function* () {
      var _a;
      const b = yield req.json().catch(() => ({}));
      const data = ((_a = b == null ? void 0 : b.data) == null ? void 0 : _a.data) || (b == null ? void 0 : b.data);
      if (!data || typeof data !== "object" || Array.isArray(data)) fail(400, "That doesn't look like a Sunshine Six backup file.");
      let n = 0;
      for (const [k, v] of Object.entries(data)) {
        if (typeof k !== "string" || k.startsWith("sys/") || v === null || typeof v !== "object") continue;
        if (!/^(p|att|m|s|adj|msg|sc|evt|audit|idx|imp|settings)(\/|$)/.test(k)) continue;
        if (k === "settings") {
          const cur = (yield db().get("settings")) || {};
          yield db().set("settings", __spreadValues(__spreadValues({}, v), cur.appUrl ? { appUrl: cur.appUrl } : {}));
        } else yield db().set(k, v);
        n++;
      }
      yield audit(by, "backup.restore", { records: n });
      invalidate();
      return json({ ok: true, restored: n });
    });
  }
  function serveFile(req, key) {
    return __async(this, null, function* () {
      if (!key.startsWith("pub/")) {
        const tok = bearer(req);
        const isAdmin = !!(yield readToken(tok, "a"));
        if (!isAdmin) {
          const pid = yield readToken(tok, "p");
          const subId = key.replace(/^sub\//, "");
          const sub = pid ? yield db().get(`s/${subId}`) : null;
          if (!sub || sub.pid !== pid) fail(403, "Not allowed.");
        }
      }
      const f = yield db().getBin(key);
      if (!f) fail(404, "Not found.");
      return json({ type: f.type, data: f.b64 });
    });
  }
  var syncWanted = false;
  function afterWrite() {
    syncWanted = true;
  }
  function logEvent(type, p, detail) {
    return __async(this, null, function* () {
      const key = `evt/${Date.now().toString().padStart(15, "0")}-${rid(4)}`;
      yield db().set(key, { at: nowIso(), type, pid: p.id, firstName: p.firstName, email: p.email, mobile: p.mobile, detail, demo: !!p.demo });
    });
  }
  var EVENT_LABEL = { welcome_email_sent: "Welcome email sent", registered: "Registered", login: "Logged in", app_visit: "Opened app", mission_submitted: "Submitted mission", profile_update: "Updated profile" };
  var yes = (b) => b ? "Yes" : "No";
  var tel = (m) => m ? "'" + m : "";
  var bris = (iso) => iso ? new Date(Date.parse(iso) + 10 * 36e5).toISOString().replace("T", " ").slice(0, 16) : "";
  function buildSheetTabs(w) {
    return __async(this, null, function* () {
      const s = w.s;
      const weeks = Array.from({ length: s.weeks }, (_, i) => i + 1);
      const stats = new Map(w.participants.map((p) => [p.id, statsFor(w, p)]));
      const active = w.participants.filter((p) => p.status === "active");
      const cw = Math.min(Math.max(w.cw, 1), s.weeks);
      const events = (yield getPrefix("evt/")).reverse();
      const tabs = [];
      tabs.push({ name: "Summary", rows: [
        ["Sunshine Six", "Studio Pilates Maroochydore"],
        ["Last updated (Brisbane time)", bris(nowIso())],
        ["Challenge", `${s.startDate} to ${s.endDate}`],
        ["Current week", w.cw === 0 ? "Not started" : w.cw > s.weeks ? "Finished" : `Week ${w.cw} of ${s.weeks}`],
        ["Registered", w.participants.length],
        ["Active", active.length],
        ["Members", active.filter((p) => p.clientType === "member").length],
        ["Pack holders", active.filter((p) => p.clientType === "pack").length],
        ["Second Wind joiners", w.participants.filter((p) => p.startWeek > 1).length],
        [`Week ${cw} goal achieved`, active.filter((p) => cw >= p.startWeek && stats.get(p.id).weeks[cw - 1].won).length],
        ["Total classes attended", w.participants.reduce((a, p) => a + stats.get(p.id).totalClasses, 0)],
        ["Holiday Pass eligible", active.filter((p) => stats.get(p.id).holidayPass).length],
        ["All 6 weeks won", active.filter((p) => stats.get(p.id).finisher).length],
        ["Submissions awaiting approval", w.subs.filter((x) => x.status === "pending").length],
        ["Logged in at least once", w.participants.filter((p) => p.loginCount > 0).length],
        ["Demo participants (remove before launch)", w.participants.filter((p) => p.demo).length]
      ] });
      tabs.push({ name: "Participants", rows: [
        [
          "Participant ID",
          "First name",
          "Email",
          "Mobile",
          "Client type",
          "Usual days",
          "Usual times",
          "Instagram",
          "Leaderboard consent",
          "Photo consent",
          "Registered",
          "Last login",
          "Last app visit",
          "Login count",
          "Start week",
          "Status",
          "Total classes",
          "Target",
          "Weeks won",
          "Streak",
          "Holiday Pass",
          "Bonus points",
          "Last class",
          ...weeks.map((k) => `Wk ${k} classes`),
          ...weeks.map((k) => `Wk ${k} points`),
          "Tagged in Mindbody",
          "Demo"
        ],
        ...w.participants.map((p) => {
          const st = stats.get(p.id);
          return [
            p.id,
            p.firstName,
            p.email,
            tel(p.mobile),
            p.clientType === "member" ? "Member" : "Pack holder",
            p.classDays.join(", "),
            p.classTimes.join(", "),
            p.instagram ? "@" + p.instagram : "",
            yes(p.leaderboardConsent),
            yes(p.photoConsent),
            bris(p.registeredAt),
            bris(p.lastLoginAt || ""),
            bris(p.lastSeenAt || ""),
            p.loginCount || 0,
            p.startWeek,
            p.status,
            st.totalClasses,
            st.target,
            st.weeksWon,
            st.streak,
            yes(st.holidayPass),
            st.bonusTotal,
            st.lastAttendance,
            ...st.weeks.map((x) => x.eligible ? x.classes : ""),
            ...st.weeks.map((x) => x.eligible ? x.points : ""),
            yes(p.mindbodyTagged),
            p.demo ? "DEMO" : ""
          ];
        })
      ] });
      tabs.push({ name: "Weekly Progress", rows: [
        ["Participant ID", "First name", "Week", "Week dates", "Classes", "Goal", "Week won", "Class points", "Mission points", "Photo points", "Adjustments", "Total points", "Demo"],
        ...w.participants.flatMap((p) => stats.get(p.id).weeks.filter((x) => x.eligible).map((x) => {
          const r = weekRange(x.week, s);
          return [p.id, p.firstName, x.week, `${r.start} to ${r.end}`, x.classes, s.weeklyGoal, yes(x.won), x.classPoints, x.missionPoints, x.photoPoints, x.adjustPoints, x.points, p.demo ? "DEMO" : ""];
        }))
      ] });
      tabs.push({ name: "Attendance", rows: [
        ["Participant ID", "First name", "Date", "Time", "Class", "Week", "Source", "Added by", "Note"],
        ...w.participants.flatMap((p) => (w.att.get(p.id) || []).map((r) => [p.id, p.firstName, r.date, r.time, r.className, r.week, r.source, r.by || "", r.note || ""]))
      ] });
      tabs.push({ name: "Missions Submitted", rows: [
        ["Submitted", "Participant ID", "First name", "Mission", "Week", "Status", "Points", "Link", "Answer", "Has photo", "OK to share", "Reviewed by"],
        ...w.subs.map((x) => {
          var _a;
          const p = w.participants.find((q) => q.id === x.pid);
          return [bris(x.submittedAt), x.pid, (p == null ? void 0 : p.firstName) || "", ((_a = w.missionMap.get(x.missionId)) == null ? void 0 : _a.title) || x.missionId, x.week, x.status, x.points, x.link || "", x.text || "", yes(!!x.photo), yes(x.shareConsent), x.reviewedBy || ""];
        })
      ] });
      tabs.push({ name: "Friend Leads", rows: [
        ["Submitted", "Referred by", "Referrer mobile", "Mission", "Friend details (as entered)", "Status", "Follow-up notes"],
        ...w.subs.filter((x) => {
          var _a;
          return (_a = w.missionMap.get(x.missionId)) == null ? void 0 : _a.lead;
        }).map((x) => {
          var _a;
          const p = w.participants.find((q) => q.id === x.pid);
          return [bris(x.submittedAt), (p == null ? void 0 : p.firstName) || "", tel((p == null ? void 0 : p.mobile) || ""), ((_a = w.missionMap.get(x.missionId)) == null ? void 0 : _a.title) || "", x.text || "", x.status, ""];
        })
      ] });
      tabs.push({ name: "Leaderboard", rows: [
        ["Week", "Rank", "First name", "Public", "Classes", "Class points", "Mission points", "Photo points", "Adjustments", "Total"],
        ...weeks.flatMap((k) => board(w, k, { includeHidden: true }).map((r) => [k, r.rank, r.firstName, r.consent ? "Yes" : "Hidden", r.classes, r.classPoints, r.missionPoints, r.photoPoints, r.adjustPoints, r.points]))
      ] });
      tabs.push({ name: "Activity Log", rows: [
        ["When (Brisbane)", "Activity", "Participant ID", "First name", "Email", "Mobile", "Detail"],
        ...events.slice(0, 2e4).map((e) => [bris(e.at), EVENT_LABEL[e.type] || e.type, e.pid, e.firstName, e.email, tel(e.mobile), e.detail || ""])
      ] });
      return tabs;
    });
  }
  function syncSheet(force = false) {
    return __async(this, null, function* () {
      const st = (yield db().get("sys/sheet")) || {};
      if (!force && st.lastAt && Date.now() - Date.parse(st.lastAt) < 45e3) {
        yield db().set("sys/sheet", __spreadProps(__spreadValues({}, st), { dirty: true }));
        return { ok: true, skipped: "Synced recently; queued for the next scheduled sync." };
      }
      invalidate();
      const w = yield world();
      const started = nowIso();
      let result;
      try {
        const tabs = yield buildSheetTabs(w);
        const body = plat().writeTabs(tabs);
        result = body.ok ? { ok: true, lastAt: started, rows: tabs.reduce((a, t) => a + t.rows.length - 1, 0), dirty: false } : { ok: false, lastAt: started, error: body.error || "Google Sheet rejected the update.", dirty: true };
      } catch (e) {
        result = { ok: false, lastAt: started, error: "Couldn't update the Google Sheet: " + ((e == null ? void 0 : e.message) || e), dirty: true };
      }
      yield db().set("sys/sheet", __spreadValues(__spreadProps(__spreadValues(__spreadValues({}, st), result), { lastAttemptAt: started }), result.ok ? { lastOkAt: started } : {}));
      return result;
    });
  }
  function scheduledSheetSync() {
    return __async(this, null, function* () {
      const emailed = yield retryQueuedEmails().catch((e) => (console.error("email retry", e), 0));
      if (emailed) console.log("welcome emails sent on retry:", emailed);
      const st = (yield db().get("sys/sheet")) || {};
      if (st.dirty || !st.lastOkAt || Date.now() - Date.parse(st.lastOkAt) > 6 * 36e5) return yield syncSheet(true);
      return { ok: true, skipped: "nothing to sync" };
    });
  }
  function emailVars(s, p, origin) {
    const app = (s.appUrl || origin || "").replace(/\/+$/, "");
    const fmt = (d) => {
      const dt = new Date(Date.parse(d + "T00:00:00Z"));
      return `${["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][dt.getUTCDay()]} ${dt.getUTCDate()} ${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][dt.getUTCMonth()]}`;
    };
    return {
      client_name: p.firstName,
      participant_id: p.id,
      start_date: fmt(s.startDate),
      end_date: fmt(s.endDate),
      app_link: app ? `${app}/#/home` : "",
      booking_link: s.bookingUrl,
      instagram: s.instagramHandle,
      second_wind_note: p.startWeek > 1 ? `

You've joined with Second Wind, so your Sunshine Six starts this week (week ${p.startWeek}). Earlier weeks don't count against you, and your personal goal is ${(s.weeks - p.startWeek + 1) * s.weeklyGoal} classes.` : ""
    };
  }
  function htmlEsc(t) {
    return t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  }
  function buildWelcomeEmail(s, p, origin) {
    const v = emailVars(s, p, origin);
    const subject = fillTemplate(s.welcomeEmailSubject, v);
    const text = fillTemplate(s.welcomeEmailBody, v);
    const blocks = text.split(/\n{2,}/).map((para) => {
      const lines = para.split("\n");
      if (lines.every((l) => /^\s*[-•]\s+/.test(l))) {
        return `<ul style="margin:0 0 16px;padding-left:20px">${lines.map((l) => `<li style="margin:0 0 6px">${htmlEsc(l.replace(/^\s*[-•]\s+/, ""))}</li>`).join("")}</ul>`;
      }
      if (lines.length > 1 && lines.slice(1).every((l) => /^\s*[-•]\s+/.test(l))) {
        return `<p style="margin:0 0 8px">${htmlEsc(lines[0])}</p><ul style="margin:0 0 16px;padding-left:20px">${lines.slice(1).map((l) => `<li style="margin:0 0 6px">${htmlEsc(l.replace(/^\s*[-•]\s+/, ""))}</li>`).join("")}</ul>`;
      }
      return `<p style="margin:0 0 16px">${lines.map(htmlEsc).join("<br>")}</p>`;
    }).join("");
    const btn = (href, label, dark) => href ? `<a href="${htmlEsc(href)}" style="display:inline-block;background:${dark ? "#2a1f1a" : "#b5603f"};color:#ffffff;text-decoration:none;font-weight:700;font-size:13px;letter-spacing:1.5px;text-transform:uppercase;padding:14px 22px;border-radius:12px;margin:0 8px 10px 0">${label}</a>` : "";
    const html = `<!doctype html><html><body style="margin:0;background:#f7f2eb;font-family:Helvetica,Arial,sans-serif;color:#2a1f1a">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f7f2eb;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fffdf9;border-radius:18px;overflow:hidden;border:1px solid #e4d8ca">
<tr><td style="background:#2a1f1a;padding:28px 28px 24px">
<div style="font-size:11px;letter-spacing:3px;text-transform:uppercase;color:#dccbb6;font-weight:700">Studio Pilates Maroochydore</div>
<div style="font-family:Georgia,serif;font-style:italic;font-weight:700;font-size:40px;line-height:1.05;color:#ffffff;margin-top:10px">Sunshine <span style="color:#e9a27f">Six</span></div>
<div style="font-family:Georgia,serif;font-style:italic;font-size:16px;color:#ece2d5;margin-top:8px">6 Weeks. 12 Classes. One Stronger You.</div>
</td></tr>
<tr><td style="padding:28px;font-size:15px;line-height:1.6">${blocks}
<div style="margin-top:8px">${btn(v.app_link, "Open my dashboard", true)}${btn(v.booking_link, "Book your week", false)}</div>
</td></tr>
<tr><td style="padding:16px 28px 24px;font-size:12px;color:#85756a;border-top:1px solid #e4d8ca">Studio Pilates Maroochydore · Sunshine Plaza, Maroochydore<br>Questions? Reply to this email or text the studio on 0483 966 521.</td></tr>
</table></td></tr></table></body></html>`;
    const plain = text + (v.app_link ? `

Your dashboard: ${v.app_link}` : "") + `
Book your week: ${v.booking_link}`;
    return { subject, html, text: plain };
  }
  function deliverEmail(payload) {
    try {
      return plat().sendEmail(payload);
    } catch (e) {
      return { ok: false, error: "Email failed: " + ((e == null ? void 0 : e.message) || e) };
    }
  }
  function sendWelcomeEmail(p, origin, msgId) {
    return __async(this, null, function* () {
      const s = yield getSettings();
      const mail = buildWelcomeEmail(s, p, origin);
      const id = msgId || `MSG-${Date.now().toString(36).toUpperCase()}${rid(3)}`;
      const prev = msgId ? yield db().get(`msg/${msgId}`) : null;
      const base = prev || { id, pid: p.id, firstName: p.firstName, mobile: p.mobile, email: p.email, trigger: "welcome_email", week: 0, channel: "email", text: mail.subject, createdAt: nowIso(), createdBy: "system", attempts: 0, origin };
      const r = deliverEmail({ to: p.email, subject: mail.subject, html: mail.html, text: mail.text, name: "Studio Pilates Maroochydore", replyTo: s.replyToEmail });
      const upd = r.ok ? __spreadProps(__spreadValues({}, base), { status: "sent", sentAt: nowIso(), sentBy: "system", sentVia: "email (automatic)", error: "", attempts: (base.attempts || 0) + 1 }) : __spreadProps(__spreadValues({}, base), { status: "queued", error: r.error, attempts: (base.attempts || 0) + 1 });
      yield db().set(`msg/${id}`, upd);
      if (r.ok) yield logEvent("welcome_email_sent", p, p.email);
      return upd;
    });
  }
  function retryQueuedEmails(limit = 40) {
    return __async(this, null, function* () {
      const s = yield getSettings();
      if (!s.welcomeEmailEnabled) return 0;
      const queued = (yield getPrefix("msg/")).filter((m) => m.channel === "email" && m.status === "queued" && (m.attempts || 0) < 6).slice(0, limit);
      let n = 0;
      for (const m of queued) {
        const p = yield db().get(`p/${m.pid}`);
        if (!p || p.demo) continue;
        const r = yield sendWelcomeEmail(p, m.origin || "", m.id);
        if (r.status === "sent") n++;
      }
      return n;
    });
  }
  function adminTestEmail(by, req) {
    return __async(this, null, function* () {
      const s = yield getSettings();
      const b = yield req.json().catch(() => ({}));
      const to = normEmail(b.to || "");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(to)) fail(400, "Enter an email address to send the test to.");
      const sample = { id: "SS-TEST1", firstName: "Sam", email: to, mobile: "0400000000", clientType: "member", classDays: [], classTimes: [], instagram: "", leaderboardConsent: true, photoConsent: false, privacyAccepted: true, registeredAt: nowIso(), startWeek: 1, status: "active", mindbodyTagged: false };
      const mail = buildWelcomeEmail(s, sample, appBase(req));
      const r = deliverEmail({ to, subject: "[TEST] " + mail.subject, html: mail.html, text: mail.text, name: "Studio Pilates Maroochydore", replyTo: s.replyToEmail });
      yield audit(by, "email.test", { to, ok: r.ok, error: r.error || "" });
      if (!r.ok) fail(502, r.error || "Couldn't send.");
      return json({ ok: true });
    });
  }
  function adminEmailPreview(req) {
    return __async(this, null, function* () {
      const s = yield getSettings();
      const sample = { id: "SS-AB3CD", firstName: "Sam", email: "sam@example.com", mobile: "0400000000", clientType: "member", classDays: [], classTimes: [], instagram: "", leaderboardConsent: true, photoConsent: false, privacyAccepted: true, registeredAt: nowIso(), startWeek: 1, status: "active", mindbodyTagged: false };
      const mail = buildWelcomeEmail(s, sample, appBase(req));
      return json(mail);
    });
  }
  function adminResendEmail(by, req) {
    return __async(this, null, function* () {
      const b = yield req.json().catch(() => ({}));
      const p = yield db().get(`p/${clean(b.pid, 40)}`);
      if (!p) fail(404, "Participant not found.");
      const r = yield sendWelcomeEmail(p, appBase(req));
      yield audit(by, "email.resend", { pid: p.id, firstName: p.firstName, status: r.status, error: r.error || "" });
      if (r.status !== "sent") fail(502, r.error || "Couldn't send.");
      return json({ ok: true });
    });
  }
  function routeReq(req) {
    return __async(this, null, function* () {
      try {
        const url = new URL(req.url);
        const path = url.pathname.replace(/^\/api/, "").replace(/\/+$/, "") || "/";
        const M = req.method;
        const seg = path.split("/").filter(Boolean);
        if (M === "GET" && path === "/public") return yield publicGet(req);
        if (M === "POST" && path === "/register") return yield register(req);
        if (M === "POST" && path === "/login") return yield login(req);
        if (M === "GET" && seg[0] === "file") return yield serveFile(req, decodeURIComponent(seg.slice(1).join("/")));
        if (M === "GET" && path === "/me") return yield meGet(req);
        if (M === "PUT" && path === "/me") return yield meUpdate(req);
        if (M === "POST" && path === "/me/submit") return yield meSubmit(req);
        if (M === "POST" && path === "/admin/login") return yield adminLogin(req);
        if (seg[0] === "admin") {
          const by = yield admin(req);
          if (M !== "GET" && seg[1] !== "sheet" && seg[1] !== "email") afterWrite();
          const r = seg.slice(1).join("/");
          if (M === "GET" && r === "data") return yield adminData();
          if (M === "PUT" && seg[1] === "participants" && seg[2]) return yield adminUpdateParticipant(by, seg[2], req);
          if (M === "POST" && seg[1] === "attendance" && seg[2] && seg[3] === "add") return yield adminAddAttendance(by, seg[2], req);
          if (M === "POST" && seg[1] === "attendance" && seg[2] && seg[3] === "remove") return yield adminRemoveAttendance(by, seg[2], req);
          if (M === "POST" && r === "import/preview") return yield adminImport(by, req, false);
          if (M === "POST" && r === "import/commit") return yield adminImport(by, req, true);
          if (M === "POST" && r === "missions") return yield adminMissionSave(by, null, req);
          if (M === "PUT" && seg[1] === "missions" && seg[2] && !seg[3]) return yield adminMissionSave(by, seg[2], req);
          if (M === "POST" && seg[1] === "missions" && seg[3] === "image") return yield adminMissionImage(by, seg[2], req);
          if (M === "POST" && seg[1] === "submissions" && seg[2]) return yield adminReview(by, seg[2], req);
          if (M === "POST" && r === "adjust") return yield adminAdjust(by, req);
          if (M === "DELETE" && seg[1] === "adjust" && seg[2]) return yield adminRemoveAdjust(by, seg[2]);
          if (M === "PUT" && r === "settings") return yield adminSettings(by, req);
          if (M === "POST" && r === "sheet/sync") return json(yield syncSheet(true));
          if (M === "GET" && r === "sheet/info") return json({ url: plat().sheetUrl(), status: (yield db().get("sys/sheet")) || {} });
          if (M === "POST" && r === "restore") return yield adminRestore(by, req);
          if (M === "POST" && r === "email/test") return yield adminTestEmail(by, req);
          if (M === "GET" && r === "email/preview") return yield adminEmailPreview(req);
          if (M === "POST" && r === "email/resend") return yield adminResendEmail(by, req);
          if (M === "POST" && r === "messages/generate") return yield adminGenerateMessages(by, req);
          if (M === "POST" && r === "messages/status") return yield adminMessageStatus(by, req);
          if (M === "GET" && r === "scorecards") return yield adminScorecards(req);
          if (M === "POST" && r === "scorecards/generate") return yield adminScorecardSnapshot(by, req);
          if (M === "POST" && r === "demo/load") return json({ ok: true, loaded: yield loadDemo(by) });
          if (M === "POST" && r === "demo/clear") return json({ ok: true, removed: yield clearDemo(by) });
          if (M === "GET" && r === "backup") return yield adminBackup();
        }
        return json({ error: "Not found" }, 404);
      } catch (e) {
        if (e instanceof HttpError) return json({ error: e.message }, e.status);
        console.error(e);
        return json({ error: "Something went wrong. Please try again." }, 500);
      }
    });
  }
  var api_default = (req) => __async(null, null, function* () {
    syncWanted = false;
    const res = yield routeReq(req);
    if (syncWanted && res.status < 400) yield syncSheet(false).catch((e) => console.error("sheet sync", e));
    return res;
  });

  // server/gas/gas-store.mts
  var DB_SHEET = "_db";
  var CHUNK = 4e4;
  var P = "~";
  function dbSheet(ss) {
    let sh = ss.getSheetByName(DB_SHEET);
    if (!sh) {
      sh = ss.insertSheet(DB_SHEET);
      sh.getRange(1, 1, 1, 2).setValues([["key", "data: managed by the Sunshine Six app, please don't edit or delete this tab"]]);
      sh.setFrozenRows(1);
      sh.hideSheet();
    }
    return sh;
  }
  function uploadFolder() {
    const props = PropertiesService.getScriptProperties();
    const id = props.getProperty("UPLOAD_FOLDER_ID");
    if (id) {
      try {
        return DriveApp.getFolderById(id);
      } catch (e) {
      }
    }
    const f = DriveApp.createFolder("Sunshine Six uploads (app photos, please keep)");
    props.setProperty("UPLOAD_FOLDER_ID", f.getId());
    return f;
  }
  function sheetKV(ss) {
    const sh = dbSheet(ss);
    const lastRow = sh.getLastRow();
    const lastCol = Math.max(sh.getLastColumn(), 2);
    const map = /* @__PURE__ */ new Map();
    const rowOf = /* @__PURE__ */ new Map();
    if (lastRow > 1) {
      const vals = sh.getRange(2, 1, lastRow - 1, lastCol).getValues();
      vals.forEach((row, i) => {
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
    const changed = /* @__PURE__ */ new Set();
    let deleted = false;
    const rowFor = (k) => {
      const j = map.get(k);
      const parts = [];
      for (let i = 0; i < j.length; i += CHUNK) parts.push(P + j.slice(i, i + CHUNK));
      return [P + k, ...parts];
    };
    const write = (r, rows, minWidth) => {
      if (!rows.length) return;
      const width = Math.max(minWidth, ...rows.map((x) => x.length));
      const data = rows.map((x) => x.concat(new Array(width - x.length).fill("")));
      if (sh.getMaxColumns() < width) sh.insertColumnsAfter(sh.getMaxColumns(), width - sh.getMaxColumns());
      if (sh.getMaxRows() < r + data.length - 1) sh.insertRowsAfter(sh.getMaxRows(), r + data.length - 1 - sh.getMaxRows());
      sh.getRange(r, 1, data.length, width).setValues(data);
    };
    const kv2 = {
      get(k) {
        return __async(this, null, function* () {
          const v = map.get(k);
          return v === void 0 ? null : JSON.parse(v);
        });
      },
      set(k, v, o) {
        return __async(this, null, function* () {
          if ((o == null ? void 0 : o.onlyIfNew) && map.has(k)) return false;
          map.set(k, JSON.stringify(v));
          changed.add(k);
          return true;
        });
      },
      del(k) {
        return __async(this, null, function* () {
          if (map.delete(k)) deleted = true;
          changed.delete(k);
        });
      },
      list(p) {
        return __async(this, null, function* () {
          return [...map.keys()].filter((k) => k.startsWith(p)).sort();
        });
      },
      getBin(k) {
        return __async(this, null, function* () {
          const ref = yield kv2.get(`sys/file/${k}`);
          if (!ref) return null;
          try {
            const blob = DriveApp.getFileById(ref.id).getBlob();
            return { b64: Utilities.base64Encode(blob.getBytes()), type: ref.type };
          } catch (e) {
            return null;
          }
        });
      },
      setBin(k, b64, type) {
        return __async(this, null, function* () {
          const ext = type.split("/")[1] || "jpg";
          const blob = Utilities.newBlob(Utilities.base64Decode(b64), type, k.replace(/[^\w-]+/g, "_") + "." + ext);
          const file = uploadFolder().createFile(blob);
          yield kv2.set(`sys/file/${k}`, { id: file.getId(), type });
        });
      },
      flush() {
        if (!changed.size && !deleted) return;
        const smallUpdate = !deleted && changed.size <= 25;
        if (smallUpdate) {
          const fresh = [];
          for (const k of changed) {
            const r = rowOf.get(k);
            if (r) {
              const row = rowFor(k);
              write(r, [row], lastCol);
            } else fresh.push(k);
          }
          if (fresh.length) write(Math.max(sh.getLastRow(), 1) + 1, fresh.map(rowFor), 2);
        } else {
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
      }
    };
    return kv2;
  }

  // server/gas/gas-entry.mts
  installShims();
  function spreadsheet() {
    const props = PropertiesService.getScriptProperties();
    let ss = null;
    try {
      ss = SpreadsheetApp.getActiveSpreadsheet();
    } catch (e) {
    }
    if (ss) {
      if (props.getProperty("SHEET_ID") !== ss.getId()) props.setProperty("SHEET_ID", ss.getId());
      return ss;
    }
    const id = props.getProperty("SHEET_ID");
    if (!id) throw new Error("Open the Sunshine Six Google Sheet, then Extensions > Apps Script, and run setup once.");
    return SpreadsheetApp.openById(id);
  }
  function writeTab(ss, name, rows) {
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
    const head2 = name === "Summary" ? sh.getRange(1, 1, 1, 2) : sh.getRange(1, 1, 1, width);
    head2.setBackground("#2a1f1a").setFontColor("#f7f2eb").setFontWeight("bold");
    if (name !== "Summary") {
      sh.setFrozenRows(1);
      if (data.length > 1) {
        const body = sh.getRange(2, 1, data.length - 1, width);
        body.setBackground(null).setFontColor("#2a1f1a");
        sh.getBandings().forEach((b) => b.remove());
        body.applyRowBanding(SpreadsheetApp.BandingTheme.LIGHT_GREY, false, false).setFirstRowColor("#fffdf9").setSecondRowColor("#f1e7da");
      }
    } else if (data.length > 1) {
      sh.getRange(2, 1, data.length - 1, 1).setFontWeight("bold").setFontColor("#964a2e");
    }
    if (isNew) sh.autoResizeColumns(1, width);
  }
  function platformFor(ss) {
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
      sheetUrl: () => ss.getUrl()
    };
  }
  var out = (obj) => ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
  function withLock(fn) {
    const lock = LockService.getScriptLock();
    lock.waitLock(3e4);
    try {
      return fn();
    } finally {
      lock.releaseLock();
    }
  }
  function doPost(e) {
    let env2 = {};
    try {
      env2 = JSON.parse(e && e.postData && e.postData.contents || "{}");
    } catch (err) {
    }
    try {
      const result = withLock(() => {
        const ss = spreadsheet();
        const kv2 = sheetKV(ss);
        setDB(kv2);
        setPlatform(platformFor(ss));
        const method = String(env2.method || "GET").toUpperCase();
        const path = "/" + String(env2.path || "/").replace(/^\/+/, "");
        const req = {
          method,
          url: "https://sunshine-six.app/api" + path,
          headers: {
            get(n) {
              n = n.toLowerCase();
              if (n === "authorization") return env2.token ? "Bearer " + env2.token : null;
              if (n === "x-app-base") return env2.base || null;
              return null;
            }
          },
          json() {
            return env2.body === void 0 || env2.body === null ? Promise.reject(new Error("No body")) : Promise.resolve(env2.body);
          }
        };
        const res = settle(api_default(req));
        kv2.flush();
        const text = settle(res.text());
        return { status: res.status, body: text ? JSON.parse(text) : {} };
      });
      return out(result);
    } catch (err) {
      console.error(err);
      const busy = /lock/i.test(String(err));
      return out({ status: busy ? 503 : 500, body: { error: busy ? "The studio app is busy. Please try again in a moment." : "Something went wrong. Please try again." } });
    }
  }
  function doGet() {
    return out({ ok: true, service: "Sunshine Six is running" });
  }
  function timer() {
    withLock(() => {
      const ss = spreadsheet();
      const kv2 = sheetKV(ss);
      setDB(kv2);
      setPlatform(platformFor(ss));
      const r = settle(scheduledSheetSync());
      kv2.flush();
      console.log("Sunshine Six timer", JSON.stringify(r));
    });
  }
  function setup() {
    const props = PropertiesService.getScriptProperties();
    const ss = spreadsheet();
    dbSheet(ss);
    uploadFolder();
    if (!props.getProperty("SESSION_SECRET")) {
      let s = "";
      for (let i = 0; i < 3; i++) s += globalThis.Utilities.getUuid().replace(/-/g, "");
      props.setProperty("SESSION_SECRET", s);
    }
    for (const t of ScriptApp.getProjectTriggers()) if (t.getHandlerFunction() === "sunshineSixTimer") ScriptApp.deleteTrigger(t);
    ScriptApp.newTrigger("sunshineSixTimer").timeBased().everyMinutes(10).create();
    MailApp.getRemainingDailyQuota();
    const msg = props.getProperty("ADMIN_PASSWORD") ? "Setup done. Now click Deploy > New deployment > Web app (Execute as: Me, Who has access: Anyone)." : "Setup done, but ADMIN_PASSWORD is missing. Add it in Project Settings > Script properties, then deploy.";
    Logger.log(msg);
    return msg;
  }
  return __toCommonJS(gas_entry_exports);
})();

// Entry points Apps Script calls.
function doGet(e) { return SunshineSix.doGet(e); }
function doPost(e) { return SunshineSix.doPost(e); }
function setup() { return SunshineSix.setup(); }
function sunshineSixTimer() { return SunshineSix.timer(); }

