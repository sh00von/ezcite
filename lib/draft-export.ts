import {
  formatReference,
  resolveCitationTokens,
  sortForReferences,
} from "@/lib/citation";
import type { CitationStyle, DraftTheme, SavedPaper, Work } from "@/lib/types";

interface ResolvedDraft {
  sections: Array<{ id: string; name: string; text: string }>;
  references: string[];
}

/** Resolve tokens and build the reference list for the papers actually cited/assigned. */
export function resolveDraft(
  themes: DraftTheme[],
  papers: SavedPaper[],
  style: CitationStyle,
): ResolvedDraft {
  const worksById = new Map<string, Work>(papers.map((p) => [p.id, p.work]));

  // Reference list = every paper assigned to a theme or cited in text, in stable order
  const usedIds = new Set<string>();
  for (const t of themes) {
    for (const id of t.paperIds) if (worksById.has(id)) usedIds.add(id);
    for (const m of t.text.matchAll(/\[@(W\d+)\]/g)) if (worksById.has(m[1])) usedIds.add(m[1]);
  }

  const shortIdOf = new Map<Work, string>([...worksById.entries()].map(([id, w]) => [w, id]));
  const usedWorks = sortForReferences([...usedIds].map((id) => worksById.get(id)!), style);
  const shortIndexOf = new Map<string, number>();
  usedWorks.forEach((w, i) => shortIndexOf.set(shortIdOf.get(w)!, i + 1));

  return {
    sections: themes
      .filter((t) => t.name.trim() || t.text.trim())
      .map((t) => ({
        id: t.id,
        name: t.name.trim() || "Untitled theme",
        text: resolveCitationTokens(t.text, worksById, style, shortIndexOf),
      })),
    references: usedWorks.map((w, i) => formatReference(w, style, i + 1)),
  };
}

export function draftToMarkdown(themes: DraftTheme[], papers: SavedPaper[], style: CitationStyle): string {
  const { sections, references } = resolveDraft(themes, papers, style);
  const body = sections.map((s) => `## ${s.name}\n\n${s.text}`).join("\n\n");
  const refs = references.length ? `\n\n## References\n\n${references.join("\n\n")}` : "";
  return `# Related Work\n\n${body}${refs}\n`;
}

export function draftToText(themes: DraftTheme[], papers: SavedPaper[], style: CitationStyle): string {
  const { sections, references } = resolveDraft(themes, papers, style);
  const strip = (s: string) => s.replace(/\*([^*]+)\*/g, "$1");
  const body = sections.map((s) => `${s.name}\n\n${strip(s.text)}`).join("\n\n\n");
  const refs = references.length ? `\n\n\nReferences\n\n${strip(references.join("\n\n"))}` : "";
  return `Related Work\n\n\n${body}${refs}\n`;
}

/** Word export. `docx` is dynamically imported so it stays out of the main bundle. */
export async function draftToDocx(
  themes: DraftTheme[],
  papers: SavedPaper[],
  style: CitationStyle,
): Promise<Blob> {
  const { Document, HeadingLevel, Packer, Paragraph, TextRun } = await import("docx");
  const { sections, references } = resolveDraft(themes, papers, style);
  const strip = (s: string) => s.replace(/\*([^*]+)\*/g, "$1");

  const children = [
    new Paragraph({ text: "Related Work", heading: HeadingLevel.HEADING_1 }),
    ...sections.flatMap((s) => [
      new Paragraph({ text: s.name, heading: HeadingLevel.HEADING_2, spacing: { before: 240 } }),
      new Paragraph({
        children: [new TextRun(strip(s.text))],
        spacing: { after: 120, line: 360 },
      }),
    ]),
  ];

  if (references.length) {
    children.push(
      new Paragraph({ text: "References", heading: HeadingLevel.HEADING_2, spacing: { before: 240 } }),
      ...references.map(
        (r) =>
          new Paragraph({
            children: [new TextRun(strip(r))],
            spacing: { after: 120 },
            indent: { left: 720, hanging: 720 }, // hanging indent, standard for reference lists
          }),
      ),
    );
  }

  const doc = new Document({ sections: [{ children }] });
  return Packer.toBlob(doc);
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
