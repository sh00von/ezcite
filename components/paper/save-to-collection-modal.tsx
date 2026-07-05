"use client";

import { useState, useEffect } from "react";
import { X, Plus, FolderSimple, Check } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import type { Work, Collection } from "@/lib/types";
import {
  getCollections,
  addPaperToCollection,
  createCollection,
  isPaperSaved,
} from "@/lib/storage";

interface SaveToCollectionModalProps {
  work: Work;
  onClose: () => void;
}

export function SaveToCollectionModal({ work, onClose }: SaveToCollectionModalProps) {
  const [collections, setCollections] = useState<Collection[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [newName, setNewName] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    setCollections(getCollections());
    setSavedIds(isPaperSaved(work.id).collectionIds);
  }, [work.id]);

  function handleSave(colId: string) {
    addPaperToCollection(colId, work);
    setSavedIds(isPaperSaved(work.id).collectionIds);
  }

  function handleCreate() {
    if (!newName.trim()) return;
    const col = createCollection(newName.trim());
    addPaperToCollection(col.id, work);
    setCollections(getCollections());
    setSavedIds(isPaperSaved(work.id).collectionIds);
    setNewName("");
    setCreating(false);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="w-full max-w-sm rounded-xl border border-border bg-card p-5 shadow-lg">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-semibold">Save to Collection</h2>
          <button type="button" onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <X className="size-4" />
          </button>
        </div>

        <div className="flex flex-col gap-1.5 max-h-56 overflow-y-auto">
          {collections.length === 0 && !creating && (
            <p className="text-xs text-muted-foreground py-2">No collections yet.</p>
          )}
          {collections.map((col) => {
            const saved = savedIds.includes(col.id);
            return (
              <button
                type="button"
                key={col.id}
                onClick={() => !saved && handleSave(col.id)}
                className={cn(
                  "flex items-center gap-2.5 rounded-md px-3 py-2 text-sm text-left transition-colors",
                  saved
                    ? "bg-primary/10 text-primary cursor-default"
                    : "hover:bg-muted text-foreground"
                )}
              >
                <FolderSimple weight={saved ? "fill" : "regular"} className="size-4 shrink-0" style={{ color: col.color }} />
                <span className="flex-1 truncate">{col.name}</span>
                {saved && <Check weight="bold" className="size-3.5" />}
              </button>
            );
          })}
        </div>

        <div className="mt-3 border-t border-border pt-3">
          {creating ? (
            <div className="flex gap-2">
              <input
                autoFocus
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleCreate()}
                placeholder="Collection name..."
                className="flex-1 rounded-md border border-input bg-background px-3 py-1.5 text-sm outline-none focus:border-primary"
              />
              <button
                type="button"
                onClick={handleCreate}
                className="rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground"
              >
                Create
              </button>
              <button
                type="button"
                onClick={() => setCreating(false)}
                className="rounded-md px-2 py-1.5 text-xs text-muted-foreground hover:text-foreground"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setCreating(true)}
              className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground"
            >
              <Plus className="size-3.5" />
              New collection
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
