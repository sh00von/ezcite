"use client";

import {
  ArrowClockwise,
  CaretLeft,
  CaretRight,
  Lock,
  LockOpen,
  MagnifyingGlass,
  SlidersHorizontal,
  Sparkle,
  SpinnerGap,
  X,
} from "@phosphor-icons/react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  parseAsBoolean,
  parseAsInteger,
  parseAsString,
  parseAsStringEnum,
  useQueryStates,
} from "nuqs";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { signIn, useSession } from "@/lib/auth/client";
import { PaperCard } from "@/components/paper/paper-card";
import { EmptyState } from "@/components/ui/empty-state";
import { Select } from "@/components/ui/select";
import { expandSearchQuery } from "@/lib/ai/actions";
import {
  getSearchFacets,
  getWork,
  lookupByDoi,
  searchWorks,
} from "@/lib/openalex";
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

const searchUrlParsers = {
  q: parseAsString,
  from: parseAsInteger,
  to: parseAsInteger,
  citations: parseAsInteger,
  oa: parseAsBoolean,
  scope: parseAsStringEnum<SearchScope>(["all", "title", "author", "abstract"]),
  type: parseAsString,
  has_doi: parseAsBoolean,
  lang: parseAsString,
  sort: parseAsStringEnum<SearchSort>(["relevance", "citations", "date"]),
};

// Simple in-memory cache so paging back/forward and re-visits don't refetch.
const resultCache = new Map<string, { results: Work[]; total: number }>();
const cacheKey = (f: SearchFilters, p: number) => JSON.stringify({ f, p });

