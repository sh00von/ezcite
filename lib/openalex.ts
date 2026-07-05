import type { Work, SearchFilters } from "./types";

const BASE = "https://api.openalex.org";
const EMAIL = "hello@ezcite.app"; // polite pool

function headers() {
  return { "User-Agent": `ezcite/1.0 (mailto:${EMAIL})` };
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
): Promise<{
  results: Work[];
  meta: { count: number; page: number; per_page: number };
}> {
  const params = new URLSearchParams();
  params.set("search", filters.query);
  params.set("page", String(page));
  params.set("per-page", String(perPage));
  params.set(
    "select",
    "id,title,display_name,publication_year,publication_date,authorships,cited_by_count,concepts,primary_location,open_access,doi,type,abstract_inverted_index",
  );

  const filterParts: string[] = ["type:article"];
  if (filters.yearFrom)
    filterParts.push(`publication_year:>${filters.yearFrom - 1}`);
  if (filters.yearTo)
    filterParts.push(`publication_year:<${filters.yearTo + 1}`);
  if (filters.openAccessOnly) filterParts.push("open_access.is_oa:true");
  if (filters.minCitations)
    filterParts.push(`cited_by_count:>${filters.minCitations - 1}`);
  if (filters.conceptId) filterParts.push(`concepts.id:${filters.conceptId}`);
  if (filterParts.length) params.set("filter", filterParts.join(","));

  params.set("sort", "cited_by_count:desc");

  const res = await fetch(`${BASE}/works?${params}`, { headers: headers() });
  if (!res.ok) throw new Error(`OpenAlex error: ${res.status}`);
  const data = await res.json();
  return {
    results: data.results ?? [],
    meta: data.meta ?? { count: 0, page, per_page: perPage },
  };
}

export async function getWork(id: string): Promise<Work> {
  const cleanId = id.startsWith("W") ? id : `W${id}`;
  const params = new URLSearchParams();
  params.set(
    "select",
    "id,title,display_name,publication_year,publication_date,authorships,cited_by_count,concepts,primary_location,open_access,doi,type,abstract_inverted_index,referenced_works,related_works",
  );
  const res = await fetch(`${BASE}/works/${cleanId}?${params}`, {
    headers: headers(),
  });
  if (!res.ok) throw new Error(`OpenAlex error: ${res.status}`);
  return res.json();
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
  const res = await fetch(`${BASE}/works?${params}`, { headers: headers() });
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
  const params = new URLSearchParams();
  params.set("filter", `cites:${shortId}`);
  params.set("page", String(page));
  params.set("per-page", String(Math.min(perPage, 200)));
  params.set("sort", "cited_by_count:desc");
  params.set(
    "select",
    "id,title,display_name,publication_year,authorships,cited_by_count,concepts,open_access,doi,referenced_works",
  );
  const res = await fetch(`${BASE}/works?${params}`, { headers: headers() });
  if (!res.ok) return [];
  const data = await res.json();
  return data.results ?? [];
}

/** Batch-fetch works including their referenced_works, in chunks of 50. */
export async function getWorksBatchWithRefs(ids: string[]): Promise<Work[]> {
  const unique = [...new Set(ids.map(openAlexIdToShort))];
  const out: Work[] = [];
  for (let i = 0; i < unique.length; i += 50) {
    const chunk = unique.slice(i, i + 50);
    const params = new URLSearchParams();
    params.set("filter", `openalex:${chunk.join("|")}`);
    params.set("per-page", "50");
    params.set(
      "select",
      "id,title,display_name,publication_year,authorships,cited_by_count,concepts,open_access,doi,referenced_works",
    );
    const res = await fetch(`${BASE}/works?${params}`, { headers: headers() });
    if (!res.ok) continue;
    const data = await res.json();
    out.push(...(data.results ?? []));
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
  const res = await fetch(`${BASE}/autocomplete/works?${params}`, {
    headers: headers(),
  });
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
  const res = await fetch(`${BASE}/concepts?${params}`, { headers: headers() });
  if (!res.ok) return [];
  const data = await res.json();
  return data.results ?? [];
}

export function openAlexIdToShort(id: string): string {
  return id.replace("https://openalex.org/", "");
}
