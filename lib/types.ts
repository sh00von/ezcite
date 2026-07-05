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

export interface SearchFilters {
  query: string;
  yearFrom?: number;
  yearTo?: number;
  openAccessOnly: boolean;
  minCitations?: number;
  conceptId?: string;
  conceptName?: string;
}

export interface SavedPaper {
  id: string;
  work: Work;
  savedAt: string;
  notes: string;
  tags: string[];
}

export interface Collection {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  updatedAt: string;
  papers: SavedPaper[];
  color: string;
}

export interface LibraryStore {
  collections: Collection[];
  exportedAt?: string;
}
