"use client";

import { CaretDown, Check, Folder, Plus, Trash } from "@phosphor-icons/react";
import { useState, useRef, useEffect } from "react";
import { useList } from "@/components/list/list-context";
import { cn } from "@/lib/utils";

const COLORS = [
  "#6366f1", "#f43f5e", "#f97316", "#eab308",
  "#22c55e", "#06b6d4", "#8b5cf6", "#ec4899",
];

export function FolderSelector() {
  const { collections, activeCollectionId, setActiveCollectionId, createFolder, deleteFolder, updateFolder } = useList();
  const [open, setOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [newColor, setNewColor] = useState(COLORS[0]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editColor, setEditColor] = useState("");
  const [editName, setEditName] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function click(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
        setCreating(false);
        setEditingId(null);
      }
    }
    document.addEventListener("mousedown", click);
    return () => document.removeEventListener("mousedown", click);
  }, []);

  const active = collections.find((c) => c.id === activeCollectionId) || collections[0];

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-1.5 text-sm font-medium text-foreground hover:bg-muted transition-colors whitespace-nowrap"
      >
        <span className="size-2.5 rounded-full shrink-0" style={{ background: active?.color ?? "#6366f1" }} />
        <span className="max-w-[120px] truncate">{active?.name || "Loading..."}</span>
        <CaretDown className="size-3.5 text-muted-foreground" />
      </button>

      {open && (
        <div className="absolute right-0 md:left-0 top-full mt-2 w-64 rounded-xl border border-border bg-popover p-1 shadow-overlay z-50">
          <div className="max-h-[300px] overflow-y-auto p-1 space-y-0.5">
            {collections.map((col) => (
              <div key={col.id}>
                {editingId === col.id ? (
                  <div className="p-1.5 space-y-2">
                    <input
                      autoFocus
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="w-full rounded bg-background px-2 py-1 text-sm outline-none border border-border focus:border-primary transition-colors"
                      placeholder="Folder name"
                    />
                    <div className="flex gap-1 flex-wrap">
                      {COLORS.map(c => (
                        <button
                          key={c}
                          onClick={() => setEditColor(c)}
                          className={cn("size-5 rounded-full transition-transform", editColor === c && "ring-2 ring-offset-1 ring-foreground scale-110")}
                          style={{ background: c }}
                        />
                      ))}
                    </div>
                    <div className="flex gap-1">
                      <button
                        onClick={() => {
                          if (editName.trim()) updateFolder(col.id, editName.trim(), editColor);
                          setEditingId(null);
                        }}
                        className="flex-1 rounded bg-primary py-1 text-xs font-medium text-primary-foreground hover:bg-primary/90"
                      >
                        Save
                      </button>
                      <button
                        onClick={() => setEditingId(null)}
                        className="flex-1 rounded bg-muted py-1 text-xs text-muted-foreground hover:bg-muted/80"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div
                    className="flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-muted group cursor-pointer"
                    onClick={() => { setActiveCollectionId(col.id); setOpen(false); }}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <button
                        onClick={(e) => { e.stopPropagation(); setEditColor(col.color ?? "#6366f1"); setEditName(col.name); setEditingId(col.id); }}
                        className="size-3 rounded-full shrink-0 hover:ring-2 hover:ring-offset-1 hover:ring-foreground transition-all"
                        style={{ background: col.color ?? "#6366f1" }}
                        title="Change color"
                      />
                      <span className={cn("truncate", col.id === activeCollectionId && "font-medium text-primary")}>{col.name}</span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <span className="text-[10px] text-muted-foreground/60 bg-background px-1.5 rounded-full">{col.papers.length}</span>
                      {col.id === activeCollectionId && <Check className="size-3.5 text-primary" />}
                      {col.id !== "__my_list__" && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            if (confirm(`Delete folder "${col.name}"?`)) {
                              deleteFolder(col.id);
                              if (activeCollectionId === col.id) setActiveCollectionId("__my_list__");
                            }
                          }}
                          className="opacity-0 group-hover:opacity-100 p-1 hover:text-destructive transition-opacity"
                        >
                          <Trash className="size-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="border-t border-border mt-1 pt-1 px-1">
            {creating ? (
              <div className="space-y-2 p-1">
                <div className="flex gap-1 flex-wrap">
                  {COLORS.map(c => (
                    <button
                      key={c}
                      onClick={() => setNewColor(c)}
                      className={cn("size-5 rounded-full transition-transform", newColor === c && "ring-2 ring-offset-1 ring-foreground scale-110")}
                      style={{ background: c }}
                    />
                  ))}
                </div>
                <form
                  className="flex items-center gap-1.5"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (newName.trim()) {
                      createFolder(newName.trim(), newColor);
                      setNewName("");
                      setNewColor(COLORS[0]);
                      setCreating(false);
                    }
                  }}
                >
                  <input
                    autoFocus
                    placeholder="Folder name..."
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="w-full rounded bg-background px-2 py-1 text-sm outline-none border border-border focus:border-primary transition-colors"
                  />
                  <button
                    type="submit"
                    className="rounded bg-primary p-1 text-primary-foreground hover:bg-primary/90"
                  >
                    <Check className="size-3.5" />
                  </button>
                </form>
              </div>
            ) : (
              <button
                onClick={() => setCreating(true)}
                className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <Plus className="size-4" />
                New Folder
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
