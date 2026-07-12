"use client";

import {
  BookmarkSimple,
  ChartBar,
  DownloadSimple,
  Lightning,
  MagnifyingGlass,
  NotePencil,
  Plus,
  SlidersHorizontal,
  Sparkle,
  SpinnerGap,
  Tag,
  TreeStructure,
  Upload,
  X,
} from "@phosphor-icons/react";


import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import { ImportBibtexDialog } from "@/components/import-bibtex-dialog";
import { FolderSelector } from "@/components/list/folder-selector";
import { CrossAnalysisModal } from "@/components/list/cross-analysis-modal";
import { signIn, useSession } from "@/lib/auth-client";
import { trackEvent } from "@/hooks/useAnalytics";
import { ShareCollectionButton } from "@/components/list/share-collection-button";
import { ConceptMap } from "@/components/library/concept-map";
import { PublicationTimeline } from "@/components/library/publication-timeline";
import { useList } from "@/components/list/list-context";
import { NetworkGraph } from "@/components/network/network-graph";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { useToast } from "@/components/ui/toast";
import { buildNetwork, getCachedNetwork, type NetNode, type Network } from "@/lib/network";
import { getWork, openAlexIdToShort } from "@/lib/openalex";
import {
  formatCitation,
  generateBibTeX,
  generateRIS,
  generateMarkdown,
} from "@/lib/storage";
import type { SavedPaper, Work } from "@/lib/types";
import { cn } from "@/lib/utils";

/* ═══════════════════════════════════════════════════
   Reusable citation export dropdown (BibTeX / RIS / APA / MLA / Chicago)
   ═══════════════════════════════════════════════════ */
