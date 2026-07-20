"use client";

import {
  ArrowRight,
  BookmarkSimple,
  BookOpen,
  ChartBar,
  CheckCircle,
  FileDoc,
  Lightning,
  MagnifyingGlass,
  NotePencil,
  Quotes,
  Sparkle,
  SpinnerGap,
  Tag,
  TreeStructure,
  Upload,
  X,
} from "@phosphor-icons/react";
import { Dialog } from "@/components/ui/dialog";
import {
  AutoTagPreview,
  type AutoTagResult,
} from "@/components/list/auto-tag-preview";
import dynamic from "next/dynamic";
import Fuse from "fuse.js";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { ImportBibtexDialog } from "@/components/import-bibtex-dialog";
import { FolderSelector } from "@/components/list/folder-selector";
import { CrossAnalysisModal } from "@/components/list/cross-analysis-modal";
import { ExportMenu } from "@/components/list/export-menu";
import { Section } from "@/components/list/section";
import { SimilarCard } from "@/components/list/similar-card";
import { signIn, useSession } from "@/lib/auth/client";
import { ShareCollectionButton } from "@/components/list/share-collection-button";
import { ReferencesPanel } from "@/components/list/references-panel";
import { DeferredRender } from "@/components/deferred-render";
import { useList } from "@/components/list/list-context";
import { useToast } from "@/components/ui/toast";
import {
  buildNetwork,
  getCachedNetwork,
  type NetNode,
  type Network,
} from "@/lib/network";
import { getWork, openAlexIdToShort } from "@/lib/openalex";
import type { SavedPaper } from "@/lib/types";
import { cn } from "@/lib/utils";
import { CollectionSidebar } from "@/components/workspace/collection-sidebar";

const ConceptMap = dynamic(
  () =>
    import("@/components/library/concept-map").then((m) => ({
      default: m.ConceptMap,
    })),
  { ssr: false },
);
const PublicationTimeline = dynamic(
  () =>
    import("@/components/library/publication-timeline").then((m) => ({
      default: m.PublicationTimeline,
    })),
  { ssr: false },
);
const NetworkGraph = dynamic(
  () =>
    import("@/components/network/network-graph").then((m) => ({
      default: m.NetworkGraph,
    })),
  { ssr: false },
);
import {
  notesToMarkdown,
  notesToText,
  notesToDocx,
  downloadBlob,
} from "@/lib/notes-export";

function yearDotColor(year: number): string {
  if (!year) return "#94a3b8";
  if (year >= 2020) return "#f43f5e";
  if (year >= 2015) return "#f97316";
  if (year >= 2010) return "#eab308";
  if (year >= 2000) return "#22c55e";
  if (year >= 1990) return "#06b6d4";
  return "#8b5cf6";
}

/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
   Main list inner component
   â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */
