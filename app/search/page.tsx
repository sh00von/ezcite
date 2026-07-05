"use client";

import {
  ArrowClockwise,
  CaretLeft,
  CaretRight,
  LockOpen,
  MagnifyingGlass,
  SlidersHorizontal,
  Sparkle,
  SpinnerGap,
  X,
} from "@phosphor-icons/react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { PaperCard } from "@/components/paper/paper-card";
import { EmptyState } from "@/components/ui/empty-state";
import { Select } from "@/components/ui/select";
import { expandQuery } from "@/lib/ai";
import { getSearchFacets, searchWorks } from "@/lib/openalex";
import type {
  SearchFacets,
  SearchFilters,
  SearchScope,
  SearchSort,
  Work,
} from "@/lib/types";

const CURRENT_YEAR = new Date().getFullYear();

const SUGGESTIONS = [
  "machine learning",
  "climate change",
  "CRISPR",
  "large language models",
];

const SCOPES: { value: SearchScope; label: string }[] = [
  { value: "all", label: "Everything" },
  { value: "title", label: "Title" },
  { value: "author", label: "Author" },
  { value: "abstract", label: "Abstract" },
];

const WORK_TYPES: { value: string; label: string }[] = [
  { value: "article", label: "Articles" },
  { value: "review", label: "Reviews" },
  { value: "book-chapter", label: "Book chapters" },
  { value: "dataset", label: "Datasets" },
  { value: "", label: "Any type" },
];

const LANGUAGES: { value: string; label: string }[] = [
  { value: "", label: "Any language" },
  { value: "en", label: "English" },
  { value: "es", label: "Spanish" },
  { value: "fr", label: "French" },
  { value: "de", label: "German" },
  { value: "zh", label: "Chinese" },
];

const SORTS: { value: SearchSort; label: string }[] = [
  { value: "relevance", label: "Relevance" },
  { value: "citations", label: "Most cited" },
  { value: "date", label: "Newest" },
];

// Simple in-memory cache so paging back/forward and re-visits don't refetch.
const resultCache = new Map<string, { results: Work[]; total: number }>();
const cacheKey = (f: SearchFilters, p: number) => JSON.stringify({ f, p });

