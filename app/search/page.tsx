"use client";

import { useEffect, useState, useCallback, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import {
  MagnifyingGlass,
  X,
  CaretLeft,
  CaretRight,
  SpinnerGap,
  LockOpen,
  SlidersHorizontal,
  Sparkle,
  Lightning,
} from "@phosphor-icons/react";
import { searchWorks } from "@/lib/openalex";
import { expandQuery } from "@/lib/ai";
import type { Work, SearchFilters } from "@/lib/types";
import { PaperCard } from "@/components/paper/paper-card";
import { EmptyState } from "@/components/ui/empty-state";

const CURRENT_YEAR = new Date().getFullYear();

const SUGGESTIONS = [
  "machine learning",
  "climate change",
  "CRISPR",
  "large language models",
];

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

  const [aiExplanation, setAiExplanation] = useState("");
  const [aiOriginalQuery, setAiOriginalQuery] = useState("");

  const [yearFrom, setYearFrom] = useState("");
  const [yearTo, setYearTo] = useState("");
  const [minCit, setMinCit] = useState("");
  const [oaOnly, setOaOnly] = useState(false);

  const doSearch = useCallback(async (f: SearchFilters, p: number) => {
    if (!f.query.trim()) return;
    setLoading(true);
    setError("");
    try {
      const { results: res, meta } = await searchWorks(f, p);
      setResults(res);
      setTotal(meta.count);
    } catch {
      setError("Search failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const q = searchParams.get("q");
    const isAi = searchParams.get("ai") === "true";
    if (!q) {
      router.replace("/");
      return;
    }
    setQuery(q);

    // Only run if the query or AI mode actually changed to avoid infinite loops
    if (isAi) {
      setLoading(true);
      setAiOriginalQuery(q);
      setAiExplanation("");
      expandQuery(q)
        .then((res) => {
          setAiExplanation(res.explanation);
          const f: SearchFilters = {
            query: res.optimizedQuery,
            openAccessOnly: false,
          };
          setFilters(f);
          doSearch(f, 1);
        })
        .catch(() => {
          setError(
            "AI failed to process query. Falling back to standard search.",
          );
          const f: SearchFilters = { query: q, openAccessOnly: false };
          setFilters(f);
          doSearch(f, 1);
        });
    } else {
      setAiOriginalQuery("");
      setAiExplanation("");
      const f: SearchFilters = { query: q, openAccessOnly: false };
      setFilters(f);
      doSearch(f, 1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams.get("q"), searchParams.get("ai"), router]);

  function runSearch(q: string) {
    const f: SearchFilters = {
      query: q.trim(),
      openAccessOnly: oaOnly,
      yearFrom: yearFrom ? +yearFrom : undefined,
      yearTo: yearTo ? +yearTo : undefined,
      minCitations: minCit ? +minCit : undefined,
    };
    setFilters(f);
    setPage(1);

    const isAi = searchParams.get("ai") === "true";
    router.push(
      `/search?q=${encodeURIComponent(q.trim())}${isAi ? "&ai=true" : ""}`,
    );

    if (!isAi) {
      doSearch(f, 1);
    }
  }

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
    const f: SearchFilters = { query: filters.query, openAccessOnly: false };
    setFilters(f);
    doSearch(f, 1);
  }

  const totalPages = Math.ceil(Math.min(total, 10000) / 20);
  const hasFilters = !!(
    filters.openAccessOnly ||
    filters.yearFrom ||
    filters.yearTo ||
    filters.minCitations
  );

  return (
    <div className="min-h-screen">
      <div className="mx-auto max-w-6xl px-6 lg:px-8 py-6">
        <div className="flex gap-8">
          {/* Filter rail */}
          <aside className="hidden lg:block w-52 shrink-0">
            <div className="sticky top-24 flex flex-col gap-6">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-sm font-semibold uppercase tracking-wider text-foreground">
                  <SlidersHorizontal className="size-3.5" />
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

              <div>
                <p className="mb-2 text-sm font-medium text-muted-foreground">
                  Publication Year
                </p>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1900}
                    max={CURRENT_YEAR}
                    value={yearFrom}
                    onChange={(e) => setYearFrom(e.target.value)}
                    onBlur={() => {
                      const val = yearFrom ? +yearFrom : undefined;
                      if (val !== filters.yearFrom)
                        applyFilter({ yearFrom: val });
                    }}
                    placeholder="From"
                    className="w-full rounded-lg border border-input bg-background px-2.5 py-1.5 text-sm outline-none focus:border-ring transition"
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
                    className="w-full rounded-lg border border-input bg-background px-2.5 py-1.5 text-sm outline-none focus:border-ring transition"
                  />
                </div>
              </div>

              <div>
                <p className="mb-2 text-sm font-medium text-muted-foreground">
                  Min. Citations
                </p>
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
                  className="w-full rounded-lg border border-input bg-background px-2.5 py-1.5 text-sm outline-none focus:border-ring transition"
                />
              </div>

              <div>
                <p className="mb-2 text-sm font-medium text-muted-foreground">
                  Access
                </p>
                <button
                  type="button"
                  onClick={() => {
                    const v = !oaOnly;
                    setOaOnly(v);
                    applyFilter({ openAccessOnly: v });
                  }}
                  className={`flex w-full items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                    oaOnly
                      ? "border-emerald-400/60 bg-emerald-50 text-emerald-700"
                      : "border-border text-muted-foreground hover:text-foreground hover:border-foreground/20"
                  }`}
                >
                  <LockOpen className="size-3.5" />
                  Open Access only
                  {oaOnly && (
                    <span className="ml-auto size-2 rounded-full bg-emerald-500" />
                  )}
                </button>
              </div>
            </div>
          </aside>

          {/* Results */}
          <div className="flex-1 min-w-0">
            {loading && (
              <div className="flex flex-col items-center justify-center py-24 gap-3">
                <SpinnerGap className="size-6 animate-spin text-primary" />
                <p className="text-sm text-muted-foreground">
                  {searchParams.get("ai") === "true" && !aiExplanation
                    ? "AI is analyzing your query…"
                    : "Searching OpenAlex…"}
                </p>
              </div>
            )}

            {error && (
              <div className="rounded-xl bg-destructive/10 border border-destructive/20 px-4 py-3 text-sm text-destructive">
                {error}
              </div>
            )}

            {!loading && !error && results.length > 0 && (
              <>
                <div className="flex items-center justify-between mb-4">
                  <p className="text-sm text-muted-foreground">
                    <span className="font-semibold text-foreground">
                      {total.toLocaleString()}
                    </span>{" "}
                    results
                  </p>
                  <span className="text-sm text-muted-foreground">
                    Page {page} of {totalPages}
                  </span>
                </div>

                <div className="flex flex-col gap-3">
                  {results.map((work) => (
                    <PaperCard key={work.id} work={work} />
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
