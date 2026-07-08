"use client";

import { CaretDown, Check, Folder, Plus, Trash } from "@phosphor-icons/react";
import { useState, useRef, useEffect } from "react";
import { useList } from "@/components/list/list-context";
import { cn } from "@/lib/utils";

export function FolderSelector() {
  const { collections, activeCollectionId, setActiveCollectionId, createFolder, deleteFolder } = useList();
  const [open, setOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function click(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
        setCreating(false);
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
        className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-1.5 text-sm font-medium text-foreground hover:bg-muted transition-colors shadow-sm"
      >
        <Folder className="size-4 text-primary" weight="fill" />
        <span className="max-w-[120px] truncate">{active?.name || "Loading..."}</span>
        <CaretDown className="size-3.5 text-muted-foreground" />
      </button>

      {open && (
        <div className="absolute right-0 md:left-0 top-full mt-2 w-64 rounded-xl border border-border bg-popover p-1 shadow-lg z-50">
          <div className="max-h-[300px] overflow-y-auto p-1 space-y-0.5">
            {collections.map((col) => (
              <div
                key={col.id}
                className="flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-muted group cursor-pointer"
                onClick={() => {
                  setActiveCollectionId(col.id);
                  setOpen(false);
                }}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Folder
                    className={cn("size-4 shrink-0", col.id === activeCollectionId ? "text-primary" : "text-muted-foreground")}
                    weight={col.id === activeCollectionId ? "fill" : "regular"}
                  />
                  <span className="truncate">{col.name}</span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <span className="text-[10px] text-muted-foreground/60 bg-background px-1.5 rounded-full">{col.papers.length}</span>

                  {col.id !== "__my_list__" && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (confirm(`Delete folder "${col.name}"?`)) {
                          deleteFolder(col.id);
                          if (activeCollectionId === col.id) {
                            setActiveCollectionId("__my_list__");
                          }
                        }
                      }}
                      className="opacity-0 group-hover:opacity-100 p-1 hover:text-destructive transition-opacity"
                    >
                      <Trash className="size-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="border-t border-border mt-1 pt-1 px-1">
            {creating ? (
              <form
                className="flex items-center gap-1.5 p-1"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (newName.trim()) {
                    createFolder(newName.trim());
                    setNewName("");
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
