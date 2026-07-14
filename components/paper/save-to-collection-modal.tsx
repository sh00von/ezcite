"use client";

import { Check, FolderSimple, Plus, SpinnerGap } from "@phosphor-icons/react";
import { useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import { useList } from "@/components/list/list-context";
import type { Work } from "@/lib/types";
import { cn } from "@/lib/utils";

interface SaveToCollectionModalProps {
  work: Work;
  onClose: () => void;
}

export function SaveToCollectionModal({ work, onClose }: SaveToCollectionModalProps) {
  const toast = useToast();
  const { collections, addToCollection, createFolder } = useList();
  const [newName, setNewName] = useState("");
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState<string | null>(null);

  const shortId = work.id.replace("https://openalex.org/", "");

  function isSavedIn(colId: string) {
    return collections.find((c) => c.id === colId)?.papers.some((p) => p.id === shortId) ?? false;
  }

  async function toggleSave(colId: string, colName: string) {
    if (isSavedIn(colId)) return;
    setSaving(colId);
    try {
      await addToCollection(colId, work);
      toast(`Saved to ${colName}`, "success");
    } catch {
      toast("Failed to save paper.", "error");
    } finally {
      setSaving(null);
    }
  }

  async function handleCreate() {
    if (!newName.trim()) return;
    setSaving("new");
    try {
      const col = await createFolder(newName.trim());
      await addToCollection(col.id, work);
      toast(`Saved to ${newName.trim()}`, "success");
      setNewName("");
      setCreating(false);
    } catch {
      toast("Failed to create collection.", "error");
    } finally {
      setSaving(null);
    }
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
          const saved = isSavedIn(col.id);
          const busy = saving === col.id;
          return (
            <button
              type="button"
              key={col.id}
              onClick={() => toggleSave(col.id, col.name)}
              disabled={saved || !!saving}
              className={cn(
                "flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm text-left transition-colors",
                saved
                  ? "bg-primary/10 text-primary cursor-default"
                  : "hover:bg-muted text-foreground disabled:opacity-50",
              )}
            >
              <FolderSimple
                weight={saved ? "fill" : "regular"}
                className="size-4 shrink-0"
                style={{ color: col.color }}
              />
              <span className="flex-1 truncate">{col.name}</span>
              <span className="text-xs text-muted-foreground">{col.papers.length}</span>
              {busy ? (
                <SpinnerGap className="size-4 animate-spin" />
              ) : saved ? (
                <Check weight="bold" className="size-4" />
              ) : null}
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
              disabled={!!saving}
              className="rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50"
            >
              {saving === "new" ? <SpinnerGap className="size-4 animate-spin" /> : "Create"}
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
