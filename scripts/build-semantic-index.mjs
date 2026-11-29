/**
 * `pnpm semantic:build`: precomputes quantized 64-dim int8 semantic vectors for
 * every verified evidence-corpus chunk (EN + ZH), so the runtime ships no
 * embedding code.
 */
import fs from "node:fs";
import path from "node:path";
import Module, { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { buildQuantizedVector, SEMANTIC_DIM } from "../src/lib/ai/vector-math-core.mjs";

/**
 * @param {ReadonlyArray<{ id: string, caseTitle: { en: string, zh: string }, title: { en: string, zh: string }, text: { en: string, zh: string } }>} items
 */
export function buildSemanticPayload(items) {
  /** @type {Record<string, { en: number[], zh: number[] }>} */
  const entries = {};
  for (const item of items) {
    entries[item.id] = {
      en: buildQuantizedVector(`${item.caseTitle.en} ${item.title.en} ${item.text.en}`),
      zh: buildQuantizedVector(`${item.caseTitle.zh} ${item.title.zh} ${item.text.zh}`),
    };
  }
  return { version: "v5.2", dim: SEMANTIC_DIM, count: items.length, entries };
}

/** Loads src/lib/ai/evidence-corpus.ts in plain Node: transpiles .ts and resolves the `@/` aliases. */
async function loadCorpus(/** @type {string} */ root) {
  const { default: ts } = await import("typescript");
  const require = createRequire(import.meta.url);
  // @ts-expect-error -- Module._resolveFilename is internal and untyped
  const origResolveFilename = Module._resolveFilename;
  // @ts-expect-error -- see above
  Module._resolveFilename = function (/** @type {string} */ request, /** @type {unknown[]} */ ...rest) {
    let mapped = request;
    if (request.startsWith("@/content/")) mapped = path.join(root, "content", request.slice("@/content/".length));
    else if (request.startsWith("@/")) mapped = path.join(root, "src", request.slice(2));
    return origResolveFilename.call(this, mapped, ...rest);
  };
  for (const ext of [".ts", ".tsx"]) {
    require.extensions[ext] = (/** @type {any} */ mod, /** @type {string} */ filename) => {
      const { outputText } = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
        fileName: filename,
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true, resolveJsonModule: true },
      });
      mod._compile(outputText, filename);
    };
  }
  return require(path.join(root, "src", "lib", "ai", "evidence-corpus.ts")).EVIDENCE_CORPUS_ITEMS;
}

async function main(root = process.cwd()) {
  const items = await loadCorpus(root);
  const outFile = path.join(root, "src", "data", "ai", "semantic-index.generated.json");
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, JSON.stringify(buildSemanticPayload(items)), "utf8");
  console.log(`Built semantic index (${items.length} chunks, ${SEMANTIC_DIM}-dim int8) -> ${path.relative(root, outFile)}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}
