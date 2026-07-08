"use client";

import type { Collection, LibraryStore, SavedPaper, Work } from "./types";

const KEY = "ezycite_library";

function load(): LibraryStore {
  if (typeof window === "undefined") return { collections: [] };
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { collections: [] };
    return JSON.parse(raw) as LibraryStore;
  } catch {
    return { collections: [] };
  }
}

function save(store: LibraryStore) {
  localStorage.setItem(KEY, JSON.stringify(store));
}

export function getCollections(): Collection[] {
  return load().collections;
}

export function getCollection(id: string): Collection | undefined {
  return load().collections.find((c) => c.id === id);
}

export function createCollection(
  name: string,
  description = "",
  color = "#6366f1",
): Collection {
  const store = load();
  const col: Collection = {
    id: crypto.randomUUID(),
    name,
    description,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    papers: [],
    color,
  };
  store.collections.push(col);
  save(store);
  return col;
}

export function updateCollection(
  id: string,
  patch: Partial<Pick<Collection, "name" | "description" | "color">>,
) {
  const store = load();
  const idx = store.collections.findIndex((c) => c.id === id);
  if (idx === -1) return;
  store.collections[idx] = {
    ...store.collections[idx],
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  save(store);
}

export function deleteCollection(id: string) {
  const store = load();
  store.collections = store.collections.filter((c) => c.id !== id);
  save(store);
}

export function addPaperToCollection(
  collectionId: string,
  work: Work,
): SavedPaper | null {
  const store = load();
  const col = store.collections.find((c) => c.id === collectionId);
  if (!col) return null;
  const shortId = work.id.replace("https://openalex.org/", "");
  if (col.papers.find((p) => p.id === shortId)) return null;
  const sp: SavedPaper = {
    id: shortId,
    work,
    savedAt: new Date().toISOString(),
    notes: "",
    tags: [],
  };
  col.papers.push(sp);
  col.updatedAt = new Date().toISOString();
  save(store);
  return sp;
}

export function removePaperFromCollection(
  collectionId: string,
  paperId: string,
) {
  const store = load();
  const col = store.collections.find((c) => c.id === collectionId);
  if (!col) return;
  col.papers = col.papers.filter((p) => p.id !== paperId);
  col.updatedAt = new Date().toISOString();
  save(store);
}

export function updatePaperNotes(
  collectionId: string,
  paperId: string,
  notes: string,
) {
  const store = load();
  const col = store.collections.find((c) => c.id === collectionId);
  if (!col) return;
  const paper = col.papers.find((p) => p.id === paperId);
  if (!paper) return;
  paper.notes = notes;
  col.updatedAt = new Date().toISOString();
  save(store);
}

export function updatePaperTags(
  collectionId: string,
  paperId: string,
  tags: string[],
) {
  const store = load();
  const col = store.collections.find((c) => c.id === collectionId);
  if (!col) return;
  const paper = col.papers.find((p) => p.id === paperId);
  if (!paper) return;
  paper.tags = tags;
  col.updatedAt = new Date().toISOString();
  save(store);
}

export function isPaperSaved(workId: string): {
  saved: boolean;
  collectionIds: string[];
} {
  const shortId = workId.replace("https://openalex.org/", "");
  const store = load();
  const collectionIds = store.collections
    .filter((c) => c.papers.find((p) => p.id === shortId))
    .map((c) => c.id);
  return { saved: collectionIds.length > 0, collectionIds };
}

/* ─────────────────────────────────────────────
   Single working list — the app has ONE list.
   ───────────────────────────────────────────── */

const LIST_ID = "__my_list__";

function ensureList(store: LibraryStore): Collection {
  let col = store.collections.find((c) => c.id === LIST_ID);
  if (!col) {
    col = {
      id: LIST_ID,
      name: "My List",
      description: "",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      papers: [],
      color: "#6366f1",
    };
    store.collections.push(col);
  }
  return col;
}

function shortId(workId: string) {
  return workId.replace("https://openalex.org/", "");
}

export function getListPapers(): SavedPaper[] {
  const store = load();
  return store.collections.find((c) => c.id === LIST_ID)?.papers ?? [];
}

export function listCount(): number {
  return getListPapers().length;
}

export function isInList(workId: string): boolean {
  const id = shortId(workId);
  return getListPapers().some((p) => p.id === id);
}

/** Add a paper to the list. Returns true if added, false if already present. */
export function addToList(work: Work): boolean {
  const store = load();
  const col = ensureList(store);
  const id = shortId(work.id);
  if (col.papers.find((p) => p.id === id)) return false;
  col.papers.push({
    id,
    work,
    savedAt: new Date().toISOString(),
    notes: "",
    tags: [],
  });
  col.updatedAt = new Date().toISOString();
  save(store);
  return true;
}

/** Toggle a paper in/out of the list. Returns the new state (true = now in list). */
export function toggleInList(work: Work): boolean {
  if (isInList(work.id)) {
    removeFromList(shortId(work.id));
    return false;
  }
  addToList(work);
  return true;
}

export function removeFromList(paperId: string) {
  const store = load();
  const col = store.collections.find((c) => c.id === LIST_ID);
  if (!col) return;
  col.papers = col.papers.filter((p) => p.id !== paperId);
  col.updatedAt = new Date().toISOString();
  save(store);
}

export function updateListPaperNotes(paperId: string, notes: string) {
  const store = load();
  const col = store.collections.find((c) => c.id === LIST_ID);
  const paper = col?.papers.find((p) => p.id === paperId);
  if (!paper) return;
  paper.notes = notes;
  col!.updatedAt = new Date().toISOString();
  save(store);
}

export function updateListPaperTags(paperId: string, tags: string[]) {
  const store = load();
  const col = store.collections.find((c) => c.id === LIST_ID);
  const paper = col?.papers.find((p) => p.id === paperId);
  if (!paper) return;
  paper.tags = tags;
  col!.updatedAt = new Date().toISOString();
  save(store);
}

export function clearList() {
  const store = load();
  const col = store.collections.find((c) => c.id === LIST_ID);
  if (!col) return;
  col.papers = [];
  col.updatedAt = new Date().toISOString();
  save(store);
}

export function exportLibrary(): string {
  const store = load();
  store.exportedAt = new Date().toISOString();
  return JSON.stringify(store, null, 2);
}

export function importLibrary(json: string): boolean {
  try {
    const data = JSON.parse(json) as LibraryStore;
    if (!Array.isArray(data.collections)) return false;
    save(data);
    return true;
  } catch {
    return false;
  }
}

export function formatCitation(
  work: Work,
  style: "apa" | "mla" | "chicago",
): string {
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
            ? authors.slice(0, -1).join(", ") +
              ", & " +
              authors[authors.length - 1]
            : authors.slice(0, 6).join(", ") + ", et al.";
    return `${authorStr} (${year}). ${title}. ${journal ? `*${journal}*. ` : ""}${doi ? `https://doi.org/${doi}` : ""}`.trim();
  }

  if (style === "mla") {
    const authorStr =
      authors.length === 0
        ? "Unknown"
        : authors.length === 1
          ? authors[0]
          : `${authors[0]}, et al.`;
    return `${authorStr}. "${title}." ${journal ? `*${journal}*, ` : ""}${year}${doi ? `, https://doi.org/${doi}` : ""}.`;
  }

  // chicago
  const authorStr =
    authors.length === 0
      ? "Unknown"
      : authors.length === 1
        ? authors[0]
        : authors.slice(0, -1).join(", ") +
          ", and " +
          authors[authors.length - 1];
  return `${authorStr}. "${title}." ${journal ? `*${journal}* ` : ""}(${year})${doi ? `. https://doi.org/${doi}` : ""}.`;
}

