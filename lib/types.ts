export interface Author {
  id: string;
  display_name: string;
  orcid?: string;
}

export interface Concept {
  id: string;
  display_name: string;
  level: number;
  score: number;
}

export interface Work {
  id: string;
  title: string;
  display_name: string;
  publication_year: number;
  publication_date: string;
  abstract_inverted_index?: Record<string, number[]>;
  authorships: {
    author: Author;
    institutions: { display_name: string }[];
  }[];
  cited_by_count: number;
  concepts: Concept[];
  primary_location?: {
    source?: { display_name: string; type: string };
    pdf_url?: string;
    landing_page_url?: string;
    is_oa: boolean;
  };
  open_access: { is_oa: boolean; oa_url?: string };
  doi?: string;
  referenced_works: string[];
  related_works: string[];
  type: string;
}

export type SearchSort = "relevance" | "citations" | "date";
export type SearchScope = "all" | "title" | "author" | "abstract";

export interface SearchFilters {
  query: string;
  yearFrom?: number;
  yearTo?: number;
  openAccessOnly: boolean;
  minCitations?: number;
  conceptId?: string;
  conceptName?: string;
  /** How results are ordered. Defaults to relevance. */
  sort?: SearchSort;
  /** Which field the query targets. Defaults to all fields. */
  scope?: SearchScope;
  /** OpenAlex work type, e.g. "article", "review", "book-chapter". Empty = any. */
  workType?: string;
  /** Only works that have a DOI. */
  hasDoi?: boolean;
  /** ISO language code, e.g. "en". Empty = any. */
  language?: string;
}

export interface SearchFacets {
  openAccess: number;
  types: { key: string; count: number }[];
}

export interface SavedPaper {
  id: string;
  work: Work;
  savedAt: string;
  notes: string;
  tags: string[];
  readingStatus: ReadingStatus;
  isOptimistic?: boolean;
}

/** A paper's place in a student's active research workflow. */
export type ReadingStatus = "unread" | "reading" | "done" | "cited";

export interface CollectionProgress {
  total: number;
  unread: number;
  reading: number;
  done: number;
  cited: number;
  percent: number;
  topTags: string[];
}

export interface Collection {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  updatedAt: string;
  papers: SavedPaper[];
  color: string;
  progress?: CollectionProgress;
}

export interface LibraryStore {
  collections: Collection[];
  exportedAt?: string;
}

export type CitationStyle = "apa" | "mla" | "chicago" | "harvard" | "ieee" | "bibtex";

/** A thematic group in the Notes → Draft workspace. */
export interface DraftTheme {
  id: string; // crypto.randomUUID()
  name: string; // e.g. "CNN-based approaches"
  paperIds: string[]; // OpenAlex short ids from the collection
  text: string; // paragraph text; may contain [@Wxxx] citation tokens
}
