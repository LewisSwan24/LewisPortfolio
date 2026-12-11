/**
 * `pnpm ds:props`: writes `src/data/design-system/component-props.generated.json`
 * from the TypeScript source of each component in the gallery
 * (`/lab/system/components`). A unit test fails when the file is out of date.
 */
import fs from "node:fs";
import path from "node:path";
import { buildComponentPropsManifest } from "./lib/component-props.mjs";

const OUT_REL = path.join("src", "data", "design-system", "component-props.generated.json");
const root = process.cwd();

const manifest = buildComponentPropsManifest((rel) => fs.readFileSync(path.join(root, rel), "utf8"));
const out = path.join(root, OUT_REL);
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, `${JSON.stringify(manifest, null, 2)}\n`);
process.stdout.write(
  `Wrote ${OUT_REL}: ${manifest.components.length} components, ${manifest.components.reduce(
    (n, c) => n + c.props.length,
    0
  )} props.\n`
);