function ExportMenu({
  works,
  filename = "papers",
  compact = false,
}: {
  works: Work[];
  filename?: string;
  compact?: boolean;
}) {
  const toast = useToast();
  const [open, setOpen] = useState(false);

  function run(
    format: "bibtex" | "ris" | "apa" | "mla" | "chicago" | "markdown",
  ) {
    if (!works.length) return;
    let content: string;
    let ext = "txt";
    let mime = "text/plain";
    if (format === "bibtex") {
      content = works.map(generateBibTeX).join("\n\n");
      ext = "bib";
      mime = "text/x-bibtex";
    } else if (format === "ris") {
      content = works.map(generateRIS).join("\n\n");
      ext = "ris";
      mime = "application/x-research-info-systems";
    } else if (format === "markdown") {
      content = works.map(generateMarkdown).join("\n\n");
      ext = "md";
      mime = "text/markdown";
    } else {
      content = works.map((w) => formatCitation(w, format)).join("\n\n");
    }
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${filename}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
    setOpen(false);
    toast(
      `Exported ${works.length} papers as ${format.toUpperCase()}`,
      "success",
    );
  }

  if (!works.length) return null;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={
          compact
            ? "flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1 text-[13px] font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition whitespace-nowrap"
            : "flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-1.5 text-[13px] font-semibold text-primary-foreground hover:bg-primary/90 transition whitespace-nowrap"
        }
      >
        <DownloadSimple className="size-3.5" /> Export
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute right-0 z-20 mt-1 w-44 overflow-hidden rounded-lg border border-border bg-card shadow-lg">
            {(
              [
                { fmt: "bibtex", label: "BibTeX (.bib)" },
                { fmt: "ris", label: "RIS (.ris)" },
                { fmt: "markdown", label: "Markdown (.md)" },
                { fmt: "apa", label: "APA" },
                { fmt: "mla", label: "MLA" },
                { fmt: "chicago", label: "Chicago" },
              ] as const
            ).map(({ fmt, label }) => (
              <button
                key={fmt}
                type="button"
                onClick={() => run(fmt)}
                className="flex w-full items-center px-3.5 py-2 text-left text-[13px] text-foreground hover:bg-muted transition-colors"
              >
                {label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════
   Reusable section card wrapper
   ═══════════════════════════════════════════════════ */
function Section({
  title,
  subtitle,
  icon: Icon,
  badge,
  action,
  children,
  className = "",
}: {
  title: string;
  subtitle?: string;
  icon?: React.ComponentType<{ className?: string }>;
  badge?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={className}>
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-3">
        <div className="flex items-start gap-2.5 min-w-0">
          {Icon && <Icon className="mt-0.5 size-5 shrink-0 text-primary" />}
          <div className="min-w-0">
            <h2 className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-foreground">
              {title}
              {badge != null && (
                <span className="text-[13px] font-semibold text-muted-foreground tabular-nums">
                  ({badge})
                </span>
              )}
            </h2>
            {subtitle && (
              <p className="text-[13px] text-muted-foreground mt-0.5 leading-relaxed">
                {subtitle}
              </p>
            )}
          </div>
        </div>
        {action && <div className="shrink-0 self-start">{action}</div>}
      </div>
      {children}
    </section>
  );
}

/* ═══════════════════════════════════════════════════
   Year color — matches the network graph palette
   ═══════════════════════════════════════════════════ */
function yearDotColor(year: number): string {
  if (!year) return "#94a3b8";
  if (year >= 2020) return "#f43f5e";
  if (year >= 2015) return "#f97316";
  if (year >= 2010) return "#eab308";
  if (year >= 2000) return "#22c55e";
  if (year >= 1990) return "#06b6d4";
  return "#8b5cf6";
}

/* ═══════════════════════════════════════════════════
   Similar paper card (discovery-style, not table row)
   ═══════════════════════════════════════════════════ */
function SimilarCard({ node, onAdd }: { node: NetNode; onAdd: () => void }) {
  const w = node.work;
  const shortId = openAlexIdToShort(w.id);
  const authors =
    w.authorships?.slice(0, 2).map((a) => a.author.display_name) ?? [];
  const moreAuthors = (w.authorships?.length ?? 0) - 2;
  const journal = w.primary_location?.source?.display_name ?? "";
  const year = w.publication_year ?? 0;
  const dotColor = yearDotColor(year);

  const currentYear = new Date().getFullYear();
  const isFoundational =
    !node.isSeed &&
    (node.importance ?? 0) >= 0.65 &&
    (w.cited_by_count ?? 0) >= 50;
  const isRecent =
    !node.isSeed && year >= currentYear - 2 && (node.sharedRefsCount ?? 0) >= 2;

  return (
    <div className="group flex items-start justify-between gap-4 py-4 border-b border-border/60 last:border-0">
      <div className="flex items-start gap-3 min-w-0">
        {/* Year dot */}
        <span
          className="mt-1.5 size-2 rounded-full shrink-0"
          style={{ background: dotColor }}
          title={year ? String(year) : "Unknown year"}
        />
        <div className="min-w-0">
          <Link
            href={`/list?v=${shortId}`}
            scroll={false}
            className="text-sm font-medium text-foreground hover:text-primary hover:underline line-clamp-2 leading-snug"
          >
            {w.display_name || w.title}
          </Link>
          <p className="mt-1 text-[12px] text-muted-foreground line-clamp-1">
            {authors.join(", ")}
            {moreAuthors > 0 && (
              <span className="text-muted-foreground/60"> +{moreAuthors}</span>
            )}
            {year ? ` · ${year}` : ""}
            {journal ? ` · ${journal}` : ""}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <span className="text-[12px] text-muted-foreground/75">
              {(w.cited_by_count ?? 0).toLocaleString()} citations
            </span>
            {node.sharedRefsCount !== undefined && node.sharedRefsCount > 0 && (
              <>
                <span className="text-muted-foreground/30 text-[10px]">·</span>
                <span className="text-[12px] text-primary/80 font-medium bg-primary/5 px-1.5 py-0.5 rounded">
                  {node.sharedRefsCount} shared{" "}
                  {node.sharedRefsCount === 1 ? "ref" : "refs"}
                </span>
              </>
            )}
            {isFoundational && (
              <span className="inline-flex items-center gap-0.5 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 border border-amber-200/50">
                🏛️ Foundational
              </span>
            )}
            {isRecent && (
              <span className="inline-flex items-center gap-0.5 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 border border-emerald-200/50">
                ⚡ Recent
              </span>
            )}
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={onAdd}
        className="shrink-0 flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 text-[12px] font-medium text-muted-foreground hover:border-primary/40 hover:bg-primary/5 hover:text-primary transition-colors"
      >
        <Plus className="size-3.5" />
        Add
      </button>
    </div>
  );
}

/* ═══════════════════════════════════════════════════
   Main list inner component
   ═══════════════════════════════════════════════════ */
function ListInner() {
  const params = useSearchParams();
  const router = useRouter();
  const toast = useToast();
  const { refresh, toggle, activeCollection, collections, setActiveCollectionId, createFolder, updateNotes, updateTags, removePaper } = useList();
  const [papers, setPapers] = useState<SavedPaper[]>([]);
  const [listSearch, setListSearch] = useState("");
  const [crossAnalysisOpen, setCrossAnalysisOpen] = useState(false);
  const [selectedPaper, setSelectedPaper] = useState<SavedPaper | null>(null);
  const [noteText, setNoteText] = useState("");
  const [newTag, setNewTag] = useState("");
  const [network, setNetwork] = useState<Network | null>(null);
  const [loadingNet, setLoadingNet] = useState(false);
  const [similarLimit, setSimilarLimit] = useState(10);

  const [urlPapers, setUrlPapers] = useState<SavedPaper[]>([]);
  const [loadingUrlPapers, setLoadingUrlPapers] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [showAllPapers, setShowAllPapers] = useState(false);


  // Filter input states
  const [keywordInput, _setKeywordInput] = useState("");
  const [minYearInput, _setMinYearInput] = useState("");
  const [maxYearInput, _setMaxYearInput] = useState("");
  const [_minDistance, _setMinDistance] = useState("");
  const [_maxDistance, _setMaxDistance] = useState("");

  // Applied filter states
  const [keywords, setKeywords] = useState("");
  const [minYear, setMinYear] = useState("");
  const [maxYear, setMaxYear] = useState("");
  const [scope, setScope] = useState<"focused" | "broad">("focused");

  const { data: session, isPending } = useSession();
  const reload = useCallback(() => {
    refresh();
  }, [refresh]);

  // Read ?col= from URL and activate that collection
  useEffect(() => {
    const colParam = params.get("col");
    if (colParam && collections.length > 0) {
      const match = collections.find((c) => c.id === colParam);
      if (match) setActiveCollectionId(match.id);
    }
  }, [params, collections, setActiveCollectionId]);

  // Keep ?col= in sync when active collection changes
  useEffect(() => {
    if (!activeCollection) return;
    const current = params.get("col");
    if (current !== activeCollection.id) {
      const next = new URLSearchParams(params.toString());
      next.set("col", activeCollection.id);
      router.replace(`/list?${next.toString()}`, { scroll: false });
    }
  }, [activeCollection, params, router]);

  useEffect(() => {
    setPapers(activeCollection?.papers || []);
  }, [activeCollection]);

  // Load shared query parameter papers if present
  useEffect(() => {
    const list1 = params.getAll("ids[]");
    const list2 = params.getAll("ids");
    const list3 = params.get("ids")?.split(",").filter(Boolean) ?? [];
    const list4 = params.get("seeds")?.split(",").filter(Boolean) ?? [];
    const allIds = [
      ...new Set([...list1, ...list2, ...list3, ...list4]),
    ].filter(Boolean);

    if (allIds.length > 0) {
      setLoadingUrlPapers(true);
      Promise.all(allIds.slice(0, 10).map((id) => getWork(id)))
        .then((works) => {
          const saved: SavedPaper[] = works.map((w) => ({
            id: openAlexIdToShort(w.id),
            work: w,
            notes: "",
            tags: [],
            savedAt: new Date().toISOString(),
          }));
          setUrlPapers(saved);
          setLoadingUrlPapers(false);
        })
        .catch(() => {
          toast("Could not load papers from link", "error");
          setLoadingUrlPapers(false);
        });
    } else {
      setUrlPapers([]);
    }
  }, [params, toast]);

  const activePapers = urlPapers.length > 0 ? urlPapers : papers;
  const filteredPapers = listSearch.trim()
    ? activePapers.filter(p => {
        const q = listSearch.toLowerCase();
        const title = (p.work.title || p.work.display_name || "").toLowerCase();
        const authors = p.work.authorships?.map(a => a.author.display_name).join(" ").toLowerCase() ?? "";
        return title.includes(q) || authors.includes(q);
      })
    : activePapers;
  const isUrlShared = urlPapers.length > 0;

  // Build citation graph automatically (debounced by 1.5s to avoid duplicate API calls when adding multiple papers)
  useEffect(() => {
    if (!activePapers.length) {
      setNetwork(null);
      return;
    }

    const seedIds = activePapers.slice(0, 10).map((p) => p.id);

    // Check cache synchronously — if hit, render immediately with no spinner/debounce
    const cached = getCachedNetwork(seedIds, scope);
    if (cached) {
      setNetwork(cached);
      setLoadingNet(false);
      return;
    }

    setLoadingNet(true);

    const timer = setTimeout(() => {
      buildNetwork(seedIds, scope)
        .then(setNetwork)
        .catch(() => toast("Could not build graph", "error"))
        .finally(() => setLoadingNet(false));
    }, 1500);

    return () => clearTimeout(timer);
  }, [activePapers, scope, toast]);

  // Reset similar limit when network changes
  useEffect(() => {
    setSimilarLimit(10);
  }, []);

  async function handleDeleteSeed(id: string) {
    if (isUrlShared) {
      setUrlPapers((prev) => prev.filter((p) => p.id !== id));
    } else {
      removePaper(id);
      reload();
      toast("Removed saved paper", "info");
    }
  }

  async function handleAddPaper(suggestion: { id: string; title: string }) {
    const shortId = suggestion.id.startsWith("http")
      ? openAlexIdToShort(suggestion.id)
      : suggestion.id;

    // 1. Check duplicate first to prevent double-adding optimistically
    const exists = isUrlShared
      ? urlPapers.some((p) => p.id === shortId)
      : papers.some((p) => p.id === shortId);

    if (exists) {
      toast("Paper is already in your list", "info");
      return;
    }

    // 2. Create optimistic/temporary paper item
    const optimisticPaper: SavedPaper = {
      id: shortId,
      work: {
        id: suggestion.id,
        display_name: suggestion.title,
        title: suggestion.title,
        publication_year: 0,
        publication_date: "",
        authorships: [],
        cited_by_count: 0,
        concepts: [],
        referenced_works: [],
        related_works: [],
        type: "article",
        open_access: { is_oa: false },
      },
      notes: "",
      tags: [],
      savedAt: new Date().toISOString(),
      isOptimistic: true,
    };

    // 3. Render it in the UI immediately
    if (isUrlShared) {
      setUrlPapers((prev) => [...prev, optimisticPaper]);
    } else {
      setPapers((prev) => [...prev, optimisticPaper]);
    }

    // 4. Fire background API loading
    try {
      const w = await getWork(suggestion.id);

      const realPaper: SavedPaper = {
        id: openAlexIdToShort(w.id),
        work: w,
        notes: "",
        tags: [],
        savedAt: new Date().toISOString(),
      };

      if (isUrlShared) {
        setUrlPapers((prev) =>
          prev.map((p) => (p.id === shortId ? realPaper : p)),
        );
      } else {
        // Save to actual localStorage
        toggle(w);
        // Replace optimistic placeholder with real one in UI
        setPapers((prev) =>
          prev.map((p) => (p.id === shortId ? realPaper : p)),
        );
        // Notify context providers
        refresh();
      }
      toast(`Added "${w.display_name || w.title}"`, "success");
    } catch {
      // If fetching fails, remove the optimistic placeholder
      if (isUrlShared) {
        setUrlPapers((prev) => prev.filter((p) => p.id !== shortId));
      } else {
        setPapers((prev) => prev.filter((p) => p.id !== shortId));
      }
      toast("Could not fetch paper details", "error");
    }
  }

  const matchesFilters = (node: NetNode) => {
    const year = node.work.publication_year;
    if (minYear && year && year < parseInt(minYear, 10)) return false;
    if (maxYear && year && year > parseInt(maxYear, 10)) return false;

    if (keywords.trim()) {
      const q = keywords.toLowerCase();
      const titleMatch = (node.work.title || node.work.display_name || "")
        .toLowerCase()
        .includes(q);
      const abstractMatch = (
        node.work.abstract_inverted_index
          ? Object.keys(node.work.abstract_inverted_index).join(" ")
          : ""
      )
        .toLowerCase()
        .includes(q);
      const authorMatch =
        node.work.authorships?.some((a) =>
          a.author.display_name.toLowerCase().includes(q),
        ) ?? false;
      if (!titleMatch && !abstractMatch && !authorMatch) return false;
    }

    return true;
  };

  const totalSimilarCount = network
    ? network.nodes.filter(
        (n) =>
          !n.isSeed &&
          !activePapers.some((p) => p.id === n.id) &&
          matchesFilters(n),
      ).length
    : 0;

  const similar = network
    ? network.nodes
        .filter(
          (n) =>
            !n.isSeed &&
            !activePapers.some((p) => p.id === n.id) &&
            matchesFilters(n),
        )
        .sort((a, b) => b.similarity - a.similarity)
        .slice(0, similarLimit)
    : [];

  function openNote(paper: SavedPaper) {
    setSelectedPaper(paper);
    setNoteText(paper.notes);
  }
  function saveNote() {
    if (!selectedPaper) return;
    updateNotes(selectedPaper.id, noteText);
    setSelectedPaper(null);
    reload();
    toast("Note saved", "success");
  }
  function addTag(paper: SavedPaper) {
    if (!newTag.trim()) return;
    updateTags(paper.id, [...new Set([...paper.tags, newTag.trim()])]);
    setNewTag("");
    reload();
    // Keep dialog open with updated paper
    const updated = (activeCollection?.papers || []).find((p) => p.id === paper.id);
    if (updated) setSelectedPaper(updated);
  }
  function removeTag(paper: SavedPaper, tag: string) {
    updateTags(
      paper.id,
      paper.tags.filter((t) => t !== tag),
    );
    reload();
    const updated = (activeCollection?.papers || []).find((p) => p.id === paper.id);
    if (updated) setSelectedPaper(updated);
  }
  async function _removePaper(id: string) {
    removePaper(id);
    reload();
    toast("Removed from list", "info");
  }

  function _handleApplyFilters(e: React.FormEvent) {
    e.preventDefault();
    setKeywords(keywordInput);
    setMinYear(minYearInput);
    setMaxYear(maxYearInput);
    toast("Filters applied", "success");
  }

  /* ── Table header classes ── */
  const TH =
    "px-4 py-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80";

  if (isPending) {
    return (
      <div className="mx-auto max-w-6xl px-6 py-6 animate-pulse">
        {/* Header skeleton */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-8">
          <div>
            <div className="h-7 w-48 rounded bg-muted mb-2" />
            <div className="h-4 w-96 rounded bg-muted" />
          </div>
          <div className="flex gap-2">
            <div className="h-9 w-28 rounded-lg bg-muted" />
            <div className="h-9 w-24 rounded-lg bg-muted" />
          </div>
        </div>

        {/* Papers list skeleton */}
        <div className="space-y-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="flex items-center justify-between gap-4 py-4 border-b border-border/60">
              <div className="flex items-center gap-3 flex-1">
                <div className="size-2 rounded-full bg-muted shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-3/4 rounded bg-muted" />
                  <div className="h-3.5 w-1/2 rounded bg-muted" />
                </div>
              </div>
              <div className="h-9 w-16 rounded-lg bg-muted shrink-0" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-[75vh] flex flex-col items-center justify-center px-6 text-center">
        <div className="flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary mb-4">
          <BookmarkSimple className="size-7" weight="fill" />
        </div>
        <h1 className="text-xl font-black tracking-tight text-foreground mb-2">
          Access your library
        </h1>
        <p className="text-sm text-muted-foreground max-w-sm mb-6 leading-relaxed">
          Create collections, save papers, take notes, and explore similar works. Sign in to your account to get started.
        </p>
        <button
          type="button"
          onClick={() => signIn.social({ provider: "google", callbackURL: "/list" })}
          className="flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-bold text-primary-foreground hover:bg-primary/90 transition-colors shadow-sm"
        >
          Sign in with Google
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {showImport && (
        <ImportBibtexDialog
          onClose={() => setShowImport(false)}
          onImported={(count) => {
            reload();
            if (count > 0)
              toast(
                `Imported ${count} paper${count !== 1 ? "s" : ""} to your list`,
                "success",
              );
            setShowImport(false);
          }}
        />
      )}
      {/* ── Content ── */}
      <div className="mx-auto max-w-6xl px-6 py-6">
        {/* Mobile Search Bar */}
        <form action="/search" method="GET" className="sm:hidden mb-6">
          <div className="relative flex items-center">
            <input
              name="q"
              placeholder="Search 250M+ works…"
              className="w-full rounded-full border border-border bg-card py-2 pl-4 pr-10 text-[15px] outline-none transition focus:border-ring focus:ring-1 focus:ring-ring"
            />
            <button
              type="submit"
              className="absolute right-1 top-1/2 -translate-y-1/2 flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            >
              <MagnifyingGlass className="size-4" weight="bold" />
            </button>
          </div>
        </form>
        {loadingUrlPapers ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <SpinnerGap className="size-6 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">
              Loading shared paper list…
            </p>
          </div>
        ) : activePapers.length === 0 ? (
          <div className="py-10">
            {/* Empty state header */}
            <div className="text-center mb-10">
              <BookmarkSimple className="size-8 text-muted-foreground/40 mx-auto mb-3" />
              <h2 className="text-[17px] font-bold text-foreground mb-1">
                Your list is empty
              </h2>
              <p className="text-sm text-muted-foreground mb-5">
                Search for papers and save them, or start with one of these
                landmark works.
              </p>
              <div className="flex items-center justify-center gap-2">
                <Link
                  href="/"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition"
                >
                  <MagnifyingGlass className="size-4" /> Search papers
                </Link>
                <button
                  type="button"
                  onClick={() => setShowImport(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-muted transition"
                >
                  <Upload className="size-4" /> Import BibTeX
                </button>
              </div>
            </div>

            {/* Landmark paper suggestions */}
            <div className="border-t border-border pt-8">
              <p className="text-[12px] font-semibold text-muted-foreground uppercase tracking-wider mb-4">
                Start with a landmark paper
              </p>
              <div className="space-y-0 divide-y divide-border">
                {[
                  {
                    title: "Attention Is All You Need",
                    authors: "Vaswani et al.",
                    year: 2017,
                    field: "AI",
                    doi: "10.65215/2q58a426",
                  },
                  {
                    title:
                      "Highly Accurate Protein Structure Prediction with AlphaFold",
                    authors: "Jumper et al.",
                    year: 2021,
                    field: "Biology",
                    doi: "10.1038/s41586-021-03819-2",
                  },
                  {
                    title:
                      "A Programmable Dual-RNA–Guided DNA Endonuclease in Adaptive Bacterial Immunity",
                    authors: "Jinek et al.",
                    year: 2012,
                    field: "Genetics",
                    doi: "10.1126/science.1225829",
                  },
                  {
                    title:
                      "Observation of Gravitational Waves from a Binary Black Hole Merger",
                    authors: "Abbott et al.",
                    year: 2016,
                    field: "Physics",
                    doi: "10.1103/physrevlett.116.061102",
                  },
                  {
                    title:
                      "Molecular Structure of Nucleic Acids: A Structure for Deoxyribose Nucleic Acid",
                    authors: "Watson & Crick",
                    year: 1953,
                    field: "Biology",
                    doi: "10.1038/171737a0",
                  },
                ].map((paper) => (
                  <Link
                    key={paper.doi}
                    href={`/search?q=${encodeURIComponent(paper.doi)}`}
                    className="flex items-center justify-between gap-4 py-3.5 hover:bg-muted/30 px-2 -mx-2 rounded-lg transition group"
                  >
                    <div className="min-w-0">
                      <p className="text-[13px] font-medium text-foreground line-clamp-1 group-hover:text-primary transition-colors">
                        {paper.title}
                      </p>
                      <p className="text-[12px] text-muted-foreground mt-0.5">
                        {paper.authors} · {paper.year}
                      </p>
                    </div>
                    <span className="shrink-0 text-[11px] font-medium text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                      {paper.field}
                    </span>
                  </Link>
                ))}
              </div>
              <Link
                href="/papers-that-changed-the-world"
                className="mt-4 inline-flex text-[12px] text-primary hover:underline"
              >
                See all landmark papers →
              </Link>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            {/* ── Guest sync banner ── */}
            {!session?.user && activePapers.length > 0 && (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3">
                <p className="text-sm text-foreground">
                  <span className="font-semibold">Your papers are saved locally.</span>{" "}
                  <span className="text-muted-foreground">Sign in to sync to cloud and never lose them.</span>
                </p>
                <button
                  type="button"
                  onClick={() => signIn.social({ provider: "google", callbackURL: "/list" })}
                  className="shrink-0 rounded-lg bg-primary px-3 py-2.5 text-[13px] font-bold text-primary-foreground hover:bg-primary/90 transition-colors"
                >
                  Sign in
                </button>
              </div>
            )}



            {/* ── Saved Papers Table ── */}
            <div className="mt-2 sm:mt-0">
            <Section
              title="Saved Papers"
              icon={BookmarkSimple}
              badge={filteredPapers.length}
              subtitle="The papers you saved — the graph is built from these."
              action={
                <div className="flex flex-wrap items-center gap-2">
                  {session?.user && filteredPapers.length > 0 && (
                    <button
                      onClick={() => { setCrossAnalysisOpen(true); trackEvent("cross_analysis_open", { paperCount: filteredPapers.length }); }}
                      className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-sm font-medium text-foreground hover:bg-muted transition-colors whitespace-nowrap"
                    >
                      <Sparkle className="size-3.5 text-primary" weight="fill" />
                      Cross-Analysis
                    </button>
                  )}
                  <ShareCollectionButton />
                  <FolderSelector />
                </div>
              }
            >
              {activePapers.length > 3 && (
                <div className="relative mb-3">
                  <MagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
                  <input
                    value={listSearch}
                    onChange={e => setListSearch(e.target.value)}
                    placeholder="Search saved papers…"
                    className="w-full rounded-lg border border-border bg-card py-1.5 pl-8 pr-3 text-sm outline-none focus:border-ring focus:ring-1 focus:ring-ring transition"
                  />
                </div>
              )}
              <div className="relative">
                <div
                  className={cn(
                    "divide-y divide-border/0 relative overflow-hidden transition-all duration-500",
                    !showAllPapers && filteredPapers.length > 3 ? "max-h-[260px]" : "max-h-[10000px]"
                  )}
                >
                  {filteredPapers.length === 0 && listSearch ? (
                    <p className="py-6 text-center text-sm text-muted-foreground">No papers match "{listSearch}"</p>
                  ) : null}
                  {filteredPapers.map((sp) => {
                    const w = sp.work;
                    const shortId = openAlexIdToShort(w.id);
                    const authors =
                      w.authorships
                        ?.slice(0, 2)
                        .map((a) => a.author.display_name) ?? [];
                    const moreAuthors = (w.authorships?.length ?? 0) - 2;
                    const journal =
                      w.primary_location?.source?.display_name ?? "";
                    const year = w.publication_year ?? 0;
                    const dotColor = yearDotColor(year);

                    return (
                      <div
                        key={sp.id}
                        className={cn(
                          "group flex items-start justify-between gap-4 py-4 border-b border-border/60 last:border-0",
                          sp.isOptimistic && "opacity-60",
                        )}
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          {sp.isOptimistic ? (
                            <SpinnerGap className="size-2 animate-spin text-primary shrink-0 mt-2" />
                          ) : (
                            <span
                              className="mt-1.5 size-2 rounded-full shrink-0"
                              style={{ background: dotColor }}
                              title={year ? String(year) : "Unknown year"}
                            />
                          )}
                          <div className="min-w-0">
                            <Link
                              href={`/list?v=${shortId}`}
                              scroll={false}
                              className={cn(
                                "text-sm font-medium text-foreground hover:text-primary hover:underline line-clamp-2 leading-snug",
                                sp.isOptimistic && "pointer-events-none",
                              )}
                            >
                              {w.display_name || w.title}
                            </Link>
                            <p className="mt-1 text-[12px] text-muted-foreground line-clamp-1">
                              {sp.isOptimistic ? (
                                <span className="italic text-muted-foreground/60">
                                  Saving…
                                </span>
                              ) : (
                                <>
                                  {authors.join(", ")}
                                  {moreAuthors > 0 && (
                                    <span className="text-muted-foreground/60">
                                      {" "}
                                      +{moreAuthors}
                                    </span>
                                  )}
                                  {year ? ` · ${year}` : ""}
                                  {journal ? ` · ${journal}` : ""}
                                </>
                              )}
                            </p>
                            <p className="mt-0.5 text-[12px] text-muted-foreground/70">
                              {(w.cited_by_count ?? 0).toLocaleString()} citations
                            </p>
                            {sp.notes && (
                              <p className="mt-1.5 text-[11px] text-muted-foreground/80 italic line-clamp-1 border-l-2 border-primary/30 pl-2">
                                {sp.notes}
                              </p>
                            )}
                            {sp.tags && sp.tags.length > 0 && (
                              <div className="flex flex-wrap gap-1 mt-1.5">
                                {sp.tags.map((tag) => (
                                  <span
                                    key={tag}
                                    className="inline-flex items-center gap-0.5 rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary"
                                  >
                                    <Tag className="size-2.5" />
                                    {tag}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Actions */}
                        {!sp.isOptimistic && (
                          <div className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openNote(sp)}
                              title={sp.notes ? "Edit note" : "Add note"}
                              className={cn(
                                "inline-flex size-9 items-center justify-center rounded-md transition",
                                sp.notes || (sp.tags && sp.tags.length > 0)
                                  ? "text-primary hover:bg-primary/10"
                                  : "text-muted-foreground hover:text-foreground hover:bg-muted",
                              )}
                            >
                              <NotePencil className="size-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteSeed(sp.id)}
                              className="inline-flex size-9 items-center justify-center rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition"
                            >
                              <X className="size-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                  
                  {!showAllPapers && activePapers.length > 3 && (
                    <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-card to-transparent pointer-events-none" />
                  )}
                </div>
              </div>
              
              {activePapers.length > 3 && (
                <div className="flex justify-center -mt-3 mb-2 relative z-10">
                  <button 
                    onClick={() => setShowAllPapers(!showAllPapers)}
                    className="text-[12px] font-medium text-foreground hover:bg-muted bg-card px-4 py-2 rounded-full border border-border shadow-sm transition-colors flex items-center gap-1.5"
                  >
                    {showAllPapers ? "Show less" : `View all ${activePapers.length} papers`}
                  </button>
                </div>
              )}

              <div className="flex justify-end items-center gap-2 border-t border-border pt-3 mt-1">
                {!isUrlShared && (
                  <button
                    type="button"
                    onClick={() => setShowImport(true)}
                    className="flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 text-[13px] font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition"
                  >
                    <Upload className="size-3.5" /> Import BibTeX
                  </button>
                )}
                <ExportMenu
                  works={activePapers.map((p) => p.work)}
                  filename="saved-papers"
                />
              </div>
            </Section>

            {crossAnalysisOpen && (
              <CrossAnalysisModal
                papers={filteredPapers}
                open={crossAnalysisOpen}
                onClose={() => setCrossAnalysisOpen(false)}
              />
            )}
            </div>

            <div>
            <Section
              title="Collection Insights"
              icon={ChartBar}
              subtitle="Topic saturation and publication timeline for your saved papers."
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 divide-y md:divide-y-0 md:divide-x divide-border/40">
                <div className="min-h-[200px]">
                  <ConceptMap papers={activePapers} />
                </div>
                <div className="md:pl-4 pt-4 md:pt-0">
                  <PublicationTimeline papers={activePapers} />
                </div>
              </div>
            </Section>
            </div>

            {/* ── Citation Network ── */}
            <div>
            <Section
              title="Citation Network"
              icon={TreeStructure}
              badge={network?.nodes.length ?? undefined}
              subtitle="Saved papers and their neighbours — drag to pan, scroll to zoom, click a node to open it."
              action={
                <div className="flex items-center gap-1 rounded-lg border border-border p-1 bg-muted/40 shrink-0">
                  <button
                    key="focused"
                    type="button"
                    onClick={() => setScope("focused")}
                    className={cn(
                      "rounded px-3 py-1.5 text-xs font-bold transition-all uppercase tracking-wider",
                      scope === "focused"
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    Focused
                  </button>
                  <button
                    key="broad"
                    type="button"
                    onClick={() => setScope("broad")}
                    className={cn(
                      "rounded px-3 py-1.5 text-xs font-bold transition-all uppercase tracking-wider",
                      scope === "broad"
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    Broad
                  </button>
                </div>
              }
            >
              <div className="h-[400px] sm:h-[520px] relative bg-muted/10">
                {loadingNet ? (
                  <div className="flex flex-col items-center justify-center h-full gap-2 text-sm text-muted-foreground">
                    <SpinnerGap className="size-5 animate-spin text-primary" />
                    Building network…
                  </div>
                ) : network ? (
                  <NetworkGraph
                    network={network}
                    highlightIds={activePapers.map((p) => p.id)}
                  />
                ) : (
                  <div className="flex items-center justify-center h-full text-sm text-muted-foreground">
                    Loading…
                  </div>
                )}
              </div>
              {/* Legend */}
              <div className="flex items-center gap-3 flex-wrap mt-3 px-1">
                {[
                  { label: "Saved paper", color: "#6366f1" },
                  { label: "2020+", color: "#f43f5e" },
                  { label: "2015–19", color: "#f97316" },
                  { label: "2010–14", color: "#eab308" },
                  { label: "2000–09", color: "#22c55e" },
                  { label: "1990–99", color: "#06b6d4" },
                  { label: "Pre-1990", color: "#8b5cf6" },
                ].map(({ label, color }) => (
                  <span key={label} className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                    <span className="size-2 rounded-full shrink-0" style={{ background: color }} />
                    {label}
                  </span>
                ))}
              </div>
            </Section>
            </div>

            {/* ── Similar Papers ── */}
            <div>
            <Section
              title="Similar Papers"
              icon={Lightning}
              subtitle="Ranked by shared references with your saved papers. Dot color matches the network graph year scale."
            >
              {loadingNet ? (
                <div className="flex flex-col items-center justify-center py-16 gap-2 text-sm text-muted-foreground">
                  <SpinnerGap className="size-5 animate-spin text-primary" />
                  Calculating recommendations…
                </div>
              ) : similar.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  No similar papers found yet.
                </p>
              ) : (
                <div className="divide-y divide-border/0">
                  {similar.map((node) => (
                    <SimilarCard
                      key={node.id}
                      node={node}
                      onAdd={() =>
                        handleAddPaper({
                          id: node.id,
                          title: node.work.display_name || node.work.title,
                        })
                      }
                    />
                  ))}
                </div>
              )}

              {similar.length > 0 && (
                <div className="flex items-center justify-between border-t border-border pt-3 mt-1">
                  <p className="text-[12px] text-muted-foreground">
                    Showing{" "}
                    <span className="font-medium text-foreground">
                      {similar.length}
                    </span>{" "}
                    of{" "}
                    <span className="font-medium text-foreground">
                      {totalSimilarCount}
                    </span>{" "}
                    similar papers
                  </p>
                  <div className="flex gap-2">
                    {similar.length < totalSimilarCount && (
                      <button
                        type="button"
                        onClick={() => setSimilarLimit((prev) => prev + 10)}
                        className="rounded-lg border border-border px-3.5 py-1.5 text-[13px] font-semibold text-foreground hover:bg-muted transition whitespace-nowrap"
                      >
                        Load more
                      </button>
                    )}
                    <ExportMenu
                      works={similar.map((n) => n.work)}
                      filename="similar-papers"
                    />
                  </div>
                </div>
              )}
            </Section>
            </div>
          </div>
        )}
      </div>

      {/* Notes + Tags modal */}
      <Dialog
        open={!!selectedPaper}
        onClose={() => setSelectedPaper(null)}
        title="Notes & Tags"
        description={
          selectedPaper?.work.display_name || selectedPaper?.work.title
        }
      >
        {/* Notes */}
        <textarea
          autoFocus
          value={noteText}
          onChange={(e) => setNoteText(e.target.value)}
          rows={5}
          placeholder="Write your notes about this paper…"
          className="w-full rounded-lg border border-input bg-background p-3 text-sm outline-none focus:border-primary/40 focus:ring-2 focus:ring-primary/10 resize-none transition"
        />

        {/* Tags */}
        <div className="mt-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-2">
            Tags
          </p>
          {selectedPaper && selectedPaper.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mb-2">
              {selectedPaper.tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 rounded-full bg-primary/10 pl-2.5 pr-1 py-0.5 text-[12px] font-medium text-primary"
                >
                  {tag}
                  <button
                    type="button"
                    onClick={() => removeTag(selectedPaper, tag)}
                    className="size-4 flex items-center justify-center rounded-full hover:bg-primary/20 transition"
                  >
                    <X className="size-2.5" />
                  </button>
                </span>
              ))}
            </div>
          )}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (selectedPaper) addTag(selectedPaper);
            }}
            className="flex gap-2"
          >
            <input
              value={newTag}
              onChange={(e) => setNewTag(e.target.value)}
              placeholder="Add a tag…"
              className="flex-1 rounded-lg border border-input bg-background px-3 py-1.5 text-sm outline-none focus:border-primary/40 transition"
            />
            <button
              type="submit"
              disabled={!newTag.trim()}
              className="rounded-lg border border-border px-3 py-1.5 text-sm font-medium text-foreground hover:bg-muted disabled:opacity-40 transition"
            >
              Add
            </button>
          </form>
        </div>

        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setSelectedPaper(null)}
            className="rounded-lg px-3 py-1.5 text-sm font-medium text-muted-foreground hover:bg-muted transition"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={saveNote}
            className="rounded-lg bg-primary px-3.5 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition"
          >
            Save note
          </button>
        </div>
      </Dialog>
    </div>
  );
}

export default function ListPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center py-32 text-sm text-muted-foreground">
          Loading list…
        </div>
      }
    >
      <ListInner />
    </Suspense>
  );
}
