"use client";

import {
  BookmarkSimple,
  DownloadSimple,
  Lightning,
  MagnifyingGlass,
  Newspaper,
  Plus,
  SpinnerGap,
  TreeStructure,
  X,
} from "@phosphor-icons/react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import { useList } from "@/components/list/list-context";
import { NetworkGraph } from "@/components/network/network-graph";
import { PaperSearchInput } from "@/components/network/paper-search-input";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { useToast } from "@/components/ui/toast";
import { buildNetwork, type NetNode, type Network } from "@/lib/network";
import { getWork, openAlexIdToShort } from "@/lib/openalex";
import {
  formatCitation,
  generateBibTeX,
  generateRIS,
  getListPapers,
  removeFromList,
  updateListPaperNotes,
  updateListPaperTags,
} from "@/lib/storage";
import type { SavedPaper, Work } from "@/lib/types";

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

  function run(format: "bibtex" | "ris" | "apa" | "mla" | "chicago") {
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
            ? "flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1 text-[13px] font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition"
            : "flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-1.5 text-[13px] font-semibold text-primary-foreground hover:bg-primary/90 transition"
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
      <div className="flex items-start justify-between gap-3 mb-3">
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
        {action && <div className="shrink-0">{action}</div>}
      </div>
      {children}
    </section>
  );
}

/* ═══════════════════════════════════════════════════
   Reusable paper row for tables
   ═══════════════════════════════════════════════════ */
function PaperRow({
  node,
  onAdd,
  extraCols,
}: {
  node: NetNode;
  onAdd: () => void;
  extraCols?: React.ReactNode;
}) {
  const w = node.work;
  const shortId = openAlexIdToShort(w.id);
  const author = w.authorships?.[0]?.author.display_name ?? "";
  const journal = w.primary_location?.source?.display_name ?? "";
  return (
    <tr className="group hover:bg-muted/30 transition-colors">
      <td className="px-4 py-2.5 text-center">
        <button
          type="button"
          onClick={onAdd}
          className="inline-flex size-6 items-center justify-center rounded-md bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground transition-all"
        >
          <Plus className="size-3" />
        </button>
      </td>
      <td className="px-4 py-2.5">
        <Link
          href={`/list?v=${shortId}`}
          scroll={false}
          className="text-primary font-medium hover:underline line-clamp-1 text-sm"
        >
          {w.display_name || w.title}
        </Link>
        <p className="text-[13px] text-muted-foreground mt-0.5 line-clamp-1">
          {author}
          {journal ? ` · ${journal}` : ""}
        </p>
      </td>
      <td className="px-4 py-2.5 text-muted-foreground tabular-nums">
        {w.publication_year ?? "—"}
      </td>
      <td className="px-4 py-2.5 text-muted-foreground tabular-nums">
        {(w.cited_by_count ?? 0).toLocaleString()}
      </td>
      {extraCols}
    </tr>
  );
}

/* ═══════════════════════════════════════════════════
   Main list inner component
   ═══════════════════════════════════════════════════ */