export function generateBibTeX(work: Work): string {
  const authorPart = work.authorships?.[0]?.author?.display_name
    ? work.authorships[0].author.display_name
        .split(" ")
        .pop()
        ?.replace(/[^a-zA-Z0-9]/g, "")
    : "unknown";
  const yearPart = work.publication_year
    ? String(work.publication_year)
    : "0000";
  const titlePart =
    (work.title || work.display_name || "paper")
      .split(/\s+/)
      .filter(Boolean)[0]
      ?.toLowerCase()
      .replace(/[^a-z0-9]/g, "") || "key";
  const key = `${authorPart?.toLowerCase()}${yearPart}${titlePart}`;

  const authors =
    work.authorships?.map((a) => a.author.display_name).join(" and ") ||
    "Unknown Authors";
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
  if (work.authorships) {
    for (const auth of work.authorships) {
      if (auth.author?.display_name) {
        ris += `AU  - ${auth.author.display_name}\n`;
      }
    }
  }
  if (work.primary_location?.source?.display_name) {
    ris += `JO  - ${work.primary_location.source.display_name}\n`;
  }
  if (work.publication_year) {
    ris += `PY  - ${work.publication_year}\n`;
  }
  if (work.doi) {
    ris += `DO  - ${work.doi}\n`;
  }
  ris += `UR  - https://openalex.org/${work.id.replace("https://openalex.org/", "")}\n`;
  ris += "ER  - ";
  return ris;
}

export function generateMarkdown(work: Work): string {
  const title = work.title || work.display_name || "Untitled";
  const authors =
    work.authorships?.map((a) => a.author.display_name).join(", ") ||
    "Unknown Authors";
  const year = work.publication_year ? String(work.publication_year) : "N/A";
  const journal =
    work.primary_location?.source?.display_name ?? "Unknown Journal";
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
  const headers = [
    "Title",
    "Authors",
    "Year",
    "Journal",
    "Citations",
    "DOI",
    "URL",
  ];
  const rows = works.map((w) => {
    const title = w.title || w.display_name || "Untitled";
    const authors =
      w.authorships?.map((a) => a.author.display_name).join(", ") || "";
    const year = w.publication_year ?? "";
    const journal = w.primary_location?.source?.display_name ?? "";
    const citations = w.cited_by_count ?? 0;
    const doi = w.doi ?? "";
    const url = `https://openalex.org/${w.id.replace("https://openalex.org/", "")}`;
    return [title, authors, year, journal, citations, doi, url]
      .map((val) => {
        const clean = String(val).replace(/"/g, '""');
        return `"${clean}"`;
      })
      .join(",");
  });
  return [headers.join(","), ...rows].join("\n");
}
