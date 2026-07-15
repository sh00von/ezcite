import type { Collection, SavedPaper } from "@/lib/types";

const evidenceLabels: Array<[keyof SavedPaper["evidence"], string]> = [
  ["researchQuestion", "Research question"], ["methodology", "Methodology"], ["sample", "Sample"],
  ["dataset", "Dataset"], ["mainFindings", "Main findings"], ["limitations", "Limitations"],
  ["keyQuote", "Key quote"], ["relevance", "Relevance"], ["additionalNotes", "Additional notes"],
];

export function reviewProgress(papers: SavedPaper[]) {
  const counts = { total: papers.length, to_review: 0, included: 0, maybe: 0, excluded: 0, evidenceComplete: 0 };
  for (const paper of papers) {
    counts[paper.screeningStatus] += 1;
    const e = paper.evidence ?? {};
    if ([e.methodology, e.mainFindings, e.limitations].every((v) => typeof v === "string" && v.trim())) counts.evidenceComplete += 1;
  }
  return counts;
}

function authors(paper: SavedPaper) { return (paper.work.authorships ?? []).map((a) => a.author.display_name).join(", "); }
function evidenceValue(paper: SavedPaper, key: keyof SavedPaper["evidence"]) { const v = paper.evidence?.[key]; return v === null || v === undefined ? "" : String(v); }

export function exportReviewCsv(_collection: Collection, papers: SavedPaper[]) {
  const headers = ["Title", "Authors", "Year", "DOI", "Screening status", "Exclusion reason", "Screening note", ...evidenceLabels.map(([, label]) => label), "Tags", "Notes", "Citations"];
  const rows = papers.map((p) => [p.work.display_name || p.work.title, authors(p), p.work.publication_year || "", p.work.doi || "", p.screeningStatus, p.exclusionReason, p.screeningNote, ...evidenceLabels.map(([key]) => evidenceValue(p, key)), p.tags.join(", "), p.notes, p.work.cited_by_count ?? ""]);
  const escape = (cell: unknown) => `"${String(cell ?? "").replaceAll('"', '""')}"`;
  return [headers, ...rows].map((row) => row.map(escape).join(",")).join("\r\n");
}

export function exportReviewMarkdown(collection: Collection, papers: SavedPaper[], synthesis = "") {
  const progress = reviewProgress(papers);
  const lines = [`# ${collection.name}`, "", collection.reviewQuestion ? `**Research question:** ${collection.reviewQuestion}` : "", "", "## Review progress", "", `- Total papers: ${progress.total}`, `- Included: ${progress.included}`, `- Maybe: ${progress.maybe}`, `- Excluded: ${progress.excluded}`, `- Evidence complete: ${progress.evidenceComplete}`, "", "## Evidence extraction", ""];
  for (const paper of papers.filter((p) => p.screeningStatus === "included" || p.screeningStatus === "maybe")) {
    lines.push(`### ${paper.work.display_name || paper.work.title}`, "", `- **Screening:** ${paper.screeningStatus}`, `- **Authors:** ${authors(paper) || "Unknown"}`, `- **Year:** ${paper.work.publication_year || "Unknown"}`, `- **Source:** /paper/${paper.id}`);
    for (const [key, label] of evidenceLabels) { const v = evidenceValue(paper, key); if (v) lines.push(`- **${label}:** ${v.replaceAll("\n", " ")}`); }
    lines.push("");
  }
  if (synthesis.trim()) lines.push("## Grounded synthesis", "", synthesis.trim(), "");
  lines.push("## References", "", ...papers.map((p) => `- ${p.work.display_name || p.work.title}${p.work.doi ? ` — https://doi.org/${p.work.doi}` : ` — /paper/${p.id}`}`));
  return lines.join("\n");
}
