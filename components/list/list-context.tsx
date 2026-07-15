"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { useSession, signIn } from "@/lib/auth/client";
import { useToast } from "@/components/ui/toast";
import type { Collection, SavedPaper, Work } from "@/lib/types";

interface ListCtx {
  collections: Collection[];
  activeCollectionId: string;
  activeCollection: Collection | undefined;
  count: number;
  ids: Set<string>;
  loading: boolean;
  setActiveCollectionId: (id: string) => void;
  createFolder: (name: string, color?: string) => Promise<Collection>;
  updateFolder: (id: string, name: string, color?: string) => Promise<void>;
  deleteFolder: (id: string) => Promise<void>;
  updateNotes: (paperId: string, notes: string) => Promise<void>;
  updateTags: (paperId: string, tags: string[]) => Promise<void>;
  removePaper: (paperId: string) => Promise<void>;
  toggle: (work: Work) => Promise<boolean>;
  add: (work: Work) => Promise<boolean>;
  addToCollection: (collectionId: string, work: Work) => Promise<boolean>;
  movePaper: (paperId: string, fromId: string, toId: string) => Promise<void>;
  refresh: () => Promise<void>;
}

const Ctx = createContext<ListCtx>({
  collections: [],
  activeCollectionId: "",
  activeCollection: undefined,
  count: 0,
  ids: new Set(),
  loading: false,
  setActiveCollectionId: () => {},
  createFolder: async () => { throw new Error("not mounted"); },
  updateFolder: async () => {},
  deleteFolder: async () => {},
  updateNotes: async () => {},
  updateTags: async () => {},
  removePaper: async () => {},
  toggle: async () => false,
  add: async () => false,
  addToCollection: async () => false,
  movePaper: async () => {},
  refresh: async () => {},
});

async function apiFetch(path: string, method = "GET", body?: unknown) {
  const res = await fetch(path, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok && res.status !== 204) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error ?? "Request failed");
  }
  if (res.status === 204) return null;
  return res.json();
}

async function fetchAllCollections(): Promise<Collection[]> {
  const cols: Array<{ id: string; name: string; description: string; color: string; createdAt: string; updatedAt: string; reviewQuestion: string; reviewMode: boolean }> =
    await apiFetch("/api/library/collections");

  const full = await Promise.all(
    cols.map(async (col) => {
      const data = await apiFetch(`/api/library/collections/${col.id}`);
      const papers: SavedPaper[] = (data.papers ?? []).map(
        (p: { id: string; work: Work; notes: string; tags: string[]; savedAt: string; screeningStatus?: SavedPaper["screeningStatus"]; exclusionReason?: string; screeningNote?: string; screenedAt?: string | null; evidence?: SavedPaper["evidence"]; readingStatus?: SavedPaper["readingStatus"] }) => ({
          id: p.id.includes(":") ? p.id.split(":")[1] : p.id,
          work: p.work,
          notes: p.notes,
          tags: p.tags,
          savedAt: p.savedAt,
          screeningStatus: p.screeningStatus ?? "to_review",
          exclusionReason: p.exclusionReason ?? "",
          screeningNote: p.screeningNote ?? "",
          screenedAt: p.screenedAt ?? null,
          evidence: p.evidence ?? {},
          readingStatus: p.readingStatus ?? "unread",
        }),
      );
      return { ...col, papers };
    }),
  );

  return full;
}

