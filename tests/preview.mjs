// Local preview: serves docs/ at /sunshine-six/ (like GitHub Pages) and runs the built Apps Script on another port (like Google).
// Usage: node tests/preview.mjs   then open http://localhost:8899/sunshine-six/  (admin password: gas-test-pw-1)
import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { run } from "./fake-google.mjs";

run("setup");
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webmanifest": "application/manifest+json" };
const DOCS = new URL("../docs/", import.meta.url).pathname;

http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost:8899");
  let p = url.pathname.replace(/^\/sunshine-six/, "");
  if (p === "/" || p === "") p = "/index.html";
  if (p === "/admin") p = "/admin.html";
  try {
    let d = await readFile(join(DOCS, p));
    if (p === "/config.js") d = Buffer.from('window.SUNSHINE_SIX_API = "http://127.0.0.1:8898/macros/s/TEST/exec";');
    res.writeHead(200, { "content-type": types[extname(p)] || "application/octet-stream" });
    res.end(d);
  } catch {
    res.writeHead(404);
    res.end("not found");
  }
}).listen(8899);

// Fake Google: only answers simple (no preflight) requests, like the real Apps Script web app.
http.createServer(async (req, res) => {
  if (req.method === "OPTIONS") { res.writeHead(405); return res.end(); }
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const out = req.method === "POST" ? run("doPost", { postData: { contents: Buffer.concat(chunks).toString() } }) : run("doGet");
  res.writeHead(200, { "content-type": "application/json", "access-control-allow-origin": "*" });
  res.end(out.text);
}).listen(8898, () => console.log("preview on http://localhost:8899/sunshine-six/"));
