import type { CitationStyle, Work } from "@/lib/types";
import { bareDoi } from "@/lib/utils";

export function formatHarvard(work: Work): string {
  const authors = work.authorships?.map((a) => a.author.display_name) ?? [];
  const year = work.publication_year;
  const title = work.display_name || work.title;
  const journal = work.primary_location?.source?.display_name ?? "";
  const doi = bareDoi(work.doi);
  const authorStr =
    authors.length === 0
      ? "Unknown"
      : authors.length === 1
        ? authors[0]
        : authors.length <= 3
          ? `${authors.slice(0, -1).join(", ")} and ${authors[authors.length - 1]}`
          : `${authors[0]} et al.`;
  return `${authorStr} (${year}) '${title}'${journal ? `, *${journal}*` : ""}${doi ? `, doi:${doi}` : ""}.`;
}

export function formatIeee(work: Work, index: number): string {
  const authors = work.authorships?.map((a) => {
    const parts = a.author.display_name.split(" ");
    const last = parts.pop() ?? "";
    const initials = parts.map((p) => `${p[0]}.`).join(" ");
    return initials ? `${initials} ${last}` : last;
  }) ?? [];
  const authorStr =
    authors.length === 0 ? "Unknown" : authors.length <= 3 ? authors.join(", ") : `${authors[0]} et al.`;
  const title = work.display_name || work.title;
  const journal = work.primary_location?.source?.display_name ?? "";
  const year = work.publication_year;
  const doi = bareDoi(work.doi);
  return `[${index}] ${authorStr}, "${title},"${journal ? ` *${journal}*,` : ""} ${year}${doi ? `, doi: ${doi}` : ""}.`;
}

/** Full reference in any supported style. `index` is only used by IEEE numbering. */
export function formatReference(work: Work, style: CitationStyle, index: number): string {
  if (style === "bibtex") return generateBibTeX(work);
  if (style === "harvard") return formatHarvard(work);
  if (style === "ieee") return formatIeee(work, index);
  return formatCitation(work, style);
}

/** In-text citation, e.g. "(Vaswani et al., 2017)", "[3]", "\cite{vaswani2017}". */
export function inTextCitation(work: Work, style: CitationStyle, index: number): string {
  const authors = work.authorships?.map((a) => a.author.display_name) ?? [];
  const year = work.publication_year ?? "n.d.";
  const first = authors[0]?.split(" ").pop() ?? "Unknown";
  const et = authors.length > 1 ? " et al." : "";
  if (style === "ieee") return `[${index}]`;
  if (style === "bibtex") return `\\cite{${(first + year).toLowerCase()}}`;
  if (style === "mla") return `(${first}${et})`;
  return `(${first}${et}, ${year})`;
}

/** Sort works for a reference list: alphabetical by first author, except IEEE (citation order). */
export function sortForReferences(works: Work[], style: CitationStyle): Work[] {
  if (style === "ieee") return works;
  return [...works].sort((a, b) => {
    const aName = a.authorships?.[0]?.author.display_name ?? "";
    const bName = b.authorships?.[0]?.author.display_name ?? "";
    return aName.localeCompare(bName);
  });
}

/**
 * Replace [@Wxxx] citation tokens in draft text with in-text citations.
 * `indexOf` maps a paper short-id to its 1-based reference-list position (for IEEE).
 */
export function resolveCitationTokens(
  text: string,
  worksById: Map<string, Work>,
  style: CitationStyle,
  indexOf: Map<string, number>,
): string {
  return text.replace(/\[@(W\d+)\]/g, (_, id: string) => {
    const work = worksById.get(id);
    if (!work) return "[?]";
    return inTextCitation(work, style, indexOf.get(id) ?? 0);
  });
}

export function formatCitation(work: Work, style: "apa" | "mla" | "chicago"): string {
  const authors = work.authorships?.map((a) => a.author.display_name) ?? [];
  const year = work.publication_year;
  const title = work.display_name || work.title;
  const journal = work.primary_location?.source?.display_name ?? "";
  const doi = bareDoi(work.doi);

  if (style === "apa") {
    const authorStr =
      authors.length === 0
        ? "Unknown"
        : authors.length === 1
          ? authors[0]
          : authors.length <= 6
            ? `${authors.slice(0, -1).join(", ")}, & ${authors[authors.length - 1]}`
            : `${authors.slice(0, 6).join(", ")}, et al.`;
    return `${authorStr} (${year}). ${title}. ${journal ? `*${journal}*. ` : ""}${doi ? `https://doi.org/${doi}` : ""}`.trim();
  }

  if (style === "mla") {
    const authorStr =
      authors.length === 0 ? "Unknown" : authors.length === 1 ? authors[0] : `${authors[0]}, et al.`;
    return `${authorStr}. "${title}." ${journal ? `*${journal}*, ` : ""}${year}${doi ? `, https://doi.org/${doi}` : ""}.`;
  }

  // chicago
  const authorStr =
    authors.length === 0
      ? "Unknown"
      : authors.length === 1
        ? authors[0]
        : `${authors.slice(0, -1).join(", ")}, and ${authors[authors.length - 1]}`;
  return `${authorStr}. "${title}." ${journal ? `*${journal}* ` : ""}(${year})${doi ? `. https://doi.org/${doi}` : ""}.`;
}

