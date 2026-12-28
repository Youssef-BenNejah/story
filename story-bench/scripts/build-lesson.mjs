// Builds one lesson, or all of them:  node scripts/build-lesson.mjs <folder of the iso-explainer skill> [lesson name]
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
const [skill, only] = process.argv.slice(2);
if (!skill) { console.error("usage: node scripts/build-lesson.mjs <folder of the iso-explainer skill> [lesson name]"); process.exit(2); }
const run = (...args) => execFileSync(process.execPath, args, { stdio: ["ignore", "inherit", "inherit"] });
for (const name of only ? [only] : fs.readdirSync("lessons").filter((f) => fs.existsSync(`lessons/${f}/course.json`))) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "lesson-"));
  fs.copyFileSync(`lessons/${name}/course.json`, `${dir}/course.json`);
  fs.writeFileSync(`${dir}/drawing.mjs`, fs.readFileSync("lessons/figure.js", "utf8") + fs.readFileSync(`lessons/${name}/drawing.js`, "utf8"));
  run(`${skill}/scripts/build.mjs`, `${dir}/course.json`, "-o", `${dir}/index.html`, "--fonts", "none");
  run("scripts/lesson.mjs", `${dir}/index.html`, name);
}