export function ListProvider({ children }: { children: React.ReactNode }) {
  const [collections, setCollections] = useState<Collection[]>([]);
  const [activeCollectionId, setActiveCollectionIdState] = useState("");
  const [loading, setLoading] = useState(false);
  const { data: session } = useSession();
  const toast = useToast();

  const refresh = useCallback(async () => {
    if (!session) {
      setCollections([]);
      setActiveCollectionIdState("");
      return;
    }
    setLoading(true);
    try {
      const cols = await fetchAllCollections();
      setCollections(cols);
      setActiveCollectionIdState((prev) => {
        if (prev && cols.find((c) => c.id === prev)) return prev;
        return cols[0]?.id ?? "";
      });
    } catch {
      // silently keep stale state
    } finally {
      setLoading(false);
    }
  }, [session]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const setActiveCollectionId = useCallback((id: string) => {
    setActiveCollectionIdState(id);
  }, []);

  const createFolder = useCallback(
    async (name: string, color?: string): Promise<Collection> => {
      const col = await apiFetch("/api/library/collections", "POST", {
        name,
        color: color ?? "#6366f1",
      });
      const newCol: Collection = { ...col, papers: [] };
      setCollections((prev) => [...prev, newCol]);
      setActiveCollectionIdState((prev) => prev || col.id);
      return newCol;
    },
    [],
  );

  const updateFolder = useCallback(
    async (id: string, name: string, color?: string) => {
      const updated = await apiFetch(`/api/library/collections/${id}`, "PATCH", { name, color });
      setCollections((prev) =>
        prev.map((c) => (c.id === id ? { ...c, ...updated } : c)),
      );
    },
    [],
  );

  const deleteFolder = useCallback(async (id: string) => {
    await apiFetch(`/api/library/collections/${id}`, "DELETE");
    setCollections((prev) => {
      const next = prev.filter((c) => c.id !== id);
      setActiveCollectionIdState((cur) =>
        cur === id ? (next[0]?.id ?? "") : cur,
      );
      return next;
    });
  }, []);

  const updateNotes = useCallback(
    async (paperId: string, notes: string) => {
      if (!activeCollectionId) return;
      await apiFetch("/api/library/papers", "PATCH", {
        collectionId: activeCollectionId,
        paperId,
        notes,
      });
      setCollections((prev) =>
        prev.map((c) =>
          c.id !== activeCollectionId
            ? c
            : {
                ...c,
                papers: c.papers.map((p) =>
                  p.id === paperId ? { ...p, notes } : p,
                ),
              },
        ),
      );
    },
    [activeCollectionId],
  );

  const updateTags = useCallback(
    async (paperId: string, tags: string[]) => {
      if (!activeCollectionId) return;
      await apiFetch("/api/library/papers", "PATCH", {
        collectionId: activeCollectionId,
        paperId,
        tags,
      });
      setCollections((prev) =>
        prev.map((c) =>
          c.id !== activeCollectionId
            ? c
            : {
                ...c,
                papers: c.papers.map((p) =>
                  p.id === paperId ? { ...p, tags } : p,
                ),
              },
        ),
      );
    },
    [activeCollectionId],
  );

  const removePaper = useCallback(
    async (paperId: string) => {
      if (!activeCollectionId) return;
      await apiFetch("/api/library/papers", "DELETE", {
        collectionId: activeCollectionId,
        paperId,
      });
      setCollections((prev) =>
        prev.map((c) =>
          c.id !== activeCollectionId
            ? c
            : { ...c, papers: c.papers.filter((p) => p.id !== paperId) },
        ),
      );
    },
    [activeCollectionId],
  );

  const addToCollection = useCallback(async (collectionId: string, work: Work): Promise<boolean> => {
    const shortId = work.id.replace("https://openalex.org/", "");
    const col = collections.find((c) => c.id === collectionId);
    if (col?.papers.some((p) => p.id === shortId)) return false;

    const row = await apiFetch("/api/library/papers", "POST", { collectionId, work });
    if (!row) return false;

    const paper: SavedPaper = {
      id: shortId,
      work,
      notes: row.notes ?? "",
      tags: row.tags ?? [],
      savedAt: row.savedAt ?? new Date().toISOString(),
      screeningStatus: row.screeningStatus ?? "to_review",
      exclusionReason: row.exclusionReason ?? "",
      screeningNote: row.screeningNote ?? "",
      screenedAt: row.screenedAt ?? null,
      evidence: row.evidence ?? {},
      readingStatus: row.readingStatus ?? "unread",
    };
    setCollections((prev) =>
      prev.map((c) =>
        c.id !== collectionId ? c : { ...c, papers: [...c.papers, paper] },
      ),
    );
    return true;
  }, [collections]);

  const toggle = useCallback(
    async (work: Work): Promise<boolean> => {
      if (!session) {
        toast("Sign in to save papers and create reading lists.", "info", {
          action: {
            label: "Sign in",
            onClick: () =>
              signIn.social({ provider: "google", callbackURL: window.location.pathname }),
          },
          duration: 8000,
        });
        return false;
      }
      if (!activeCollectionId) return false;

      const shortId = work.id.replace("https://openalex.org/", "");
      const col = collections.find((c) => c.id === activeCollectionId);
      const exists = col?.papers.some((p) => p.id === shortId);

      if (exists) {
        await removePaper(shortId);
        return false;
      }
      return addToCollection(activeCollectionId, work);
    },
    [activeCollectionId, collections, session, toast, removePaper, addToCollection],
  );

  const add = useCallback(
    async (work: Work): Promise<boolean> => {
      if (!session) {
        toast("Sign in to save papers and create reading lists.", "info", {
          action: {
            label: "Sign in",
            onClick: () =>
              signIn.social({ provider: "google", callbackURL: window.location.pathname }),
          },
          duration: 8000,
        });
        return false;
      }
      if (!activeCollectionId) return false;
      return addToCollection(activeCollectionId, work);
    },
    [activeCollectionId, session, toast, addToCollection],
  );

  const movePaper = useCallback(
    async (paperId: string, fromId: string, toId: string) => {
      const col = collections.find((c) => c.id === fromId);
      const paper = col?.papers.find((p) => p.id === paperId);
      if (!paper) return;

      await Promise.all([
        apiFetch("/api/library/papers", "POST", { collectionId: toId, work: paper.work }),
        apiFetch("/api/library/papers", "DELETE", { collectionId: fromId, paperId }),
      ]);

      setCollections((prev) =>
        prev.map((c) => {
          if (c.id === fromId) return { ...c, papers: c.papers.filter((p) => p.id !== paperId) };
          if (c.id === toId) return { ...c, papers: [...c.papers, paper] };
          return c;
        }),
      );
    },
    [collections],
  );

  const activeCollection = collections.find((c) => c.id === activeCollectionId);
  const ids = new Set((activeCollection?.papers ?? []).map((p) => p.id));

  return (
    <Ctx.Provider
      value={{
        collections,
        activeCollectionId,
        activeCollection,
        count: ids.size,
        ids,
        loading,
        setActiveCollectionId,
        createFolder,
        updateFolder,
        deleteFolder,
        updateNotes,
        updateTags,
        removePaper,
        toggle,
        add,
        addToCollection,
        movePaper,
        refresh,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export const useList = () => useContext(Ctx);
