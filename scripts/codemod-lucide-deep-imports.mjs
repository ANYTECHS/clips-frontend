#!/usr/bin/env node
// Codemod: rewrite barrel imports from "lucide-react" into deep icon imports.
// Usage: node scripts/codemod-lucide-deep-imports.mjs [dirs...]
import { readFileSync, writeFileSync, readdirSync, statSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const TARGET_DIRS = process.argv.slice(2).length
  ? process.argv.slice(2)
  : ["app", "components", "lib", "tests"];
const EXTENSIONS = new Set([".ts", ".tsx", ".js", ".jsx", ".mjs"]);
const TYPE_IMPORTS = new Set(["LucideIcon"]);
const IMPORT_RE =
  /import\s+(type\s+)?\{([^{}]*)\}\s+from\s+["']lucide-react["']\s*;?/g;

function toKebab(name) {
  return name
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/([A-Za-z])([0-9])/g, "$1-$2")
    .toLowerCase();
}

function walk(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    if (entry === "node_modules" || entry === ".next") continue;
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (EXTENSIONS.has(extname(full))) out.push(full);
  }
  return out;
}

function transform(source) {
  return source.replace(IMPORT_RE, (match, typeKeyword, body) => {
    const specs = body
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const lines = [];
    for (const spec of specs) {
      const isType = Boolean(typeKeyword) || spec.startsWith("type ");
      const raw = spec.replace(/^type\s+/, "");
      const [imported, local] = raw.split(/\s+as\s+/).map((s) => s.trim());
      if (!imported) continue;
      if (isType || TYPE_IMPORTS.has(imported)) {
        // Type-only symbols do not ship runtime code; keep a deep type import.
        lines.push(
          local
            ? `import type { ${imported} as ${local} } from "lucide-react/dist/lucide-react";`
            : `import type { ${imported} } from "lucide-react/dist/lucide-react";`
        );
      } else {
        const localName = local || imported;
        const path = toKebab(imported);
        lines.push(
          `import ${localName} from "lucide-react/dist/esm/icons/${path}";`
        );
      }
    }
    return lines.join("\n");
  });
}

let changedFiles = 0;
for (const dir of TARGET_DIRS) {
  const abs = join(ROOT, dir);
  let files;
  try {
    files = walk(abs);
  } catch {
    continue;
  }
  for (const file of files) {
    const src = readFileSync(file, "utf8");
    if (!src.includes('from "lucide-react"') && !src.includes("from 'lucide-react'")) {
      continue;
    }
    const next = transform(src);
    if (next !== src) {
      writeFileSync(file, next, "utf8");
      changedFiles += 1;
      console.log(file.replace(`${ROOT}/`, ""));
    }
  }
}
console.log(`Updated ${changedFiles} file(s).`);
