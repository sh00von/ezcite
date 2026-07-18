"use client";

import {
  BookmarkSimple,
  BookOpen,
  CheckCircle,
  DownloadSimple,
  NotePencil,
  SpinnerGap,
} from "@phosphor-icons/react";
import { useCallback, useRef, useState } from "react";
import { notesToDocx, notesToMarkdown, notesToText, downloadBlob } from "@/lib/notes-export";
import type { CitationStyle, SavedPaper } from "@/lib/types";
import { cn } from "@/lib/utils";

const STATUS_STYLES = {
  done: { label: "Done", icon: CheckCircle, className: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400" },
  cited: { label: "Cited", icon: CheckCircle, className: "bg-sky-500/15 text-sky-700 dark:text-sky-400" },
  reading: { label: "Reading", icon: BookOpen, className: "bg-amber-500/15 text-amber-700 dark:text-amber-400" },
  unread: { label: "Unread", icon: BookmarkSimple, className: "bg-muted text-muted-foreground" },
};

const CITATION_STYLES: CitationStyle[] = ["apa", "mla", "chicago", "harvard", "ieee"];

function NoteCard({
  paper,
  onSave,
  onOpenPaper,
}: {
  paper: SavedPaper;
  onSave: (paperId: string, notes: string) => Promise<void>;
  onOpenPaper: (id: string) => void;
}) {
  const [value, setValue] = useState(paper.notes ?? "");
  const [saving, setSaving] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSaved = useRef(paper.notes ?? "");

  const status = STATUS_STYLES[paper.readingStatus ?? "unread"];
  const Icon = status.icon;
  const year = paper.work.publication_year;
  const authors = paper.work.authorships?.slice(0, 3).map((a) => a.author.display_name) ?? [];
  const moreAuthors = (paper.work.authorships?.length ?? 0) - 3;

  const save = useCallback(async (text: string) => {
    if (text === lastSaved.current) return;
    setSaving(true);
    await onSave(paper.id, text);
    lastSaved.current = text;
    setSaving(false);
  }, [paper.id, onSave]);

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const text = e.target.value;
    setValue(text);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => save(text), 1500);
  };

  const handleBlur = () => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    save(value);
  };

  return (
    <div className="rounded-xl border border-border bg-card p-4 flex flex-col gap-3">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <button
            type="button"
            onClick={() => onOpenPaper(paper.id)}
            className="text-sm font-semibold text-foreground hover:text-primary hover:underline text-left leading-snug transition-colors line-clamp-2"
          >
            {paper.work.display_name || paper.work.title}
          </button>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            {authors.join(", ")}
            {moreAuthors > 0 && <span className="opacity-60"> +{moreAuthors}</span>}
            {year ? ` · ${year}` : ""}
          </p>
        </div>
        <span className={cn("shrink-0 inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-bold", status.className)}>
          <Icon className="size-2.5" />
          {status.label}
        </span>
      </div>

      {/* Note textarea */}
      <div className="relative">
        <textarea
          value={value}
          onChange={handleChange}
          onBlur={handleBlur}
          placeholder="What did they do? What did they find? Why does it matter?"
          rows={4}
          className="w-full resize-none rounded-lg border border-border bg-muted/30 px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/60 outline-none focus:border-primary/40 focus:ring-1 focus:ring-primary/10 transition"
        />
        {saving && (
          <span className="absolute bottom-2 right-2 flex items-center gap-1 text-[10px] text-muted-foreground">
            <SpinnerGap className="size-2.5 animate-spin" /> Saving…
          </span>
        )}
      </div>
    </div>
  );
}

export function NotesView({
  papers,
  onSave,
  onOpenPaper,
}: {
  papers: SavedPaper[];
  onSave: (paperId: string, notes: string) => Promise<void>;
  onOpenPaper: (id: string) => void;
}) {
  const [citationStyle, setCitationStyle] = useState<CitationStyle>("apa");
  const [exporting, setExporting] = useState(false);

  const withNotes = papers.filter((p) => p.notes?.trim());

  async function handleExport(format: "md" | "txt" | "docx") {
    setExporting(true);
    try {
      const name = `research-notes`;
      if (format === "md") {
        const text = notesToMarkdown(papers, citationStyle);
        downloadBlob(new Blob([text], { type: "text/markdown" }), `${name}.md`);
      } else if (format === "txt") {
        const text = notesToText(papers, citationStyle);
        downloadBlob(new Blob([text], { type: "text/plain" }), `${name}.txt`);
      } else {
        const blob = await notesToDocx(papers, citationStyle);
        downloadBlob(blob, `${name}.docx`);
      }
    } finally {
      setExporting(false);
    }
  }

  if (papers.length === 0) return null;

  return (
    <div className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <NotePencil className="size-4 text-primary shrink-0" />
          <div>
            <p className="text-sm font-semibold text-foreground">Notes</p>
            <p className="text-[11px] text-muted-foreground">
              {withNotes.length} of {papers.length} papers have notes
            </p>
          </div>
        </div>

        {/* Export controls */}
        {withNotes.length > 0 && (
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-1 rounded-lg border border-border p-0.5">
              {CITATION_STYLES.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setCitationStyle(s)}
                  className={cn(
                    "rounded-md px-2 py-1 text-[11px] font-semibold uppercase transition-colors",
                    citationStyle === s
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {s}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1">
              {(["docx", "md", "txt"] as const).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  disabled={exporting}
                  onClick={() => handleExport(fmt)}
                  className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1.5 text-[11px] font-medium text-foreground hover:bg-muted transition-colors disabled:opacity-50"
                >
                  {exporting ? <SpinnerGap className="size-3 animate-spin" /> : <DownloadSimple className="size-3" />}
                  {fmt === "docx" ? "Word" : fmt === "md" ? "Markdown" : "Text"}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Cards */}
      <div className="grid grid-cols-1 gap-3">
        {papers.map((paper) => (
          <NoteCard
            key={paper.id}
            paper={paper}
            onSave={onSave}
            onOpenPaper={onOpenPaper}
          />
        ))}
      </div>
    </div>
  );
}
