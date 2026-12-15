// v7.2 block 6a: the one place that reads the token stylesheet from disk.
// /lab/system is statically rendered, so this runs at build time.
import fs from "node:fs";
import path from "node:path";
import { buildDesignTokenModel, type DesignTokenModel } from "./tokens-core";

export const TOKENS_SOURCE = "src/styles/v4/tokens.css";

export function loadDesignTokens(root: string = process.cwd()): DesignTokenModel {
  const css = fs.readFileSync(path.join(root, TOKENS_SOURCE), "utf8");
  return buildDesignTokenModel(css, TOKENS_SOURCE);
}
