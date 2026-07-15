import type { SavedPaper } from "@/lib/types";

export interface PrismaFlowData {
  total: number;
  screened: number;
  toReview: number;
  included: number;
  maybe: number;
  excluded: number;
  exclusionReasons: Array<{ reason: string; count: number }>;
}

export function buildPrismaFlow(papers: SavedPaper[]): PrismaFlowData {
  const data: PrismaFlowData = { total: papers.length, screened: 0, toReview: 0, included: 0, maybe: 0, excluded: 0, exclusionReasons: [] };
  const reasons = new Map<string, number>();
  for (const p of papers) {
    if (p.screeningStatus === "to_review") { data.toReview += 1; continue; }
    data.screened += 1;
    if (p.screeningStatus === "included") data.included += 1;
    else if (p.screeningStatus === "maybe") data.maybe += 1;
    else if (p.screeningStatus === "excluded") {
      data.excluded += 1;
      const reason = (p.exclusionReason || "").trim() || "No reason recorded";
      reasons.set(reason, (reasons.get(reason) ?? 0) + 1);
    }
  }
  data.exclusionReasons = [...reasons.entries()]
    .map(([reason, count]) => ({ reason, count }))
    .sort((a, b) => b.count - a.count);
  return data;
}

export function prismaFlowText(data: PrismaFlowData, collectionName: string): string {
  const lines = [
    `Screening flow — ${collectionName}`,
    "",
    `Records in collection (n = ${data.total})`,
    `Records screened (n = ${data.screened})${data.toReview ? ` — not yet screened: ${data.toReview}` : ""}`,
    `Records excluded (n = ${data.excluded})`,
    ...data.exclusionReasons.map((r) => `  - ${r.reason}: ${r.count}`),
    `Awaiting classification / maybe (n = ${data.maybe})`,
    `Studies included in review (n = ${data.included})`,
  ];
  return lines.join("\n");
}

const BOX_W = 260;
const SIDE_W = 260;
const GAP_Y = 44;
const PAD = 20;
const LINE_H = 16;

function escapeXml(s: string) {
  return s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

function wrapText(text: string, maxChars: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    if ((current + " " + word).trim().length > maxChars && current) { lines.push(current); current = word; }
    else current = (current + " " + word).trim();
  }
  if (current) lines.push(current);
  return lines;
}

/** Publication-neutral SVG (black strokes, white fill) so it drops into a manuscript. */
export function prismaFlowSvg(data: PrismaFlowData): string {
  const reasonLines = data.exclusionReasons.flatMap((r) => wrapText(`${r.reason} (n = ${r.count})`, 34));
  const sideH = Math.max(56, 40 + reasonLines.length * LINE_H);
  const boxH = 56;
  const stages = [
    { lines: ["Records in collection", `(n = ${data.total})`] },
    { lines: data.toReview ? ["Records screened", `(n = ${data.screened}; awaiting: ${data.toReview})`] : ["Records screened", `(n = ${data.screened})`] },
    { lines: ["Awaiting classification (maybe)", `(n = ${data.maybe})`] },
    { lines: ["Studies included in review", `(n = ${data.included})`] },
  ];

  const mainX = PAD;
  const sideX = PAD + BOX_W + 60;
  const width = sideX + SIDE_W + PAD;
  const ys = stages.map((_, i) => PAD + i * (boxH + GAP_Y));
  const height = ys[3] + boxH + PAD;

  const box = (x: number, y: number, w: number, h: number, lines: string[], bold = false) => {
    const text = lines
      .map((l, i) => `<text x="${x + w / 2}" y="${y + 24 + i * LINE_H}" text-anchor="middle" font-size="12"${bold && i === 0 ? ' font-weight="bold"' : ""}>${escapeXml(l)}</text>`)
      .join("");
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="white" stroke="black" stroke-width="1.5" rx="2"/>${text}`;
  };
  const sideBox = (x: number, y: number) => {
    const header = `<text x="${x + 12}" y="${y + 22}" font-size="12" font-weight="bold">${escapeXml(`Records excluded (n = ${data.excluded})`)}</text>`;
    const reasons = reasonLines
      .map((l, i) => `<text x="${x + 12}" y="${y + 42 + i * LINE_H}" font-size="11">• ${escapeXml(l)}</text>`)
      .join("");
    return `<rect x="${x}" y="${y}" width="${SIDE_W}" height="${sideH}" fill="white" stroke="black" stroke-width="1.5" rx="2"/>${header}${reasons}`;
  };
  const vArrow = (fromY: number, toY: number) =>
    `<line x1="${mainX + BOX_W / 2}" y1="${fromY}" x2="${mainX + BOX_W / 2}" y2="${toY - 8}" stroke="black" stroke-width="1.5" marker-end="url(#arrow)"/>`;
  const hArrow = (y: number) =>
    `<line x1="${mainX + BOX_W}" y1="${y}" x2="${sideX - 8}" y2="${y}" stroke="black" stroke-width="1.5" marker-end="url(#arrow)"/>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${Math.max(height, ys[1] + sideH + PAD)}" viewBox="0 0 ${width} ${Math.max(height, ys[1] + sideH + PAD)}" font-family="Arial, Helvetica, sans-serif">
<defs><marker id="arrow" markerWidth="10" markerHeight="10" refX="8" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="black"/></marker></defs>
<rect width="100%" height="100%" fill="white"/>
${box(mainX, ys[0], BOX_W, boxH, stages[0].lines, true)}
${box(mainX, ys[1], BOX_W, boxH, stages[1].lines, true)}
${box(mainX, ys[2], BOX_W, boxH, stages[2].lines, true)}
${box(mainX, ys[3], BOX_W, boxH, stages[3].lines, true)}
${sideBox(sideX, ys[1])}
${vArrow(ys[0] + boxH, ys[1])}
${vArrow(ys[1] + boxH, ys[2])}
${vArrow(ys[2] + boxH, ys[3])}
${hArrow(ys[1] + boxH / 2)}
</svg>`;
}
