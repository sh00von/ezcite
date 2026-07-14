import type { Work } from "@/lib/types";

export function formatCitation(work: Work, style: "apa" | "mla" | "chicago"): string {
  const authors = work.authorships?.map((a) => a.author.display_name) ?? [];
  const year = work.publication_year;
  const title = work.display_name || work.title;
  const journal = work.primary_location?.source?.display_name ?? "";
  const doi = work.doi ?? "";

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
  const doi = work.doi ?? "";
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
  if (work.doi) ris += `DO  - ${work.doi}\n`;
  ris += `UR  - https://openalex.org/${work.id.replace("https://openalex.org/", "")}\n`;
  ris += "ER  - ";
  return ris;
}

export function generateMarkdown(work: Work): string {
  const title = work.title || work.display_name || "Untitled";
  const authors = work.authorships?.map((a) => a.author.display_name).join(", ") || "Unknown Authors";
  const year = work.publication_year ? String(work.publication_year) : "N/A";
  const journal = work.primary_location?.source?.display_name ?? "Unknown Journal";
  const doi = work.doi ?? "";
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
    const doi = w.doi ?? "";
    const url = `https://openalex.org/${w.id.replace("https://openalex.org/", "")}`;
    return [title, authors, year, journal, citations, doi, url]
      .map((val) => `"${String(val).replace(/"/g, '""')}"`)
      .join(",");
  });
  return [headers.join(","), ...rows].join("\n");
}
