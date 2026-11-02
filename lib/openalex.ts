import type { SearchFacets, SearchFilters, Work } from "./types";

// All OpenAlex traffic goes through our own server route, which injects the API
// key server-side. The browser never sees the key (not in the bundle, URLs, or
// Referer/access logs). See app/api/openalex/[...path]/route.ts.
const PROXY = "/api/openalex";

function url(path: string, params: URLSearchParams): string {
  return `${PROXY}${path}?${params}`;
}

/**
 * fetch wrapper that transparently retries on 429 (rate limit) with a short
 * backoff. OpenAlex's per-second cap is easy to hit when several calls fire at
 * once; a couple of quick retries almost always succeed.
 */
async function oaFetch(
  requestUrl: string,
  signal?: AbortSignal,
  retries = 2,
): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(requestUrl, { signal });
    if (res.status !== 429 || attempt >= retries) return res;
    await new Promise((r) => setTimeout(r, 600 * (attempt + 1)));
    if (signal?.aborted) return res;
  }
}

const WORK_SELECT =
  "id,title,display_name,publication_year,publication_date,authorships,cited_by_count,concepts,primary_location,open_access,doi,type,abstract_inverted_index";

/** Shared filter builder so search results and facet counts stay in sync. */
function buildWorkFilter(filters: SearchFilters): string[] {
  const parts: string[] = [];

  // Field-scoped query (title/author/abstract). "all" uses the `search` param instead.
  const q = filters.query.trim();
  if (q && filters.scope === "title") parts.push(`title.search:${q}`);
  else if (q && filters.scope === "author")
    parts.push(`raw_author_name.search:${q}`);
  else if (q && filters.scope === "abstract")
    parts.push(`abstract.search:${q}`);

  const workType = filters.workType ?? "article";
  if (workType) parts.push(`type:${workType}`);
  if (filters.yearFrom) parts.push(`publication_year:>${filters.yearFrom - 1}`);
  if (filters.yearTo) parts.push(`publication_year:<${filters.yearTo + 1}`);
  if (filters.openAccessOnly) parts.push("open_access.is_oa:true");
  if (filters.minCitations)
    parts.push(`cited_by_count:>${filters.minCitations - 1}`);
  if (filters.conceptId) parts.push(`concepts.id:${filters.conceptId}`);
  if (filters.hasDoi) parts.push("has_doi:true");
  if (filters.language) parts.push(`language:${filters.language}`);
  return parts;
}

function sortParam(sort: SearchFilters["sort"]): string | null {
  if (sort === "citations") return "cited_by_count:desc";
  if (sort === "date") return "publication_date:desc";
  return null; // relevance → OpenAlex default relevance_score:desc
}

export function reconstructAbstract(
  invertedIndex: Record<string, number[]> | undefined,
): string {
  if (!invertedIndex) return "";
  const words: string[] = [];
  for (const [word, positions] of Object.entries(invertedIndex)) {
    for (const pos of positions) {
      words[pos] = word;
    }
  }
  return words.join(" ");
}

export async function searchWorks(
  filters: SearchFilters,
  page = 1,
  perPage = 20,
  signal?: AbortSignal,
): Promise<{
  results: Work[];
  meta: { count: number; page: number; per_page: number };
}> {
  const params = new URLSearchParams();

  // "all" scope uses the free-text `search` param; field scopes go in `filter`.
  if (filters.query.trim() && (filters.scope ?? "all") === "all") {
    params.set("search", filters.query.trim());
  }
  params.set("page", String(page));
  params.set("per-page", String(perPage));
  params.set("select", WORK_SELECT);

  const filterParts = buildWorkFilter(filters);
  if (filterParts.length) params.set("filter", filterParts.join(","));

  const sort = sortParam(filters.sort);
  if (sort) params.set("sort", sort);

  const res = await oaFetch(url("/works", params), signal);
  if (!res.ok) throw new Error(`OpenAlex error: ${res.status}`);
  const data = await res.json();
  return {
    results: data.results ?? [],
    meta: data.meta ?? { count: 0, page, per_page: perPage },
  };
}

