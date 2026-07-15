"use client";

import { BookOpen, BookmarkSimple, CheckCircle, NotePencil } from "@phosphor-icons/react";
import type { SavedPaper } from "@/lib/types";
import { cn } from "@/lib/utils";

const STATUS_STYLES = {
  done: { label: "Done", icon: CheckCircle, className: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400" },
  reading: { label: "Reading", icon: BookOpen, className: "bg-amber-500/15 text-amber-700 dark:text-amber-400" },
  unread: { label: "Unread", icon: BookmarkSimple, className: "bg-muted text-muted-foreground" },
};

export function NotesView({
  papers,
  onOpenPaper,
  onEditNote,
}: {
  papers: SavedPaper[];
  onOpenPaper: (id: string) => void;
  onEditNote: (paper: SavedPaper) => void;
}) {
  if (papers.length === 0) return null;

  const withNotes = papers.filter((p) => p.notes?.trim());
  const withoutNotes = papers.filter((p) => !p.notes?.trim());

  return (
    <div>
      <div className="flex items-center gap-2 mb-3">
        <NotePencil className="size-4 text-primary shrink-0" />
        <div>
          <p className="text-sm font-semibold text-foreground">Notes overview</p>
          <p className="text-[11px] text-muted-foreground">
            {withNotes.length} of {papers.length} papers have notes · click to open or edit
          </p>
        </div>
      </div>

      <div className="rounded-lg border border-border overflow-hidden">
      <table className="w-full text-left">
        <thead>
          <tr className="border-b border-border bg-muted/30">
            <th className="px-4 py-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground w-[30%]">Paper</th>
            <th className="px-4 py-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground w-[14%]">Status</th>
            <th className="px-4 py-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground w-[56%]">Your notes</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border/60">
          {papers.map((sp) => {
            const status = STATUS_STYLES[sp.readingStatus ?? "unread"];
            const Icon = status.icon;
            const year = sp.work.publication_year;
            const firstAuthor = sp.work.authorships?.[0]?.author.display_name ?? "";

            return (
              <tr key={sp.id} className="group hover:bg-muted/20 transition-colors">
                {/* Title + meta */}
                <td className="px-4 py-3 align-top">
                  <button
                    type="button"
                    onClick={() => onOpenPaper(sp.id)}
                    className="text-[12px] font-semibold text-foreground hover:text-primary text-left leading-snug line-clamp-2 transition-colors"
                  >
                    {sp.work.display_name || sp.work.title}
                  </button>
                  {(firstAuthor || year) && (
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {firstAuthor}
                      {firstAuthor && year ? " · " : ""}
                      {year}
                    </p>
                  )}
                </td>

                {/* Reading status */}
                <td className="px-4 py-3 align-top">
                  <span className={cn("inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-bold", status.className)}>
                    <Icon className="size-2.5" />
                    {status.label}
                  </span>
                </td>

                {/* Note */}
                <td className="px-4 py-3 align-top">
                  {sp.notes?.trim() ? (
                    <button
                      type="button"
                      onClick={() => onEditNote(sp)}
                      className="text-[12px] text-foreground/80 leading-relaxed text-left hover:text-foreground line-clamp-4 transition-colors"
                    >
                      {sp.notes}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onEditNote(sp)}
                      className="text-[11px] text-muted-foreground/50 italic hover:text-muted-foreground transition-colors"
                    >
                      + add note
                    </button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {withoutNotes.length > 0 && withNotes.length > 0 && (
        <p className="border-t border-border px-4 py-2 text-[11px] text-muted-foreground/70">
          Tip: click &ldquo;+&rdquo; to add notes for the remaining {withoutNotes.length} paper{withoutNotes.length !== 1 ? "s" : ""} — your notes are what you&rsquo;ll write from.
        </p>
      )}
      {withNotes.length === 0 && (
        <p className="border-t border-border px-4 py-2 text-[11px] text-muted-foreground/70">
          No notes yet. After reading each paper, add a note: what did they do? What did they find? Why does it matter?
        </p>
      )}
      </div>
    </div>
  );
}
