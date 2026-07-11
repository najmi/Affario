const fs = require("fs");
const path = require("path");

const roots = [
  "apps/admin_panel/src",
  "apps/merchant_panel/src",
  "backend/src/merchant",
  "backend/prisma/seed.ts",
];
const ignoredDirs = new Set(["node_modules", ".next", "dist", "build", "coverage"]);
const extensions = new Set([".ts", ".tsx", ".js", ".jsx", ".css", ".md"]);
const patterns = [
  /\?{4,}/,
  /Ã˜/,
  /Ã™/,
  /ï¿½/,
  /�/,
  /Ã/,
  /Ãƒ/,
  /Ã‚/,
  /[ØÙ]/,
  /Ø[A-Za-z0-9]/,
  /Ù[A-Za-z0-9]/,
  /\bD91H[A-Za-z0-9]*/,
  /\bE3H[A-Za-z0-9/]*/,
  /\bEF\*GJ\b/,
  /\bDCD\b/,
  /\bDH-\)/,
  /CD 'D91H6/,
  /AJ Affario/,
  /\bF47\b/,
  /\bE1AH6\b/,
  /\b5H1\)/,
  /\*901/,
  /\bA19[A-Za-z0-9/]*/,
  /\bE-\/\/\b/,
  /:J1/,
];

const findings = [];

function scanFile(fullPath) {
  if (!extensions.has(path.extname(fullPath))) return;
  const text = fs.readFileSync(fullPath, "utf8");
  const lines = text.split(/\r?\n/);
  lines.forEach((line, index) => {
    if (patterns.some((pattern) => pattern.test(line))) {
      findings.push(`${fullPath}:${index + 1}: ${line.trim()}`);
    }
  });
}

function walk(dir) {
  const stat = fs.statSync(dir);
  if (stat.isFile()) {
    scanFile(dir);
    return;
  }

  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (ignoredDirs.has(entry.name)) continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(fullPath);
      continue;
    }
    scanFile(fullPath);
  }
}

for (const root of roots) {
  if (fs.existsSync(root)) {
    walk(root);
  }
}

if (findings.length > 0) {
  console.error("Panel text corruption patterns found:");
  for (const finding of findings) {
    console.error(finding);
  }
  process.exit(1);
}

console.log("Panel text corruption scan passed.");