function ListInner() {
  const params = useSearchParams();
  const router = useRouter();
  const toast = useToast();
  const {
    refresh,
    add,
    activeCollection,
    collections,
    setActiveCollectionId,
    createFolder,
    updateNotes,
    updateTags,
    removePaper,
    loading: listLoading,
  } = useList();
  const [papers, setPapers] = useState<SavedPaper[]>([]);
  const [listSearch, setListSearch] = useState("");
  const [crossAnalysisOpen, setCrossAnalysisOpen] = useState(false);
  const [network, setNetwork] = useState<Network | null>(null);
  const [loadingNet, setLoadingNet] = useState(false);
  const [similarLimit, setSimilarLimit] = useState(10);
  const [urlPapers, setUrlPapers] = useState<SavedPaper[]>([]);
  const [loadingUrlPapers, setLoadingUrlPapers] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [showAllPapers, setShowAllPapers] = useState(false);
  const [scope, setScope] = useState<"focused" | "broad">("focused");
  const [graphWanted, setGraphWanted] = useState(false);
  const [inlineNoteId, setInlineNoteId] = useState<string | null>(null);
  const [inlineNoteText, setInlineNoteText] = useState("");
  const [savingNote, setSavingNote] = useState(false);
  const [onboardingInput, setOnboardingInput] = useState("");
  const [onboardingLoading, setOnboardingLoading] = useState(false);
  const [listTab, setListTab] = useState<"papers" | "references">("papers");
  const [exportingNotes, setExportingNotes] = useState(false);
  const [exportNotesOpen, setExportNotesOpen] = useState(false);
  const [autoTagging, setAutoTagging] = useState<string | null>(null); // paperId or "batch"
  const [autoTagResults, setAutoTagResults] = useState<AutoTagResult[] | null>(
    null,
  );
  const [onboardingModalOpen, setOnboardingModalOpen] = useState(false);
  const [onboardingColName, setOnboardingColName] = useState("");
  const [onboardingColLoading, setOnboardingColLoading] = useState(false);

  const { data: session, isPending } = useSession();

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
      router.replace(`/library?${next.toString()}`, { scroll: false });
    }
  }, [activeCollection, params, router]);

  useEffect(() => {
    setPapers(activeCollection?.papers || []);
  }, [activeCollection]);

  // Show onboarding modal for first-time signed-in users with no collections
  useEffect(() => {
    if (!session || listLoading || collections.length > 0) return;
    if (typeof window === "undefined") return;
    const seen = localStorage.getItem("EzyCite:hasSeenLibraryWelcome");
    if (!seen) setOnboardingModalOpen(true);
  }, [session, listLoading, collections.length]);

  async function handleOnboardingCreate() {
    const name = onboardingColName.trim() || "My Research";
    setOnboardingColLoading(true);
    try {
      await createFolder(name);
      localStorage.setItem("EzyCite:hasSeenLibraryWelcome", "true");
      setOnboardingModalOpen(false);
      router.push("/search");
    } finally {
      setOnboardingColLoading(false);
    }
  }

  function handleOnboardingSkip() {
    localStorage.setItem("EzyCite:hasSeenLibraryWelcome", "true");
    setOnboardingModalOpen(false);
  }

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
            readingStatus: "unread",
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
  const librarySearch = useMemo(
    () =>
      new Fuse(
        activePapers.map((paper) => ({
          paper,
          title: paper.work.title || paper.work.display_name || "",
          authors:
            paper.work.authorships
              ?.map((authorship) => authorship.author.display_name)
              .join(" ") ?? "",
          venue: paper.work.primary_location?.source?.display_name ?? "",
          doi: paper.work.doi ?? "",
          tags: paper.tags.join(" "),
          notes: paper.notes ?? "",
          concepts:
            paper.work.concepts
              ?.map((concept) => concept.display_name)
              .join(" ") ?? "",
        })),
        {
          keys: [
            { name: "title", weight: 0.45 },
            { name: "authors", weight: 0.2 },
            { name: "venue", weight: 0.1 },
            { name: "tags", weight: 0.1 },
            { name: "concepts", weight: 0.1 },
            { name: "doi", weight: 0.03 },
            { name: "notes", weight: 0.02 },
          ],
          threshold: 0.38,
          ignoreLocation: true,
          minMatchCharLength: 2,
        },
      ),
    [activePapers],
  );
  const filteredPapers = listSearch.trim()
    ? librarySearch.search(listSearch.trim()).map((result) => result.item.paper)
    : activePapers;
  const isUrlShared = urlPapers.length > 0;

  const runAutoTag = async (paperIds: string[]) => {
    if (!activeCollection) return;
    const key = paperIds.length === 1 ? paperIds[0] : "batch";
    setAutoTagging(key);
    try {
      const res = await fetch("/api/library/auto-tag", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ collectionId: activeCollection.id, paperIds }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        toast(err.error ?? "Auto-tag failed", "error");
        return;
      }
      const { results } = (await res.json()) as {
        results: { paperId: string; tags: string[] }[];
      };
      const previewResults: AutoTagResult[] = results
        .map((r) => {
          const paper = activeCollection.papers.find((p) => p.id === r.paperId);
          return {
            paperId: r.paperId,
            suggestedTags: r.tags,
            existingTags: paper?.tags ?? [],
          };
        })
        .filter((r) => r.suggestedTags.length > 0);

      if (previewResults.length === 0) {
        toast("No tags could be generated for these papers.", "info");
        return;
      }
      setAutoTagResults(previewResults);
    } catch {
      toast("Auto-tag failed", "error");
    } finally {
      setAutoTagging(null);
    }
  };

  const applyAutoTags = async (
    updates: { paperId: string; tags: string[] }[],
  ) => {
    await Promise.all(
      updates.map(({ paperId, tags }) => updateTags(paperId, tags)),
    );
    setAutoTagResults(null);
    toast(
      `Tags applied to ${updates.length} paper${updates.length !== 1 ? "s" : ""}.`,
      "success",
    );
  };

  // Build citation graph automatically (debounced by 1.5s to avoid duplicate API calls when adding multiple papers).
  // Deferred until the network/similar sections scroll near the viewport, so the saved list paints first.
  useEffect(() => {
    if (!graphWanted) return;
    if (!activePapers.length) {
      setNetwork(null);
      return;
    }

    const seedIds = activePapers.slice(0, 10).map((p) => p.id);

    // Check cache synchronously – if hit, render immediately with no spinner/debounce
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
  }, [activePapers, scope, toast, graphWanted]);

  // Reset similar limit when network changes
  useEffect(() => {
    setSimilarLimit(10);
  }, [network]);

  async function handleDeleteSeed(id: string) {
    if (isUrlShared) {
      setUrlPapers((prev) => prev.filter((p) => p.id !== id));
    } else {
      removePaper(id);
      refresh();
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
      toast("Paper is already in your library", "info");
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
      readingStatus: "unread",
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
        readingStatus: "unread",
      };

      if (isUrlShared) {
        setUrlPapers((prev) =>
          prev.map((p) => (p.id === shortId ? realPaper : p)),
        );
      } else {
        // Save to DB (add-only, never removes)
        await add(w);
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

  const matchesFilters = (_node: NetNode) => true;

  async function setReadingStatus(
    paperId: string,
    status: SavedPaper["readingStatus"],
  ) {
    if (!activeCollection) return;
    setPapers((prev) =>
      prev.map((p) => (p.id === paperId ? { ...p, readingStatus: status } : p)),
    );
    await fetch("/api/library/papers", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        collectionId: activeCollection.id,
        paperId,
        readingStatus: status,
      }),
    });
    refresh();
  }

  function openInlineNote(sp: SavedPaper) {
    setInlineNoteId(sp.id);
    setInlineNoteText(sp.notes);
  }

  async function saveInlineNote(paperId: string) {
    setSavingNote(true);
    await updateNotes(paperId, inlineNoteText);
    setSavingNote(false);
    setInlineNoteId(null);
    toast("Note saved", "success");
  }

  async function handleOnboardingAdd() {
    const raw = onboardingInput.trim();
    if (!raw) return;
    setOnboardingLoading(true);
    const id = raw
      .replace(/^https?:\/\/openalex\.org\//i, "")
      .replace(/^https?:\/\/doi\.org\//i, "")
      .trim();
    try {
      await handleAddPaper({ id, title: "Loading…" });
      setOnboardingInput("");
    } catch {
      toast(
        "Could not find that paper. Try an OpenAlex ID (W…) or DOI.",
        "error",
      );
    }
    setOnboardingLoading(false);
  }

  const doneCount = activePapers.filter(
    (p) => p.readingStatus === "done" || p.readingStatus === "cited",
  ).length;
  const readingCount = activePapers.filter(
    (p) => p.readingStatus === "reading",
  ).length;
  const readProgress =
    activePapers.length > 0
      ? Math.round(
          ((doneCount + readingCount * 0.5) / activePapers.length) * 100,
        )
      : 0;
  const notesCount = activePapers.filter((p) => p.notes?.trim()).length;

  // Data-driven "what to do next" guidance: collect → read → note → draft.
  const nextStep = (() => {
    if (activePapers.length === 0 || isUrlShared) return null;
    if (doneCount + readingCount === 0)
      return {
        tab: "papers" as const,
        text: "Start reading — click a paper's Unread badge to mark it as in progress.",
        cta: null,
      };
    if (notesCount === 0)
      return {
        tab: "papers" as const,
        text: "As you read, jot a short note per paper using the pencil icon.",
        cta: null,
      };
    if (doneCount > 0) return null;
    return null;
  })();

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

  function openPaper(id: string) {
    const next = new URLSearchParams(params.toString());
    next.set("v", id);
    router.push(`/library?${next.toString()}`, { scroll: false });
  }

  if (!isPending && !session) {
    return (
      <div className="min-h-[75vh] flex flex-col items-center justify-center px-6 text-center">
        <div className="flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary mb-4">
          <BookmarkSimple className="size-7" weight="fill" />
        </div>
        <h1 className="text-xl font-black tracking-tight text-foreground mb-2">
          Access your library
        </h1>
        <p className="text-sm text-muted-foreground max-w-sm mb-6 leading-relaxed">
          Create collections, save papers, take notes, and explore similar
          works. Sign in to your account to get started.
        </p>
        <button
          type="button"
          onClick={() =>
            signIn.social({ provider: "google", callbackURL: "/library" })
          }
          className="press flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-bold text-primary-foreground hover:bg-primary/90 transition-colors shadow-sm"
        >
          Sign in with Google
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-background">
      {showImport && (
        <ImportBibtexDialog
          onClose={() => setShowImport(false)}
          onImported={(count) => {
            refresh();
            if (count > 0)
              toast(
                `Imported ${count} paper${count !== 1 ? "s" : ""} to your library`,
                "success",
              );
            setShowImport(false);
          }}
        />
      )}

      {/* ── First-time sign-in onboarding modal ── */}
      <Dialog
        open={onboardingModalOpen}
        onClose={handleOnboardingSkip}
        className="max-w-md"
      >
        <div className="pt-2 pb-1">
          <div className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary mb-4">
            <BookmarkSimple className="size-6" weight="fill" />
          </div>
          <h2 className="text-lg font-bold text-foreground mb-1">
            Welcome, {session?.user.name?.split(" ")[0] ?? "researcher"}!
          </h2>
          <p className="text-sm text-muted-foreground mb-5 leading-relaxed">
            Start by naming your first collection — a focused workspace for one topic or project.
          </p>
          <label className="block text-xs font-semibold text-foreground mb-1.5">
            Collection name
          </label>
          <input
            autoFocus
            value={onboardingColName}
            onChange={(e) => setOnboardingColName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleOnboardingCreate()}
            placeholder="e.g. Climate Change, My Thesis, ML Papers…"
            className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15 mb-3"
          />
          <button
            type="button"
            onClick={handleOnboardingCreate}
            disabled={onboardingColLoading}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-bold text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-60"
          >
            {onboardingColLoading ? (
              <SpinnerGap className="size-4 animate-spin" />
            ) : (
              <MagnifyingGlass className="size-4" />
            )}
            Create collection &amp; search
          </button>
          <button
            type="button"
            onClick={handleOnboardingSkip}
            className="w-full mt-2 py-2 text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            Skip for now
          </button>
        </div>
      </Dialog>

      {/* ── Content ── */}
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 py-6 lg:grid lg:grid-cols-[minmax(0,1fr)_250px] lg:items-start lg:gap-6">
        <div className="min-w-0">
          {loadingUrlPapers ? (
            <div className="flex flex-col items-center justify-center py-20 gap-3">
              <SpinnerGap className="size-6 animate-spin text-primary" />
              <p className="text-sm text-muted-foreground">
                Loading shared paper library...
              </p>
            </div>
          ) : (isPending || (session?.user && listLoading)) &&
            activePapers.length === 0 ? (
            /* Skeleton while auth check or DB fetch is in flight */
            <div className="flex flex-col gap-5">
              <div className="rounded-xl border border-border bg-card overflow-hidden">
                <div className="px-4 pt-4 pb-3 border-b border-border">
                  <div className="h-5 w-36 rounded-md bg-muted animate-pulse mb-2" />
                  <div className="h-1.5 w-28 rounded-full bg-muted animate-pulse" />
                </div>
                <div className="flex border-b border-border px-1">
                  {[60, 48, 72].map((w, i) => (
                    <div key={i} className="px-4 py-2.5">
                      <div
                        className={`h-3 rounded bg-muted animate-pulse`}
                        style={{ width: w }}
                      />
                    </div>
                  ))}
                </div>
                <div className="px-4 py-3 space-y-4">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="flex items-start gap-3 py-1">
                      <div className="mt-2 size-2 rounded-full bg-muted animate-pulse shrink-0" />
                      <div className="flex-1 space-y-1.5">
                        <div
                          className="h-3.5 rounded bg-muted animate-pulse"
                          style={{ width: `${70 + ((i * 7) % 25)}%` }}
                        />
                        <div className="h-3 rounded bg-muted animate-pulse w-40" />
                      </div>
                      <div className="h-7 w-20 rounded-full bg-muted animate-pulse shrink-0" />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : !isPending && activePapers.length === 0 ? (
            <div className="py-10">
              {/* Empty state header — onboarding first */}
              <div className="text-center mb-10">
                <BookmarkSimple className="size-8 text-muted-foreground/40 mx-auto mb-3" />
                <h2 className="text-[17px] font-bold text-foreground mb-1">
                  Start your literature review
                </h2>
                <p className="text-sm text-muted-foreground mb-5 max-w-sm mx-auto leading-relaxed">
                  Already have a paper from your supervisor or a key reference?
                  Paste its DOI or OpenAlex link — we'll find it and build the
                  field around it.
                </p>
                <div className="flex items-center gap-2 max-w-md mx-auto mb-4">
                  <input
                    value={onboardingInput}
                    onChange={(e) => setOnboardingInput(e.target.value)}
                    onKeyDown={(e) =>
                      e.key === "Enter" && handleOnboardingAdd()
                    }
                    placeholder="Paste a DOI or OpenAlex ID (e.g. W2741809807)"
                    className="min-w-0 flex-1 rounded-lg border border-input bg-background px-3 py-2.5 text-base sm:text-sm outline-none focus:border-ring focus:ring-1 focus:ring-ring transition"
                  />
                  <button
                    type="button"
                    onClick={handleOnboardingAdd}
                    disabled={!onboardingInput.trim() || onboardingLoading}
                    className="press inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60 transition"
                  >
                    {onboardingLoading ? (
                      <SpinnerGap className="size-4 animate-spin" />
                    ) : (
                      <MagnifyingGlass className="size-4" />
                    )}
                    Add
                  </button>
                </div>
                <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                  <span>or</span>
                  <Link href="/" className="text-primary hover:underline">
                    search by topic
                  </Link>
                  <span>·</span>
                  <button
                    type="button"
                    onClick={() => setShowImport(true)}
                    className="text-primary hover:underline"
                  >
                    import BibTeX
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
                  See all landmark papers â†'
                </Link>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-5">
              {/* Guest sync banner */}
              {!session?.user && activePapers.length > 0 && (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3">
                  <p className="text-sm text-foreground">
                    <span className="font-semibold">Papers saved locally.</span>{" "}
                    <span className="text-muted-foreground">
                      Sign in to sync to the cloud.
                    </span>
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      signIn.social({
                        provider: "google",
                        callbackURL: "/library",
                      })
                    }
                    className="press shrink-0 rounded-lg bg-primary px-3 py-2 text-[13px] font-bold text-primary-foreground hover:bg-primary/90 transition-colors"
                  >
                    Sign in
                  </button>
                </div>
              )}

              {/* Saved Papers section */}
              <div>
                {/* Google Docs add-on hint */}
                {activePapers.length > 0 && (
                  <div className="mb-4 flex items-center gap-3 rounded-xl border border-primary/25 bg-primary/[0.05] px-4 py-3">
                    <FileDoc className="size-5 text-primary shrink-0" />
                    <p className="flex-1 text-[13px] text-foreground leading-relaxed">
                      <span className="font-semibold">New:</span> Cite these
                      papers directly in Google Docs — insert citations at your
                      cursor with an auto-updating bibliography.{" "}
                      <Link
                        href="/google-docs-addon"
                        className="font-medium text-primary hover:underline whitespace-nowrap"
                      >
                        Set up the add-on →
                      </Link>
                    </p>
                  </div>
                )}

                {/* Section header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-0 pt-2 pb-3">
                  <div>
                    <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                      <BookmarkSimple className="size-4 text-primary" />
                      Saved Papers
                      <span className="text-[13px] font-normal text-muted-foreground">
                        ({activePapers.length})
                      </span>
                    </h2>
                    {/* Reading progress inline */}
                    {activePapers.length > 0 && (
                      <div className="mt-2 flex items-center gap-2">
                        <div className="h-1.5 w-28 rounded-full bg-muted overflow-hidden">
                          <div
                            className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                            style={{ width: `${readProgress}%` }}
                          />
                        </div>
                        <span className="text-[11px] text-muted-foreground">
                          {doneCount} completed · {readingCount} reading ·{" "}
                          {activePapers.length - doneCount - readingCount} to
                          read
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {session?.user && filteredPapers.length > 0 && (
                      <>
                        <button
                          onClick={() => {
                            setCrossAnalysisOpen(true);
                          }}
                          className="flex items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted transition-colors whitespace-nowrap"
                        >
                          <Sparkle
                            className="size-3.5 text-primary"
                            weight="fill"
                          />
                          Cross-Analysis
                        </button>
                        <button
                          type="button"
                          disabled={autoTagging === "batch"}
                          onClick={() =>
                            runAutoTag(filteredPapers.map((p) => p.id))
                          }
                          className="flex items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted transition-colors whitespace-nowrap disabled:opacity-60"
                        >
                          {autoTagging === "batch" ? (
                            <SpinnerGap className="size-3.5 animate-spin text-primary" />
                          ) : (
                            <Tag className="size-3.5 text-primary" />
                          )}
                          Auto-tag All
                        </button>
                      </>
                    )}
                    {session?.user && notesCount > 0 && !isUrlShared && (
                      <div className="relative">
                        <button
                          type="button"
                          disabled={exportingNotes}
                          onClick={() => setExportNotesOpen((o) => !o)}
                          className="flex items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted transition-colors whitespace-nowrap disabled:opacity-60"
                        >
                          {exportingNotes ? (
                            <SpinnerGap className="size-3.5 animate-spin text-primary" />
                          ) : (
                            <NotePencil className="size-3.5 text-primary" />
                          )}
                          Export Notes
                        </button>
                        {exportNotesOpen && (
                          <>
                            <div
                              className="fixed inset-0 z-10"
                              onClick={() => setExportNotesOpen(false)}
                            />
                            <div className="absolute right-0 top-full mt-1 z-20 flex flex-col min-w-[140px] rounded-lg border border-border bg-background shadow-lg py-1">
                              {(
                                [
                                  ["docx", "Word (.docx)"],
                                  ["md", "Markdown"],
                                  ["txt", "Plain text"],
                                ] as const
                              ).map(([fmt, label]) => (
                                <button
                                  key={fmt}
                                  type="button"
                                  onClick={async () => {
                                    setExportNotesOpen(false);
                                    setExportingNotes(true);
                                    try {
                                      if (fmt === "docx")
                                        downloadBlob(
                                          await notesToDocx(
                                            activePapers,
                                            "apa",
                                          ),
                                          "notes.docx",
                                        );
                                      else if (fmt === "md")
                                        downloadBlob(
                                          new Blob(
                                            [
                                              notesToMarkdown(
                                                activePapers,
                                                "apa",
                                              ),
                                            ],
                                            { type: "text/markdown" },
                                          ),
                                          "notes.md",
                                        );
                                      else
                                        downloadBlob(
                                          new Blob(
                                            [notesToText(activePapers, "apa")],
                                            { type: "text/plain" },
                                          ),
                                          "notes.txt",
                                        );
                                    } finally {
                                      setExportingNotes(false);
                                    }
                                  }}
                                  className="px-3 py-2 text-xs text-left text-foreground hover:bg-muted transition-colors"
                                >
                                  {label}
                                </button>
                              ))}
                            </div>
                          </>
                        )}
                      </div>
                    )}
                    <ShareCollectionButton />
                    <FolderSelector />
                  </div>
                </div>

                {/* Tab switcher */}
                <div className="flex items-center overflow-x-auto border-b border-border px-0">
                  {[
                    {
                      key: "papers" as const,
                      label: "Papers",
                      icon: BookmarkSimple,
                      count: activePapers.length,
                    },
                    {
                      key: "references" as const,
                      label: "References",
                      icon: Quotes,
                      count: null,
                    },
                  ].map((t) => (
                    <button
                      key={t.key}
                      type="button"
                      onClick={() => setListTab(t.key)}
                      className={cn(
                        "flex shrink-0 items-center gap-1.5 border-b-2 px-3.5 py-2.5 text-xs font-semibold transition-colors",
                        listTab === t.key
                          ? "border-primary text-foreground"
                          : "border-transparent text-muted-foreground hover:text-foreground",
                      )}
                    >
                      <t.icon
                        className={cn(
                          "size-3.5",
                          listTab === t.key && "text-primary",
                        )}
                      />
                      {t.label}
                      {typeof t.count === "number" && t.count > 0 && (
                        <span
                          className={cn(
                            "rounded-full px-1.5 py-px text-[10px] font-bold tabular-nums",
                            listTab === t.key
                              ? "bg-primary/10 text-primary"
                              : "bg-muted text-muted-foreground",
                          )}
                        >
                          {t.count}
                        </span>
                      )}
                    </button>
                  ))}
                </div>

                {/* Next-step guidance — only when it points somewhere other than the current tab */}
                {nextStep && nextStep.tab !== listTab && (
                  <button
                    type="button"
                    onClick={() => setListTab(nextStep.tab)}
                    className="group flex w-full items-center justify-between gap-3 border-b border-border bg-primary/[0.04] px-4 py-2 text-left transition-colors hover:bg-primary/[0.08]"
                  >
                    <span className="text-[12px] text-muted-foreground">
                      <span className="font-semibold text-foreground">
                        Next step:
                      </span>{" "}
                      {nextStep.text}
                    </span>
                    {nextStep.cta && (
                      <span className="inline-flex shrink-0 items-center gap-1 text-[12px] font-semibold text-primary">
                        {nextStep.cta}
                        <ArrowRight className="size-3 transition-transform group-hover:translate-x-0.5" />
                      </span>
                    )}
                  </button>
                )}

                {/* References tab */}
                {listTab === "references" && (
                  <div className="p-4">
                    <ReferencesPanel works={activePapers.map((p) => p.work)} />
                  </div>
                )}

                {/* Papers tab */}
                {listTab === "papers" && (
                  <div className="px-4 pt-3 pb-2">
                    {/* Search */}
                    {activePapers.length > 3 && (
                      <div className="relative mb-3">
                        <MagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
                        <input
                          value={listSearch}
                          onChange={(e) => setListSearch(e.target.value)}
                          placeholder="Search saved papers..."
                          className="w-full rounded-lg border border-border bg-background py-2 sm:py-1.5 pl-8 pr-3 text-base sm:text-sm outline-none focus:border-ring focus:ring-1 focus:ring-ring transition"
                        />
                      </div>
                    )}

                    {/* Paper rows */}
                    <div className="relative">
                      <div
                        className={cn(
                          "divide-y divide-border/60 relative overflow-hidden transition-all duration-500",
                          !showAllPapers && filteredPapers.length > 3
                            ? "max-h-[260px]"
                            : "max-h-[10000px]",
                        )}
                      >
                        {filteredPapers.length === 0 && listSearch && (
                          <p className="py-6 text-center text-sm text-muted-foreground">
                            No papers match &ldquo;{listSearch}&rdquo;
                          </p>
                        )}
                        {filteredPapers.map((sp) => {
                          const w = sp.work;
                          const authors =
                            w.authorships
                              ?.slice(0, 2)
                              .map((a) => a.author.display_name) ?? [];
                          const moreAuthors = (w.authorships?.length ?? 0) - 2;
                          const journal =
                            w.primary_location?.source?.display_name ?? "";
                          const year = w.publication_year ?? 0;
                          const readingStatus = sp.readingStatus ?? "unread";

                          return (
                            <div
                              key={sp.id}
                              className={cn(
                                "group flex flex-col border-border/60",
                                sp.isOptimistic && "opacity-60",
                              )}
                            >
                              <div className="flex items-start justify-between gap-3 py-3">
                                {/* Year dot */}
                                <div className="mt-1.5 shrink-0">
                                  {sp.isOptimistic ? (
                                    <SpinnerGap className="size-2 animate-spin text-primary" />
                                  ) : (
                                    <span
                                      className="block size-2 rounded-full"
                                      style={{ background: yearDotColor(year) }}
                                      title={
                                        year ? String(year) : "Unknown year"
                                      }
                                    />
                                  )}
                                </div>

                                {/* Title + meta */}
                                <div className="min-w-0 flex-1">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      !sp.isOptimistic && openPaper(sp.id)
                                    }
                                    className={cn(
                                      "text-sm font-medium text-foreground hover:text-primary hover:underline line-clamp-2 leading-snug text-left transition-colors",
                                      sp.isOptimistic && "pointer-events-none",
                                    )}
                                  >
                                    {w.display_name || w.title}
                                  </button>
                                  <p className="mt-0.5 text-[12px] text-muted-foreground line-clamp-1">
                                    {sp.isOptimistic ? (
                                      <span className="italic opacity-60">
                                        Saving...
                                      </span>
                                    ) : (
                                      <>
                                        {authors.join(", ")}
                                        {moreAuthors > 0 && (
                                          <span className="opacity-60">
                                            {" "}
                                            +{moreAuthors}
                                          </span>
                                        )}
                                        {year ? ` · ${year}` : ""}
                                        {journal ? ` · ${journal}` : ""}
                                      </>
                                    )}
                                  </p>
                                  {!sp.isOptimistic &&
                                    (w.cited_by_count ?? 0) > 0 && (
                                      <p className="text-[11px] text-muted-foreground/60">
                                        {(
                                          w.cited_by_count ?? 0
                                        ).toLocaleString()}{" "}
                                        citations
                                      </p>
                                    )}
                                  {sp.tags && sp.tags.length > 0 && (
                                    <div className="flex flex-wrap gap-1 mt-1">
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

                                {/* Actions */}
                                {!sp.isOptimistic && (
                                  <div className="flex shrink-0 items-center gap-1 sm:gap-0.5">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const next =
                                          readingStatus === "unread"
                                            ? "reading"
                                            : readingStatus === "reading"
                                              ? "done"
                                              : readingStatus === "done"
                                                ? "cited"
                                                : "unread";
                                        setReadingStatus(sp.id, next);
                                      }}
                                      title={
                                        readingStatus === "unread"
                                          ? "Mark as reading"
                                          : readingStatus === "reading"
                                            ? "Mark as read"
                                            : readingStatus === "done"
                                              ? "Mark as cited"
                                              : "Mark as to read"
                                      }
                                      className={cn(
                                        "press inline-flex h-9 sm:h-7 items-center gap-1 rounded-full px-3 sm:px-2.5 text-[11px] sm:text-[10px] font-bold transition-colors duration-200",
                                        readingStatus === "done" &&
                                          "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/25",
                                        readingStatus === "cited" &&
                                          "bg-sky-500/15 text-sky-700 dark:text-sky-400 hover:bg-sky-500/25",
                                        readingStatus === "reading" &&
                                          "bg-amber-500/15 text-amber-700 dark:text-amber-400 hover:bg-amber-500/25",
                                        readingStatus === "unread" &&
                                          "bg-muted text-muted-foreground hover:bg-muted/80 hover:text-foreground",
                                      )}
                                    >
                                      {readingStatus === "done" ||
                                      readingStatus === "cited" ? (
                                        <CheckCircle className="size-3.5 sm:size-3" />
                                      ) : readingStatus === "reading" ? (
                                        <BookOpen className="size-3.5 sm:size-3" />
                                      ) : (
                                        <BookmarkSimple className="size-3.5 sm:size-3" />
                                      )}
                                      {readingStatus === "cited"
                                        ? "Cited"
                                        : readingStatus === "done"
                                          ? "Read"
                                          : readingStatus === "reading"
                                            ? "Reading"
                                            : "To read"}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        inlineNoteId === sp.id
                                          ? setInlineNoteId(null)
                                          : openInlineNote(sp)
                                      }
                                      title={
                                        sp.notes ? "Edit note" : "Add note"
                                      }
                                      className={cn(
                                        "press inline-flex size-9 sm:size-8 items-center justify-center rounded-md transition",
                                        sp.notes
                                          ? "text-primary hover:bg-primary/10"
                                          : "text-muted-foreground hover:text-foreground hover:bg-muted",
                                      )}
                                    >
                                      <NotePencil className="size-4 sm:size-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      disabled={autoTagging === sp.id}
                                      onClick={() => runAutoTag([sp.id])}
                                      title="Auto-tag with AI"
                                      className="press inline-flex size-9 sm:size-8 items-center justify-center rounded-md text-muted-foreground hover:text-primary hover:bg-primary/10 transition disabled:opacity-60"
                                    >
                                      {autoTagging === sp.id ? (
                                        <SpinnerGap className="size-4 sm:size-3.5 animate-spin" />
                                      ) : (
                                        <Tag className="size-4 sm:size-3.5" />
                                      )}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteSeed(sp.id)}
                                      className="press inline-flex size-9 sm:size-8 items-center justify-center rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition"
                                      title="Remove paper"
                                    >
                                      <X className="size-4 sm:size-3.5" />
                                    </button>
                                  </div>
                                )}
                              </div>

                              {/* Inline note */}
                              {!sp.isOptimistic &&
                                (inlineNoteId === sp.id ? (
                                  <div className="ml-5 mb-3 flex flex-col gap-1.5">
                                    <textarea
                                      autoFocus
                                      value={inlineNoteText}
                                      onChange={(e) =>
                                        setInlineNoteText(e.target.value)
                                      }
                                      rows={3}
                                      placeholder="What did they do? What did they find? Why does it matter?"
                                      className="w-full rounded-lg border border-input bg-background px-3 py-2 text-base sm:text-sm outline-none focus:border-primary/40 focus:ring-2 focus:ring-primary/10 resize-none transition"
                                    />
                                    <div className="flex gap-2">
                                      <button
                                        type="button"
                                        onClick={() => saveInlineNote(sp.id)}
                                        disabled={savingNote}
                                        className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-70 transition"
                                      >
                                        {savingNote && (
                                          <SpinnerGap className="size-3 animate-spin" />
                                        )}
                                        {savingNote ? "Saving..." : "Save"}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setInlineNoteId(null)}
                                        disabled={savingNote}
                                        className="rounded-lg border border-border px-3 py-1 text-xs font-medium text-muted-foreground hover:bg-muted transition"
                                      >
                                        Cancel
                                      </button>
                                    </div>
                                  </div>
                                ) : sp.notes ? (
                                  <button
                                    type="button"
                                    onClick={() => openInlineNote(sp)}
                                    className="ml-5 mb-3 text-left text-[11px] text-muted-foreground/80 italic border-l-2 border-primary/30 pl-2 hover:text-foreground transition line-clamp-2"
                                  >
                                    {sp.notes}
                                  </button>
                                ) : null)}
                            </div>
                          );
                        })}

                        {!showAllPapers && activePapers.length > 3 && (
                          <div className="absolute bottom-0 left-0 right-0 h-20 bg-gradient-to-t from-card to-transparent pointer-events-none" />
                        )}
                      </div>
                    </div>

                    {/* Show more */}
                    {activePapers.length > 3 && (
                      <div className="flex justify-center mt-1 mb-1 relative z-10">
                        <button
                          onClick={() => setShowAllPapers(!showAllPapers)}
                          className="press text-[12px] font-medium text-foreground hover:bg-muted bg-card px-4 py-2 rounded-full border border-border shadow-sm transition-colors"
                        >
                          {showAllPapers
                            ? "Show less"
                            : `View all ${activePapers.length} papers`}
                        </button>
                      </div>
                    )}

                    {/* Footer actions */}
                    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2 border-t border-border pt-3 mt-2">
                      <Link
                        href="/google-docs-addon"
                        className="text-xs text-muted-foreground hover:text-primary transition-colors"
                      >
                        Or cite directly in Google Docs →
                      </Link>
                      <div className="flex justify-end items-center gap-2">
                        {!isUrlShared && (
                          <button
                            type="button"
                            onClick={() => setShowImport(true)}
                            className="flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition"
                          >
                            <Upload className="size-3.5" /> Import BibTeX
                          </button>
                        )}
                        <ExportMenu
                          works={activePapers.map((p) => p.work)}
                          filename="saved-papers"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {crossAnalysisOpen && (
                <CrossAnalysisModal
                  papers={filteredPapers}
                  open={crossAnalysisOpen}
                  onClose={() => setCrossAnalysisOpen(false)}
                />
              )}

              {autoTagResults && (
                <AutoTagPreview
                  results={autoTagResults}
                  onConfirm={applyAutoTags}
                  onClose={() => setAutoTagResults(null)}
                />
              )}

              <DeferredRender minHeight={280}>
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
              </DeferredRender>

              {/* Citation Network */}
              <DeferredRender
                minHeight={520}
                onVisible={() => setGraphWanted(true)}
              >
                <Section
                  title="Citation Network"
                  icon={TreeStructure}
                  badge={network?.nodes.length ?? undefined}
                  subtitle="Saved papers and their neighbours – drag to pan, scroll to zoom, click a node to open it."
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
                        Building network...
                      </div>
                    ) : network ? (
                      <NetworkGraph
                        network={network}
                        highlightIds={activePapers.map((p) => p.id)}
                      />
                    ) : (
                      <div className="flex items-center justify-center h-full text-sm text-muted-foreground">
                        Loading...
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
                      <span
                        key={label}
                        className="flex items-center gap-1.5 text-[11px] text-muted-foreground"
                      >
                        <span
                          className="size-2 rounded-full shrink-0"
                          style={{ background: color }}
                        />
                        {label}
                      </span>
                    ))}
                  </div>
                </Section>
              </DeferredRender>

              {/* Similar Papers */}
              <DeferredRender
                minHeight={320}
                onVisible={() => setGraphWanted(true)}
              >
                <Section
                  title="Similar Papers"
                  icon={Lightning}
                  subtitle="Ranked by shared references with your saved papers. Dot color matches the network graph year scale."
                >
                  {loadingNet ? (
                    <div className="flex flex-col items-center justify-center py-16 gap-2 text-sm text-muted-foreground">
                      <SpinnerGap className="size-5 animate-spin text-primary" />
                      Calculating recommendations...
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
                          onOpen={() => openPaper(node.id)}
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
              </DeferredRender>
            </div>
          )}
        </div>
        <CollectionSidebar />
      </div>
    </div>
  );
}

export default function ListPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center py-32 text-sm text-muted-foreground">
          Loading library...
        </div>
      }
    >
      <ListInner />
    </Suspense>
  );
}
