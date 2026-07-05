"use client";

import type { Collection, LibraryStore, SavedPaper, Work } from "./types";

const KEY = "ezcite_library";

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

export function createCollection(name: string, description = "", color = "#6366f1"): Collection {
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

export function updateCollection(id: string, patch: Partial<Pick<Collection, "name" | "description" | "color">>) {
  const store = load();
  const idx = store.collections.findIndex((c) => c.id === id);
  if (idx === -1) return;
  store.collections[idx] = { ...store.collections[idx], ...patch, updatedAt: new Date().toISOString() };
  save(store);
}

export function deleteCollection(id: string) {
  const store = load();
  store.collections = store.collections.filter((c) => c.id !== id);
  save(store);
}

export function addPaperToCollection(collectionId: string, work: Work): SavedPaper | null {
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

export function removePaperFromCollection(collectionId: string, paperId: string) {
  const store = load();
  const col = store.collections.find((c) => c.id === collectionId);
  if (!col) return;
  col.papers = col.papers.filter((p) => p.id !== paperId);
  col.updatedAt = new Date().toISOString();
  save(store);
}

export function updatePaperNotes(collectionId: string, paperId: string, notes: string) {
  const store = load();
  const col = store.collections.find((c) => c.id === collectionId);
  if (!col) return;
  const paper = col.papers.find((p) => p.id === paperId);
  if (!paper) return;
  paper.notes = notes;
  col.updatedAt = new Date().toISOString();
  save(store);
}

export function updatePaperTags(collectionId: string, paperId: string, tags: string[]) {
  const store = load();
  const col = store.collections.find((c) => c.id === collectionId);
  if (!col) return;
  const paper = col.papers.find((p) => p.id === paperId);
  if (!paper) return;
  paper.tags = tags;
  col.updatedAt = new Date().toISOString();
  save(store);
}

export function isPaperSaved(workId: string): { saved: boolean; collectionIds: string[] } {
  const shortId = workId.replace("https://openalex.org/", "");
  const store = load();
  const collectionIds = store.collections.filter((c) => c.papers.find((p) => p.id === shortId)).map((c) => c.id);
  return { saved: collectionIds.length > 0, collectionIds };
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
            ? authors.slice(0, -1).join(", ") + ", & " + authors[authors.length - 1]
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
        : authors.slice(0, -1).join(", ") + ", and " + authors[authors.length - 1];
  return `${authorStr}. "${title}." ${journal ? `*${journal}* ` : ""}(${year})${doi ? `. https://doi.org/${doi}` : ""}.`;
}
