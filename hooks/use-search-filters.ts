"use client";

import { useCallback, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { SearchFilters, SearchScope, SearchSort } from "@/lib/types";

export function useSearchFilters() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [yearFrom, setYearFrom] = useState(searchParams.get("from") ?? "");
  const [yearTo, setYearTo] = useState(searchParams.get("to") ?? "");
  const [minCit, setMinCit] = useState(searchParams.get("citations") ?? "");
  const [oaOnly, setOaOnly] = useState(searchParams.get("oa") === "true");
  const [scope, setScope] = useState<SearchScope>(
    (searchParams.get("scope") as SearchScope) ?? "all",
  );
  const [workType, setWorkType] = useState(searchParams.get("type") ?? "article");
  const [hasDoi, setHasDoi] = useState(searchParams.get("has_doi") === "true");
  const [language, setLanguage] = useState(searchParams.get("lang") ?? "");
  const [sort, setSort] = useState<SearchSort>(
    (searchParams.get("sort") as SearchSort) ?? "relevance",
  );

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

  function syncFromUrl() {
    setYearFrom(searchParams.get("from") ?? "");
    setYearTo(searchParams.get("to") ?? "");
    setMinCit(searchParams.get("citations") ?? "");
    setOaOnly(searchParams.get("oa") === "true");
    setScope((searchParams.get("scope") as SearchScope) ?? "all");
    setWorkType(searchParams.get("type") ?? "article");
    setHasDoi(searchParams.get("has_doi") === "true");
    setLanguage(searchParams.get("lang") ?? "");
    setSort((searchParams.get("sort") as SearchSort) ?? "relevance");
  }

  function filtersFromUrl(q: string): SearchFilters {
    return {
      query: q.trim(),
      openAccessOnly: searchParams.get("oa") === "true",
      yearFrom: searchParams.get("from") ? +searchParams.get("from")! : undefined,
      yearTo: searchParams.get("to") ? +searchParams.get("to")! : undefined,
      minCitations: searchParams.get("citations") ? +searchParams.get("citations")! : undefined,
      scope: (searchParams.get("scope") as SearchScope) ?? "all",
      workType: searchParams.get("type") ?? "article",
      hasDoi: searchParams.get("has_doi") === "true",
      language: searchParams.get("lang") || undefined,
      sort: (searchParams.get("sort") as SearchSort) ?? "relevance",
    };
  }

  function applyFilter(currentFilters: SearchFilters, patch: Partial<SearchFilters>) {
    const f = { ...currentFilters, ...patch };
    const params = new URLSearchParams();
    params.set("q", f.query);
    if (searchParams.get("ai") === "true") params.set("ai", "true");
    if (f.openAccessOnly) params.set("oa", "true");
    if (f.yearFrom) params.set("from", String(f.yearFrom));
    if (f.yearTo) params.set("to", String(f.yearTo));
    if (f.minCitations) params.set("citations", String(f.minCitations));
    if (f.scope && f.scope !== "all") params.set("scope", f.scope);
    if (f.workType) params.set("type", f.workType);
    if (f.hasDoi) params.set("has_doi", "true");
    if (f.language) params.set("lang", f.language);
    if (f.sort && f.sort !== "relevance") params.set("sort", f.sort);
    router.push(`/search?${params.toString()}`);
    return f;
  }

  function clearFilters(query: string) {
    const params = new URLSearchParams();
    params.set("q", query);
    if (searchParams.get("ai") === "true") params.set("ai", "true");
    router.push(`/search?${params.toString()}`);
  }

  const hasActiveFilters = (f: SearchFilters) =>
    !!(
      f.openAccessOnly ||
      f.yearFrom ||
      f.yearTo ||
      f.minCitations ||
      (f.scope && f.scope !== "all") ||
      (f.workType ?? "article") !== "article" ||
      f.hasDoi ||
      f.language
    );

  return {
    yearFrom, setYearFrom,
    yearTo, setYearTo,
    minCit, setMinCit,
    oaOnly, setOaOnly,
    scope, setScope,
    workType, setWorkType,
    hasDoi, setHasDoi,
    language, setLanguage,
    sort, setSort,
    buildFilters,
    syncFromUrl,
    filtersFromUrl,
    applyFilter,
    clearFilters,
    hasActiveFilters,
  };
}
