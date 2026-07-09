"use client";

import {
  BookmarkSimple,
  CalendarBlank,
  Check,
  DownloadSimple,
  LinkSimpleBreak,
  MagnifyingGlass,
  Quotes,
  SpinnerGap,
  Tag,
  Users,
} from "@phosphor-icons/react";
import Link from "next/link";
import { use, useEffect, useState } from "react";
import { PaperCard } from "@/components/paper/paper-card";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { useSession } from "@/lib/auth-client";
import { trackEvent } from "@/hooks/useAnalytics";
import {
  formatCitation,
  generateBibTeX,
  generateMarkdown,
  generateRIS,
} from "@/lib/storage";
import type { Collection, SavedPaper } from "@/lib/types";

type SharedCollection = Omit<Collection, "papers"> & { papers: SavedPaper[] };

/* ── Export dropdown ── */
function ExportMenu({ papers, name }: { papers: SavedPaper[]; name: string }) {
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
    a.href = url;
    a.download = `${name.toLowerCase().replace(/\s+/g, "-")}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
    trackEvent("shared_collection_export", { format, paperCount: papers.length });
    setOpen(false);
  }

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-sm font-medium text-foreground hover:bg-muted transition-colors"
      >
        <DownloadSimple className="size-3.5" />
        Export
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute right-0 z-20 mt-1 w-44 overflow-hidden rounded-lg border border-border bg-card shadow-lg">
            {(["bibtex", "ris", "markdown", "apa", "mla", "chicago"] as const).map((fmt) => (
              <button
                key={fmt}
                onClick={() => run(fmt)}
                className="flex w-full items-center px-3.5 py-2 text-left text-sm text-foreground hover:bg-muted transition-colors"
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
    <div className="min-h-screen bg-background">
      <div className="h-14 border-b border-border bg-card" />
      <div className="max-w-3xl mx-auto px-4 py-10 space-y-6">
        <div className="space-y-3">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-4 w-80" />
          <div className="flex gap-4">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-4 w-20" />
          </div>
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
    </div>
  );
}

/* ── Stat pill ── */
function Stat({ icon: Icon, label }: { icon: React.ElementType; label: string }) {
  return (
    <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
      <Icon className="size-3.5 shrink-0" />
      {label}
    </span>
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
  const [search, setSearch] = useState("");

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
      trackEvent("shared_collection_clone", { paperCount: col.papers.length });
      toast(`"${col.name}" saved to your library`, "success");
    } catch {
      toast("Failed to clone collection", "error");
    } finally {
      setCloning(false);
    }
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-4 text-center px-4">
        <div className="size-14 rounded-full bg-muted flex items-center justify-center">
          <LinkSimpleBreak className="size-6 text-muted-foreground" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-foreground">Collection not found</h2>
          <p className="text-sm text-muted-foreground mt-1 max-w-xs">
            This link may have expired or been removed.
          </p>
        </div>
        <Link href="/" className="text-sm font-medium text-primary hover:underline">
          Go to EzyCite →
        </Link>
      </div>
    );
  }

  if (!col) return <SharedPageSkeleton />;

  // Derived stats
  const authorCount = new Set(
    col.papers.flatMap((p) => p.work.authorships?.map((a) => a.author.display_name) ?? [])
  ).size;

  const years = col.papers.map((p) => p.work.publication_year).filter(Boolean) as number[];
  const yearMin = years.length ? Math.min(...years) : null;
  const yearMax = years.length ? Math.max(...years) : null;
  const yearLabel = yearMin && yearMax
    ? yearMin === yearMax ? `${yearMin}` : `${yearMin}–${yearMax}`
    : null;

  const totalCitations = col.papers.reduce((acc, p) => acc + (p.work.cited_by_count ?? 0), 0);

  const topTopics = Object.entries(
    col.papers.flatMap((p) => p.work.concepts?.filter((c) => c.level <= 1) ?? [])
      .reduce<Record<string, number>>((acc, c) => {
        acc[c.display_name] = (acc[c.display_name] ?? 0) + 1;
        return acc;
      }, {})
  )
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([name]) => name);

  const filtered = search.trim()
    ? col.papers.filter((p) => {
        const q = search.toLowerCase();
        const title = (p.work.display_name || p.work.title || "").toLowerCase();
        const authors = (p.work.authorships ?? []).map((a) => a.author.display_name).join(" ").toLowerCase();
        return title.includes(q) || authors.includes(q);
      })
    : col.papers;

  return (
    <div className="min-h-screen bg-background">
      {/* ── Minimal nav ── */}
      <header className="sticky top-0 z-50 h-14 border-b border-border bg-background/95 backdrop-blur-sm flex items-center justify-between px-4 sm:px-6">
        <Link href="/" className="text-sm font-semibold text-foreground hover:text-primary transition-colors">
          EzyCite
        </Link>
        <div className="flex items-center gap-2">
          <Link
            href="/search"
            className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-sm font-medium text-foreground hover:bg-muted transition-colors"
          >
            <MagnifyingGlass className="size-3.5" />
            Search papers
          </Link>
          {!session && (
            <a
              href="/api/auth/signin"
              className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
            >
              Sign in
            </a>
          )}
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">

        {/* ── Collection header ── */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="flex items-start gap-3 min-w-0">
              <div className="mt-1.5 size-3 rounded-full shrink-0" style={{ background: col.color }} />
              <div className="min-w-0">
                <h1 className="text-2xl font-bold tracking-tight text-foreground">{col.name}</h1>
                {col.description && (
                  <p className="text-sm text-muted-foreground mt-1">{col.description}</p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {col.papers.length > 0 && <ExportMenu papers={col.papers} name={col.name} />}
              {session ? (
                cloned ? (
                  <span className="flex items-center gap-1.5 text-sm font-medium text-emerald-600">
                    <Check className="size-3.5" weight="bold" /> Saved to library
                  </span>
                ) : (
                  <button
                    onClick={handleClone}
                    disabled={cloning}
                    className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-60"
                  >
                    {cloning ? <SpinnerGap className="size-3.5 animate-spin" /> : <BookmarkSimple className="size-3.5" />}
                    {cloning ? "Saving…" : "Save to library"}
                  </button>
                )
              ) : (
                <a
                  href="/api/auth/signin"
                  className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
                >
                  Sign in to save
                </a>
              )}
            </div>
          </div>

          {/* ── Stats row ── */}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-border pt-4">
            <Stat icon={BookmarkSimple} label={`${col.papers.length} paper${col.papers.length !== 1 ? "s" : ""}`} />
            {authorCount > 0 && <Stat icon={Users} label={`${authorCount} author${authorCount !== 1 ? "s" : ""}`} />}
            {yearLabel && <Stat icon={CalendarBlank} label={yearLabel} />}
            {totalCitations > 0 && <Stat icon={Quotes} label={`${totalCitations.toLocaleString()} total citations`} />}
          </div>

          {/* ── Topic tags ── */}
          {topTopics.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <Tag className="size-3.5 text-muted-foreground shrink-0" />
              {topTopics.map((t) => (
                <span key={t} className="rounded-full border border-border bg-muted/50 px-2.5 py-0.5 text-xs font-medium text-foreground">
                  {t}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* ── Search within collection ── */}
        {col.papers.length > 4 && (
          <div className="relative">
            <MagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter papers…"
              className="w-full rounded-lg border border-border bg-card pl-8 pr-4 py-2 text-sm outline-none focus:border-ring focus:ring-1 focus:ring-ring transition"
            />
          </div>
        )}

        {/* ── Papers list ── */}
        <section className="space-y-2">
          {col.papers.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <BookmarkSimple className="size-8 text-muted-foreground mb-3" />
              <p className="text-sm text-muted-foreground">This collection is empty.</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <p className="text-sm text-muted-foreground">No papers match "{search}"</p>
              <button onClick={() => setSearch("")} className="mt-2 text-xs text-primary hover:underline">Clear filter</button>
            </div>
          ) : (
            filtered.map((p) => <PaperCard key={p.id} work={p.work} />)
          )}
        </section>

        {/* ── Footer CTA ── */}
        <div className="border-t border-border pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm text-muted-foreground">
          <span>Shared via <Link href="/" className="font-medium text-foreground hover:text-primary transition-colors">EzyCite</Link></span>
          <Link href="/search" className="text-primary font-medium hover:underline">
            Explore research papers →
          </Link>
        </div>
      </main>
    </div>
  );
}
