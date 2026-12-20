#!/usr/bin/env node
/**
 * Removes the OLD Node/Prisma backend after you have copied this package over your project.
 *
 *   node cleanup.js --dry-run     show what would be removed
 *   node cleanup.js               remove it
 *
 * Run it from the project root (the folder that contains package.json). Afterwards run `npm install`.
 */
const fs = require("fs");
const path = require("path");

const dry = process.argv.includes("--dry-run");
const root = process.cwd();
if (!fs.existsSync(path.join(root, "package.json")) || !fs.existsSync(path.join(root, "backend", "app", "main.py"))) {
  console.error("Run this from the project root, after copying the package (backend/ must exist).");
  process.exit(1);
}

const remove = [
  "prisma",
  "src/app/api",
  "src/lib/llm",
  "src/lib/prompts",
  "src/lib/validation",
  "src/lib/logger.ts",
  "src/lib/rate-limit.ts",
  "src/lib/db/prisma-adapter.ts",
  "src/lib/db/prisma-client.ts",
  // tests of the removed TypeScript backend (replaced by backend/tests/test_api.py)
  "tests/gemini-provider.test.ts",
  "tests/llm-provider-selection.test.ts",
  "tests/mock-provider.test.ts",
  "tests/pipeline.test.ts",
  "tests/quiz-prompt.test.ts",
  "tests/quiz-schema.test.ts",
  "tests/rate-limit.test.ts",
  "tests/visual-puzzle-schema.test.ts",
];

for (const rel of remove) {
  const p = path.join(root, rel);
  if (!fs.existsSync(p)) continue;
  console.log(`${dry ? "[dry-run] would remove" : "removing"}  ${rel}`);
  if (!dry) fs.rmSync(p, { recursive: true, force: true });
}

const pkgPath = path.join(root, "package.json");
const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
const dropDeps = ["@prisma/client", "prisma", "openai", "zod"];
const dropScripts = ["db:generate", "db:push", "db:studio"];
for (const d of dropDeps) if (pkg.dependencies?.[d]) { console.log(`${dry ? "[dry-run] would drop" : "dropping"} dependency ${d}`); delete pkg.dependencies[d]; }
for (const s of dropScripts) if (pkg.scripts?.[s]) { console.log(`${dry ? "[dry-run] would drop" : "dropping"} script ${s}`); delete pkg.scripts[s]; }
if (!dry) fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + "\n");

console.log(dry ? "\nDry run finished. Nothing was changed." : "\nDone. Now run:  npm install");
