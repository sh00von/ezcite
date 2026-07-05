"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Books,
  FolderSimple,
  Trash,
  PencilSimple,
} from "@phosphor-icons/react";
import { getCollections, createCollection, deleteCollection, updateCollection } from "@/lib/storage";
import type { Collection } from "@/lib/types";

const PALETTE = [
  "#6366f1", "#0ea5e9", "#10b981", "#f59e0b",
  "#ef4444", "#8b5cf6", "#ec4899", "#14b8a6",
];

export default function LibraryPage() {
  const [collections, setCollections] = useState<Collection[]>([]);
  const [mounted, setMounted] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newColor, setNewColor] = useState(PALETTE[0]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");

  useEffect(() => {
    setMounted(true);
    setCollections(getCollections());
  }, []);

  function refresh() {
    setCollections(getCollections());
  }

  function handleCreate() {
    if (!newName.trim()) return;
    createCollection(newName.trim(), newDesc.trim(), newColor);
    setNewName("");
    setNewDesc("");
    setNewColor(PALETTE[0]);
    setCreating(false);
    refresh();
  }

  function handleDelete(id: string) {
    if (!confirm("Delete this collection? This cannot be undone.")) return;
    deleteCollection(id);
    refresh();
  }

  function handleRename(id: string) {
    if (!editName.trim()) return;
    updateCollection(id, { name: editName.trim() });
    setEditingId(null);
    refresh();
  }

  if (!mounted) return null;

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Library</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {collections.length} collection{collections.length !== 1 ? "s" : ""}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreating(true)}
          className="flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
        >
          <Plus className="size-4" />
          New Collection
        </button>
      </div>

      {creating && (
        <div className="mb-6 rounded-xl border border-border bg-card p-5 max-w-md">
          <h2 className="text-sm font-semibold mb-3">New Collection</h2>
          <div className="flex flex-col gap-3">
            <input
              autoFocus
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleCreate()}
              placeholder="Collection name"
              className="rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
            <input
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Description (optional)"
              className="rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
            <div>
              <p className="text-xs text-muted-foreground mb-2">Color</p>
              <div className="flex gap-2 flex-wrap">
                {PALETTE.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setNewColor(c)}
                    className="size-6 rounded-full border-2 transition-transform hover:scale-110"
                    style={{
                      backgroundColor: c,
                      borderColor: newColor === c ? "currentColor" : "transparent",
                    }}
                  />
                ))}
              </div>
            </div>
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={handleCreate}
                className="rounded-lg bg-primary px-4 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
              >
                Create
              </button>
              <button
                type="button"
                onClick={() => setCreating(false)}
                className="rounded-lg px-4 py-1.5 text-sm text-muted-foreground hover:text-foreground"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {collections.length === 0 && !creating ? (
        <div className="rounded-xl border border-dashed border-border bg-muted/30 p-12 text-center max-w-md">
          <Books className="size-8 text-muted-foreground mx-auto mb-3" />
          <p className="text-sm font-medium text-foreground">No collections yet</p>
          <p className="text-xs text-muted-foreground mt-1">
            Create a collection to start organizing your papers.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 max-w-4xl">
          {collections.map((col) => (
            <div
              key={col.id}
              className="flex flex-col rounded-xl border border-border bg-card overflow-hidden hover:shadow-sm transition-shadow"
            >
              <div className="h-1.5" style={{ backgroundColor: col.color }} />
              <div className="flex flex-col gap-2 p-4 flex-1">
                <div className="flex items-start justify-between gap-2">
                  {editingId === col.id ? (
                    <input
                      autoFocus
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleRename(col.id);
                        if (e.key === "Escape") setEditingId(null);
                      }}
                      onBlur={() => handleRename(col.id)}
                      className="flex-1 rounded border border-primary px-2 py-0.5 text-sm outline-none"
                    />
                  ) : (
                    <Link
                      href={`/library/${col.id}`}
                      className="flex-1 text-sm font-semibold text-foreground hover:text-primary transition-colors truncate"
                    >
                      {col.name}
                    </Link>
                  )}
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => { setEditingId(col.id); setEditName(col.name); }}
                      className="rounded p-1 text-muted-foreground hover:text-foreground"
                      title="Rename"
                    >
                      <PencilSimple className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(col.id)}
                      className="rounded p-1 text-muted-foreground hover:text-destructive"
                      title="Delete"
                    >
                      <Trash className="size-3.5" />
                    </button>
                  </div>
                </div>

                {col.description && (
                  <p className="text-xs text-muted-foreground line-clamp-2">{col.description}</p>
                )}

                <div className="flex items-center gap-1.5 mt-auto pt-2">
                  <FolderSimple className="size-3.5 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">
                    {col.papers.length} paper{col.papers.length !== 1 ? "s" : ""}
                  </span>
                </div>

                <Link
                  href={`/library/${col.id}`}
                  className="mt-2 w-full rounded-md border border-border py-1.5 text-center text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                >
                  Open Collection
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
