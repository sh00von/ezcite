import { type Work } from "./types";
import { getWork } from "./openalex";

export interface OpenAlexAuthor {
  id: string;
  display_name: string;
  orcid?: string;
  works_count: number;
  cited_by_count: number;
  last_known_institution?: {
    id: string;
    display_name: string;
    country_code: string;
    type: string;
  };
  summary_stats?: {
    h_index: number;
    i10_index: number;
  };
}

const AUTHOR_CACHE = new Map<string, OpenAlexAuthor>();
const TOP_WORKS_CACHE = new Map<string, Work[]>();

/** Fetch an author by OpenAlex ID */
export async function getAuthor(id: string): Promise<OpenAlexAuthor> {
  const shortId = id.replace("https://openalex.org/", "");
  if (AUTHOR_CACHE.has(shortId)) {
    return AUTHOR_CACHE.get(shortId)!;
  }
  
  const res = await fetch(`/api/openalex/authors/${shortId}`);
  
  if (!res.ok) {
    throw new Error(`Failed to fetch author ${shortId}`);
  }
  
  const data = await res.json();
  AUTHOR_CACHE.set(shortId, data);
  return data;
}

/** Fetch the top cited works for an author */
export async function getAuthorTopWorks(id: string, limit = 10): Promise<Work[]> {
  const shortId = id.replace("https://openalex.org/", "");
  const cacheKey = `${shortId}-${limit}`;
  
  if (TOP_WORKS_CACHE.has(cacheKey)) {
    return TOP_WORKS_CACHE.get(cacheKey)!;
  }
  
  // Construct a query to get works where this author is an author, sorted by citations
  const query = `/api/openalex/works?filter=author.id:${shortId}&sort=cited_by_count:desc&per-page=${limit}`;
  
  const res = await fetch(query);
  
  if (!res.ok) {
    throw new Error(`Failed to fetch top works for author ${shortId}`);
  }
  
  const data = await res.json();
  
  // The API returns an array of works in `results`. 
  // We can just cast them to Work. The format is generally identical.
  const works = data.results as Work[];
  TOP_WORKS_CACHE.set(cacheKey, works);
  
  return works;
}
