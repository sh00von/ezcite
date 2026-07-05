"use client";

import { useEffect, useState, useCallback, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ChartBar,
  TreeStructure,
  Trash,
  NotePencil,
  Plus,
  BookmarkSimple,
  ArrowSquareOut,
  Quotes,
  Graph,
  X,
  Tag,
  MagnifyingGlass,
  SpinnerGap,
  Export,
  Users,
  Buildings,
  Sparkle,
  Info,
} from "@phosphor-icons/react";
import { PaperSearchInput } from "@/components/network/paper-search-input";
import { NetworkGraph } from "@/components/network/network-graph";
import {
  getListPapers,
  removeFromList,
  updateListPaperNotes,
  updateListPaperTags,
  clearList,
} from "@/lib/storage";
import type { SavedPaper } from "@/lib/types";
import { openAlexIdToShort, getWork } from "@/lib/openalex";
import { buildNetwork, topAuthors, topInstitutions, type Network, type NetNode } from "@/lib/network";
import { PageShell } from "@/components/layout/page-shell";
import { EmptyState } from "@/components/ui/empty-state";
import { Dialog } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import { useDialogs } from "@/components/ui/prompt";
import { useList } from "@/components/list/list-context";

function ListInner() {
  const params = useSearchParams();
  const toast = useToast();
  const { confirm } = useDialogs();
  const { refresh, toggle } = useList();
  const [papers, setPapers] = useState<SavedPaper[]>([]);
  const [mounted, setMounted] = useState(false);
  const [selectedPaper, setSelectedPaper] = useState<SavedPaper | null>(null);
  const [noteText, setNoteText] = useState("");
  const [newTag, setNewTag] = useState("");
  const [network, setNetwork] = useState<Network | null>(null);
  const [loadingNet, setLoadingNet] = useState(false);

  const [urlPapers, setUrlPapers] = useState<SavedPaper[]>([]);
  const [loadingUrlPapers, setLoadingUrlPapers] = useState(false);

  // Filter input states
  const [keywordInput, setKeywordInput] = useState("");
  const [minYearInput, setMinYearInput] = useState("");
  const [maxYearInput, setMaxYearInput] = useState("");
  const [minDistance, setMinDistance] = useState("");
  const [maxDistance, setMaxDistance] = useState("");

  // Applied filter states
  const [keywords, setKeywords] = useState("");
  const [minYear, setMinYear] = useState("");
  const [maxYear, setMaxYear] = useState("");

  const reload = useCallback(() => {
    setPapers(getListPapers());
    refresh();
  }, [refresh]);

  useEffect(() => {
    setMounted(true);
    setPapers(getListPapers());
  }, []);

  // Load shared query parameter papers if present
  useEffect(() => {
    const list1 = params.getAll("ids[]");
    const list2 = params.getAll("ids");
    const list3 = params.get("ids")?.split(",").filter(Boolean) ?? [];
    const list4 = params.get("seeds")?.split(",").filter(Boolean) ?? [];
    const allIds = [...new Set([...list1, ...list2, ...list3, ...list4])].filter(Boolean);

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
  const isUrlShared = urlPapers.length > 0;

  // Build citation graph automatically
  useEffect(() => {
    if (!activePapers.length) {
      setNetwork(null);
      return;
    }
    setLoadingNet(true);
    buildNetwork(activePapers.slice(0, 10).map((p) => p.id))
      .then(setNetwork)
      .catch(() => toast("Could not build graph", "error"))
      .finally(() => setLoadingNet(false));
  }, [activePapers, toast]);

  if (!mounted) return null;

  async function handleDeleteSeed(id: string) {
    if (isUrlShared) {
      setUrlPapers((prev) => prev.filter((p) => p.id !== id));
    } else {
      removeFromList(id);
      reload();
      toast("Removed seed paper", "info");
    }
  }

  async function handleAddPaper(suggestion: { id: string; title: string }) {
    try {
      const w = await getWork(suggestion.id);
      if (isUrlShared) {
        const exists = urlPapers.some((p) => p.id === openAlexIdToShort(w.id));
        if (!exists) {
          setUrlPapers((prev) => [
            ...prev,
            {
              id: openAlexIdToShort(w.id),
              work: w,
              notes: "",
              tags: [],
              savedAt: new Date().toISOString(),
            },
          ]);
        }
      } else {
        toggle(w);
        reload();
      }
      toast(`Added "${w.display_name || w.title}"`, "success");
    } catch {
      toast("Could not fetch paper details", "error");
    }
  }

  const matchesFilters = (node: NetNode) => {
    const year = node.work.publication_year;
    if (minYear && year && year < parseInt(minYear)) return false;
    if (maxYear && year && year > parseInt(maxYear)) return false;

    if (keywords.trim()) {
      const q = keywords.toLowerCase();
      const titleMatch = (node.work.title || node.work.display_name || "").toLowerCase().includes(q);
      const abstractMatch = (node.work.abstract_inverted_index
        ? Object.keys(node.work.abstract_inverted_index).join(" ")
        : ""
      )
        .toLowerCase()
        .includes(q);
      const authorMatch = node.work.authorships?.some((a) => a.author.display_name.toLowerCase().includes(q)) ?? false;
      if (!titleMatch && !abstractMatch && !authorMatch) return false;
    }

    return true;
  };

  const important = network
    ? network.nodes
        .filter((n) => !n.isSeed && !activePapers.some((p) => p.id === n.id) && matchesFilters(n))
        .sort((a, b) => b.importance - a.importance)
        .slice(0, 10)
    : [];

  const similar = network
    ? network.nodes
        .filter((n) => !n.isSeed && !activePapers.some((p) => p.id === n.id) && matchesFilters(n))
        .sort((a, b) => b.similarity - a.similarity)
        .slice(0, 10)
    : [];

  const reviewPapers = network
    ? network.nodes
        .filter((n) => !n.isSeed && !activePapers.some((p) => p.id === n.id) && matchesFilters(n))
        .map((n) => {
          const refs = new Set((n.work.referenced_works ?? []).map(openAlexIdToShort));
          const numCiting = activePapers.filter((p) => refs.has(p.id)).length;
          return { node: n, numCiting };
        })
        .filter((x) => x.numCiting > 0)
        .sort((a, b) => b.numCiting - a.numCiting)
        .slice(0, 10)
    : [];

  const authors = network ? topAuthors(network).slice(0, 10) : [];
  const institutions = network ? topInstitutions(network).slice(0, 10) : [];

  // Extract Top Journals
  const topJournals = network
    ? Object.entries(
        network.nodes.reduce<Record<string, number>>((acc, n) => {
          const src = n.work.primary_location?.source?.display_name;
          if (src) acc[src] = (acc[src] ?? 0) + 1;
          return acc;
        }, {})
      )
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([name, count]) => ({ name, count }))
    : [];

  // Extract Top Concepts
  const topConcepts = network
    ? Object.entries(
        network.nodes
          .flatMap((n) => n.work.concepts ?? [])
          .reduce<Record<string, number>>((acc, c) => {
            if (c.level <= 2) acc[c.display_name] = (acc[c.display_name] ?? 0) + 1;
            return acc;
          }, {})
      )
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([name, count]) => ({ name, count }))
    : [];

  function openNote(paper: SavedPaper) {
    setSelectedPaper(paper);
    setNoteText(paper.notes);
  }
  function saveNote() {
    if (!selectedPaper) return;
    updateListPaperNotes(selectedPaper.id, noteText);
    setSelectedPaper(null);
    reload();
    toast("Note saved", "success");
  }
  function addTag(paper: SavedPaper) {
    if (!newTag.trim()) return;
    updateListPaperTags(paper.id, [...new Set([...paper.tags, newTag.trim()])]);
    setNewTag("");
    reload();
  }
  function removeTag(paper: SavedPaper, tag: string) {
    updateListPaperTags(paper.id, paper.tags.filter((t) => t !== tag));
    reload();
  }
  async function removePaper(id: string) {
    removeFromList(id);
    reload();
    toast("Removed from list", "info");
  }
  async function handleClear() {
    const ok = await confirm({
      title: "Clear the whole list?",
      description: `This removes all ${papers.length} papers. This cannot be undone.`,
      confirmLabel: "Clear list",
      destructive: true,
    });
    if (!ok) return;
    clearList();
    setNetwork(null);
    reload();
    toast("List cleared", "info");
  }

  function handleApplyFilters(e: React.FormEvent) {
    e.preventDefault();
    setKeywords(keywordInput);
    setMinYear(minYearInput);
    setMaxYear(maxYearInput);
    toast("Filters applied", "success");
  }

  return (
    <PageShell
      title="My List"
      description="Literature review network visualizer and recommendation engine."
      actions={
        isUrlShared ? (
          <button
            type="button"
            onClick={async () => {
              try {
                for (const sp of urlPapers) {
                  toggle(sp.work);
                }
                toast("Imported shared list to My List", "success");
                reload();
                setUrlPapers([]);
              } catch {
                toast("Could not import list", "error");
              }
            }}
            className="flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-colors shadow-sm"
          >
            <Plus className="size-4" /> Save all to list
          </button>
        ) : activePapers.length > 0 ? (
          <>
            <button
              type="button"
              onClick={handleClear}
              className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm font-medium text-muted-foreground hover:text-destructive transition-colors"
            >
              <Trash className="size-4" /> Clear
            </button>
            <Link
              href="/export"
              className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              <Export className="size-4" /> Export
            </Link>
          </>
        ) : null
      }
    >
      {loadingUrlPapers ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3">
          <SpinnerGap className="size-6 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Loading shared paper list…</p>
        </div>
      ) : activePapers.length === 0 ? (
        <EmptyState
          icon={BookmarkSimple}
          title="Your list is empty"
          description="Search for papers and hit “Add” to build your reading list. They'll all collect here."
          action={
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
            >
              <MagnifyingGlass className="size-4" /> Search papers
            </Link>
          }
        />
      ) : (
        <div className="flex flex-col gap-8">

          {/* Seed Papers Section */}
          <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-sm">
            <div className="border-b border-border bg-muted/20 px-5 py-4">
              <h2 className="text-sm font-bold text-foreground">Seed Papers</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-border text-[10px] font-bold uppercase tracking-wider text-muted-foreground bg-muted/10">
                    <th className="px-5 py-3 w-[45%]">Title</th>
                    <th className="px-5 py-3">First Author</th>
                    <th className="px-5 py-3">Year</th>
                    <th className="px-5 py-3">Cited By</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {activePapers.map((sp) => {
                    const w = sp.work;
                    const shortId = openAlexIdToShort(w.id);
                    const author = w.authorships?.[0]?.author.display_name ?? "Unknown";
                    return (
                      <tr key={sp.id} className="hover:bg-muted/10 transition-colors">
                        <td className="px-5 py-3 font-medium text-foreground">
                          <Link href={`/paper/${shortId}`} className="text-primary font-semibold hover:underline line-clamp-2">
                            {w.display_name || w.title}
                          </Link>
                        </td>
                        <td className="px-5 py-3 text-muted-foreground">{author}</td>
                        <td className="px-5 py-3 text-muted-foreground">{w.publication_year ?? "—"}</td>
                        <td className="px-5 py-3 text-muted-foreground">{(w.cited_by_count ?? 0).toLocaleString()}</td>
                        <td className="px-5 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleDeleteSeed(sp.id)}
                            className="rounded-full p-1.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all inline-flex items-center justify-center border border-transparent hover:border-destructive/20"
                          >
                            <X className="size-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Filters & Add Papers Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Paper Filters */}
            <form
              onSubmit={handleApplyFilters}
              className="rounded-2xl border border-border bg-card p-5 shadow-sm flex flex-col justify-between"
            >
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-4 flex items-center gap-1">
                  Paper Filters <Info className="size-3.5 text-muted-foreground/60" />
                </h3>
                <div className="flex flex-col gap-4">
                  <div>
                    <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1 block">
                      Keywords
                    </label>
                    <input
                      type="text"
                      value={keywordInput}
                      onChange={(e) => setKeywordInput(e.target.value)}
                      placeholder="(hello AND world) NOT cruel"
                      className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs outline-none focus:border-ring transition"
                    />
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 items-end">
                    <div>
                      <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1 block">
                        Min Distance
                      </label>
                      <select
                        value={minDistance}
                        onChange={(e) => setMinDistance(e.target.value)}
                        className="w-full rounded-lg border border-input bg-background px-2.5 py-1.5 text-xs outline-none focus:border-ring transition cursor-pointer"
                      >
                        <option value="">—</option>
                        <option value="1">1</option>
                        <option value="2">2</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1 block">
                        Max Distance
                      </label>
                      <select
                        value={maxDistance}
                        onChange={(e) => setMaxDistance(e.target.value)}
                        className="w-full rounded-lg border border-input bg-background px-2.5 py-1.5 text-xs outline-none focus:border-ring transition cursor-pointer"
                      >
                        <option value="">—</option>
                        <option value="2">2</option>
                        <option value="3">3</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1 block">
                        Min Year
                      </label>
                      <input
                        type="text"
                        value={minYearInput}
                        onChange={(e) => setMinYearInput(e.target.value)}
                        placeholder="2015"
                        className="w-full rounded-lg border border-input bg-background px-3 py-1.5 text-xs outline-none focus:border-ring transition"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1 block">
                        Max Year
                      </label>
                      <input
                        type="text"
                        value={maxYearInput}
                        onChange={(e) => setMaxYearInput(e.target.value)}
                        placeholder="2026"
                        className="w-full rounded-lg border border-input bg-background px-3 py-1.5 text-xs outline-none focus:border-ring transition"
                      />
                    </div>
                  </div>
                </div>
              </div>
              <div className="mt-5 flex justify-end">
                <button
                  type="submit"
                  className="rounded-lg bg-primary px-4 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition shadow-sm"
                >
                  Filter
                </button>
              </div>
            </form>

            {/* Add Papers to the Graph */}
            <div className="rounded-2xl border border-border bg-card p-5 shadow-sm flex flex-col justify-between">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-4">
                  Add Papers to the Graph
                </h3>
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1 block">
                    Paper Title or DOI
                  </label>
                  <PaperSearchInput
                    placeholder="Paper title, DOI, PubMed URL, or arXiv URL"
                    onSelect={handleAddPaper}
                  />
                </div>
              </div>
              <div className="mt-5 text-center">
                <button
                  type="button"
                  onClick={() => toast("BibTeX import clicked", "info")}
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  or Import BibTeX file
                </button>
              </div>
            </div>
          </div>

          <div className="text-xs text-muted-foreground italic text-center max-w-3xl mx-auto px-4 mt-2">
            Keep adding interesting papers to the graph from the tables below. The more you add the
            more specific the network will be to your topic. Typically it takes a few iterations of
            adding papers and re-creating the graph before you have exhausted your topic.
          </div>

          {/* Citation Graph Map */}
          <div className="rounded-2xl border border-border bg-card p-5 overflow-hidden shadow-sm">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-4">
              Citation Network Map
            </h3>
            <div className="h-[400px] relative border border-border rounded-xl bg-muted/5 overflow-hidden">
              {loadingNet ? (
                <div className="flex flex-col items-center justify-center h-full gap-2 text-xs text-muted-foreground">
                  <SpinnerGap className="size-6 animate-spin text-primary" />
                  Building citation network graph…
                </div>
              ) : network ? (
                <NetworkGraph network={network} highlightIds={activePapers.map((p) => p.id)} />
              ) : (
                <div className="flex items-center justify-center h-full text-xs text-muted-foreground italic">
                  Loading literature graph…
                </div>
              )}
            </div>
          </div>

          {/* Similar Papers Section */}
          <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-sm">
            <div className="border-b border-border bg-muted/20 px-5 py-4">
              <h2 className="text-sm font-bold text-foreground">Similar Papers</h2>
              <p className="text-[11px] text-muted-foreground mt-0.5 leading-relaxed">
                These are papers which tend to cite the papers you have selected above. They
                normally bias towards newer papers and can help you find the latest literature on
                the topic.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-border text-[10px] font-bold uppercase tracking-wider text-muted-foreground bg-muted/10">
                    <th className="px-5 py-3 w-12 text-center">Add</th>
                    <th className="px-5 py-3 w-[55%]">Paper Details</th>
                    <th className="px-5 py-3">Similarity</th>
                    <th className="px-5 py-3">Cited By</th>
                    <th className="px-5 py-3">Published Year</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {similar.map((node) => {
                    const w = node.work;
                    const shortId = openAlexIdToShort(w.id);
                    const authors = w.authorships?.slice(0, 2).map((a) => a.author.display_name) ?? [];
                    const journal = w.primary_location?.source?.display_name ?? "";
                    return (
                      <tr key={node.id} className="hover:bg-muted/10 transition-colors">
                        <td className="px-5 py-3 text-center">
                          <button
                            type="button"
                            onClick={() => handleAddPaper({ id: node.id, title: w.display_name || w.title })}
                            className="rounded-full p-1 bg-primary/10 border border-primary/20 text-primary hover:bg-primary hover:text-primary-foreground transition-all"
                          >
                            <Plus className="size-3.5" />
                          </button>
                        </td>
                        <td className="px-5 py-3">
                          <Link href={`/paper/${shortId}`} className="text-primary font-semibold hover:underline line-clamp-1">
                            {w.display_name || w.title}
                          </Link>
                          <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-1">
                            {authors.join(", ")}
                          </p>
                          {journal && (
                            <p className="text-[10px] text-muted-foreground/80 mt-0.5 line-clamp-1 italic">
                              ({w.publication_year}) {journal}
                            </p>
                          )}
                        </td>
                        <td className="px-5 py-3 text-muted-foreground font-mono">{node.similarity.toFixed(6)}</td>
                        <td className="px-5 py-3 text-muted-foreground font-mono">{(w.cited_by_count ?? 0).toLocaleString()}</td>
                        <td className="px-5 py-3 text-muted-foreground font-mono">{w.publication_year ?? "—"}</td>
                      </tr>
                    );
                  })}
                  {similar.length === 0 && (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-xs text-muted-foreground italic">
                        No new similar papers found. Add more seeds to bootstrap.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Bottom Side-by-Side Tables */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Most Important Papers */}
            <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-sm flex flex-col">
              <div className="border-b border-border bg-muted/20 px-5 py-4">
                <h2 className="text-sm font-bold text-foreground">Most Important Papers</h2>
                <p className="text-[11px] text-muted-foreground mt-0.5 leading-relaxed">
                  These are the &quot;Most Important&quot; papers as ranked by PageRank. These tend to be
                  the older papers in the field.
                </p>
              </div>
              <div className="overflow-x-auto flex-1">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-border text-[10px] font-bold uppercase tracking-wider text-muted-foreground bg-muted/10">
                      <th className="px-5 py-3 w-12 text-center">Add</th>
                      <th className="px-5 py-3 w-[55%]">Paper Details</th>
                      <th className="px-5 py-3">Cited By</th>
                      <th className="px-5 py-3">Page Rank</th>
                      <th className="px-5 py-3">Year</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {important.map((node) => {
                      const w = node.work;
                      const shortId = openAlexIdToShort(w.id);
                      const authors = w.authorships?.slice(0, 2).map((a) => a.author.display_name) ?? [];
                      const journal = w.primary_location?.source?.display_name ?? "";
                      return (
                        <tr key={node.id} className="hover:bg-muted/10 transition-colors">
                          <td className="px-5 py-3 text-center">
                            <button
                              type="button"
                              onClick={() => handleAddPaper({ id: node.id, title: w.display_name || w.title })}
                              className="rounded-full p-1 bg-primary/10 border border-primary/20 text-primary hover:bg-primary hover:text-primary-foreground transition-all"
                            >
                              <Plus className="size-3.5" />
                            </button>
                          </td>
                          <td className="px-5 py-3">
                            <Link href={`/paper/${shortId}`} className="text-primary font-semibold hover:underline line-clamp-1">
                              {w.display_name || w.title}
                            </Link>
                            <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-1">
                              {authors.join(", ")}
                            </p>
                            {journal && (
                              <p className="text-[10px] text-muted-foreground/80 mt-0.5 line-clamp-1 italic">
                                ({w.publication_year}) {journal}
                              </p>
                            )}
                          </td>
                          <td className="px-5 py-3 text-muted-foreground font-mono">{(w.cited_by_count ?? 0).toLocaleString()}</td>
                          <td className="px-5 py-3 text-muted-foreground font-mono">{node.importance.toFixed(6)}</td>
                          <td className="px-5 py-3 text-muted-foreground font-mono">{w.publication_year ?? "—"}</td>
                        </tr>
                      );
                    })}
                    {important.length === 0 && (
                      <tr>
                        <td colSpan={5} className="p-8 text-center text-xs text-muted-foreground italic">
                          No important papers found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Review Papers */}
            <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-sm flex flex-col">
              <div className="border-b border-border bg-muted/20 px-5 py-4">
                <h2 className="text-sm font-bold text-foreground">Review Papers</h2>
                <p className="text-[11px] text-muted-foreground mt-0.5 leading-relaxed">
                  These papers cite the most papers present in the graph. As a result, there is a high likelihood
                  that these papers are review papers.
                </p>
              </div>
              <div className="overflow-x-auto flex-1">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-border text-[10px] font-bold uppercase tracking-wider text-muted-foreground bg-muted/10">
                      <th className="px-5 py-3 w-12 text-center">Add</th>
                      <th className="px-5 py-3 w-[55%]">Paper Details</th>
                      <th className="px-5 py-3">Cited By</th>
                      <th className="px-5 py-3">Year</th>
                      <th className="px-5 py-3">Citing Seeds</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {reviewPapers.map(({ node, numCiting }) => {
                      const w = node.work;
                      const shortId = openAlexIdToShort(w.id);
                      const authors = w.authorships?.slice(0, 2).map((a) => a.author.display_name) ?? [];
                      const journal = w.primary_location?.source?.display_name ?? "";
                      return (
                        <tr key={node.id} className="hover:bg-muted/10 transition-colors">
                          <td className="px-5 py-3 text-center">
                            <button
                              type="button"
                              onClick={() => handleAddPaper({ id: node.id, title: w.display_name || w.title })}
                              className="rounded-full p-1 bg-primary/10 border border-primary/20 text-primary hover:bg-primary hover:text-primary-foreground transition-all"
                            >
                              <Plus className="size-3.5" />
                            </button>
                          </td>
                          <td className="px-5 py-3">
                            <Link href={`/paper/${shortId}`} className="text-primary font-semibold hover:underline line-clamp-1">
                              {w.display_name || w.title}
                            </Link>
                            <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-1">
                              {authors.join(", ")}
                            </p>
                            {journal && (
                              <p className="text-[10px] text-muted-foreground/80 mt-0.5 line-clamp-1 italic">
                                ({w.publication_year}) {journal}
                              </p>
                            )}
                          </td>
                          <td className="px-5 py-3 text-muted-foreground font-mono">{(w.cited_by_count ?? 0).toLocaleString()}</td>
                          <td className="px-5 py-3 text-muted-foreground font-mono">{w.publication_year ?? "—"}</td>
                          <td className="px-5 py-3 text-muted-foreground font-mono font-semibold text-primary">{numCiting}</td>
                        </tr>
                      );
                    })}
                    {reviewPapers.length === 0 && (
                      <tr>
                        <td colSpan={5} className="p-8 text-center text-xs text-muted-foreground italic">
                          No review papers found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Bottom Grid for Other Aggregations */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mt-6 pt-8 border-t border-border">
            {/* Top Authors */}
            <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
              <h3 className="mb-3 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <Users className="size-3.5 text-muted-foreground/75" /> Top Authors
              </h3>
              <div className="flex flex-col gap-2">
                {authors.length === 0 && <p className="text-xs text-muted-foreground">—</p>}
                {authors.map((a, i) => (
                  <div key={i} className="flex items-center justify-between text-xs py-0.5">
                    <span className="text-foreground truncate max-w-[150px]" title={a.name}>
                      {a.name}
                    </span>
                    <span className="text-muted-foreground shrink-0">{a.papers} papers</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Top Institutions */}
            <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
              <h3 className="mb-3 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <Buildings className="size-3.5 text-muted-foreground/75" /> Top Institutions
              </h3>
              <div className="flex flex-col gap-2">
                {institutions.length === 0 && <p className="text-xs text-muted-foreground">—</p>}
                {institutions.map((a, i) => (
                  <div key={i} className="flex items-center justify-between text-xs py-0.5">
                    <span className="text-foreground truncate max-w-[150px]" title={a.name}>
                      {a.name}
                    </span>
                    <span className="text-muted-foreground shrink-0">{a.papers} papers</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Top Journals */}
            <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
              <h3 className="mb-3 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <BookmarkSimple className="size-3.5 text-muted-foreground/75" /> Top Journals
              </h3>
              <div className="flex flex-col gap-2">
                {topJournals.length === 0 && <p className="text-xs text-muted-foreground">—</p>}
                {topJournals.map((j, i) => (
                  <div key={i} className="flex items-center justify-between text-xs py-0.5">
                    <span className="text-foreground truncate max-w-[150px]" title={j.name}>
                      {j.name}
                    </span>
                    <span className="text-muted-foreground shrink-0">{j.count} papers</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Top Concepts */}
            <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
              <h3 className="mb-3 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <TreeStructure className="size-3.5 text-muted-foreground/75" /> Top Concepts
              </h3>
              <div className="flex flex-col gap-2">
                {topConcepts.length === 0 && <p className="text-xs text-muted-foreground">—</p>}
                {topConcepts.map((c, i) => (
                  <div key={i} className="flex items-center justify-between text-xs py-0.5">
                    <span className="text-foreground truncate max-w-[150px]" title={c.name}>
                      {c.name}
                    </span>
                    <span className="text-muted-foreground shrink-0">{c.count} papers</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Notes modal */}
      <Dialog
        open={!!selectedPaper}
        onClose={() => setSelectedPaper(null)}
        title="Notes"
        description={selectedPaper?.work.display_name || selectedPaper?.work.title}
      >
        <textarea
          autoFocus
          value={noteText}
          onChange={(e) => setNoteText(e.target.value)}
          rows={6}
          placeholder="Write your notes about this paper…"
          className="w-full rounded-lg border border-input bg-background p-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20 resize-none transition whitespace-pre-wrap"
        />
        <div className="mt-3 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setSelectedPaper(null)}
            className="rounded-lg px-3 py-1.5 text-sm font-medium text-muted-foreground hover:bg-muted transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={saveNote}
            className="rounded-lg bg-primary px-3.5 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            Save note
          </button>
        </div>
      </Dialog>
    </PageShell>
  );
}

export default function ListPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center py-32 text-xs text-muted-foreground">
          Loading list…
        </div>
      }
    >
      <ListInner />
    </Suspense>
  );
}