function SearchInner() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { data: session, isPending: sessionPending } = useSession();
  const [, setUrlState] = useQueryStates(searchUrlParsers, {
    history: "push",
    shallow: true,
    scroll: false,
  });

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
  const [aiAuthBanner, setAiAuthBanner] = useState(false);
  const [retryIn, setRetryIn] = useState<number | null>(null);
  const retryTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [doiResult, setDoiResult] = useState<Work | null | "loading">(null);

  // Filter controls (initialised from URL so home-page filters carry over)
  const [yearFrom, setYearFrom] = useState(searchParams.get("from") ?? "");
  const [yearTo, setYearTo] = useState(searchParams.get("to") ?? "");
  const [minCit, setMinCit] = useState(searchParams.get("citations") ?? "");
  const [oaOnly, setOaOnly] = useState(searchParams.get("oa") === "true");
  const [scope, setScope] = useState<SearchScope>(
    (searchParams.get("scope") as SearchScope) ?? "all",
  );
  const [workType, setWorkType] = useState(
    searchParams.get("type") ?? "article",
  );
  const [hasDoi, setHasDoi] = useState(searchParams.get("has_doi") === "true");
  const [language, setLanguage] = useState(searchParams.get("lang") ?? "");
  const [sort, setSort] = useState<SearchSort>(
    (searchParams.get("sort") as SearchSort) ?? "relevance",
  );

  // Abort the in-flight request when a newer one starts.
  const abortRef = useRef<AbortController | null>(null);

  // Familiar research-tool shortcut: '/' moves straight to the search field.
  useEffect(() => {
    function focusSearch(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (
        event.key !== "/" ||
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable
      )
        return;
      const input = document.querySelector<HTMLInputElement>(
        'input[placeholder*="Search"]',
      );
      if (!input) return;
      event.preventDefault();
      input.focus();
    }
    document.addEventListener("keydown", focusSearch);
    return () => document.removeEventListener("keydown", focusSearch);
  }, []);

  function extractDoi(q: string): string | null {
    const clean = q.trim();
    // Full URL: https://doi.org/10.xxxx/...
    const urlMatch = clean.match(/https?:\/\/(?:dx\.)?doi\.org\/(10\.[^\s]+)/i);
    if (urlMatch) return urlMatch[1];
    // Bare DOI: 10.xxxx/...
    const bareMatch = clean.match(/^(10\.\d{4,}\/[^\s]+)$/i);
    if (bareMatch) return bareMatch[1];
    // "doi:" prefix
    const prefixMatch = clean.match(/^doi:\s*(10\.[^\s]+)/i);
    if (prefixMatch) return prefixMatch[1];
    return null;
  }

  function clearRetry() {
    if (retryTimerRef.current) {
      clearInterval(retryTimerRef.current);
      retryTimerRef.current = null;
    }
    setRetryIn(null);
  }

  useEffect(() => () => clearRetry(), []);

  const doSearch = useCallback(async (f: SearchFilters, p: number) => {
    if (!f.query.trim()) return;
    clearRetry();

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
      if (msg.includes("429")) {
        setRetryIn(5);
        let countdown = 5;
        retryTimerRef.current = setInterval(() => {
          countdown -= 1;
          setRetryIn(countdown);
          if (countdown <= 0) {
            clearInterval(retryTimerRef.current!);
            retryTimerRef.current = null;
            setRetryIn(null);
            doSearch(f, p);
          }
        }, 1000);
      } else {
        setError("Search failed. Please try again.");
      }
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
    setDoiResult(null);

    // Sync state from URL params
    const urlFrom = searchParams.get("from") ?? "";
    const urlTo = searchParams.get("to") ?? "";
    const urlMinCit = searchParams.get("citations") ?? "";
    const urlOa = searchParams.get("oa") === "true";
    const urlScope = (searchParams.get("scope") as SearchScope) ?? "all";
    const urlType = searchParams.get("type") ?? "article";
    const urlHasDoi = searchParams.get("has_doi") === "true";
    const urlLang = searchParams.get("lang") ?? "";
    const urlSort = (searchParams.get("sort") as SearchSort) ?? "relevance";

    setYearFrom(urlFrom);
    setYearTo(urlTo);
    setMinCit(urlMinCit);
    setOaOnly(urlOa);
    setScope(urlScope);
    setWorkType(urlType);
    setHasDoi(urlHasDoi);
    setLanguage(urlLang);
    setSort(urlSort);

    const currentFilters: SearchFilters = {
      query: q.trim(),
      openAccessOnly: urlOa,
      yearFrom: urlFrom ? +urlFrom : undefined,
      yearTo: urlTo ? +urlTo : undefined,
      minCitations: urlMinCit ? +urlMinCit : undefined,
      scope: urlScope,
      workType: urlType,
      hasDoi: urlHasDoi,
      language: urlLang || undefined,
      sort: urlSort,
    };

    // OpenAlex ID fast-path: bare W-number like W2163605009
    const oaIdMatch = q.trim().match(/^(W\d+)$/i);
    if (oaIdMatch) {
      setDoiResult("loading");
      getWork(oaIdMatch[1].toUpperCase())
        .then((work) => {
          setDoiResult(work ?? null);
          setLoading(false);
        })
        .catch(() => {
          setDoiResult(null);
          setLoading(false);
        });
      return;
    }

    // DOI fast-path: skip normal search and show the matched paper directly
    const doi = extractDoi(q);
    if (doi) {
      setDoiResult("loading");
      lookupByDoi(doi).then((work) => {
        setDoiResult(work);
        setLoading(false);
      });
      return;
    }

    let active = true;

    if (isAi) {
      if (!session && !sessionPending) {
        setAiAuthBanner(true);
        setAiOriginalQuery("");
        setAiExplanation("");
        setFilters(currentFilters);
        doSearch(currentFilters, 1);
      } else {
        setLoading(true);
        setAiAuthBanner(false);
        setAiOriginalQuery(q);
        setAiExplanation("");
        expandSearchQuery(q)
          .then((res) => {
            if (!active) return;
            setAiExplanation(res.explanation);
            const f: SearchFilters = {
              ...currentFilters,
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
            setFilters(currentFilters);
            doSearch(currentFilters, 1);
          });
      }
    } else {
      setAiOriginalQuery("");
      setAiExplanation("");
      setFilters(currentFilters);
      doSearch(currentFilters, 1);
    }

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    router,
    doSearch,
    (() => {
      const p = new URLSearchParams(searchParams.toString());
      p.delete("v");
      return p.toString();
    })(),
  ]);

  function runSearch(q: string) {
    const f = buildFilters(q);
    setFilters(f);
    setPage(1);
    const isAi = searchParams.get("ai") === "true";
    void setUrlState({
      q: q.trim() || null,
      from: null,
      to: null,
      citations: null,
      oa: null,
      scope: null,
      type: null,
      has_doi: null,
      lang: null,
      sort: null,
    });
    if (isAi) router.push(`/search?q=${encodeURIComponent(q.trim())}&ai=true`);
    if (!isAi) doSearch(f, 1);
  }

  // Re-run with a patch to the current filters by pushing to the router.
  function applyFilter(patch: Partial<SearchFilters>) {
    const f = { ...filters, ...patch };
    void setUrlState({
      q: f.query,
      oa: f.openAccessOnly || null,
      from: f.yearFrom || null,
      to: f.yearTo || null,
      citations: f.minCitations || null,
      scope: f.scope && f.scope !== "all" ? f.scope : null,
      type: f.workType || null,
      has_doi: f.hasDoi || null,
      lang: f.language || null,
      sort: f.sort && f.sort !== "relevance" ? f.sort : null,
    });
  }

  function handlePageChange(next: number) {
    setPage(next);
    doSearch(filters, next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function clearFilters() {
    void setUrlState({
      q: filters.query,
      from: null,
      to: null,
      citations: null,
      oa: null,
      scope: null,
      type: null,
      has_doi: null,
      lang: null,
      sort: null,
    });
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
    <div className="flex flex-col gap-5">
      {/* Search scope */}
      <div>
        <p className={labelCls}>Search in</p>
        <div className="grid grid-cols-2 gap-1">
          {SCOPES.map((s) => (
            <button
              key={s.value}
              type="button"
              onClick={() => {
                setScope(s.value);
                applyFilter({ scope: s.value });
              }}
              className={`rounded-lg border py-1.5 text-[12px] font-medium transition-colors ${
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


      <div className="h-px bg-border" />

      {/* Publication year */}
      <div>
        <p className={labelCls}>Year range</p>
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
          <span className="text-muted-foreground/50 text-sm">—</span>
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
        {/* Quick year presets */}
        <div className="flex flex-wrap gap-1 mt-2">
          {[
            { label: "Last year", from: CURRENT_YEAR - 1 },
            { label: "5 yrs", from: CURRENT_YEAR - 5 },
            { label: "10 yrs", from: CURRENT_YEAR - 10 },
          ].map(({ label, from }) => (
            <button
              key={label}
              type="button"
              onClick={() => {
                setYearFrom(String(from));
                setYearTo("");
                applyFilter({ yearFrom: from, yearTo: undefined });
              }}
              className={`rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors ${
                yearFrom === String(from) && !yearTo
                  ? "border-primary/40 bg-primary/10 text-primary"
                  : "border-border text-muted-foreground hover:border-foreground/20 hover:text-foreground"
              }`}
            >
              {label}
            </button>
          ))}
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
        <div className="flex flex-wrap gap-1 mt-2">
          {[10, 50, 100, 500].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => {
                setMinCit(String(n));
                applyFilter({ minCitations: n });
              }}
              className={`rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors ${
                minCit === String(n)
                  ? "border-primary/40 bg-primary/10 text-primary"
                  : "border-border text-muted-foreground hover:border-foreground/20 hover:text-foreground"
              }`}
            >
              {n}+
            </button>
          ))}
        </div>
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

      <div className="h-px bg-border" />

      {/* Toggles */}
      <div className="flex flex-col gap-1.5">
        <button
          type="button"
          onClick={() => {
            const v = !oaOnly;
            setOaOnly(v);
            applyFilter({ openAccessOnly: v });
          }}
          className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[12px] font-medium transition-colors ${
            oaOnly
              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
              : "border border-border text-muted-foreground hover:text-foreground hover:bg-muted"
          }`}
        >
          <LockOpen className="size-3.5 shrink-0" />
          <span className="flex-1 text-left">Open Access only</span>
          {facets && facets.openAccess > 0 && (
            <span className="tabular-nums text-[11px] opacity-70">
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
          className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[12px] font-medium transition-colors ${
            hasDoi
              ? "bg-primary/10 text-primary border border-primary/30"
              : "border border-border text-muted-foreground hover:text-foreground hover:bg-muted"
          }`}
        >
          <span className="size-3.5 shrink-0 flex items-center justify-center">
            <span
              className={`size-2 rounded-full ${hasDoi ? "bg-primary" : "bg-muted-foreground/30"}`}
            />
          </span>
          <span className="flex-1 text-left">Has DOI</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-6">
        {/* Results-page search bar. Phones and desktops; on tablets the top
            bar already carries one. Refining keeps the active filters. */}
        <form
          role="search"
          className="sm:hidden lg:block mb-6 lg:mb-8 lg:pl-60"
          onSubmit={(e) => {
            e.preventDefault();
            const q = query.trim();
            if (!q) return;
            if (searchParams.get("ai") === "true") {
              router.push(`/search?q=${encodeURIComponent(q)}&ai=true`);
            } else if (q !== filters.query) {
              applyFilter({ query: q });
            }
          }}
        >
          <div className="relative flex items-center">
            <MagnifyingGlass className="pointer-events-none absolute left-4 size-4 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search 250M+ works, or paste a DOI…"
              aria-label="Search papers"
              enterKeyHint="search"
              className="w-full rounded-xl border border-border bg-card py-2.5 lg:py-3 pl-11 pr-24 text-[15px] outline-none transition focus:border-ring focus:ring-2 focus:ring-ring/20"
            />
            <div className="absolute right-1.5 flex items-center gap-1">
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear search"
                  className="flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                >
                  <X className="size-3.5" />
                </button>
              )}
              <kbd className="hidden lg:inline-flex h-6 items-center rounded-md border border-border bg-muted/60 px-1.5 font-mono text-[11px] text-muted-foreground">
                /
              </kbd>
            </div>
          </div>
        </form>

        <div className="flex gap-8">
          {/* Filter rail */}
          <aside className="hidden lg:block w-52 shrink-0">
            <div className="sticky top-24 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  <SlidersHorizontal className="size-3.5" />
                  Filters
                </span>
                {hasFilters && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="text-[11px] font-medium text-muted-foreground hover:text-destructive transition-colors"
                  >
                    Clear all
                  </button>
                )}
              </div>
              {renderFilters()}
            </div>
          </aside>

          {/* Results */}
          <div className="flex-1 min-w-0">
            {/* AI auth required banner */}
            {aiAuthBanner && (
              <div className="mb-4 flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm dark:border-amber-800 dark:bg-amber-950/30">
                <Lock className="size-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <p className="flex-1 text-amber-800 dark:text-amber-300">
                  <span className="font-semibold">AI search requires a free account.</span>{" "}
                  Showing keyword results instead.
                </p>
                <button
                  type="button"
                  onClick={() => signIn.social({ provider: "google", callbackURL: window.location.href })}
                  className="shrink-0 rounded-lg bg-amber-600 px-3 py-1.5 text-[12px] font-semibold text-white hover:bg-amber-700 transition-colors"
                >
                  Sign in free
                </button>
              </div>
            )}

            {/* AI explanation banner */}
            {aiExplanation && aiOriginalQuery && (
              <div className="mb-4 flex items-start gap-2 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 text-sm">
                <Sparkle className="mt-0.5 size-4 shrink-0 text-primary" />
                <p className="text-muted-foreground">
                  <span className="font-semibold text-foreground">
                    Optimized query:
                  </span>{" "}
                  <span className="font-mono text-xs">{aiExplanation}</span>
                </p>
              </div>
            )}

            {/* DOI direct result */}
            {doiResult === "loading" && (
              <div className="flex flex-col items-center justify-center py-24 gap-3">
                <SpinnerGap className="size-6 animate-spin text-primary" />
                <p className="text-sm text-muted-foreground">
                  Looking up DOI...
                </p>
              </div>
            )}
            {doiResult && doiResult !== "loading" && (
              <div>
                <p className="text-[13px] text-muted-foreground mb-3">
                  DOI match found
                </p>
                <PaperCard work={doiResult} />
              </div>
            )}
            {doiResult === null &&
              !loading &&
              !error &&
              results.length === 0 &&
              extractDoi(query) !== null && (
                <EmptyState
                  icon={MagnifyingGlass}
                  title="DOI not found"
                  description="No paper matched that DOI in EzyCite. Try searching by title instead."
                />
              )}

            {!doiResult && loading && (
              <div className="flex flex-col gap-4 animate-pulse">
                {searchParams.get("ai") === "true" && !aiExplanation && (
                  <div className="flex items-center gap-2 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 text-sm">
                    <SpinnerGap className="size-4 animate-spin text-primary shrink-0" />
                    <span className="text-muted-foreground">
                      AI is expanding and analyzing your query...
                    </span>
                  </div>
                )}

                <div className="flex flex-col gap-1">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <div
                      key={i}
                      className="flex items-start gap-3 py-4 border-b border-border/60 last:border-0"
                    >
                      {/* Dot skeleton */}
                      <div className="mt-1.5 size-2 rounded-full bg-muted shrink-0" />

                      {/* Content skeleton */}
                      <div className="flex-1 space-y-2 min-w-0">
                        <div className="h-4 w-3/4 rounded bg-muted" />
                        <div className="h-3 w-1/3 rounded bg-muted" />

                        <div className="flex items-center justify-between gap-2 pt-2">
                          <div className="h-3.5 w-24 rounded bg-muted" />
                          <div className="flex gap-2">
                            <div className="h-9 w-9 rounded-md bg-muted" />
                            <div className="h-9 w-16 rounded-lg bg-muted" />
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {retryIn !== null && (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-300">
                <span className="flex items-center gap-2">
                  <SpinnerGap className="size-4 animate-spin shrink-0" />
                  Rate limited — retrying in {retryIn}s
                </span>
                <button
                  type="button"
                  onClick={() => { clearRetry(); doSearch(filters, page); }}
                  className="flex items-center gap-1.5 rounded-lg border border-amber-300 px-2.5 py-1 text-[13px] font-medium hover:bg-amber-100 dark:hover:bg-amber-900/40 transition"
                >
                  <ArrowClockwise className="size-3.5" /> Now
                </button>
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

            {!doiResult && !loading && !error && results.length > 0 && (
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
                  <label className="flex items-center gap-2 text-[13px] text-muted-foreground">
                    <span className="hidden sm:inline">Sort by</span>
                    <Select
                      value={sort}
                      onChange={(v) => {
                        setSort(v as SearchSort);
                        applyFilter({ sort: v as SearchSort });
                      }}
                      className="border border-input bg-background"
                      options={SORTS}
                    />
                  </label>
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

            {!doiResult &&
              !loading &&
              !error &&
              results.length === 0 &&
              filters.query && (
                <div className="flex flex-col items-center py-16 text-center px-4">
                  <div className="mb-4 flex size-12 items-center justify-center rounded-2xl bg-muted">
                    <MagnifyingGlass
                      className="size-6 text-muted-foreground"
                      weight="duotone"
                    />
                  </div>
                  <p className="text-sm font-semibold text-foreground mb-1">
                    No results for &quot;{filters.query}&quot;
                  </p>
                  <p className="text-sm text-muted-foreground max-w-xs mb-6">
                    EzyCite didn&apos;t find any matches. A few things to try:
                  </p>

                  <ul className="text-left text-sm text-muted-foreground space-y-2 mb-6 max-w-xs w-full">
                    <li className="flex items-start gap-2">
                      <span className="size-1.5 rounded-full bg-muted-foreground/40 shrink-0 mt-1.5" />
                      Use fewer or simpler keywords
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="size-1.5 rounded-full bg-muted-foreground/40 shrink-0 mt-1.5" />
                      Search by a specific title or author name
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="size-1.5 rounded-full bg-muted-foreground/40 shrink-0 mt-1.5" />
                      Paste a DOI directly (e.g.{" "}
                      <code className="bg-muted px-1 rounded text-xs font-mono">
                        10.1038/...
                      </code>
                      )
                    </li>
                  </ul>

                  <div className="flex flex-wrap items-center justify-center gap-2">
                    {hasFilters && (
                      <button
                        type="button"
                        onClick={clearFilters}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-sm font-medium hover:bg-muted transition"
                      >
                        <X className="size-3.5" /> Clear filters
                      </button>
                    )}
                    {searchParams.get("ai") !== "true" && (
                      <button
                        type="button"
                        onClick={() => {
                          router.push(
                            `/search?q=${encodeURIComponent(filters.query)}&ai=true`,
                          );
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition"
                      >
                        <Sparkle className="size-3.5" /> Try AI Search
                      </button>
                    )}
                  </div>
                </div>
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
        <div className="fixed inset-0 z-[100] flex flex-col bg-background lg:hidden animate-in slide-in-from-bottom duration-200">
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
