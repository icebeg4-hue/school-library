const { buildSync } = require("esbuild");

buildSync({
  entryPoints: ["public/blob-upload-entry.js"],
  bundle: true,
  platform: "browser",
  format: "iife",
  target: ["es2020"],
  outfile: "public/blob-upload.js",
});
