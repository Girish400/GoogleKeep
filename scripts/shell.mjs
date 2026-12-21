import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
const assets = readdirSync("dist/assets").map((f) => "./assets/" + f);
const sw = readFileSync("dist/sw.js", "utf8").replace(
  "/*assets*/",
  assets.map((a) => JSON.stringify(a)).join(","),
);
writeFileSync(
  "dist/sw.js",
  sw.replace(
    "BUILD_ID",
    createHash("sha256")
      .update(sw)
      .update(readFileSync("dist/index.html"))
      .digest("hex")
      .slice(0, 16),
  ),
);
