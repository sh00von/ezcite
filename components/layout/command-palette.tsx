"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  MagnifyingGlass,
  Gauge,
  Books,
  Export,
  ArrowRight,
  FolderSimple,
  Graph,
  Path,
} from "@phosphor-icons/react";
import { getCollections } from "@/lib/storage";
import type { Collection } from "@/lib/types";

interface Command {
  id: string;
  label: string;
  hint?: string;
  icon: typeof Gauge;
  action: () => void;
  group: string;
}

export function CommandPalette() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [collections, setCollections] = useState<Collection[]>([]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      }
      if (e.key === "Escape") setOpen(false);
    }
    function onOpen() {
      setOpen(true);
    }
    document.addEventListener("keydown", onKey);
    window.addEventListener("open-command-palette", onOpen);
    return () => {
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("open-command-palette", onOpen);
    };
  }, []);

  useEffect(() => {
    if (open) {
      setCollections(getCollections());
      setQuery("");
      setActive(0);
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
  }, [open]);

  const commands = useMemo<Command[]>(() => {
    const nav: Command[] = [
      { id: "dash", label: "Dashboard", icon: Gauge, group: "Navigate", action: () => router.push("/") },
      { id: "list", label: "My List", icon: Books, group: "Navigate", action: () => router.push("/list") },
      { id: "export", label: "Export", icon: Export, group: "Navigate", action: () => router.push("/export") },
    ];
    const cols: Command[] = collections.map((c) => ({
      id: c.id,
      label: c.name,
      hint: `${c.papers.length} papers`,
      icon: FolderSimple,
      group: "Collections",
      action: () => router.push(`/library/${c.id}`),
    }));
    const searchCmd: Command[] = query.trim()
      ? [{
          id: "do-search",
          label: `Search for "${query.trim()}"`,
          icon: MagnifyingGlass,
          group: "Actions",
          action: () => router.push(`/search?q=${encodeURIComponent(query.trim())}`),
        }]
      : [];
    return [...searchCmd, ...nav, ...cols];
  }, [collections, query, router]);

  const filtered = useMemo(() => {
    if (!query.trim()) return commands;
    const q = query.toLowerCase();
    return commands.filter(
      (c) => c.id === "do-search" || c.label.toLowerCase().includes(q)
    );
  }, [commands, query]);

  function run(cmd: Command) {
    cmd.action();
    setOpen(false);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, filtered.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (filtered[active]) run(filtered[active]);
    }
  }

  if (!open) return null;

  // group in order of appearance
  const groups: { name: string; items: Command[] }[] = [];
  for (const c of filtered) {
    let g = groups.find((x) => x.name === c.group);
    if (!g) {
      g = { name: c.group, items: [] };
      groups.push(g);
    }
    g.items.push(c);
  }
  let idx = -1;

  return (
    <div
      className="fixed inset-0 z-[95] flex items-start justify-center px-4 pt-[15vh] bg-foreground/20 backdrop-blur-sm animate-in fade-in duration-150"
      onMouseDown={(e) => e.target === e.currentTarget && setOpen(false)}
    >
      <div className="w-full max-w-lg rounded-2xl border border-border bg-card shadow-2xl animate-in zoom-in-95 slide-in-from-top-2 duration-200 overflow-hidden">
        <div className="flex items-center gap-2.5 border-b border-border px-4">
          <MagnifyingGlass className="size-4 text-muted-foreground" />
          <input
            autoFocus
            value={query}
            onChange={(e) => { setQuery(e.target.value); setActive(0); }}
            onKeyDown={onKeyDown}
            placeholder="Search or jump to…"
            className="flex-1 bg-transparent py-3.5 text-sm text-foreground placeholder:text-muted-foreground outline-none"
          />
          <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">ESC</kbd>
        </div>

        <div className="max-h-80 overflow-y-auto p-2">
          {filtered.length === 0 && (
            <p className="px-3 py-8 text-center text-sm text-muted-foreground">No results</p>
          )}
          {groups.map((g) => (
            <div key={g.name} className="mb-1">
              <p className="px-2 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                {g.name}
              </p>
              {g.items.map((cmd) => {
                idx++;
                const isActive = idx === active;
                const Icon = cmd.icon;
                const myIdx = idx;
                return (
                  <button
                    key={cmd.id}
                    type="button"
                    onMouseEnter={() => setActive(myIdx)}
                    onClick={() => run(cmd)}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors ${
                      isActive ? "bg-muted text-foreground" : "text-muted-foreground"
                    }`}
                  >
                    <Icon className="size-4 shrink-0" />
                    <span className="flex-1 truncate text-foreground">{cmd.label}</span>
                    {cmd.hint && <span className="text-xs text-muted-foreground">{cmd.hint}</span>}
                    {isActive && <ArrowRight className="size-3.5 text-muted-foreground" />}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