function ListInner() {
  const params = useSearchParams();
  const toast = useToast();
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
      toast("Removed saved paper", "info");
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

  const important = network
    ? network.nodes
        .filter(
          (n) =>
            !n.isSeed &&
            !activePapers.some((p) => p.id === n.id) &&
            matchesFilters(n),
        )
        .sort((a, b) => b.importance - a.importance)
        .slice(0, 10)
    : [];

  const similar = network
    ? network.nodes
        .filter(
          (n) =>
            !n.isSeed &&
            !activePapers.some((p) => p.id === n.id) &&
            matchesFilters(n),
        )
        .sort((a, b) => b.similarity - a.similarity)
        .slice(0, 10)
    : [];

  const reviewPapers = network
    ? network.nodes
        .filter(
          (n) =>
            !n.isSeed &&
            !activePapers.some((p) => p.id === n.id) &&
            matchesFilters(n),
        )
        .map((n) => {
          const refs = new Set(
            (n.work.referenced_works ?? []).map(openAlexIdToShort),
          );
          const numCiting = activePapers.filter((p) => refs.has(p.id)).length;
          return { node: n, numCiting };
        })
        .filter((x) => x.numCiting > 0)
        .sort((a, b) => b.numCiting - a.numCiting)
        .slice(0, 10)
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
    updateListPaperTags(
      paper.id,
      paper.tags.filter((t) => t !== tag),
    );
    reload();
  }
  async function removePaper(id: string) {
    removeFromList(id);
    reload();
    toast("Removed from list", "info");
  }

  function handleApplyFilters(e: React.FormEvent) {
    e.preventDefault();
    setKeywords(keywordInput);
    setMinYear(minYearInput);
    setMaxYear(maxYearInput);
    toast("Filters applied", "success");
  }

  /* ── Table header classes ── */
  const TH =
    "px-4 py-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80";

  return (
    <div className="min-h-screen bg-background">
      {/* ── Content ── */}
      <div className="mx-auto max-w-6xl px-6 py-6">
        {loadingUrlPapers ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <SpinnerGap className="size-6 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">
              Loading shared paper list…
            </p>
          </div>
        ) : activePapers.length === 0 ? (
          <EmptyState
            icon={BookmarkSimple}
            title="Your list is empty"
            description="Search for papers and save them to build your reading list."
            action={
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition"
              >
                <MagnifyingGlass className="size-4" /> Search papers
              </Link>
            }
          />
        ) : (
          <div className="flex flex-col gap-6">
            {/* ── Saved Papers Table ── */}
            <Section
              title="Saved Papers"
              icon={BookmarkSimple}
              badge={activePapers.length}
              subtitle="The papers you saved — the graph is built from these."
            >
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted/20">
                      <th className={`${TH} w-[50%]`}>Title</th>
                      <th className={TH}>First Author</th>
                      <th className={TH}>Year</th>
                      <th className={TH}>Cited By</th>
                      <th className={`${TH} text-right w-14`}></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {activePapers.map((sp) => {
                      const w = sp.work;
                      const shortId = openAlexIdToShort(w.id);
                      const author =
                        w.authorships?.[0]?.author.display_name ?? "Unknown";
                      return (
                        <tr
                          key={sp.id}
                          className="group hover:bg-muted/20 transition-colors"
                        >
                          <td className="px-4 py-2.5">
                            <Link
                              href={`/list?v=${shortId}`}
                              scroll={false}
                              className="text-primary font-medium hover:underline line-clamp-1 text-sm"
                            >
                              {w.display_name || w.title}
                            </Link>
                          </td>
                          <td className="px-4 py-2.5 text-muted-foreground">
                            {author}
                          </td>
                          <td className="px-4 py-2.5 text-muted-foreground tabular-nums">
                            {w.publication_year ?? "—"}
                          </td>
                          <td className="px-4 py-2.5 text-muted-foreground tabular-nums">
                            {(w.cited_by_count ?? 0).toLocaleString()}
                          </td>
                          <td className="px-4 py-2.5 text-right">
                            <button
                              type="button"
                              onClick={() => handleDeleteSeed(sp.id)}
                              className="inline-flex size-6 items-center justify-center rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition"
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
              <div className="flex justify-end border-t border-border px-4 py-3">
                <ExportMenu
                  works={activePapers.map((p) => p.work)}
                  filename="saved-papers"
                />
              </div>
            </Section>

            {/* ── Citation Network ── */}
            <Section
              title="Citation Network"
              icon={TreeStructure}
              badge={network?.nodes.length ?? undefined}
              subtitle="Saved papers and their neighbours — drag to pan, scroll to zoom, click a node to open it."
            >
              <div className="h-[520px] relative bg-muted/10">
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
            </Section>

            {/* ── Similar Papers ── */}
            <Section
              title="Similar Papers"
              icon={Lightning}
              subtitle="Papers that tend to cite the same works as your saved papers — biased towards newer literature."
            >
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted/20">
                      <th className={`${TH} w-10`}></th>
                      <th className={`${TH} w-[50%]`}>Paper</th>
                      <th className={TH}>Year</th>
                      <th className={TH}>Cited By</th>
                      <th className={TH}>Score</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {similar.map((node) => (
                      <PaperRow
                        key={node.id}
                        node={node}
                        onAdd={() =>
                          handleAddPaper({
                            id: node.id,
                            title: node.work.display_name || node.work.title,
                          })
                        }
                        extraCols={
                          <td className="px-4 py-2.5 text-muted-foreground tabular-nums">
                            {node.similarity.toFixed(4)}
                          </td>
                        }
                      />
                    ))}
                    {similar.length === 0 && (
                      <tr>
                        <td
                          colSpan={5}
                          className="p-8 text-center text-sm text-muted-foreground"
                        >
                          No similar papers found yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              {similar.length > 0 && (
                <div className="flex justify-end border-t border-border px-4 py-3">
                  <ExportMenu
                    works={similar.map((n) => n.work)}
                    filename="similar-papers"
                  />
                </div>
              )}
            </Section>

            {/* ── Important & Review Papers ── */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <Section
                title="Most Important Papers"
                icon={Lightning}
                subtitle="Ranked by PageRank — typically foundational works."
                className="flex flex-col"
              >
                <div className="overflow-x-auto flex-1">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-border bg-muted/20">
                        <th className={`${TH} w-10`}></th>
                        <th className={`${TH} w-[50%]`}>Paper</th>
                        <th className={TH}>Year</th>
                        <th className={TH}>Cited By</th>
                        <th className={TH}>Rank</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {important.map((node) => (
                        <PaperRow
                          key={node.id}
                          node={node}
                          onAdd={() =>
                            handleAddPaper({
                              id: node.id,
                              title: node.work.display_name || node.work.title,
                            })
                          }
                          extraCols={
                            <td className="px-4 py-2.5 text-muted-foreground tabular-nums">
                              {node.importance.toFixed(4)}
                            </td>
                          }
                        />
                      ))}
                      {important.length === 0 && (
                        <tr>
                          <td
                            colSpan={5}
                            className="p-8 text-center text-sm text-muted-foreground"
                          >
                            No important papers found.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
                {important.length > 0 && (
                  <div className="flex justify-end border-t border-border px-4 py-3">
                    <ExportMenu
                      works={important.map((n) => n.work)}
                      filename="important-papers"
                    />
                  </div>
                )}
              </Section>

              <Section
                title="Review Papers"
                icon={Newspaper}
                subtitle="Papers that cite the most of your saved papers."
                className="flex flex-col"
              >
                <div className="overflow-x-auto flex-1">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-border bg-muted/20">
                        <th className={`${TH} w-10`}></th>
                        <th className={`${TH} w-[50%]`}>Paper</th>
                        <th className={TH}>Year</th>
                        <th className={TH}>Cited By</th>
                        <th className={TH}>Saved</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {reviewPapers.map(({ node, numCiting }) => (
                        <PaperRow
                          key={node.id}
                          node={node}
                          onAdd={() =>
                            handleAddPaper({
                              id: node.id,
                              title: node.work.display_name || node.work.title,
                            })
                          }
                          extraCols={
                            <td className="px-4 py-2.5 font-semibold text-primary tabular-nums">
                              {numCiting}
                            </td>
                          }
                        />
                      ))}
                      {reviewPapers.length === 0 && (
                        <tr>
                          <td
                            colSpan={5}
                            className="p-8 text-center text-sm text-muted-foreground"
                          >
                            No review papers found.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
                {reviewPapers.length > 0 && (
                  <div className="flex justify-end border-t border-border px-4 py-3">
                    <ExportMenu
                      works={reviewPapers.map(({ node }) => node.work)}
                      filename="review-papers"
                    />
                  </div>
                )}
              </Section>
            </div>
          </div>
        )}
      </div>

      {/* Notes modal */}
      <Dialog
        open={!!selectedPaper}
        onClose={() => setSelectedPaper(null)}
        title="Notes"
        description={
          selectedPaper?.work.display_name || selectedPaper?.work.title
        }
      >
        <textarea
          autoFocus
          value={noteText}
          onChange={(e) => setNoteText(e.target.value)}
          rows={6}
          placeholder="Write your notes about this paper…"
          className="w-full rounded-lg border border-input bg-background p-3 text-sm outline-none focus:border-primary/40 focus:ring-2 focus:ring-primary/10 resize-none transition"
        />
        <div className="mt-3 flex justify-end gap-2">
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
