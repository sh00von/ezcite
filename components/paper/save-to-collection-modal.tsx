"use client";

import { Check, FolderSimple, Plus } from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import {
  addPaperToCollection,
  createCollection,
  getCollections,
  isPaperSaved,
} from "@/lib/storage";
import { cloud } from "@/lib/cloud-library";
import { useSession } from "@/lib/auth-client";
import type { Collection, Work } from "@/lib/types";
import { cn } from "@/lib/utils";

interface SaveToCollectionModalProps {
  work: Work;
  onClose: () => void;
}

export function SaveToCollectionModal({
  work,
  onClose,
}: SaveToCollectionModalProps) {
  const toast = useToast();
  const { data: session } = useSession();
  const loggedIn = !!session?.user;
  const [collections, setCollections] = useState<Collection[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [newName, setNewName] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    setCollections(getCollections());
    setSavedIds(isPaperSaved(work.id).collectionIds);
  }, [work.id]);

  function toggleSave(colId: string, colName: string) {
    if (savedIds.includes(colId)) return;
    addPaperToCollection(colId, work);
    if (loggedIn) cloud.addPaper(colId, work);
    setSavedIds(isPaperSaved(work.id).collectionIds);
    toast(`Saved to ${colName}`, "success");
  }

  function handleCreate() {
    if (!newName.trim()) return;
    const col = createCollection(newName.trim());
    addPaperToCollection(col.id, work);
    if (loggedIn) {
      cloud.createCollection(col);
      cloud.addPaper(col.id, work);
    }
    setCollections(getCollections());
    setSavedIds(isPaperSaved(work.id).collectionIds);
    setNewName("");
    setCreating(false);
    toast(`Saved to ${col.name}`, "success");
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title="Save to collection"
      description="Add this paper to one or more collections."
    >
      <div className="flex flex-col gap-1 max-h-60 overflow-y-auto -mx-1 px-1">
        {collections.length === 0 && !creating && (
          <p className="py-4 text-center text-sm text-muted-foreground">
            No collections yet. Create your first below.
          </p>
        )}
        {collections.map((col) => {
          const saved = savedIds.includes(col.id);
          return (
            <button
              type="button"
              key={col.id}
              onClick={() => toggleSave(col.id, col.name)}
              className={cn(
                "flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm text-left transition-colors",
                saved
                  ? "bg-primary/10 text-primary cursor-default"
                  : "hover:bg-muted text-foreground",
              )}
            >
              <FolderSimple
                weight={saved ? "fill" : "regular"}
                className="size-4 shrink-0"
                style={{ color: col.color }}
              />
              <span className="flex-1 truncate">{col.name}</span>
              <span className="text-xs text-muted-foreground">
                {col.papers.length}
              </span>
              {saved && <Check weight="bold" className="size-4" />}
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
              placeholder="Collection name…"
              className="flex-1 rounded-lg border border-input bg-background px-3 py-1.5 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20 transition"
            />
            <button
              type="button"
              onClick={handleCreate}
              className="rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
            >
              Create
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setCreating(true)}
            className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <Plus className="size-4" />
            New collection
          </button>
        )}
      </div>
    </Dialog>
  );
}
