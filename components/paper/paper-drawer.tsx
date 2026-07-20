"use client";

import {
  ArrowSquareOut,
  Article,
  BookmarkSimple,
  BookOpen,
  CalendarBlank,
  Check,
  CheckCircle,
  Copy,
  Export,
  Lock,
  LockOpen,
  Plus,
  Quotes,
  Sparkle,
  SpinnerGap,
  Tag,
  Users,
  X,
} from "@phosphor-icons/react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { useList } from "@/components/list/list-context";
import { ExportModal } from "@/components/paper/export-modal";
import { useToast } from "@/components/ui/toast";
import { signIn, useSession } from "@/lib/auth/client";
import {
  getCitingWorks,
  getWork,
  getWorksByIds,
  openAlexIdToShort,
  reconstructAbstract,
} from "@/lib/openalex";
import type { Work } from "@/lib/types";
import { cn, safeExternalUrl } from "@/lib/utils";

function PaperDrawerContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const { data: session } = useSession();
  const id = searchParams.get("v");

  const toast = useToast();
  const { ids, toggle, activeCollection, updateNotes, refresh } = useList();
  const [work, setWork] = useState<Work | null>(null);
  const [refs, setRefs] = useState<Work[]>([]);
  const [citing, setCiting] = useState<Work[]>([]);
  const [refsPage, setRefsPage] = useState(1);
  const [citingPage, setCitingPage] = useState(1);
  const [loadingMoreRefs, setLoadingMoreRefs] = useState(false);
  const [loadingMoreCiting, setLoadingMoreCiting] = useState(false);
  const [tab, setTab] = useState<"references" | "citations">("references");
  const [summaryPanelOpen, setSummaryPanelOpen] = useState(false);
  const [summary, setSummary] = useState<{
    contribution: string;
    method: string;
    result: string;
    limitation: string;
  } | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryError, setSummaryError] = useState("");
  const [summaryUsage, setSummaryUsage] = useState<{
    used: number;
    remaining: number;
    limit: number;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingNote, setSavingNote] = useState(false);
  const [noteSaved, setNoteSaved] = useState(false);
  const [loadingTab, setLoadingTab] = useState(false);
  const [error, setError] = useState("");
  const [exportOpen, setExportOpen] = useState(false);
  const [citeCopied, setCiteCopied] = useState(false);
  const [notesValue, setNotesValue] = useState("");
  const [manualAbstract, setManualAbstract] = useState("");
  const [showAbstractInput, setShowAbstractInput] = useState(false);

  // Quick Breakdown cycling loader state
  const [summaryStatusIdx, setSummaryStatusIdx] = useState(0);
  const [summaryProgress, setSummaryProgress] = useState(0);
  const summaryStatusTimer = useRef<ReturnType<typeof setInterval> | null>(
    null,
  );
  const summaryProgressTimer = useRef<ReturnType<typeof setInterval> | null>(
    null,
  );
  const summaryRef = useRef<HTMLElement>(null);

  const BREAKDOWN_STEPS = [
    { icon: "📄", text: "Reading the paper abstract…" },
    { icon: "🔍", text: "Identifying the main contribution…" },
    { icon: "🧪", text: "Analysing the methodology…" },
    { icon: "📊", text: "Extracting key results…" },
    { icon: "⚠️", text: "Noting limitations…" },
    { icon: "✨", text: "Polishing the breakdown…" },
  ];

  const workShortId = work ? openAlexIdToShort(work.id) : "";
  const isSaved = ids.has(workShortId);
  const savedPaper = isSaved
    ? activeCollection?.papers.find((p) => p.id === workShortId)
    : null;

  function buildApa(w: Work): string {
    const authors = (w.authorships ?? [])
      .slice(0, 6)
      .map((a) => {
        const parts = a.author.display_name.split(" ");
        const last = parts.pop() ?? a.author.display_name;
        const initials = parts.map((p) => p[0] + ".").join(" ");
        return initials ? `${last}, ${initials}` : last;
      })
      .join(", ");
    const et = (w.authorships?.length ?? 0) > 6 ? ", et al." : "";
    const year = w.publication_year ? `(${w.publication_year})` : "";
    const title = w.display_name || w.title || "Untitled";
    const journal = w.primary_location?.source?.display_name ?? "";
    const doi = w.doi ? `https://doi.org/${w.doi}` : "";
    return [
      authors + et,
      year,
      title + ".",
      journal ? `*${journal}*.` : "",
      doi,
    ]
      .filter(Boolean)
      .join(" ");
  }

  async function handleCite() {
    if (!work) return;
    const citation = buildApa(work);
    await navigator.clipboard.writeText(citation);
    setCiteCopied(true);
    toast("APA citation copied to clipboard", "success");
    setTimeout(() => setCiteCopied(false), 2000);
  }

  async function handleCycleStatus() {
    if (!savedPaper || !activeCollection) return;
    const order = ["unread", "reading", "done", "cited"] as const;
    const next = order[(order.indexOf(savedPaper.readingStatus ?? "unread") + 1) % order.length];
    await fetch("/api/library/papers", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ collectionId: activeCollection.id, paperId: workShortId, readingStatus: next }),
    });
    refresh();
  }

  function closeDrawer() {
    const params = new URLSearchParams(searchParams);
    params.delete("v");
    router.push(`${pathname}?${params.toString()}`, { scroll: false });
  }

  useEffect(() => {
    setNotesValue(savedPaper?.notes ?? "");
  }, [savedPaper?.notes, workShortId]);

  useEffect(() => {
    if (!id) {
      setWork(null);
      return;
    }

    let isMounted = true;

    async function load() {
      setLoading(true);
      setError("");
      setRefs([]);
      setCiting([]);
      setTab("references");
      setSummary(null);
      setSummaryError("");
      setSummaryPanelOpen(false);
      setManualAbstract("");
      setShowAbstractInput(false);
      setRefsPage(1);
      setCitingPage(1);
      try {
        const data = await getWork(id as string);
        if (!isMounted) return;
        setWork(data);
        setLoading(false);

        setLoadingTab(true);
        const refPromise = data.referenced_works?.length
          ? getWorksByIds(
              data.referenced_works.slice(0, 20).map(openAlexIdToShort),
            )
          : Promise.resolve([]);

        const citingPromise = getCitingWorks(data.id, 1, 20);

        const [refWorks, citingWorks] = await Promise.all([
          refPromise,
          citingPromise,
        ]);
        if (!isMounted) return;
        setRefs(refWorks);
        setCiting(citingWorks);
      } catch {
        if (!isMounted) return;
        setError("Could not load paper.");
      } finally {
        if (isMounted) {
          setLoading(false);
          setLoadingTab(false);
        }
      }
    }

    const timer = setTimeout(() => {
      load();
    }, 50);

    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [id]);

  // Cycling loader for Quick Breakdown
  useEffect(() => {
    if (summaryLoading) {
      setSummaryStatusIdx(0);
      setSummaryProgress(0);

      summaryStatusTimer.current = setInterval(() => {
        setSummaryStatusIdx((i) => (i + 1) % BREAKDOWN_STEPS.length);
      }, 2000);

      const DURATION = 12000;
      const TICK = 80;
      let elapsed = 0;
      summaryProgressTimer.current = setInterval(() => {
        elapsed += TICK;
        const pct = 90 * (1 - Math.exp(-3 * (elapsed / DURATION)));
        setSummaryProgress(Math.min(pct, 90));
      }, TICK);
    } else {
      if (summaryStatusTimer.current) clearInterval(summaryStatusTimer.current);
      if (summaryProgressTimer.current)
        clearInterval(summaryProgressTimer.current);
      if (summary) setSummaryProgress(100);
    }
    return () => {
      if (summaryStatusTimer.current) clearInterval(summaryStatusTimer.current);
      if (summaryProgressTimer.current)
        clearInterval(summaryProgressTimer.current);
    };
  }, [summaryLoading]);

  async function handleSummarize() {
    if (!work) return;
    setSummaryLoading(true);
    setSummaryError("");
    try {
      const abstract =
        reconstructAbstract(work.abstract_inverted_index) ||
        manualAbstract.trim();
      if (!abstract) {
        setSummaryError(
          "This paper does not have an abstract available for AI summarization.",
        );
        setSummaryLoading(false);
        return;
      }
      const authors = (work.authorships ?? [])
        .slice(0, 5)
        .map((a) => a.author.display_name)
        .join(", ");
      const res = await fetch("/api/paper/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          paperId: workShortId,
          title: work.display_name || work.title,
          abstract: abstract || "",
          authors,
          year: work.publication_year,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSummaryError(data.error || "Failed to generate summary");
      } else {
        setSummary(data);
        // Refresh usage count
        fetch("/api/paper/summarize")
          .then((r) => r.json())
          .then((d) => setSummaryUsage(d))
          .catch(() => {});
      }
    } catch {
      setSummaryError("Failed to generate summary");
    } finally {
      setSummaryLoading(false);
    }
  }

  async function loadMoreRefs() {
    if (!work || !work.referenced_works) return;
    setLoadingMoreRefs(true);
    const nextPage = refsPage + 1;
    const startIndex = refsPage * 20;
    const endIndex = startIndex + 20;
    const nextIds = work.referenced_works
      .slice(startIndex, endIndex)
      .map(openAlexIdToShort);

    if (nextIds.length > 0) {
      try {
        const moreRefs = await getWorksByIds(nextIds);
        setRefs((prev) => [...prev, ...moreRefs]);
        setRefsPage(nextPage);
      } catch (e) {
        toast("Failed to load more references", "error");
      }
    }
    setLoadingMoreRefs(false);
  }

  async function loadMoreCiting() {
    if (!work) return;
    setLoadingMoreCiting(true);
    const nextPage = citingPage + 1;
    try {
      const moreCiting = await getCitingWorks(work.id, nextPage, 20);
      setCiting((prev) => [...prev, ...moreCiting]);
      setCitingPage(nextPage);
    } catch (e) {
      toast("Failed to load more citations", "error");
    }
    setLoadingMoreCiting(false);
  }

  const isLoading =
    loading || (!!id && (!work || openAlexIdToShort(work.id) !== id));

  const hasMoreRefs = work?.referenced_works
    ? refs.length < work.referenced_works.length
    : false;
  const hasMoreCiting =
    work?.cited_by_count != null ? citing.length < work.cited_by_count : false;

  if (!id) return null;

  return (
    <>
      {/* Backdrop overlay */}
      <div
        className="fixed inset-0 z-[100] bg-black/30 backdrop-blur-[1px] animate-in fade-in duration-150 lg:hidden"
        onClick={closeDrawer}
      />

      {/* Drawer panel */}
      <div className="fixed inset-y-0 right-0 z-[101] flex w-full max-w-4xl xl:max-w-[560px] flex-col border-l border-border bg-card shadow-2xl animate-in slide-in-from-right duration-150 ease-out">
        {/* Header toolbar */}
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-border px-4">
          <h2 className="text-sm font-semibold">Paper Details</h2>
          <button
            type="button"
            onClick={closeDrawer}
            aria-label="Close paper inspector"
            className="flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Content area */}
        <div className="flex-1 overflow-y-auto p-6">
          {isLoading ? (
            <div className="flex flex-col gap-8 animate-pulse">
              <div>
                <div className="h-8 w-3/4 rounded-lg bg-muted mb-4" />
                <div className="flex gap-2">
                  <div className="h-9 w-20 rounded-lg bg-muted" />
                  <div className="h-9 w-24 rounded-lg bg-muted" />
                  <div className="h-9 w-20 rounded-lg bg-muted" />
                </div>
              </div>
              <div className="flex gap-4">
                <div className="h-5 w-28 rounded bg-muted" />
                <div className="h-5 w-24 rounded bg-muted" />
                <div className="h-5 w-32 rounded bg-muted" />
              </div>
              <div>
                <div className="h-4 w-24 rounded bg-muted mb-3" />
                <div className="space-y-2.5">
                  <div className="h-4 w-full rounded bg-muted" />
                  <div className="h-4 w-5/6 rounded bg-muted" />
                </div>
              </div>
              <div>
                <div className="h-4 w-24 rounded bg-muted mb-3" />
                <div className="space-y-2.5">
                  <div className="h-4 w-full rounded bg-muted" />
                  <div className="h-4 w-full rounded bg-muted" />
                  <div className="h-4 w-4/5 rounded bg-muted" />
                </div>
              </div>
            </div>
          ) : error || !work ? (
            <div className="flex flex-col items-center justify-center py-20">
              <p className="text-sm text-destructive">
                {error || "This paper could not be loaded."}
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-8">
              {/* Header Title & Actions */}
              <div>
                <h1 className="text-xl font-bold leading-tight text-primary mb-4">
                  {work.display_name || work.title}
                </h1>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    data-analytics="drawer_save_paper"
                    onClick={async () => {
                      const now = await toggle(work);
                      toast(
                        now ? "Saved to your library" : "Removed from library",
                        now ? "success" : "info",
                      );
                    }}
                    className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors ${
                      isSaved
                        ? "border-primary/30 bg-primary/10 text-primary font-semibold"
                        : "border-border text-muted-foreground hover:text-foreground hover:bg-muted"
                    }`}
                  >
                    <BookmarkSimple
                      weight={isSaved ? "fill" : "regular"}
                      className="size-3.5"
                    />
                    {isSaved ? "Saved" : "Save"}
                  </button>

                  {isSaved && savedPaper && (() => {
                    const rs = savedPaper.readingStatus ?? "unread";
                    return (
                      <button
                        type="button"
                        onClick={handleCycleStatus}
                        title="Cycle reading status"
                        className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors ${
                          rs === "done" ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-400"
                          : rs === "cited" ? "border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-800 dark:bg-sky-950/30 dark:text-sky-400"
                          : rs === "reading" ? "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-400"
                          : "border-border text-muted-foreground hover:text-foreground hover:bg-muted"
                        }`}
                      >
                        {rs === "done" || rs === "cited" ? <CheckCircle className="size-3.5" /> : rs === "reading" ? <BookOpen className="size-3.5" /> : <BookmarkSimple className="size-3.5" />}
                        {rs === "cited" ? "Cited" : rs === "done" ? "Read" : rs === "reading" ? "Reading" : "Unread"}
                      </button>
                    );
                  })()}

                  <button
                    type="button"
                    data-analytics="drawer_export_paper"
                    onClick={() => setExportOpen(true)}
                    className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                  >
                    <Export className="size-3.5" />
                    Export
                  </button>

                  <button
                    type="button"
                    data-analytics="drawer_cite_paper"
                    onClick={handleCite}
                    className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors ${
                      citeCopied
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : "border-border text-muted-foreground hover:text-foreground hover:bg-muted"
                    }`}
                  >
                    {citeCopied ? (
                      <Check className="size-3.5" weight="bold" />
                    ) : (
                      <Copy className="size-3.5" />
                    )}
                    {citeCopied ? "Copied!" : "Cite"}
                  </button>

                  {(() => {
                    const pdfUrl = safeExternalUrl(
                      work.primary_location?.pdf_url ||
                      work.open_access?.oa_url,
                    );
                    const landingUrl = safeExternalUrl(
                      work.primary_location?.landing_page_url,
                    );
                    const doiUrl = safeExternalUrl(
                      work.doi ? `https://doi.org/${work.doi}` : null,
                    );
                    const externalUrl = pdfUrl || landingUrl || doiUrl;
                    if (!externalUrl) return null;
                    return (
                      <a
                        href={externalUrl}
                        data-analytics="drawer_open_paper"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
                      >
                        <ArrowSquareOut className="size-3.5" />
                        {pdfUrl ? "Open PDF" : "Open"}
                      </a>
                    );
                  })()}
                </div>
              </div>

              {/* Meta information row */}
              <div className="flex flex-wrap items-center gap-4 text-sm">
                {work.open_access?.is_oa ? (
                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-600">
                    <LockOpen weight="fill" className="size-3.5" /> Open Access
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 font-medium text-muted-foreground">
                    <Lock className="size-3.5" /> Closed Access
                  </span>
                )}
                {work.publication_year && (
                  <span className="flex items-center gap-1 text-muted-foreground">
                    <CalendarBlank className="size-3.5" />{" "}
                    {work.publication_year}
                  </span>
                )}
                {work.cited_by_count != null && (
                  <span className="flex items-center gap-1 text-muted-foreground">
                    <Quotes className="size-3.5" />{" "}
                    {work.cited_by_count.toLocaleString()} citations
                  </span>
                )}
                {work.primary_location?.source?.display_name && (
                  <span className="flex items-center gap-1 text-muted-foreground">
                    <BookOpen className="size-3.5" />{" "}
                    {work.primary_location.source.display_name}
                  </span>
                )}
              </div>

              {/* Authors */}
              {work.authorships && work.authorships.length > 0 && (
                <section>
                  <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                    <Users className="size-3.5" /> Authors
                  </h3>
                  <div className="flex flex-col gap-1.5">
                    {work.authorships.map((a, i) => (
                      <div key={i} className="text-sm">
                        {a.author.id ? (
                          <Link
                            href={`?${new URLSearchParams({ ...Object.fromEntries(searchParams.entries()), author: openAlexIdToShort(a.author.id) }).toString()}`}
                            scroll={false}
                            className="font-medium text-primary underline decoration-primary/40 hover:decoration-primary transition-colors mr-1.5"
                          >
                            {a.author.display_name}
                          </Link>
                        ) : (
                          <span className="font-medium text-foreground mr-1.5">
                            {a.author.display_name}
                          </span>
                        )}
                        {a.institutions?.[0] && (
                          <span className="text-muted-foreground">
                            {a.institutions[0].display_name}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Abstract */}
              {(() => {
                const abstract = reconstructAbstract(
                  work.abstract_inverted_index,
                );
                if (abstract) {
                  return (
                    <section>
                      <h2 className="mb-2 flex items-center gap-1.5 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                        <Article className="size-3.5" /> Abstract
                      </h2>
                      <p className="text-sm leading-relaxed text-foreground/80">
                        {abstract}
                      </p>
                    </section>
                  );
                }
                return (
                  <section>
                    <h2 className="mb-2 flex items-center gap-1.5 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                      <Article className="size-3.5" /> Abstract
                    </h2>
                    {manualAbstract && !showAbstractInput ? (
                      <div className="flex flex-col gap-2">
                        <p className="text-sm leading-relaxed text-foreground/80">
                          {manualAbstract}
                        </p>
                        <button
                          type="button"
                          onClick={() => setShowAbstractInput(true)}
                          className="self-start text-xs text-muted-foreground hover:text-foreground underline transition-colors"
                        >
                          Edit
                        </button>
                      </div>
                    ) : showAbstractInput ? (
                      <div className="flex flex-col gap-2">
                        <textarea
                          autoFocus
                          value={manualAbstract}
                          onChange={(e) => setManualAbstract(e.target.value)}
                          placeholder="Paste the abstract here to enable Quick Breakdown…"
                          rows={5}
                          className="w-full resize-none rounded-lg border border-border bg-muted/30 px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-ring focus:ring-1 focus:ring-ring transition"
                        />
                        <button
                          type="button"
                          onClick={() => setShowAbstractInput(false)}
                          className="self-start rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition"
                        >
                          Save
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <p className="text-sm text-muted-foreground italic">
                          No abstract available.
                        </p>
                        <button
                          type="button"
                          onClick={() => setShowAbstractInput(true)}
                          className="text-xs font-medium text-primary hover:underline transition-colors"
                        >
                          + Add manually
                        </button>
                      </div>
                    )}
                  </section>
                );
              })()}

              {/* Concepts */}
              {work.concepts && work.concepts.length > 0 && (
                <section>
                  <h2 className="mb-2 flex items-center gap-1.5 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                    <Tag className="size-3.5" /> Topics &amp; Concepts
                  </h2>
                  <div className="flex flex-wrap gap-2">
                    {work.concepts
                      .filter((c) => c.level <= 2)
                      .slice(0, 8)
                      .map((c) => (
                        <span
                          key={c.id}
                          className="rounded-full border border-border bg-muted/50 px-3 py-1 text-sm font-medium text-foreground"
                        >
                          {c.display_name}
                        </span>
                      ))}
                  </div>
                </section>
              )}

              {/* Notes — always visible */}
              <section className="flex flex-col gap-2">
                <h2 className="flex items-center gap-1.5 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                  <Article className="size-3.5" /> Notes
                </h2>
                {isSaved ? (
                  <>
                    <textarea
                      value={notesValue}
                      onChange={(e) => {
                        if (e.target.value.length <= 2000) {
                          setNotesValue(e.target.value);
                          setNoteSaved(false);
                        }
                      }}
                      placeholder="What did they do? What did they find? Why does it matter?"
                      rows={4}
                      maxLength={2000}
                      className="w-full resize-none rounded-lg border border-border bg-muted/30 px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-ring focus:ring-1 focus:ring-ring transition"
                    />
                    <div className="flex items-center justify-between">
                      {notesValue.length > 1800 && (
                        <p className="text-xs text-muted-foreground">
                          {notesValue.length}/2000
                        </p>
                      )}
                      <button
                        type="button"
                        disabled={
                          savingNote || notesValue === (savedPaper?.notes ?? "")
                        }
                        onClick={async () => {
                          setSavingNote(true);
                          await updateNotes(workShortId, notesValue);
                          setSavingNote(false);
                          setNoteSaved(true);
                        }}
                        className="ml-auto inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition"
                      >
                        {savingNote ? (
                          <SpinnerGap className="size-3 animate-spin" />
                        ) : noteSaved ? (
                          <Check className="size-3" weight="bold" />
                        ) : null}
                        {savingNote
                          ? "Saving…"
                          : noteSaved
                            ? "Saved!"
                            : "Save note"}
                      </button>
                    </div>
                  </>
                ) : (
                  <p className="text-sm text-muted-foreground italic">
                    Save this paper to your library to add notes.
                  </p>
                )}
              </section>

              {/* Inline Quick Breakdown panel */}
              {summaryPanelOpen && (
                <section
                  ref={summaryRef}
                  className="rounded-xl border border-border bg-muted/30 overflow-hidden"
                >
                  <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-muted/40">
                    <div className="flex items-center gap-2">
                      <Sparkle className="size-4 text-primary" weight="fill" />
                      <span className="text-sm font-bold">Quick Breakdown</span>
                      <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-amber-600 dark:text-amber-400">
                        Beta
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSummaryPanelOpen(false)}
                      className="flex size-7 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                    >
                      <X className="size-4" />
                    </button>
                  </div>

                  <div className="p-4">
                    {summaryLoading ? (
                      <div className="flex flex-col items-center justify-center py-8 gap-4 px-2">
                        <div className="relative flex size-10 items-center justify-center rounded-xl bg-primary/10">
                          <Sparkle
                            className="size-5 text-primary animate-pulse"
                            weight="fill"
                          />
                          <span className="absolute inset-0 rounded-xl ring-2 ring-primary/30 animate-ping" />
                        </div>
                        <div className="text-center flex flex-col items-center gap-1">
                          <p
                            key={summaryStatusIdx}
                            className="text-sm font-medium text-foreground animate-fade-in-up"
                          >
                            <span className="mr-1.5">
                              {BREAKDOWN_STEPS[summaryStatusIdx].icon}
                            </span>
                            {BREAKDOWN_STEPS[summaryStatusIdx].text}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            may take ~10 s
                          </p>
                        </div>
                        <div className="w-full max-w-[200px]">
                          <div className="h-1 w-full rounded-full bg-muted overflow-hidden">
                            <div
                              className="h-full rounded-full bg-primary transition-all duration-100 ease-out"
                              style={{ width: `${summaryProgress}%` }}
                            />
                          </div>
                          <div className="mt-1 flex justify-between text-[10px] text-muted-foreground">
                            <span>
                              Step{" "}
                              {Math.min(
                                summaryStatusIdx + 1,
                                BREAKDOWN_STEPS.length,
                              )}
                              /{BREAKDOWN_STEPS.length}
                            </span>
                            <span>{Math.round(summaryProgress)}%</span>
                          </div>
                        </div>
                      </div>
                    ) : summaryError ? (
                      <div className="flex flex-col items-center py-6 gap-3 text-center">
                        <p className="text-sm text-destructive">
                          {summaryError}
                        </p>
                        {!summaryError.includes("Daily limit") && (
                          <button
                            type="button"
                            onClick={handleSummarize}
                            className="rounded-lg border border-border px-4 py-2 text-sm font-semibold hover:bg-muted transition-colors"
                          >
                            Try again
                          </button>
                        )}
                      </div>
                    ) : summary ? (
                      <div className="flex flex-col gap-2">
                        {(
                          [
                            {
                              key: "contribution",
                              label: "Contribution",
                              color:
                                "bg-blue-500/10 text-blue-700 dark:text-blue-400",
                            },
                            {
                              key: "method",
                              label: "Method",
                              color:
                                "bg-violet-500/10 text-violet-700 dark:text-violet-400",
                            },
                            {
                              key: "result",
                              label: "Result",
                              color:
                                "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
                            },
                            {
                              key: "limitation",
                              label: "Limitation",
                              color:
                                "bg-amber-500/10 text-amber-700 dark:text-amber-400",
                            },
                          ] as const
                        ).map(({ key, label, color }) => (
                          <div
                            key={key}
                            className="py-2.5 border-b border-border last:border-0"
                          >
                            <span
                              className={`inline-block text-[11px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full mb-1.5 ${color}`}
                            >
                              {label}
                            </span>
                            <p className="text-sm text-foreground leading-relaxed">
                              {summary[key]}
                            </p>
                          </div>
                        ))}
                      </div>
                    ) : !session?.user ? (
                      <div className="flex flex-col items-center py-8 gap-4 text-center">
                        <div className="flex size-10 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                          <Sparkle className="size-5" weight="fill" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-foreground mb-1">
                            Sign in to use Quick Breakdown
                          </p>
                          <p className="text-[13px] text-muted-foreground max-w-[240px]">
                            Free — 10 breakdowns/day.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            signIn.social({
                              provider: "google",
                              callbackURL: pathname,
                            })
                          }
                          className="flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground hover:bg-primary/90 transition-colors"
                        >
                          Sign in with Google
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center py-6 gap-4 text-center">
                        <p className="text-[13px] text-muted-foreground max-w-[260px]">
                          Get a structured breakdown of this paper's
                          contribution, method, result, and limitations.
                        </p>
                        <button
                          type="button"
                          onClick={handleSummarize}
                          disabled={summaryUsage?.remaining === 0}
                          className="flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <Sparkle className="size-4" />
                          {summaryUsage?.remaining === 0
                            ? "Daily limit reached"
                            : "Generate Breakdown"}
                        </button>
                        {summaryUsage && (
                          <div className="w-full max-w-[200px] space-y-1.5">
                            <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all ${summaryUsage.remaining === 0 ? "bg-destructive" : summaryUsage.remaining <= 3 ? "bg-amber-500" : "bg-primary"}`}
                                style={{
                                  width: `${Math.min((summaryUsage.used / (summaryUsage.limit === Infinity ? 1 : summaryUsage.limit)) * 100, 100)}%`,
                                }}
                              />
                            </div>
                            <p className="text-[11px] text-muted-foreground">
                              {summaryUsage.limit === Infinity
                                ? "Unlimited breakdowns"
                                : `${summaryUsage.used}/${summaryUsage.limit} breakdowns used today`}
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </section>
              )}

              {/* Tab selectors */}
              <div className="sticky top-0 z-10 -mx-6 px-6 bg-card pt-2">
                <div className="flex w-full mb-4 border-b border-border">
                  <button
                    type="button"
                    data-analytics="drawer_tab_references"
                    onClick={() => setTab("references")}
                    className={`flex flex-1 items-center justify-center gap-2 py-3 px-4 text-[13px] font-bold uppercase tracking-wider border-b-2 -mb-px transition-colors ${
                      tab === "references"
                        ? "border-primary text-foreground"
                        : "border-transparent text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <BookOpen className="size-4 shrink-0" /> References (
                    {refs.length})
                  </button>
                  <button
                    type="button"
                    data-analytics="drawer_tab_citations"
                    onClick={() => setTab("citations")}
                    className={`flex flex-1 items-center justify-center gap-2 py-3 px-4 text-[13px] font-bold uppercase tracking-wider border-b-2 -mb-px transition-colors ${
                      tab === "citations"
                        ? "border-primary text-foreground"
                        : "border-transparent text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <Quotes className="size-4 shrink-0" /> Citations (
                    {citing.length})
                  </button>
                </div>

                {/* References tab content */}
                {tab === "references" && (
                  <section>
                    {loadingTab ? (
                      <div className="flex flex-col items-center justify-center py-12 gap-2 text-sm text-muted-foreground">
                        <SpinnerGap className="size-5 animate-spin text-primary" />
                        Loading references…
                      </div>
                    ) : refs.length === 0 ? (
                      <p className="text-sm text-muted-foreground italic">
                        No references found.
                      </p>
                    ) : (
                      <div className="flex flex-col gap-2">
                        {refs.map((ref) => {
                          const refShort = openAlexIdToShort(ref.id);
                          const refAuthors =
                            ref.authorships
                              ?.slice(0, 2)
                              .map((a) => a.author.display_name) ?? [];
                          const added = ids.has(refShort);

                          // Convert current search params string, replacing 'v'
                          const params = new URLSearchParams(searchParams);
                          params.set("v", refShort);

                          return (
                            <div
                              key={ref.id}
                              className="group py-3 border-b border-border/50 last:border-0 transition-colors flex items-start justify-between gap-4"
                            >
                              <div className="flex-1 min-w-0">
                                <Link
                                  href={`${pathname}?${params.toString()}`}
                                  scroll={false}
                                  className="inline-block"
                                >
                                  <p className="text-sm font-medium text-primary hover:underline line-clamp-2 transition-colors">
                                    {ref.display_name || ref.title}
                                  </p>
                                </Link>
                                <p className="mt-0.5 text-sm text-muted-foreground line-clamp-1">
                                  {refAuthors.join(", ")}
                                  {ref.publication_year &&
                                    ` · ${ref.publication_year}`}
                                  {ref.cited_by_count != null &&
                                    ` · ${ref.cited_by_count.toLocaleString()} citations`}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={async (e) => {
                                  e.preventDefault();
                                  const now = await toggle(ref);
                                  toast(
                                    now
                                      ? "Added to your library"
                                      : "Removed from library",
                                    now ? "success" : "info",
                                  );
                                }}
                                className={cn(
                                  "shrink-0 flex items-center gap-1 rounded-md px-2 py-1 text-sm font-medium transition-colors",
                                  added
                                    ? "bg-primary text-primary-foreground"
                                    : "border border-primary/30 bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground",
                                )}
                              >
                                {added ? (
                                  <Check weight="bold" className="size-3.5" />
                                ) : (
                                  <Plus className="size-3.5" />
                                )}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                    {hasMoreRefs && (
                      <div className="pt-4 flex justify-center">
                        <button
                          type="button"
                          onClick={loadMoreRefs}
                          disabled={loadingMoreRefs}
                          className="rounded-lg border border-border bg-background px-4 py-2 text-sm font-semibold text-foreground hover:bg-muted transition-colors disabled:opacity-50 flex items-center gap-2"
                        >
                          {loadingMoreRefs && (
                            <SpinnerGap className="size-3.5 animate-spin" />
                          )}
                          {loadingMoreRefs ? "Loading..." : "Load More"}
                        </button>
                      </div>
                    )}
                  </section>
                )}

                {/* Citations tab content */}
                {tab === "citations" && (
                  <section>
                    {loadingTab ? (
                      <div className="flex flex-col items-center justify-center py-12 gap-2 text-sm text-muted-foreground">
                        <SpinnerGap className="size-5 animate-spin text-primary" />
                        Loading citations…
                      </div>
                    ) : citing.length === 0 ? (
                      <p className="text-sm text-muted-foreground italic">
                        No citations found in the system.
                      </p>
                    ) : (
                      <div className="flex flex-col gap-2">
                        {citing.map((c) => {
                          const citeShort = openAlexIdToShort(c.id);
                          const citeAuthors =
                            c.authorships
                              ?.slice(0, 2)
                              .map((a) => a.author.display_name) ?? [];
                          const added = ids.has(citeShort);

                          const params = new URLSearchParams(searchParams);
                          params.set("v", citeShort);

                          return (
                            <div
                              key={c.id}
                              className="group py-3 border-b border-border/50 last:border-0 transition-colors flex items-start justify-between gap-4"
                            >
                              <div className="flex-1 min-w-0">
                                <Link
                                  href={`${pathname}?${params.toString()}`}
                                  scroll={false}
                                  className="inline-block"
                                >
                                  <p className="text-sm font-medium text-primary hover:underline line-clamp-2 transition-colors">
                                    {c.display_name || c.title}
                                  </p>
                                </Link>
                                <p className="mt-0.5 text-sm text-muted-foreground line-clamp-1">
                                  {citeAuthors.join(", ")}
                                  {c.publication_year &&
                                    ` · ${c.publication_year}`}
                                  {c.cited_by_count != null &&
                                    ` · ${c.cited_by_count.toLocaleString()} citations`}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={async (e) => {
                                  e.preventDefault();
                                  const now = await toggle(c);
                                  toast(
                                    now
                                      ? "Added to your library"
                                      : "Removed from library",
                                    now ? "success" : "info",
                                  );
                                }}
                                className={cn(
                                  "shrink-0 flex items-center gap-1 rounded-md px-2 py-1 text-sm font-medium transition-colors",
                                  added
                                    ? "bg-primary text-primary-foreground"
                                    : "border border-primary/30 bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground",
                                )}
                              >
                                {added ? (
                                  <Check weight="bold" className="size-3.5" />
                                ) : (
                                  <Plus className="size-3.5" />
                                )}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                    {hasMoreCiting && (
                      <div className="pt-4 flex justify-center">
                        <button
                          type="button"
                          onClick={loadMoreCiting}
                          disabled={loadingMoreCiting}
                          className="rounded-lg border border-border bg-background px-4 py-2 text-sm font-semibold text-foreground hover:bg-muted transition-colors disabled:opacity-50 flex items-center gap-2"
                        >
                          {loadingMoreCiting && (
                            <SpinnerGap className="size-3.5 animate-spin" />
                          )}
                          {loadingMoreCiting ? "Loading..." : "Load More"}
                        </button>
                      </div>
                    )}
                  </section>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Floating Quick Breakdown button */}
        {work && !summaryPanelOpen && (
          <button
            type="button"
            onClick={() => {
              setSummaryPanelOpen(true);
              if (session?.user) {
                fetch("/api/paper/summarize")
                  .then((r) => r.json())
                  .then((d) => {
                    setSummaryUsage(d);
                    if (!summary && !summaryLoading) handleSummarize();
                  })
                  .catch(() => {
                    if (!summary && !summaryLoading) handleSummarize();
                  });
              }
              setTimeout(
                () =>
                  summaryRef.current?.scrollIntoView({
                    behavior: "smooth",
                    block: "start",
                  }),
                50,
              );
            }}
            className="absolute bottom-6 right-6 z-20 flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground shadow-lg hover:bg-primary/90 transition-all hover:scale-105 hover:shadow-xl"
          >
            <Sparkle className="size-4" weight="fill" />
            Quick Breakdown
          </button>
        )}
      </div>

      {work && (
        <ExportModal
          work={work}
          open={exportOpen}
          onClose={() => setExportOpen(false)}
        />
      )}
    </>
  );
}

export function PaperDrawer() {
  return (
    <Suspense fallback={null}>
      <PaperDrawerContent />
    </Suspense>
  );
}
