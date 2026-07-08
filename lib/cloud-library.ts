"use client";

import type { Collection, Work } from "./types";

// Fire-and-forget cloud sync — never throws, never blocks the UI.
async function post(path: string, body: unknown) {
  try {
    await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    // best-effort; localStorage is the source of truth for now
  }
}

async function patch(path: string, body: unknown) {
  try {
    await fetch(path, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {}
}

async function del(path: string, body: unknown) {
  try {
    await fetch(path, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {}
}

export const cloud = {
  createCollection(col: Pick<Collection, "id" | "name" | "description" | "color" | "createdAt" | "updatedAt">) {
    post("/api/library/collections", col);
  },

  updateCollection(id: string, fields: Partial<Pick<Collection, "name" | "description" | "color">>) {
    patch(`/api/library/collections/${id}`, fields);
  },

  deleteCollection(id: string) {
    del(`/api/library/collections/${id}`, {});
  },

  addPaper(collectionId: string, work: Work) {
    post("/api/library/papers", { collectionId, work });
  },

  removePaper(collectionId: string, paperId: string) {
    del("/api/library/papers", { collectionId, paperId });
  },

  updateNotes(collectionId: string, paperId: string, notes: string) {
    patch("/api/library/papers", { collectionId, paperId, notes });
  },

  updateTags(collectionId: string, paperId: string, tags: string[]) {
    patch("/api/library/papers", { collectionId, paperId, tags });
  },

  movePaper(paperId: string, fromId: string, toId: string, work: Work) {
    post("/api/library/papers", { collectionId: toId, work });
    del("/api/library/papers", { collectionId: fromId, paperId });
  },
};