/**
 * Facet counts for the current query (Open Access total + counts per work type),
 * ignoring the OA and type filters themselves so the numbers reflect what
 * toggling them would yield. One request per grouped dimension.
 */
const facetCache = new Map<string, SearchFacets>();

export async function getSearchFacets(
  filters: SearchFilters,
  signal?: AbortSignal,
): Promise<SearchFacets> {
  const key = JSON.stringify({
    q: filters.query.trim(),
    scope: filters.scope ?? "all",
    yf: filters.yearFrom,
    yt: filters.yearTo,
    mc: filters.minCitations,
    lang: filters.language,
    doi: filters.hasDoi,
  });
  const cached = facetCache.get(key);
  if (cached) return cached;

  async function groupBy(
    f: SearchFilters,
    field: string,
  ): Promise<{ key: string; count: number }[]> {
    const params = new URLSearchParams();
    if (f.query.trim() && (f.scope ?? "all") === "all") {
      params.set("search", f.query.trim());
    }
    const parts = buildWorkFilter(f);
    if (parts.length) params.set("filter", parts.join(","));
    params.set("group_by", field);
    params.set("per-page", "1");
    const res = await oaFetch(url("/works", params), signal);
    if (!res.ok) return [];
    const data = await res.json();
    return (data.group_by ?? []).map(
      (g: { key: string; key_display_name?: string; count: number }) => ({
        key: g.key_display_name ?? g.key,
        count: g.count,
      }),
    );
  }

  // Sequential (not parallel) to stay under the per-second rate limit.
  const oaGroups = await groupBy(
    { ...filters, openAccessOnly: false },
    "open_access.is_oa",
  );
  const typeGroups = await groupBy({ ...filters, workType: "" }, "type");

  const openAccess =
    oaGroups.find((g) => g.key.toLowerCase() === "true")?.count ?? 0;

  const result: SearchFacets = { openAccess, types: typeGroups.slice(0, 6) };
  facetCache.set(key, result);
  return result;
}

const workCache = new Map<string, Work>();
const citingWorksCache = new Map<string, Work[]>();

export async function getWork(id: string): Promise<Work> {
  const cleanId = id.startsWith("W") ? id : `W${id}`;
  const cached = workCache.get(cleanId);
  if (cached && (cached as any)._full) return cached;
  
  const params = new URLSearchParams();
  params.set(
    "select",
    "id,title,display_name,publication_year,publication_date,authorships,cited_by_count,concepts,primary_location,open_access,doi,type,abstract_inverted_index,referenced_works,related_works",
  );
  const res = await oaFetch(url(`/works/${cleanId}`, params));
  if (!res.ok) throw new Error(`OpenAlex error: ${res.status}`);
  const data = await res.json();
  data._full = true;
  workCache.set(cleanId, data);
  return data;
}

export async function getWorksByIds(ids: string[]): Promise<Work[]> {
  if (!ids.length) return [];
  const chunks = ids.slice(0, 50);
  const filter = `openalex:${chunks.join("|")}`;
  const params = new URLSearchParams();
  params.set("filter", filter);
  params.set("per-page", "50");
  params.set(
    "select",
    "id,title,display_name,publication_year,authorships,cited_by_count,concepts,open_access,doi",
  );
  const res = await oaFetch(url("/works", params));
  if (!res.ok) return [];
  const data = await res.json();
  return data.results ?? [];
}

