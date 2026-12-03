// Browser-style helpers the app code expects, rebuilt for Google Apps Script.
// Apps Script must answer each request synchronously, so Promise is replaced with a version that settles
// straight away (jobs run from a flat queue, so long loops never overflow the stack).
declare const Utilities: any;

type Job = () => void;
const queue: Job[] = [];
let head = 0;
let draining = false;
function enqueue(job: Job) {
  queue.push(job);
  if (draining) return;
  draining = true;
  try {
    while (head < queue.length) {
      const j = queue[head];
      (queue as any)[head++] = undefined;
      j();
    }
  } finally {
    queue.length = 0;
    head = 0;
    draining = false;
  }
}

const PENDING = 0, OK = 1, BAD = 2;
export class SyncPromise<T = any> {
  private st = PENDING;
  private v: any;
  private cbs: Job[] = [];
  constructor(exec: (res: (v?: any) => void, rej: (e?: any) => void) => void) {
    let called = false;
    const res = (v: any) => {
      if (called) return;
      called = true;
      this.adopt(v);
    };
    const rej = (e: any) => {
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
  private adopt(v: any) {
    if (v === this) return this.settle(BAD, new TypeError("Promise resolved with itself"));
    if (v && (typeof v === "object" || typeof v === "function")) {
      let then: any;
      try {
        then = v.then;
      } catch (e) {
        return this.settle(BAD, e);
      }
      if (typeof then === "function") {
        let done = false;
        try {
          then.call(v, (x: any) => !done && ((done = true), this.adopt(x)), (e: any) => !done && ((done = true), this.settle(BAD, e)));
        } catch (e) {
          if (!done) this.settle(BAD, e);
        }
        return;
      }
    }
    this.settle(OK, v);
  }
  private settle(st: number, v: any) {
    if (this.st !== PENDING) return;
    this.st = st;
    this.v = v;
    const cbs = this.cbs;
    this.cbs = [];
    for (const cb of cbs) enqueue(cb);
  }
  then<R1 = T, R2 = never>(ok?: ((v: T) => any) | null, bad?: ((e: any) => any) | null): SyncPromise<any> {
    return new SyncPromise((res, rej) => {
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
  catch(bad: (e: any) => any) {
    return this.then(null, bad);
  }
  finally(fn: () => any) {
    return this.then(
      (v) => SyncPromise.resolve(fn()).then(() => v),
      (e) => SyncPromise.resolve(fn()).then(() => {
        throw e;
      })
    );
  }
  static resolve(v?: any) {
    return v instanceof SyncPromise ? v : new SyncPromise((r) => r(v));
  }
  static reject(e?: any) {
    return new SyncPromise((_, r) => r(e));
  }
  static all(items: any[]) {
    return new SyncPromise((res, rej) => {
      const arr = Array.from(items);
      const out: any[] = new Array(arr.length);
      let left = arr.length;
      if (!left) return res(out);
      arr.forEach((it, i) =>
        SyncPromise.resolve(it).then((v: any) => {
          out[i] = v;
          if (--left === 0) res(out);
        }, rej)
      );
    });
  }
  static allSettled(items: any[]) {
    return SyncPromise.all(Array.from(items).map((it) => SyncPromise.resolve(it).then((value: any) => ({ status: "fulfilled", value }), (reason: any) => ({ status: "rejected", reason }))));
  }
  static race(items: any[]) {
    return new SyncPromise((res, rej) => Array.from(items).forEach((it) => SyncPromise.resolve(it).then(res, rej)));
  }
}

/** Runs an async result to completion and returns its value (throws its error). */
export function settle<T>(p: any): T {
  let done = false, failed = false, val: any;
  SyncPromise.resolve(p).then(
    (v: any) => ((done = true), (val = v)),
    (e: any) => ((done = true), (failed = true), (val = e))
  );
  if (!done) throw new Error("Request didn't finish.");
  if (failed) throw val;
  return val;
}

// ---- text and bytes ----
function utf8Bytes(s: string): Uint8Array {
  const bin = unescape(encodeURIComponent(s));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function bytesUtf8(b: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < b.length; i++) bin += String.fromCharCode(b[i]);
  return decodeURIComponent(escape(bin));
}
const signed = (u: Uint8Array) => Array.from(u, (x) => (x > 127 ? x - 256 : x));
const unsigned = (a: number[]) => Uint8Array.from(a, (x) => x & 255);
const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
function btoaShim(bin: string): string {
  let out = "";
  for (let i = 0; i < bin.length; i += 3) {
    const a = bin.charCodeAt(i), b = bin.charCodeAt(i + 1), c = bin.charCodeAt(i + 2);
    const n = (a << 16) | ((b || 0) << 8) | (c || 0);
    out += B64[(n >> 18) & 63] + B64[(n >> 12) & 63] + (i + 1 < bin.length ? B64[(n >> 6) & 63] : "=") + (i + 2 < bin.length ? B64[n & 63] : "=");
  }
  return out;
}
function atobShim(s: string): string {
  s = String(s).replace(/[^A-Za-z0-9+/]/g, "");
  let out = "";
  for (let i = 0; i < s.length; i += 4) {
    const n = (B64.indexOf(s[i]) << 18) | (B64.indexOf(s[i + 1]) << 12) | ((B64.indexOf(s[i + 2]) & 63) << 6) | (B64.indexOf(s[i + 3]) & 63);
    out += String.fromCharCode((n >> 16) & 255);
    if (i + 2 < s.length) out += String.fromCharCode((n >> 8) & 255);
    if (i + 3 < s.length) out += String.fromCharCode(n & 255);
  }
  return out;
}

// ---- minimal URL ----
class URLShim {
  href: string;
  origin: string;
  pathname: string;
  search: string;
  searchParams: { get(k: string): string | null };
  constructor(href: string, base?: string) {
    if (!/^[a-z]+:\/\//i.test(href) && base) href = base.replace(/\/[^/]*$/, "/") + href.replace(/^\//, "");
    const m = String(href).match(/^([a-z]+:)\/\/([^/?#]+)([^?#]*)(\?[^#]*)?/i);
    if (!m) throw new TypeError("Invalid URL: " + href);
    this.href = href;
    this.origin = m[1].toLowerCase() + "//" + m[2];
    this.pathname = m[3] || "/";
    this.search = m[4] || "";
    const q = this.search.slice(1);
    this.searchParams = {
      get(k: string) {
        for (const part of q.split("&")) {
          if (!part) continue;
          const i = part.indexOf("=");
          const key = decodeURIComponent((i < 0 ? part : part.slice(0, i)).replace(/\+/g, " "));
          if (key === k) return i < 0 ? "" : decodeURIComponent(part.slice(i + 1).replace(/\+/g, " "));
        }
        return null;
      },
    };
  }
}

class ResponseShim {
  status: number;
  ok: boolean;
  headers: Map<string, string>;
  private body: string;
  constructor(body: any, init: any = {}) {
    this.body = body == null ? "" : String(body);
    this.status = init.status || 200;
    this.ok = this.status < 400;
    this.headers = new Map(Object.entries(init.headers || {}));
  }
  text() {
    return SyncPromise.resolve(this.body);
  }
  json() {
    return SyncPromise.resolve(this.body).then((t: string) => JSON.parse(t));
  }
}

export function installShims() {
  const g: any = globalThis;
  g.Promise = SyncPromise;
  g.URL = URLShim;
  g.Response = ResponseShim;
  g.btoa = btoaShim;
  g.atob = atobShim;
  g.TextEncoder = class {
    encode(s: string) {
      return utf8Bytes(String(s));
    }
  };
  g.TextDecoder = class {
    decode(b: any) {
      return bytesUtf8(new Uint8Array(b));
    }
  };
  g.setTimeout = (fn: () => void, ms: number) => {
    if (ms > 0) Utilities.sleep(Math.min(ms, 5000));
    fn();
    return 0;
  };
  g.crypto = {
    getRandomValues(a: Uint8Array) {
      let pool: number[] = [];
      while (pool.length < a.length) pool = pool.concat(Array.from(unsigned(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Utilities.getUuid() + Math.random()))));
      for (let i = 0; i < a.length; i++) a[i] = pool[i];
      return a;
    },
    subtle: {
      importKey(_f: string, raw: Uint8Array) {
        return SyncPromise.resolve({ raw: new Uint8Array(raw) });
      },
      sign(_alg: string, key: { raw: Uint8Array }, data: Uint8Array) {
        const sig = Utilities.computeHmacSignature(Utilities.MacAlgorithm.HMAC_SHA_256, signed(new Uint8Array(data)), signed(key.raw));
        return SyncPromise.resolve(unsigned(sig).buffer);
      },
    },
  };
}