function SearchInner() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [filters, setFilters] = useState<SearchFilters>({
    query: searchParams.get("q") ?? "",
    openAccessOnly: false,
  });
  const [results, setResults] = useState<Work[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [facets, setFacets] = useState<SearchFacets | null>(null);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [aiExplanation, setAiExplanation] = useState("");
  const [aiOriginalQuery, setAiOriginalQuery] = useState("");

  // Filter controls (initialised from URL so home-page filters carry over)
  const [yearFrom, setYearFrom] = useState(searchParams.get("from") ?? "");
  const [yearTo, setYearTo] = useState("");
  const [minCit, setMinCit] = useState("");
  const [oaOnly, setOaOnly] = useState(searchParams.get("oa") === "true");
  const [scope, setScope] = useState<SearchScope>("all");
  const [workType, setWorkType] = useState(
    searchParams.get("type") ?? "article",
  );
  const [hasDoi, setHasDoi] = useState(false);
  const [language, setLanguage] = useState("");
  const [sort, setSort] = useState<SearchSort>("relevance");

  // Abort the in-flight request when a newer one starts.
  const abortRef = useRef<AbortController | null>(null);

  const doSearch = useCallback(async (f: SearchFilters, p: number) => {
    if (!f.query.trim()) return;

    // Serve from cache instantly if we have it.
    const cached = resultCache.get(cacheKey(f, p));
    if (cached) {
      setResults(cached.results);
      setTotal(cached.total);
      setError("");
      setLoading(false);
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    if (!cached) setLoading(true);
    setError("");
    try {
      const { results: res, meta } = await searchWorks(
        f,
        p,
        20,
        controller.signal,
      );
      if (controller.signal.aborted) return;
      setResults(res);
      setTotal(meta.count);
      resultCache.set(cacheKey(f, p), { results: res, total: meta.count });
    } catch (e) {
      if ((e as Error)?.name === "AbortError") return; // superseded — ignore
      const msg = (e as Error)?.message ?? "";
      setError(
        msg.includes("429")
          ? "The search index is rate-limiting requests right now. Please wait a few seconds and retry."
          : "Search failed. Please try again.",
      );
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }

    // Facets: best-effort, only meaningful on page 1, never blocks results.
    if (p === 1) {
      setFacets(null);
      getSearchFacets(f, controller.signal)
        .then((fc) => {
          if (!controller.signal.aborted) setFacets(fc);
        })
        .catch(() => {});
    }
  }, []);

  // Build a full filter object from the current control state.
  const buildFilters = useCallback(
    (q: string): SearchFilters => ({
      query: q.trim(),
      openAccessOnly: oaOnly,
      yearFrom: yearFrom ? +yearFrom : undefined,
      yearTo: yearTo ? +yearTo : undefined,
      minCitations: minCit ? +minCit : undefined,
      scope,
      workType,
      hasDoi,
      language: language || undefined,
      sort,
    }),
    [oaOnly, yearFrom, yearTo, minCit, scope, workType, hasDoi, language, sort],
  );

  useEffect(() => {
    const q = searchParams.get("q");
    const isAi = searchParams.get("ai") === "true";
    if (!q) {
      router.replace("/");
      return;
    }
    setQuery(q);

    let active = true;

    if (isAi) {
      setLoading(true);
      setAiOriginalQuery(q);
      setAiExplanation("");
      expandQuery(q)
        .then((res) => {
          if (!active) return;
          setAiExplanation(res.explanation);
          const f: SearchFilters = {
            ...buildFilters(res.optimizedQuery),
          };
          setFilters(f);
          doSearch(f, 1);
        })
        .catch(() => {
          if (!active) return;
          setError(
            "AI failed to process query. Falling back to standard search.",
          );
          const f = buildFilters(q);
          setFilters(f);
          doSearch(f, 1);
        });
    } else {
      setAiOriginalQuery("");
      setAiExplanation("");
      const f = buildFilters(q);
      setFilters(f);
      doSearch(f, 1);
    }

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router, buildFilters, doSearch, searchParams.get]);

  function runSearch(q: string) {
    const f = buildFilters(q);
    setFilters(f);
    setPage(1);
    const isAi = searchParams.get("ai") === "true";
    router.push(
      `/search?q=${encodeURIComponent(q.trim())}${isAi ? "&ai=true" : ""}`,
    );
    if (!isAi) doSearch(f, 1);
  }

  // Re-run with a patch to the current filters (page resets to 1).
  function applyFilter(patch: Partial<SearchFilters>) {
    const f = { ...filters, ...patch };
    setFilters(f);
    setPage(1);
    doSearch(f, 1);
  }

  function handlePageChange(next: number) {
    setPage(next);
    doSearch(filters, next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function clearFilters() {
    setYearFrom("");
    setYearTo("");
    setMinCit("");
    setOaOnly(false);
    setScope("all");
    setWorkType("article");
    setHasDoi(false);
    setLanguage("");
    setSort("relevance");
    const f: SearchFilters = {
      query: filters.query,
      openAccessOnly: false,
      scope: "all",
      workType: "article",
      sort: "relevance",
    };
    setFilters(f);
    setPage(1);
    doSearch(f, 1);
  }

  const totalPages = Math.ceil(Math.min(total, 10000) / 20);
  const hasFilters = !!(
    filters.openAccessOnly ||
    filters.yearFrom ||
    filters.yearTo ||
    filters.minCitations ||
    (filters.scope && filters.scope !== "all") ||
    (filters.workType ?? "article") !== "article" ||
    filters.hasDoi ||
    filters.language
  );

  const labelCls =
    "mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground";
  const controlCls =
    "w-full rounded-lg border border-input bg-background px-2.5 py-1.5 text-sm outline-none focus:border-ring transition";

  const renderFilters = () => (
    <div className="flex flex-col gap-6">
      {/* Search scope */}
      <div>
        <p className={labelCls}>Search in</p>
        <div className="grid grid-cols-2 gap-1.5">
          {SCOPES.map((s) => (
            <button
              key={s.value}
              type="button"
              onClick={() => {
                setScope(s.value);
                applyFilter({ scope: s.value });
              }}
              className={`rounded-lg border px-2 py-1.5 text-[13px] font-medium transition-colors ${
                scope === s.value
                  ? "border-primary/40 bg-primary/10 text-primary"
                  : "border-border text-muted-foreground hover:text-foreground hover:border-foreground/20"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Work type */}
      <div>
        <p className={labelCls}>Type</p>
        <Select
          value={workType}
          onChange={(v) => {
            setWorkType(v);
            applyFilter({ workType: v });
          }}
          className="w-full justify-between border border-input bg-background"
          options={WORK_TYPES.map((t) => {
            const c =
              facets && t.value
                ? facets.types.find(
                    (x) =>
                      x.key.toLowerCase() ===
                      t.label.slice(0, -1).toLowerCase(),
                  )?.count
                : undefined;
            return {
              value: t.value,
              label: t.label,
              hint: c ? `(${c.toLocaleString()})` : undefined,
            };
          })}
        />
      </div>

      {/* Publication year */}
      <div>
        <p className={labelCls}>Publication year</p>
        <div className="flex items-center gap-2">
          <input
            type="number"
            min={1900}
            max={CURRENT_YEAR}
            value={yearFrom}
            onChange={(e) => setYearFrom(e.target.value)}
            onBlur={() => {
              const val = yearFrom ? +yearFrom : undefined;
              if (val !== filters.yearFrom) applyFilter({ yearFrom: val });
            }}
            placeholder="From"
            className={controlCls}
          />
          <span className="text-muted-foreground">–</span>
          <input
            type="number"
            min={1900}
            max={CURRENT_YEAR}
            value={yearTo}
            onChange={(e) => setYearTo(e.target.value)}
            onBlur={() => {
              const val = yearTo ? +yearTo : undefined;
              if (val !== filters.yearTo) applyFilter({ yearTo: val });
            }}
            placeholder="To"
            className={controlCls}
          />
        </div>
      </div>

      {/* Min citations */}
      <div>
        <p className={labelCls}>Min. citations</p>
        <input
          type="number"
          min={0}
          value={minCit}
          onChange={(e) => setMinCit(e.target.value)}
          onBlur={() => {
            const val = minCit ? +minCit : undefined;
            if (val !== filters.minCitations)
              applyFilter({ minCitations: val });
          }}
          placeholder="e.g. 10"
          className={controlCls}
        />
      </div>

      {/* Language */}
      <div>
        <p className={labelCls}>Language</p>
        <Select
          value={language}
          onChange={(v) => {
            setLanguage(v);
            applyFilter({ language: v || undefined });
          }}
          className="w-full justify-between border border-input bg-background"
          options={LANGUAGES}
        />
      </div>

      {/* Access + DOI toggles */}
      <div className="flex flex-col gap-2">
        <p className={labelCls}>Access</p>
        <button
          type="button"
          onClick={() => {
            const v = !oaOnly;
            setOaOnly(v);
            applyFilter({ openAccessOnly: v });
          }}
          className={`flex w-full items-center gap-2 rounded-lg border px-3 py-2 text-[13px] font-medium transition-colors ${
            oaOnly
              ? "border-emerald-400/60 bg-emerald-50 text-emerald-700"
              : "border-border text-muted-foreground hover:text-foreground hover:border-foreground/20"
          }`}
        >
          <LockOpen className="size-3.5" />
          Open Access only
          {facets && facets.openAccess > 0 && (
            <span className="ml-auto text-[11px] tabular-nums text-muted-foreground">
              {facets.openAccess.toLocaleString()}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => {
            const v = !hasDoi;
            setHasDoi(v);
            applyFilter({ hasDoi: v });
          }}
          className={`flex w-full items-center gap-2 rounded-lg border px-3 py-2 text-[13px] font-medium transition-colors ${
            hasDoi
              ? "border-primary/40 bg-primary/10 text-primary"
              : "border-border text-muted-foreground hover:text-foreground hover:border-foreground/20"
          }`}
        >
          Has DOI
          {hasDoi && (
            <span className="ml-auto size-2 rounded-full bg-primary" />
          )}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen">
      <div className="mx-auto max-w-6xl px-6 lg:px-8 py-6">
        {/* Mobile Search Bar */}
        <form
          className="sm:hidden mb-6"
          onSubmit={(e) => {
            e.preventDefault();
            if (!query.trim()) return;
            const isAi = searchParams.get("ai") === "true";
            router.push(`/search?q=${encodeURIComponent(query.trim())}${isAi ? "&ai=true" : ""}`);
          }}
        >
          <div className="relative flex items-center">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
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

        <div className="flex gap-8">
          {/* Filter rail */}
          <aside className="hidden lg:block w-56 shrink-0">
            <div className="sticky top-24 flex flex-col gap-6">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-sm font-semibold uppercase tracking-wider text-foreground">
                  <SlidersHorizontal className="size-4" />
                  Filters
                </span>
                {hasFilters && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="text-sm text-muted-foreground hover:text-destructive transition-colors"
                  >
                    Clear
                  </button>
                )}
              </div>
              {renderFilters()}
            </div>
          </aside>

          {/* Results */}
          <div className="flex-1 min-w-0">
            {/* AI explanation banner */}
            {aiExplanation && aiOriginalQuery && (
              <div className="mb-4 flex items-start gap-2 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 text-sm">
                <Sparkle className="mt-0.5 size-4 shrink-0 text-primary" />
                <p className="text-muted-foreground">
                  <span className="font-semibold text-foreground">
                    Semantic search:
                  </span>{" "}
                  {aiExplanation}
                </p>
              </div>
            )}

            {loading && (
              <div className="flex flex-col items-center justify-center py-24 gap-3">
                <SpinnerGap className="size-6 animate-spin text-primary" />
                <p className="text-sm text-muted-foreground">
                  {searchParams.get("ai") === "true" && !aiExplanation
                    ? "AI is analyzing your query…"
                    : "Searching 250M+ scholarly works…"}
                </p>
              </div>
            )}

            {error && !loading && (
              <div className="flex items-center justify-between gap-3 rounded-xl bg-destructive/10 border border-destructive/20 px-4 py-3 text-sm text-destructive">
                <span>{error}</span>
                <button
                  type="button"
                  onClick={() => doSearch(filters, page)}
                  className="flex items-center gap-1.5 rounded-lg border border-destructive/30 px-2.5 py-1 text-[13px] font-medium hover:bg-destructive/10 transition"
                >
                  <ArrowClockwise className="size-3.5" /> Retry
                </button>
              </div>
            )}

            {!loading && !error && results.length > 0 && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <div className="flex items-center gap-2">
                    <p className="text-sm text-muted-foreground">
                      <span className="font-semibold text-foreground">
                        {total.toLocaleString()}
                      </span>{" "}
                      results
                      <span className="ml-2 text-muted-foreground/70">
                        Page {page} of {totalPages}
                      </span>
                    </p>
                    <button
                      type="button"
                      onClick={() => setMobileFiltersOpen(true)}
                      className="lg:hidden flex items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1 text-xs font-semibold hover:bg-muted text-foreground transition"
                    >
                      <SlidersHorizontal className="size-3.5" /> Filters
                      {hasFilters && (
                        <span className="flex size-1.5 rounded-full bg-primary" />
                      )}
                    </button>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    Sort by
                    <Select
                      value={sort}
                      align="right"
                      onChange={(v) => {
                        setSort(v as SearchSort);
                        applyFilter({ sort: v as SearchSort });
                      }}
                      className="border border-input bg-background"
                      options={SORTS}
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-3">
                  {results.map((work) => (
                    <PaperCard key={work.id} work={work} highlight={query} />
                  ))}
                </div>

                {/* Pagination */}
                <div className="flex items-center justify-center gap-2 mt-8">
                  <button
                    type="button"
                    disabled={page === 1}
                    onClick={() => handlePageChange(page - 1)}
                    className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm font-medium disabled:opacity-40 hover:bg-muted transition-colors"
                  >
                    <CaretLeft className="size-3.5" /> Prev
                  </button>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                      const p =
                        Math.max(1, Math.min(page - 2, totalPages - 4)) + i;
                      return (
                        <button
                          key={p}
                          type="button"
                          onClick={() => handlePageChange(p)}
                          className={`size-8 rounded-lg text-sm font-medium transition-colors ${
                            p === page
                              ? "bg-primary text-primary-foreground"
                              : "text-muted-foreground hover:bg-muted"
                          }`}
                        >
                          {p}
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => handlePageChange(page + 1)}
                    className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm font-medium disabled:opacity-40 hover:bg-muted transition-colors"
                  >
                    Next <CaretRight className="size-3.5" />
                  </button>
                </div>
              </>
            )}

            {!loading && !error && results.length === 0 && filters.query && (
              <EmptyState
                icon={MagnifyingGlass}
                title={`No results for “${filters.query}”`}
                description="Try different keywords or remove some filters."
                action={
                  hasFilters ? (
                    <button
                      type="button"
                      onClick={clearFilters}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-sm font-medium hover:bg-muted transition"
                    >
                      <X className="size-3.5" /> Clear filters
                    </button>
                  ) : undefined
                }
              />
            )}

            {!filters.query && !loading && (
              <div className="py-16">
                <EmptyState
                  icon={Sparkle}
                  title="Search the world's research"
                  description="Enter a topic, author, or keyword to explore 250M+ papers."
                  action={
                    <div className="flex flex-wrap justify-center gap-2">
                      {SUGGESTIONS.map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => {
                            setQuery(s);
                            runSearch(s);
                          }}
                          className="rounded-full border border-border px-3 py-1 text-sm text-muted-foreground hover:border-foreground/20 hover:text-foreground transition-colors"
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  }
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Filter Panel Overlay */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 flex flex-col bg-background lg:hidden animate-in slide-in-from-bottom duration-200">
          <div className="flex items-center justify-between border-b border-border px-6 py-4">
            <span className="flex items-center gap-1.5 text-base font-bold uppercase tracking-wider text-foreground">
              <SlidersHorizontal className="size-4" />
              Filters
            </span>
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(false)}
              className="rounded-lg p-1.5 hover:bg-muted text-muted-foreground hover:text-foreground transition"
            >
              <X className="size-5" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-6">{renderFilters()}</div>
          <div className="border-t border-border p-6 flex gap-3 bg-card/50">
            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  clearFilters();
                  setMobileFiltersOpen(false);
                }}
                className="flex-1 rounded-lg border border-border py-2.5 text-sm font-semibold text-muted-foreground hover:text-foreground transition"
              >
                Clear All
              </button>
            )}
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(false)}
              className="flex-1 rounded-lg bg-primary py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/95 transition"
            >
              Show Results
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense>
      <SearchInner />
    </Suspense>
  );
}
