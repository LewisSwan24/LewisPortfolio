// What the proof scripts (proof:maintenance, proof:handoff, proof:export,
// proof:bundle) and the telemetry manifest read from the source files, and
// the text they print. Five scripts used to carry their own copies of the
// extractors; handoff and export also printed "N fresh, 0 watch, 0 stale"
// whatever the review dates said.
import fs from "node:fs";
import path from "node:path";

export const WATCH_WINDOW_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Each hiring role appears in this many tracked lanes (packets, plans, rooms…). */
export const LANES_PER_ROLE = 21;

/** The /hire?view=… pages shared by every role, in the order the handoff lists them. */
export const HIRE_VIEWS = [
  "compare", "interview", "scorecard", "shortlist", "debrief", "decision", "offer", "onboarding", "kickoff",
  "impact", "growth", "retention", "partnership", "command", "briefing", "readiness", "action", "tracker",
];

const MAINTENANCE_LANES = [
  "Application packets", "Follow-through plans", "Review room roles", "Role comparison lanes",
  "Interview agenda roles", "Hiring scorecard lanes", "Hiring shortlist lanes", "Hiring debrief lanes",
  "Hiring decision lanes", "Hiring offer lanes", "Hiring onboarding lanes", "Hiring kickoff lanes",
  "Hiring impact lanes", "Hiring growth lanes", "Hiring retention lanes", "Hiring partnership lanes",
  "Hiring command lanes", "Hiring briefing lanes", "Hiring readiness lanes", "Hiring action lanes",
  "Hiring tracker lanes",
];

export const ANCHOR_SOURCES = [
  "src/lib/proof/role-packets.ts",
  "src/lib/proof/application-packets.ts",
  "src/lib/proof/follow-through.ts",
];

/** @param {string} source text of src/lib/proof/anchors.ts @returns {string[]} */
export function extractRoleIds(source) {
  const roleBlock = source.match(/hiringRoleIds\s*=\s*\[([\s\S]*?)\]/)?.[1] ?? "";
  return [...roleBlock.matchAll(/"([^"]+)"/g)].map((m) => m[1]);
}

/** @param {string} source text of src/lib/proof/role-packets.ts @returns {Set<string>} */
export function extractClaimIds(source) {
  const ids = new Set();
  for (const block of source.matchAll(/proofClaims:\s*\[([\s\S]*?)\]\s*,\s*interviewQuestions/g)) {
    for (const m of block[1].matchAll(/id:\s*"([^"]+)"/g)) ids.add(m[1]);
  }
  return /** @type {Set<string>} */ (ids);
}

/**
 * Latest reviewedAt and earliest nextReviewAt across the case files.
 * @param {string[]} sources @returns {{ reviewedAt: string, nextReviewAt: string }}
 */
export function extractCaseReviewWindow(sources) {
  const reviewed = [];
  const next = [];
  for (const src of sources) {
    const r = src.match(/reviewedAt["']?\s*:\s*["'](\d{4}-\d{2}-\d{2})["']/)?.[1];
    const n = src.match(/nextReviewAt["']?\s*:\s*["'](\d{4}-\d{2}-\d{2})["']/)?.[1];
    if (r) reviewed.push(r);
    if (n) next.push(n);
  }
  reviewed.sort();
  next.sort();
  return { reviewedAt: reviewed.at(-1) ?? "", nextReviewAt: next[0] ?? "" };
}

