import { hiringRoleIds, projectEvidenceSlugs } from "./anchors";
import { getApplicationPackets } from "./application-packets";
import { getCaseReaderGuide } from "./case-depth";
import { getFollowThroughBriefs } from "./follow-through";
import { getRolePackets } from "./role-packets";
import type {
  ApplicationPacketRoute,
  CaseReaderHref,
  FollowThroughRoute,
  HiringRoleId,
  ProjectEvidenceSlug,
  ProofLocale,
  ProofValidationIssue,
  ProofValidationReport,
} from "./types";

const locales: ProofLocale[] = ["en", "zh"];
// Derived rather than hand-listed: the literal that used to sit here still said
// connect/spectra/ai/circles after MazeRunners shipped, so every /projects/maze
// anchor silently failed validation instead of being checked.
const projectSlugs: readonly ProjectEvidenceSlug[] = projectEvidenceSlugs;

function addIssue(
  issues: ProofValidationIssue[],
  issue: ProofValidationIssue
) {
  issues.push(issue);
}

function roleRoute(role: HiringRoleId): `/hire?role=${HiringRoleId}` {
  return `/hire?role=${role}`;
}

function packetRoute(role: HiringRoleId): ApplicationPacketRoute {
  return `/contact?role=${role}`;
}

function followThroughRoute(role: HiringRoleId): FollowThroughRoute {
  return `/contact?role=${role}&intent=interview`;
}

function parseCaseAnchor(href: string) {
  const [, slug, anchorId] = href.match(/^\/projects\/([^#]+)#(.+)$/) ?? [];

  if (!slug || !anchorId || !projectSlugs.includes(slug as ProjectEvidenceSlug)) {
    return undefined;
  }

  return { slug: slug as ProjectEvidenceSlug, anchorId };
}

function isValidCaseAnchor(href: string, locale: ProofLocale): href is CaseReaderHref {
  const parsed = parseCaseAnchor(href);
  if (!parsed) return false;

  const guide = getCaseReaderGuide(parsed.slug, locale);
  return guide.sections.some((section) => section.id === parsed.anchorId);
}

function validateAnchor(
  issues: ProofValidationIssue[],
  href: string,
  locale: ProofLocale,
  area: string,
  id: string,
  roleId?: HiringRoleId
) {
  if (isValidCaseAnchor(href, locale)) return 1;

  addIssue(issues, {
    id,
    severity: "error",
    area,
    message: `Invalid proof anchor: ${href}`,
    locale,
    roleId,
    href,
  });

  return 0;
}

export function getProofValidationReport(
  generatedAt = new Date().toISOString().slice(0, 10)
): ProofValidationReport {
  const issues: ProofValidationIssue[] = [];
  const checkedRoutes = new Set<string>();
  let checkedAnchors = 0;

  const enPackets = getRolePackets("en");
  const zhPackets = getRolePackets("zh");

  for (const locale of locales) {
    const packets = getRolePackets(locale);
    const packetIds = packets.map((packet) => packet.id);

    if (packetIds.join("|") !== hiringRoleIds.join("|")) {
      addIssue(issues, {
        id: `${locale}-role-id-parity`,
        severity: "error",
        area: "role-packets",
        message: `Role packet ids do not match hiringRoleIds for ${locale}.`,
        locale,
      });
    }

    for (const packet of packets) {
      checkedRoutes.add(packet.route);

      for (const claim of packet.proofClaims) {
        checkedAnchors += validateAnchor(
          issues,
          claim.strongestAnchor,
          locale,
          "role-claim-anchor",
          `${locale}-${packet.id}-${claim.id}-anchor`,
          packet.id
        );
      }
    }

    for (const packet of getApplicationPackets(locale)) {
      checkedRoutes.add(packet.route);

      for (const proof of packet.proof) {
        checkedAnchors += validateAnchor(
          issues,
          proof.href,
          locale,
          "application-packet-anchor",
          `${locale}-${packet.id}-${proof.id}-packet-anchor`,
          packet.id
        );
      }
    }

    for (const brief of getFollowThroughBriefs(locale)) {
      checkedRoutes.add(brief.route);

      for (const evidence of brief.preCallEvidence) {
        checkedAnchors += validateAnchor(
          issues,
          evidence.href,
          locale,
          "follow-through-anchor",
          `${locale}-${brief.id}-${evidence.id}-follow-anchor`,
          brief.id
        );
      }
    }
  }

  if (zhPackets.map((packet) => packet.id).join("|") !== enPackets.map((packet) => packet.id).join("|")) {
    addIssue(issues, {
      id: "locale-role-packet-parity",
      severity: "error",
      area: "locale-parity",
      message: "English and Chinese role packet ids are not aligned.",
    });
  }

  for (const enPacket of enPackets) {
    const zhPacket = zhPackets.find((packet) => packet.id === enPacket.id);
    const enClaimIds = enPacket.proofClaims.map((claim) => claim.id);
    const zhClaimIds = zhPacket?.proofClaims.map((claim) => claim.id) ?? [];

    if (enClaimIds.join("|") !== zhClaimIds.join("|")) {
      addIssue(issues, {
        id: `${enPacket.id}-claim-locale-parity`,
        severity: "error",
        area: "locale-parity",
        message: `English and Chinese claim ids are not aligned for ${enPacket.id}.`,
        roleId: enPacket.id,
      });
    }
  }

  for (const role of hiringRoleIds) {
    checkedRoutes.add(roleRoute(role));
    checkedRoutes.add(packetRoute(role));
    checkedRoutes.add(followThroughRoute(role));
  }

  const errors = issues.filter((issue) => issue.severity === "error");
  const warnings = issues.filter((issue) => issue.severity === "warning");

  return {
    generatedAt,
    ok: errors.length === 0,
    checkedRoutes: Array.from(checkedRoutes).sort(),
    checkedAnchors,
    checkedLocales: locales,
    issues,
    errors,
    warnings,
  };
}
