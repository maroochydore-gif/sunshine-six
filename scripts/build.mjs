// Builds apps-script/Code.js (the whole Sunshine Six back end as one Google Apps Script file).
import { build } from "esbuild";

await build({
  entryPoints: ["server/gas/gas-entry.mts"],
  bundle: true,
  format: "iife",
  globalName: "SunshineSix",
  target: "es2016", // turns async/await into plain functions, so Apps Script can answer each request synchronously
  charset: "utf8",
  logLevel: "warning",
  outfile: "apps-script/Code.js",
  banner: {
    js: "// Sunshine Six back end for Google Apps Script (Studio Pilates Maroochydore).\n// Generated from the server/ folder by `npm run build`. Paste this whole file into Code.gs in the Sunshine Six sheet's Apps Script.\n",
  },
  footer: {
    js: [
      "",
      "// Entry points Apps Script calls.",
      "function doGet(e) { return SunshineSix.doGet(e); }",
      "function doPost(e) { return SunshineSix.doPost(e); }",
      "function setup() { return SunshineSix.setup(); }",
      "function sunshineSixTimer() { return SunshineSix.timer(); }",
      "",
    ].join("\n"),
  },
});
