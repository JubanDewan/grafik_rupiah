import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const OUT = path.join(ROOT, "dist-apk");

// Copy only runtime web files so docs/, README.md, and src-tauri/ never bloat the APK bundle.
const INCLUDE_FILES = ["index.html"];
const INCLUDE_DIRS = ["css", "js", "assets"];
const SKIP_DIR_NAMES = new Set(["spritesheet", ".git"]);

function copyRecursive(srcDir, dstDir) {
  fs.mkdirSync(dstDir, { recursive: true });
  let entries;
  try {
    entries = fs.readdirSync(srcDir, { withFileTypes: true });
  } catch (err) {
    // Gracefully skip Windows DELETE_PENDING/locked empty directories.
    if (err && (err.code === "EPERM" || err.code === "EACCES")) return 0;
    throw err;
  }

  let count = 0;
  for (const entry of entries) {
    if (entry.isDirectory()) {
      if (SKIP_DIR_NAMES.has(entry.name)) continue;
      count += copyRecursive(path.join(srcDir, entry.name), path.join(dstDir, entry.name));
    } else if (entry.isFile()) {
      fs.copyFileSync(path.join(srcDir, entry.name), path.join(dstDir, entry.name));
      count++;
    }
  }
  return count;
}

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

let totalFiles = 0;
for (const file of INCLUDE_FILES) {
  const src = path.join(ROOT, file);
  const dst = path.join(OUT, file);
  fs.copyFileSync(src, dst);
  totalFiles++;
}
for (const dir of INCLUDE_DIRS) {
  totalFiles += copyRecursive(path.join(ROOT, dir), path.join(OUT, dir));
}

console.log(`[stage-web] Staged ${totalFiles} runtime web files into dist-apk/`);
