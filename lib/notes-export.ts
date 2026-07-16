import { formatReference } from "@/lib/citation";
import type { CitationStyle, SavedPaper } from "@/lib/types";

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function papersWithNotes(papers: SavedPaper[]) {
  return papers.filter((p) => p.notes?.trim());
}

export function notesToMarkdown(papers: SavedPaper[], style: CitationStyle): string {
  const noted = papersWithNotes(papers);
  if (noted.length === 0) return "# Research Notes\n\n_No notes yet._\n";

  const sections = noted.map((p, i) => {
    const title = p.work.display_name || p.work.title || "Untitled";
    const citation = formatReference(p.work, style, i + 1);
    const tags = p.tags?.length ? `**Tags:** ${p.tags.map((t) => `\`${t}\``).join(", ")}\n\n` : "";
    return `## ${title}\n\n${tags}${p.notes.trim()}\n\n> ${citation}`;
  });

  return `# Research Notes\n\n${sections.join("\n\n---\n\n")}\n`;
}

export function notesToText(papers: SavedPaper[], style: CitationStyle): string {
  const noted = papersWithNotes(papers);
  if (noted.length === 0) return "Research Notes\n\nNo notes yet.\n";

  const strip = (s: string) => s.replace(/\*([^*]+)\*/g, "$1");
  const sections = noted.map((p, i) => {
    const title = p.work.display_name || p.work.title || "Untitled";
    const citation = strip(formatReference(p.work, style, i + 1));
    const tags = p.tags?.length ? `Tags: ${p.tags.join(", ")}\n\n` : "";
    return `${title}\n\n${tags}${p.notes.trim()}\n\n${citation}`;
  });

  return `Research Notes\n\n\n${sections.join("\n\n\n---\n\n\n")}\n`;
}

export async function notesToDocx(papers: SavedPaper[], style: CitationStyle): Promise<Blob> {
  const { Document, HeadingLevel, Packer, Paragraph, TextRun } = await import("docx");
  const noted = papersWithNotes(papers);
  const strip = (s: string) => s.replace(/\*([^*]+)\*/g, "$1");

  const children = [
    new Paragraph({ text: "Research Notes", heading: HeadingLevel.HEADING_1 }),
  ];

  noted.forEach((p, i) => {
    const title = p.work.display_name || p.work.title || "Untitled";
    const citation = strip(formatReference(p.work, style, i + 1));

    children.push(
      new Paragraph({ text: title, heading: HeadingLevel.HEADING_2, spacing: { before: 320 } }),
    );

    if (p.tags?.length) {
      children.push(new Paragraph({
        children: [
          new TextRun({ text: "Tags: ", bold: true, size: 20, color: "555555" }),
          new TextRun({ text: p.tags.join(", "), size: 20, color: "555555" }),
        ],
        spacing: { after: 80 },
      }));
    }

    children.push(
      new Paragraph({
        children: [new TextRun(p.notes.trim())],
        spacing: { after: 160, line: 360 },
      }),
      new Paragraph({
        children: [new TextRun({ text: citation, color: "666666", size: 20 })],
        spacing: { after: 240 },
        indent: { left: 720, hanging: 720 },
      }),
    );
  });

  const doc = new Document({ sections: [{ children }] });
  return Packer.toBlob(doc);
}
