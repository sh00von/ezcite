"use client";

import { BookmarkSimple, DownloadSimple, LinkSimpleBreak, Users } from "@phosphor-icons/react";
import { use, useEffect, useState } from "react";
import { PaperCard } from "@/components/paper/paper-card";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { useSession } from "@/lib/auth-client";
import {
  formatCitation,
  generateBibTeX,
  generateMarkdown,
  generateRIS,
} from "@/lib/storage";
import type { Collection, SavedPaper } from "@/lib/types";

type SharedCollection = Omit<Collection, "papers"> & { papers: SavedPaper[] };

/* ── Export dropdown (same pattern as list page) ── */
function ExportMenu({ papers }: { papers: SavedPaper[] }) {
  const [open, setOpen] = useState(false);

  function run(format: "bibtex" | "ris" | "markdown" | "apa" | "mla" | "chicago") {
    const works = papers.map((p) => p.work);
    let content: string;
    let ext = "txt";
    let mime = "text/plain";
    if (format === "bibtex") { content = works.map(generateBibTeX).join("\n\n"); ext = "bib"; mime = "text/x-bibtex"; }
    else if (format === "ris") { content = works.map(generateRIS).join("\n\n"); ext = "ris"; mime = "application/x-research-info-systems"; }
    else if (format === "markdown") { content = works.map(generateMarkdown).join("\n\n"); ext = "md"; mime = "text/markdown"; }
    else { content = works.map((w) => formatCitation(w, format)).join("\n\n"); }
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `shared-papers.${ext}`; a.click();
    URL.revokeObjectURL(url);
    setOpen(false);
  }

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2.5 text-[13px] font-medium text-foreground hover:bg-muted transition-colors shadow-sm"
      >
        <DownloadSimple className="size-4" /> Export
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute right-0 z-20 mt-1 w-44 overflow-hidden rounded-lg border border-border bg-card shadow-lg">
            {(["bibtex", "ris", "markdown", "apa", "mla", "chicago"] as const).map((fmt) => (
              <button
                key={fmt}
                onClick={() => run(fmt)}
                className="flex w-full items-center px-3.5 py-2 text-left text-[13px] text-foreground hover:bg-muted transition-colors"
              >
                {fmt === "bibtex" ? "BibTeX (.bib)" : fmt === "ris" ? "RIS (.ris)" : fmt === "markdown" ? "Markdown (.md)" : fmt.toUpperCase()}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/* ── Skeleton loader ── */
function SharedPageSkeleton() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-10 space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-4 w-72" />
        <Skeleton className="h-4 w-24" />
      </div>
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="rounded-xl border border-border p-4 space-y-2">
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-4 w-1/3" />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function SharedCollectionPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const { data: session } = useSession();
  const toast = useToast();
  const [col, setCol] = useState<SharedCollection | null>(null);
  const [error, setError] = useState(false);
  const [cloning, setCloning] = useState(false);
  const [cloned, setCloned] = useState(false);

  useEffect(() => {
    fetch(`/api/shared/${token}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setCol)
      .catch(() => setError(true));
  }, [token]);

  async function handleClone() {
    if (!col) return;
    setCloning(true);
    try {
      const res = await fetch("/api/library/collections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: `${col.name} (copy)`, description: col.description, color: col.color }),
      });
      const newCol = await res.json();
      for (const paper of col.papers) {
        await fetch("/api/library/papers", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ collectionId: newCol.id, work: paper.work }),
        });
      }
      setCloned(true);
      toast(`"${col.name}" saved to your library`, "success");
    } catch {
      toast("Failed to clone collection", "error");
    } finally {
      setCloning(false);
    }
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3 text-center px-4">
        <div className="size-12 rounded-full bg-muted flex items-center justify-center">
          <LinkSimpleBreak className="size-6 text-muted-foreground" />
        </div>
        <h2 className="text-lg font-bold">Collection not found</h2>
        <p className="text-sm text-muted-foreground max-w-xs">
          This link may have been removed or never existed.
        </p>
      </div>
    );
  }

  if (!col) return <SharedPageSkeleton />;

  const authorCount = new Set(
    col.papers.flatMap((p) => p.work.authorships?.map((a) => a.author.display_name) ?? [])
  ).size;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      {/* ── Header ── */}
      <section>
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <div
              className="mt-1 size-3 rounded-full shrink-0"
              style={{ background: col.color }}
            />
            <div className="min-w-0">
              <h1 className="text-xl font-extrabold tracking-tight text-foreground">
                {col.name}
              </h1>
              {col.description && (
                <p className="text-sm text-muted-foreground mt-0.5">{col.description}</p>
              )}
              <div className="flex items-center gap-3 mt-1.5 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <BookmarkSimple className="size-3.5" />
                  {col.papers.length} paper{col.papers.length !== 1 ? "s" : ""}
                </span>
                {authorCount > 0 && (
                  <span className="flex items-center gap-1">
                    <Users className="size-3.5" />
                    {authorCount} author{authorCount !== 1 ? "s" : ""}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {col.papers.length > 0 && <ExportMenu papers={col.papers} />}
            {session ? (
              cloned ? (
                <span className="text-sm text-green-600 font-medium">Saved!</span>
              ) : (
                <button
                  onClick={handleClone}
                  disabled={cloning}
                  className="flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2.5 text-[13px] font-semibold text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-60"
                >
                  {cloning ? "Saving…" : "Clone to my library"}
                </button>
              )
            ) : (
              <a
                href="/api/auth/signin"
                className="flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2.5 text-[13px] font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"
              >
                Sign in to clone
              </a>
            )}
          </div>
        </div>
      </section>

      {/* ── Papers ── */}
      <section className="space-y-2">
        {col.papers.length === 0 ? (
          <p className="text-sm text-muted-foreground py-8 text-center">This collection is empty.</p>
        ) : (
          col.papers.map((p) => <PaperCard key={p.id} work={p.work} />)
        )}
      </section>
    </div>
  );
}
