"use client";

import { useEffect, useState, useCallback, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import {
  MagnifyingGlass,
  Funnel,
  X,
  CaretLeft,
  CaretRight,
  SpinnerGap,
} from "@phosphor-icons/react";
import { searchWorks } from "@/lib/openalex";
import { isPaperSaved } from "@/lib/storage";
import type { Work, SearchFilters } from "@/lib/types";
import { PaperCard } from "@/components/paper/paper-card";
import { SaveToCollectionModal } from "@/components/paper/save-to-collection-modal";

const CURRENT_YEAR = new Date().getFullYear();

function SearchInner() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [filters, setFilters] = useState<SearchFilters>({
    query: searchParams.get("q") ?? "",
    openAccessOnly: false,
  });
  const [showFilters, setShowFilters] = useState(false);
  const [results, setResults] = useState<Work[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [savedWork, setSavedWork] = useState<Work | null>(null);
  const [savedMap, setSavedMap] = useState<Record<string, boolean>>({});

  const doSearch = useCallback(
    async (f: SearchFilters, p: number) => {
      if (!f.query.trim()) return;
      setLoading(true);
      setError("");
      try {
        const { results: res, meta } = await searchWorks(f, p);
        setResults(res);
        setTotal(meta.count);
        const map: Record<string, boolean> = {};
        for (const w of res) map[w.id] = isPaperSaved(w.id).saved;
        setSavedMap(map);
      } catch {
        setError("Search failed. Please try again.");
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    const q = searchParams.get("q") ?? "";
    if (q) {
      setQuery(q);
      const f = { ...filters, query: q };
      setFilters(f);
      doSearch(f, 1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const f = { ...filters, query: query.trim() };
    setFilters(f);
    setPage(1);
    router.push(`/search?q=${encodeURIComponent(query.trim())}`);
    doSearch(f, 1);
  }

  function handlePageChange(next: number) {
    setPage(next);
    doSearch(filters, next);
    window.scrollTo({ top: 0 });
  }

  function applyFilters() {
    const f = { ...filters, query };
    setFilters(f);
    setPage(1);
    doSearch(f, 1);
    setShowFilters(false);
  }

  function afterSave(work: Work) {
    setSavedMap((prev) => ({ ...prev, [work.id]: true }));
    setSavedWork(null);
  }

  const totalPages = Math.ceil(Math.min(total, 10000) / 20);

  return (
    <div className="flex min-h-screen">
      {/* Main */}
      <div className="flex-1 p-8">
        {/* Search bar */}
        <form onSubmit={handleSearch} className="flex gap-2 mb-6">
          <div className="relative flex-1 max-w-2xl">
            <MagnifyingGlass className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search 250M+ papers..."
              className="w-full rounded-lg border border-input bg-background py-2.5 pl-9 pr-4 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            Search
          </button>
          <button
            type="button"
            onClick={() => setShowFilters((s) => !s)}
            className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-2.5 text-sm text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          >
            <Funnel className="size-4" />
            Filters
          </button>
        </form>

        {/* Filter panel */}
        {showFilters && (
          <div className="mb-6 rounded-xl border border-border bg-card p-5 max-w-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold">Filters</h3>
              <button type="button" onClick={() => setShowFilters(false)}>
                <X className="size-4 text-muted-foreground" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">Year from</label>
                <input
                  type="number"
                  min={1900}
                  max={CURRENT_YEAR}
                  value={filters.yearFrom ?? ""}
                  onChange={(e) => setFilters((f) => ({ ...f, yearFrom: e.target.value ? +e.target.value : undefined }))}
                  placeholder="e.g. 2015"
                  className="w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">Year to</label>
                <input
                  type="number"
                  min={1900}
                  max={CURRENT_YEAR}
                  value={filters.yearTo ?? ""}
                  onChange={(e) => setFilters((f) => ({ ...f, yearTo: e.target.value ? +e.target.value : undefined }))}
                  placeholder={String(CURRENT_YEAR)}
                  className="w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">Min citations</label>
                <input
                  type="number"
                  min={0}
                  value={filters.minCitations ?? ""}
                  onChange={(e) => setFilters((f) => ({ ...f, minCitations: e.target.value ? +e.target.value : undefined }))}
                  placeholder="e.g. 10"
                  className="w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm outline-none focus:border-primary"
                />
              </div>
              <div className="flex items-end pb-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={filters.openAccessOnly}
                    onChange={(e) => setFilters((f) => ({ ...f, openAccessOnly: e.target.checked }))}
                    className="rounded border-border accent-primary"
                  />
                  <span className="text-sm text-foreground">Open Access only</span>
                </label>
              </div>
            </div>
            <button
              type="button"
              onClick={applyFilters}
              className="mt-4 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
            >
              Apply Filters
            </button>
          </div>
        )}

        {/* Results */}
        {loading && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground py-12 justify-center">
            <SpinnerGap className="size-4 animate-spin" />
            Searching...
          </div>
        )}

        {error && (
          <div className="rounded-lg bg-destructive/10 border border-destructive/20 px-4 py-3 text-sm text-destructive">
            {error}
          </div>
        )}

        {!loading && !error && results.length > 0 && (
          <>
            <p className="text-xs text-muted-foreground mb-4">
              {total.toLocaleString()} results · page {page} of {totalPages}
            </p>
            <div className="flex flex-col gap-3 max-w-3xl">
              {results.map((work) => (
                <PaperCard
                  key={work.id}
                  work={work}
                  isSaved={savedMap[work.id]}
                  onSave={(w) => setSavedWork(w)}
                />
              ))}
            </div>

            {/* Pagination */}
            <div className="flex items-center gap-2 mt-8">
              <button
                type="button"
                disabled={page === 1}
                onClick={() => handlePageChange(page - 1)}
                className="flex items-center gap-1 rounded-md border border-border px-3 py-1.5 text-sm disabled:opacity-40 hover:bg-muted transition-colors"
              >
                <CaretLeft className="size-3.5" /> Prev
              </button>
              <span className="text-xs text-muted-foreground px-2">
                {page} / {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => handlePageChange(page + 1)}
                className="flex items-center gap-1 rounded-md border border-border px-3 py-1.5 text-sm disabled:opacity-40 hover:bg-muted transition-colors"
              >
                Next <CaretRight className="size-3.5" />
              </button>
            </div>
          </>
        )}

        {!loading && !error && results.length === 0 && filters.query && (
          <div className="py-16 text-center text-sm text-muted-foreground">
            No results found for &ldquo;{filters.query}&rdquo;
          </div>
        )}

        {!filters.query && !loading && (
          <div className="py-16 text-center text-sm text-muted-foreground">
            Enter a search term to find papers.
          </div>
        )}
      </div>

      {savedWork && (
        <SaveToCollectionModal
          work={savedWork}
          onClose={() => afterSave(savedWork)}
        />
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