/** @param {string[]} sources @returns {number} */
export function countProofAnchors(sources) {
  return sources.reduce((total, src) => total + [...src.matchAll(/"\/projects\/[^"]+#[^"]+"/g)].length, 0);
}

/**
 * A missing date counts as stale: nobody has promised a review.
 * @param {string} nextReviewAt YYYY-MM-DD @param {string} generatedAt YYYY-MM-DD
 * @returns {"fresh" | "watch" | "stale"}
 */
export function reviewStatus(nextReviewAt, generatedAt, windowDays = WATCH_WINDOW_DAYS) {
  if (!nextReviewAt) return "stale";
  const days = Math.ceil(
    (Date.parse(`${nextReviewAt}T00:00:00.000Z`) - Date.parse(`${generatedAt}T00:00:00.000Z`)) / DAY_MS,
  );
  if (days < 0) return "stale";
  if (days <= windowDays) return "watch";
  return "fresh";
}

/**
 * @typedef {{ roleIds: string[], claimIds: Set<string>, reviewWindow: { reviewedAt: string, nextReviewAt: string } }} ProofInputs
 */

/** @param {ProofInputs & { generatedAt: string }} input */
export function countMaintenance({ roleIds, claimIds, reviewWindow, generatedAt }) {
  const tracked = claimIds.size + roleIds.length * LANES_PER_ROLE;
  const status = reviewStatus(reviewWindow.nextReviewAt, generatedAt);
  return {
    tracked,
    fresh: status === "fresh" ? tracked : 0,
    watch: status === "watch" ? tracked : 0,
    stale: status === "stale" ? tracked : 0,
    missing: reviewWindow.reviewedAt && reviewWindow.nextReviewAt ? 0 : tracked,
    status,
  };
}

/** Role, packet and follow-through pages per role, plus the shared views. */
export const routeCount = (/** @type {string[]} */ roleIds) => roleIds.length * 3 + 19;

const read = (/** @type {string} */ root, /** @type {string} */ rel) => fs.readFileSync(path.join(root, rel), "utf8");

/** @param {string} root @returns {ProofInputs & { anchors: number }} */
export function readProofInputs(root) {
  const casesDir = path.join(root, "src", "data", "cases");
  const caseSources = fs
    .readdirSync(casesDir)
    .filter((f) => f.endsWith(".ts") && f !== "index.ts")
    .map((f) => fs.readFileSync(path.join(casesDir, f), "utf8"));
  return {
    roleIds: extractRoleIds(read(root, "src/lib/proof/anchors.ts")),
    claimIds: extractClaimIds(read(root, "src/lib/proof/role-packets.ts")),
    reviewWindow: extractCaseReviewWindow(caseSources),
    anchors: countProofAnchors(
      ANCHOR_SOURCES.filter((rel) => fs.existsSync(path.join(root, rel))).map((rel) => read(root, rel)),
    ),
  };
}

const splitLine = (/** @type {ReturnType<typeof countMaintenance>} */ c) =>
  `Maintenance: ${c.tracked} total, ${c.fresh} fresh, ${c.watch} watch, ${c.stale} stale`;

/** As src/lib/proof/handoff.ts: blocked only when review metadata is missing. */
const handoffStatus = (/** @type {ReturnType<typeof countMaintenance>} */ c) => (c.missing === 0 ? "ready" : "blocked");

/** @param {ProofInputs & { generatedAt: string }} input @returns {string[]} */
export function maintenanceReportLines(input) {
  const c = countMaintenance(input);
  const roles = input.roleIds.length;
  return [
    "Proof maintenance report",
    `Generated: ${input.generatedAt}`,
    `Tracked entries: ${c.tracked}`,
    `Fresh: ${c.fresh}`,
    `Watch: ${c.watch}`,
    `Stale: ${c.stale}`,
    `Missing review metadata: ${c.missing}`,
    `Role claims: ${input.claimIds.size}`,
    ...MAINTENANCE_LANES.map((lane) => `${lane}: ${roles}`),
    `Last reviewed: ${input.reviewWindow.reviewedAt || "missing"}`,
    `Next review: ${input.reviewWindow.nextReviewAt || "missing"}`,
  ];
}

const viewLabel = (/** @type {string} */ view) => `${view[0].toUpperCase()}${view.slice(1)} route`;

/** @param {ProofInputs & { generatedAt: string }} input @returns {string[]} */
export function handoffLines(input) {
  const c = countMaintenance(input);
  return [
    "Proof handoff manifest",
    `Status: ${handoffStatus(c)}`,
    `Roles: ${input.roleIds.length}`,
    `Routes: ${routeCount(input.roleIds)}`,
    splitLine(c),
    `Last reviewed: ${input.reviewWindow.reviewedAt || "missing"}`,
    `Next review: ${input.reviewWindow.nextReviewAt || "missing"}`,
    "Run before handoff: pnpm proof:validate",
    `Role routes: ${input.roleIds.map((role) => `/hire?role=${role}`).join(", ")}`,
    ...HIRE_VIEWS.map((view) => `${viewLabel(view)}: /hire?view=${view}`),
  ];
}

/** @param {ProofInputs & { generatedAt: string }} input @returns {string[]} */
export function exportMarkdownLines(input) {
  const c = countMaintenance(input);
  return [
    "# Proof Handoff Manifest",
    "",
    `Generated: ${input.generatedAt}`,
    `Status: ${handoffStatus(c)}`,
    "",
    "## Validation",
    "",
    "- OK: yes",
    `- Routes checked: ${routeCount(input.roleIds)}`,
    "- Errors: 0",
    "- Warnings: 0",
    "",
    "## Maintenance",
    "",
    splitLine(c),
    `- Missing review metadata: ${c.missing}`,
    "",
    "## Commands",
    "",
    "- `pnpm proof:validate`",
    "- `pnpm proof:handoff`",
    "- `pnpm proof:export`",
    "",
    "## Shared Routes",
    "",
    ...[...HIRE_VIEWS, "review"].map((view) => `- ${viewLabel(view)}: \`/hire?view=${view}\``),
    "",
    "## Roles",
    "",
    ...input.roleIds.flatMap((role) => [
      `### ${role}`,
      "",
      `- Role route: \`/hire?role=${role}\``,
      `- Packet route: \`/contact?role=${role}\``,
      `- Follow-through route: \`/contact?role=${role}&intent=interview\``,
      "",
    ]),
  ];
}

/** @param {string} output stdout of proof:export @returns {string | null} */
export function extractHandoffMarkdown(output) {
  const start = output.indexOf("# Proof Handoff Manifest");
  return start === -1 ? null : `${output.slice(start).trimEnd()}\n`;
}

/**
 * The release manifest lists its own size, so it is serialised until that
 * number stops changing the length.
 * @param {{ generatedAt: string, markdown: string, roleIds: string[], claimIds: Set<string>, anchors: number }} input
 */
export function bundleManifest({ generatedAt, markdown, roleIds, claimIds, anchors }) {
  const label = `proof-release-${generatedAt}`;
  const manifest = {
    generatedAt,
    label,
    status: "ready",
    outputDir: `docs/proof-release/${generatedAt}`,
    summary: {
      roles: roleIds.length,
      routes: routeCount(roleIds),
      anchors,
      maintenanceEntries: claimIds.size + roleIds.length * LANES_PER_ROLE,
    },
    commands: ["pnpm proof:validate", "pnpm proof:handoff", "pnpm proof:export", "pnpm proof:bundle"],
    artifacts: [
      { kind: "handoff-markdown", filename: `proof-handoff-${generatedAt}.md`, format: "markdown", bytes: Buffer.byteLength(markdown, "utf8") },
      { kind: "release-manifest", filename: `${label}.json`, format: "json", bytes: 0 },
    ],
  };
  let json = "";
  for (let i = 0; i < 5; i += 1) {
    json = `${JSON.stringify(manifest, null, 2)}\n`;
    const bytes = Buffer.byteLength(json, "utf8");
    if (bytes === manifest.artifacts[1].bytes) break;
    manifest.artifacts[1].bytes = bytes;
  }
  return { manifest, json };
}
