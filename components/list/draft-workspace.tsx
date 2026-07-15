"use client";

import {
  Check,
  CircleNotch,
  Copy,
  DownloadSimple,
  PenNib,
  Plus,
  Quotes,
  Trash,
  X,
} from "@phosphor-icons/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useToast } from "@/components/ui/toast";
import { resolveDraft, draftToDocx, draftToMarkdown, draftToText, downloadBlob } from "@/lib/draft-export";
import type { CitationStyle, DraftTheme, SavedPaper } from "@/lib/types";
import { cn } from "@/lib/utils";

const STYLES: Array<{ key: CitationStyle; label: string }> = [
  { key: "apa", label: "APA 7" },
  { key: "mla", label: "MLA" },
  { key: "chicago", label: "Chicago" },
  { key: "harvard", label: "Harvard" },
  { key: "ieee", label: "IEEE" },
];

export function DraftWorkspace({
  papers,
  collectionId,
}: {
  papers: SavedPaper[];
  collectionId: string;
}) {
  const toast = useToast();
  const [themes, setThemes] = useState<DraftTheme[]>([]);
  const [style, setStyle] = useState<CitationStyle>("apa");
  const [loaded, setLoaded] = useState(false);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">("idle");
  const [exportOpen, setExportOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const textareaRefs = useRef<Map<string, HTMLTextAreaElement>>(new Map());
  const skipNextSave = useRef(true);

  // Load draft for this collection
  useEffect(() => {
    let cancelled = false;
    setLoaded(false);
    skipNextSave.current = true;
    fetch(`/api/library/draft?collectionId=${encodeURIComponent(collectionId)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (cancelled || !d) return;
        setThemes(Array.isArray(d.themes) ? d.themes : []);
        setStyle(d.citationStyle ?? "apa");
        setLoaded(true);
      })
      .catch(() => !cancelled && setLoaded(true));
    return () => {
      cancelled = true;
    };
  }, [collectionId]);

  // Debounced autosave
  useEffect(() => {
    if (!loaded) return;
    if (skipNextSave.current) {
      skipNextSave.current = false;
      return;
    }
    setSaveState("saving");
    const timer = setTimeout(async () => {
      try {
        const res = await fetch("/api/library/draft", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ collectionId, themes, citationStyle: style }),
        });
        setSaveState(res.ok ? "saved" : "idle");
        if (!res.ok) toast("Could not save draft", "error");
      } catch {
        setSaveState("idle");
        toast("Could not save draft", "error");
      }
    }, 1500);
    return () => clearTimeout(timer);
  }, [themes, style, loaded, collectionId, toast]);

  const papersById = useMemo(() => new Map(papers.map((p) => [p.id, p])), [papers]);
  const assignedIds = useMemo(() => new Set(themes.flatMap((t) => t.paperIds)), [themes]);
  const unassignedCount = papers.filter((p) => !assignedIds.has(p.id)).length;

  const preview = useMemo(() => resolveDraft(themes, papers, style), [themes, papers, style]);

  function updateTheme(id: string, patch: Partial<DraftTheme>) {
    setThemes((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  }

  function addTheme() {
    setThemes((prev) => [
      ...prev,
      { id: crypto.randomUUID(), name: "", paperIds: [], text: "" },
    ]);
  }

  function insertCitation(themeId: string, paperId: string) {
    const el = textareaRefs.current.get(themeId);
    const token = `[@${paperId}]`;
    setThemes((prev) =>
      prev.map((t) => {
        if (t.id !== themeId) return t;
        if (!el) return { ...t, text: `${t.text}${t.text.endsWith(" ") || !t.text ? "" : " "}${token}` };
        const pos = el.selectionStart ?? t.text.length;
        return { ...t, text: t.text.slice(0, pos) + token + t.text.slice(pos) };
      }),
    );
    el?.focus();
  }

  async function copyDraft() {
    await navigator.clipboard.writeText(draftToText(themes, papers, style));
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  async function exportDraft(format: "md" | "txt" | "docx") {
    setExportOpen(false);
    if (format === "md") {
      downloadBlob(new Blob([draftToMarkdown(themes, papers, style)], { type: "text/markdown" }), "related-work.md");
    } else if (format === "txt") {
      downloadBlob(new Blob([draftToText(themes, papers, style)], { type: "text/plain" }), "related-work.txt");
    } else {
      const blob = await draftToDocx(themes, papers, style);
      downloadBlob(blob, "related-work.docx");
    }
    toast("Draft exported", "success");
  }

  if (!loaded) {
    return (
      <div className="space-y-3 py-2">
        {[1, 2].map((i) => (
          <div key={i} className="h-24 rounded-lg bg-muted animate-pulse" />
        ))}
      </div>
    );
  }

  /* ── Empty state ── */
  if (themes.length === 0) {
    return (
      <div className="py-8 text-center">
        <PenNib className="size-7 text-muted-foreground/40 mx-auto mb-3" />
        <h3 className="text-[15px] font-bold text-foreground mb-1">Turn your notes into a draft</h3>
        <p className="text-sm text-muted-foreground max-w-md mx-auto mb-4 leading-relaxed">
          Group your papers into themes — like &ldquo;Deep learning methods&rdquo; or &ldquo;Open gaps&rdquo; — then
          write one paragraph per theme using your notes. Export a related-work draft with formatted references.
        </p>
        <button
          type="button"
          onClick={addTheme}
          className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition"
        >
          <Plus className="size-4" /> Add your first theme
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Theme cards */}
      {themes.map((theme) => {
        const assigned = theme.paperIds.map((id) => papersById.get(id)).filter(Boolean) as SavedPaper[];
        const available = papers.filter((p) => !theme.paperIds.includes(p.id));
        const section = preview.sections.find((s) => s.id === theme.id);

        return (
          <div key={theme.id} className="rounded-lg border border-border bg-background p-3.5">
            {/* Theme name + delete */}
            <div className="flex items-center gap-2 mb-2.5">
              <input
                value={theme.name}
                onChange={(e) => updateTheme(theme.id, { name: e.target.value })}
                placeholder="Theme name, e.g. 'Transformer-based methods'"
                className="flex-1 bg-transparent text-sm font-bold text-foreground outline-none placeholder:font-normal placeholder:text-muted-foreground/60 border-b border-transparent focus:border-primary/40 pb-0.5 transition"
              />
              <button
                type="button"
                onClick={() => setThemes((prev) => prev.filter((t) => t.id !== theme.id))}
                title="Delete theme"
                className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition shrink-0"
              >
                <Trash className="size-3.5" />
              </button>
            </div>

            {/* Assigned papers */}
            <div className="flex flex-wrap items-center gap-1.5 mb-2">
              {assigned.map((sp) => (
                <span
                  key={sp.id}
                  className="inline-flex items-center gap-1 rounded-full bg-primary/10 pl-2 pr-1 py-0.5 text-[11px] font-medium text-primary max-w-[240px]"
                  title={sp.work.display_name || sp.work.title}
                >
                  <span className="truncate">
                    {sp.work.authorships?.[0]?.author.display_name.split(" ").pop() ?? "?"}
                    {sp.work.publication_year ? ` ${sp.work.publication_year}` : ""}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateTheme(theme.id, { paperIds: theme.paperIds.filter((id) => id !== sp.id) })
                    }
                    className="inline-flex size-4 items-center justify-center rounded-full hover:bg-primary/20 transition"
                  >
                    <X className="size-2.5" />
                  </button>
                </span>
              ))}
              {available.length > 0 && (
                <PaperPicker
                  papers={available}
                  onPick={(id) => updateTheme(theme.id, { paperIds: [...theme.paperIds, id] })}
                />
              )}
            </div>

            {/* Notes scaffold */}
            {assigned.some((sp) => sp.notes?.trim()) && (
              <div className="mb-2.5 space-y-1 border-l-2 border-primary/20 pl-2.5">
                {assigned
                  .filter((sp) => sp.notes?.trim())
                  .map((sp) => (
                    <p key={sp.id} className="text-[11px] text-muted-foreground/80 italic line-clamp-2">
                      <span className="not-italic font-semibold text-muted-foreground">
                        {sp.work.authorships?.[0]?.author.display_name.split(" ").pop()}
                        {sp.work.publication_year ? ` (${sp.work.publication_year})` : ""}:
                      </span>{" "}
                      {sp.notes}
                    </p>
                  ))}
              </div>
            )}

            {/* Paragraph editor */}
            <textarea
              ref={(el) => {
                if (el) textareaRefs.current.set(theme.id, el);
                else textareaRefs.current.delete(theme.id);
              }}
              value={theme.text}
              onChange={(e) => updateTheme(theme.id, { text: e.target.value })}
              rows={4}
              placeholder="Write this theme's paragraph in your own words. Use 'Cite' to insert citations."
              className="w-full rounded-lg border border-input bg-card px-3 py-2 text-sm leading-relaxed outline-none focus:border-primary/40 focus:ring-2 focus:ring-primary/10 resize-y transition"
            />

            {/* Cite buttons + live preview */}
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <Quotes className="size-3 text-muted-foreground shrink-0" />
              {assigned.length === 0 ? (
                <span className="text-[11px] text-muted-foreground/60">Add papers above to cite them here</span>
              ) : (
                assigned.map((sp) => (
                  <button
                    key={sp.id}
                    type="button"
                    onClick={() => insertCitation(theme.id, sp.id)}
                    title={`Cite: ${sp.work.display_name || sp.work.title}`}
                    className="rounded-full border border-border bg-card px-2 py-0.5 text-[10px] font-medium text-muted-foreground hover:text-primary hover:border-primary/40 transition"
                  >
                    {sp.work.authorships?.[0]?.author.display_name.split(" ").pop() ?? "?"}
                    {sp.work.publication_year ? ` ${sp.work.publication_year}` : ""}
                  </button>
                ))
              )}
            </div>
            {theme.text.includes("[@") && section && (
              <p className="mt-2 rounded-md bg-muted/40 px-2.5 py-1.5 text-[11px] leading-relaxed text-muted-foreground">
                <span className="font-semibold">Preview:</span> {section.text}
              </p>
            )}
          </div>
        );
      })}

      {/* Add theme */}
      <button
        type="button"
        onClick={addTheme}
        className="flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-border py-2.5 text-xs font-semibold text-muted-foreground hover:text-foreground hover:border-primary/40 hover:bg-muted/30 transition"
      >
        <Plus className="size-3.5" /> Add theme
      </button>

      {/* Footer: style picker, save state, export */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border border-border bg-muted/40 p-0.5 gap-0.5">
            {STYLES.map((s) => (
              <button
                key={s.key}
                type="button"
                onClick={() => setStyle(s.key)}
                className={cn(
                  "rounded px-2 py-1 text-[10px] font-bold transition-all",
                  style === s.key
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {s.label}
              </button>
            ))}
          </div>
          <span className="text-[11px] text-muted-foreground">
            {saveState === "saving" ? (
              <span className="inline-flex items-center gap-1">
                <CircleNotch className="size-3 animate-spin" /> Saving…
              </span>
            ) : saveState === "saved" ? (
              <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                <Check className="size-3" weight="bold" /> Saved
              </span>
            ) : unassignedCount > 0 ? (
              `${unassignedCount} paper${unassignedCount !== 1 ? "s" : ""} not in a theme yet`
            ) : null}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={copyDraft}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-all",
              copied
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                : "border-border bg-card text-foreground hover:bg-muted",
            )}
          >
            {copied ? <Check className="size-3" weight="bold" /> : <Copy className="size-3" />}
            {copied ? "Copied!" : "Copy"}
          </button>
          <div className="relative">
            <button
              type="button"
              onClick={() => setExportOpen((v) => !v)}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition"
            >
              <DownloadSimple className="size-3.5" /> Export
            </button>
            {exportOpen && (
              <div className="absolute right-0 bottom-full mb-1 z-20 w-40 rounded-lg border border-border bg-card p-1 shadow-lg">
                {([
                  ["docx", "Word (.docx)"],
                  ["md", "Markdown (.md)"],
                  ["txt", "Plain text (.txt)"],
                ] as const).map(([fmt, label]) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => exportDraft(fmt)}
                    className="block w-full rounded-md px-2.5 py-1.5 text-left text-xs font-medium text-foreground hover:bg-muted transition"
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── Paper picker dropdown ── */
function PaperPicker({
  papers,
  onPick,
}: {
  papers: SavedPaper[];
  onPick: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const close = useCallback((e: MouseEvent) => {
    if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
  }, []);

  useEffect(() => {
    if (!open) return;
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open, close]);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-1 rounded-full border border-dashed border-border px-2 py-0.5 text-[11px] font-medium text-muted-foreground hover:text-foreground hover:border-primary/40 transition"
      >
        <Plus className="size-3" /> Add paper
      </button>
      {open && (
        <div className="absolute left-0 top-full mt-1 z-20 max-h-56 w-72 overflow-y-auto rounded-lg border border-border bg-card p-1 shadow-lg">
          {papers.map((sp) => (
            <button
              key={sp.id}
              type="button"
              onClick={() => {
                onPick(sp.id);
                setOpen(false);
              }}
              className="block w-full rounded-md px-2.5 py-1.5 text-left hover:bg-muted transition"
            >
              <span className="block text-[12px] font-medium text-foreground line-clamp-1">
                {sp.work.display_name || sp.work.title}
              </span>
              <span className="block text-[10px] text-muted-foreground">
                {sp.work.authorships?.[0]?.author.display_name ?? ""}
                {sp.work.publication_year ? ` · ${sp.work.publication_year}` : ""}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