/** Works that CITE the given work (incoming citations). */
export async function getCitingWorks(
  id: string,
  page = 1,
  perPage = 20,
): Promise<Work[]> {
  const shortId = openAlexIdToShort(id);
  const cacheKey = `${shortId}-${page}-${perPage}`;
  if (citingWorksCache.has(cacheKey)) return citingWorksCache.get(cacheKey)!;

  const params = new URLSearchParams();
  params.set("filter", `cites:${shortId}`);
  params.set("page", String(page));
  params.set("per-page", String(Math.min(perPage, 100)));
  params.set("sort", "cited_by_count:desc");
  params.set(
    "select",
    "id,title,display_name,publication_year,authorships,cited_by_count,concepts,open_access,doi,referenced_works",
  );
  const res = await oaFetch(url("/works", params));
  if (!res.ok) return [];
  const data = await res.json();
  const results = data.results ?? [];

  citingWorksCache.set(cacheKey, results);
  for (const w of results) {
    workCache.set(openAlexIdToShort(w.id), w);
  }
  return results;
}

/** Batch-fetch works including their referenced_works, in chunks of 50. */
export async function getWorksBatchWithRefs(ids: string[]): Promise<Work[]> {
  const unique = [...new Set(ids.map(openAlexIdToShort))];
  const out: Work[] = [];
  const missing: string[] = [];

  for (const id of unique) {
    const cached = workCache.get(id);
    if (cached && cached.referenced_works) {
      out.push(cached);
    } else {
      missing.push(id);
    }
  }

  for (let i = 0; i < missing.length; i += 50) {
    const chunk = missing.slice(i, i + 50);
    const params = new URLSearchParams();
    params.set("filter", `openalex:${chunk.join("|")}`);
    params.set("per-page", "50");
    params.set(
      "select",
      "id,title,display_name,publication_year,authorships,cited_by_count,concepts,open_access,doi,referenced_works",
    );
    const res = await oaFetch(url("/works", params));
    if (!res.ok) continue;
    const data = await res.json();
    const results = data.results ?? [];

    out.push(...results);
    for (const w of results) {
      workCache.set(openAlexIdToShort(w.id), w);
    }
  }
  return out;
}

/** Autocomplete works by title for seed selection. */
export async function autocompleteWorks(query: string): Promise<
  {
    id: string;
    title: string;
    year?: number;
    authors?: string;
    cited?: number;
  }[]
> {
  if (!query.trim()) return [];
  const params = new URLSearchParams();
  params.set("q", query);
  const res = await oaFetch(url("/autocomplete/works", params));
  if (!res.ok) return [];
  const data = await res.json();
  return (data.results ?? []).map(
    (r: {
      id: string;
      display_name: string;
      hint?: string;
      cited_by_count?: number;
      publication_year?: number;
    }) => ({
      id: openAlexIdToShort(r.id),
      title: r.display_name,
      authors: r.hint,
      cited: r.cited_by_count,
      year: r.publication_year,
    }),
  );
}

export async function searchConcepts(
  query: string,
): Promise<{ id: string; display_name: string }[]> {
  const params = new URLSearchParams();
  params.set("search", query);
  params.set("per-page", "10");
  params.set("select", "id,display_name");
  const res = await oaFetch(url("/concepts", params));
  if (!res.ok) return [];
  const data = await res.json();
  return data.results ?? [];
}

export function openAlexIdToShort(id: string): string {
  return id.replace("https://openalex.org/", "");
}

/** Look up a single work by DOI. Returns null if not found. */
export async function lookupByDoi(doi: string): Promise<Work | null> {
  const params = new URLSearchParams();
  params.set("filter", `doi:${doi}`);
  params.set("per-page", "1");
  params.set("select", WORK_SELECT + ",referenced_works,related_works");
  try {
    const res = await oaFetch(url("/works", params));
    if (!res.ok) return null;
    const data = await res.json();
    return (data.results?.[0] as Work) ?? null;
  } catch {
    return null;
  }
}

/** Look up a work by title (best-match). Returns null if not found. */
export async function lookupByTitle(title: string): Promise<Work | null> {
  const params = new URLSearchParams();
  params.set("search", title);
  params.set("per-page", "1");
  params.set("select", WORK_SELECT + ",referenced_works,related_works");
  try {
    const res = await oaFetch(url("/works", params));
    if (!res.ok) return null;
    const data = await res.json();
    return (data.results?.[0] as Work) ?? null;
  } catch {
    return null;
  }
}
