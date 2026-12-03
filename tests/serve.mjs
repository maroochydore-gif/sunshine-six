// Local server: static files from public/ plus /api/* routed to the real handler (in-memory store).
import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { memoryKV } from "./store.bundle.mjs";
globalThis.__SS_KV = memoryKV();
process.env.ADMIN_PASSWORD = "local-test-pw-123";
process.env.SESSION_SECRET = "local-test-secret";
const { default: handler } = await import("./api.bundle.mjs");
const PUB = process.argv[2];
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webmanifest": "application/manifest+json" };
http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost:8899");
  if (url.pathname.startsWith("/api/")) {
    const chunks = []; for await (const c of req) chunks.push(c);
    const body = chunks.length ? Buffer.concat(chunks) : undefined;
    const r = await handler(new Request(url, { method: req.method, headers: req.headers, body: ["GET", "HEAD"].includes(req.method) ? undefined : body }), { waitUntil: () => {} });
    res.writeHead(r.status, Object.fromEntries(r.headers)); res.end(Buffer.from(await r.arrayBuffer())); return;
  }
  let p = url.pathname === "/" ? "/index.html" : url.pathname === "/admin" ? "/admin.html" : url.pathname;
  try { const d = await readFile(join(PUB, p)); res.writeHead(200, { "content-type": types[extname(p)] || "application/octet-stream" }); res.end(d); }
  catch { res.writeHead(404); res.end("nf"); }
}).listen(8899, () => console.log("listening 8899"));