export function generateBibTeX(work: Work): string {
  const authorPart =
    work.authorships?.[0]?.author?.display_name
      ? work.authorships[0].author.display_name.split(" ").pop()?.replace(/[^a-zA-Z0-9]/g, "")
      : "unknown";
  const yearPart = work.publication_year ? String(work.publication_year) : "0000";
  const titlePart =
    (work.title || work.display_name || "paper")
      .split(/\s+/)
      .filter(Boolean)[0]
      ?.toLowerCase()
      .replace(/[^a-z0-9]/g, "") || "key";
  const key = `${authorPart?.toLowerCase()}${yearPart}${titlePart}`;

  const authors = work.authorships?.map((a) => a.author.display_name).join(" and ") || "Unknown Authors";
  const title = work.title || work.display_name || "Untitled";
  const journal = work.primary_location?.source?.display_name ?? "";
  const doi = bareDoi(work.doi);
  const url = `https://openalex.org/${work.id.replace("https://openalex.org/", "")}`;

  let bib = `@article{${key},\n`;
  bib += `  author = {${authors}},\n`;
  bib += `  title = {${title}},\n`;
  if (journal) bib += `  journal = {${journal}},\n`;
  if (work.publication_year) bib += `  year = {${work.publication_year}},\n`;
  if (doi) bib += `  doi = {${doi}},\n`;
  bib += `  url = {${url}}\n`;
  bib += `}`;
  return bib;
}

export function generateRIS(work: Work): string {
  let ris = "TY  - JOUR\n";
  const title = work.title || work.display_name || "Untitled";
  ris += `TI  - ${title}\n`;
  for (const auth of work.authorships ?? []) {
    if (auth.author?.display_name) ris += `AU  - ${auth.author.display_name}\n`;
  }
  if (work.primary_location?.source?.display_name) {
    ris += `JO  - ${work.primary_location.source.display_name}\n`;
  }
  if (work.publication_year) ris += `PY  - ${work.publication_year}\n`;
  if (work.doi) ris += `DO  - ${bareDoi(work.doi)}\n`;
  ris += `UR  - https://openalex.org/${work.id.replace("https://openalex.org/", "")}\n`;
  ris += "ER  - ";
  return ris;
}

export function generateMarkdown(work: Work): string {
  const title = work.title || work.display_name || "Untitled";
  const authors = work.authorships?.map((a) => a.author.display_name).join(", ") || "Unknown Authors";
  const year = work.publication_year ? String(work.publication_year) : "N/A";
  const journal = work.primary_location?.source?.display_name ?? "Unknown Journal";
  const doi = bareDoi(work.doi);
  const url = doi
    ? `https://doi.org/${doi}`
    : `https://openalex.org/${work.id.replace("https://openalex.org/", "")}`;

  let md = `### [${title}](${url})\n`;
  md += `- **Authors**: ${authors}\n`;
  md += `- **Year**: ${year} | **Journal**: ${journal}\n`;
  if (doi) md += `- **DOI**: ${doi}\n`;
  return md;
}

export function generateCSV(works: Work[]): string {
  const headers = ["Title", "Authors", "Year", "Journal", "Citations", "DOI", "URL"];
  const rows = works.map((w) => {
    const title = w.title || w.display_name || "Untitled";
    const authors = w.authorships?.map((a) => a.author.display_name).join(", ") || "";
    const year = w.publication_year ?? "";
    const journal = w.primary_location?.source?.display_name ?? "";
    const citations = w.cited_by_count ?? 0;
    const doi = bareDoi(w.doi);
    const url = `https://openalex.org/${w.id.replace("https://openalex.org/", "")}`;
    return [title, authors, year, journal, citations, doi, url]
      .map((val) => `"${String(val).replace(/"/g, '""')}"`)
      .join(",");
  });
  return [headers.join(","), ...rows].join("\n");
}
