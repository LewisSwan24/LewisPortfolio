// Authored CSS must not use the experimental anchored container query:
// LightningCSS cannot parse it and drops the rule without a warning.
import fs from "node:fs";
import path from "node:path";
import { walkFiles } from "./bundle-stats.mjs";

/** @param {string} text */
export function anchoredContainerProblem(text) {
  return /@container\s+anchored\(/i.test(text) || /container-type\s*:\s*anchored\b/i.test(text);
}

/**
 * @param {string} root project root; stylesheets are read from <root>/src
 * @returns {{ files: number, offenders: string[] }}
 */
export function findCssOffenders(root) {
  const cssFiles = walkFiles(path.join(root, "src")).filter((f) => f.endsWith(".css"));
  const offenders = [];
  for (const file of cssFiles) {
    if (anchoredContainerProblem(fs.readFileSync(file, "utf8"))) {
      const rel = path.relative(root, file).replace(/\\/g, "/");
      offenders.push(`${rel}: disallowed experimental anchored container query (breaks LightningCSS without warnings)`);
    }
  }
  return { files: cssFiles.length, offenders };
}
