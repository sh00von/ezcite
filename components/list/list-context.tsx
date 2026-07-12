"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import {
  getCollections,
  createCollection,
  updateCollection,
  deleteCollection,
  addPaperToCollection,
  removePaperFromCollection,
  updatePaperNotes,
  updatePaperTags,
  importLibrary,
} from "@/lib/storage";
import { cloud } from "@/lib/cloud-library";
import { useSession, signIn } from "@/lib/auth-client";
import { useToast } from "@/components/ui/toast";
import type { Collection, SavedPaper, Work } from "@/lib/types";

interface ListCtx {
  collections: Collection[];
  activeCollectionId: string;
  activeCollection: Collection | undefined;
  count: number;
  ids: Set<string>;
  setActiveCollectionId: (id: string) => void;
  createFolder: (name: string, color?: string) => void;
  updateFolder: (id: string, name: string, color?: string) => void;
  deleteFolder: (id: string) => void;
  updateNotes: (paperId: string, notes: string) => void;
  updateTags: (paperId: string, tags: string[]) => void;
  removePaper: (paperId: string) => void;
  /** Toggle a paper in the active collection. */
  toggle: (work: Work) => boolean;
  add: (work: Work) => boolean;
  movePaper: (paperId: string, fromId: string, toId: string) => void;
  refresh: () => void;
}

const Ctx = createContext<ListCtx>({
  collections: [],
  activeCollectionId: "",
  activeCollection: undefined,
  count: 0,
  ids: new Set(),
  setActiveCollectionId: () => {},
  createFolder: () => {},
  updateFolder: () => {},

  deleteFolder: () => {},
  updateNotes: () => {},
  updateTags: () => {},
  removePaper: () => {},
  toggle: () => false,
  add: () => false,
  movePaper: () => {},
  refresh: () => {},
});

export function ListProvider({ children }: { children: React.ReactNode }) {
  const [collections, setCollections] = useState<Collection[]>([]);
  const [activeCollectionId, setActiveCollectionIdState] = useState<string>("");
  const { data: session, isPending } = useSession();
  const loggedIn = !!session;
  const toast = useToast();

  const refresh = useCallback(() => {
    if (isPending) return;
    if (!session) {
      setCollections([]);
      setActiveCollectionIdState("");
      return;
    }
    const cols = getCollections();
    if (cols.length === 0) {
      const defaultCol = createCollection("My List");
      setCollections([defaultCol]);
      if (!activeCollectionId) setActiveCollectionIdState(defaultCol.id);
    } else {
      setCollections(cols);
      if (!activeCollectionId || !cols.find(c => c.id === activeCollectionId)) {
        const defaultList = cols.find(c => c.id === "__my_list__") || cols[0];
        setActiveCollectionIdState(defaultList.id);
      }
    }
  }, [activeCollectionId, session, isPending]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // Hydrate from cloud when logged in and localStorage is empty (new device)
  useEffect(() => {
    if (!session) return;
    const local = getCollections();
    const hasLocalData = local.some(c => c.papers.length > 0);
    if (hasLocalData) return;

    fetch("/api/library/collections")
      .then(r => r.ok ? r.json() : [])
      .then(async (cols: Collection[]) => {
        if (!cols.length) return;
        const full: Collection[] = await Promise.all(
          cols.map(async (col) => {
            const r = await fetch(`/api/library/collections/${col.id}`);
            if (!r.ok) return { ...col, papers: [] };
            const data = await r.json();
            return {
              ...col,
              papers: (data.papers as Array<{ id: string; work: SavedPaper["work"]; notes: string; tags: string[]; savedAt: string }>).map(p => ({
                id: p.id.split(":")[1] ?? p.id,
                work: p.work,
                notes: p.notes,
                tags: p.tags,
                savedAt: p.savedAt,
              })),
            };
          })
        );
        importLibrary(JSON.stringify({ collections: full }));
        refresh();
      })
      .catch(() => {});
  // Only run once after session is available
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session]);

  const setActiveCollectionId = useCallback((id: string) => {
    setActiveCollectionIdState(id);
  }, []);

  const createFolder = useCallback((name: string, color?: string) => {
    const col = createCollection(name, "", color);
    if (loggedIn) cloud.createCollection(col);
    refresh();
  }, [loggedIn, refresh]);

  const updateFolder = useCallback((id: string, name: string, color?: string) => {
    const patch: { name: string; color?: string } = { name };
    if (color) patch.color = color;
    updateCollection(id, patch);
    if (loggedIn) cloud.updateCollection(id, patch);
    refresh();
  }, [loggedIn, refresh]);

  const deleteFolder = useCallback((id: string) => {
    deleteCollection(id);
    if (loggedIn) cloud.deleteCollection(id);
    refresh();
  }, [loggedIn, refresh]);

  const updateNotes = useCallback((paperId: string, notes: string) => {
    if (!activeCollectionId) return;
    updatePaperNotes(activeCollectionId, paperId, notes);
    if (loggedIn) cloud.updateNotes(activeCollectionId, paperId, notes);
    refresh();
  }, [activeCollectionId, loggedIn, refresh]);

  const updateTags = useCallback((paperId: string, tags: string[]) => {
    if (!activeCollectionId) return;
    updatePaperTags(activeCollectionId, paperId, tags);
    if (loggedIn) cloud.updateTags(activeCollectionId, paperId, tags);
    refresh();
  }, [activeCollectionId, loggedIn, refresh]);

  const removePaper = useCallback((paperId: string) => {
    if (!activeCollectionId) return;
    removePaperFromCollection(activeCollectionId, paperId);
    if (loggedIn) cloud.removePaper(activeCollectionId, paperId);
    refresh();
  }, [activeCollectionId, loggedIn, refresh]);

  const toggle = useCallback((work: Work) => {
    if (!session) {
      toast("Sign in to save papers and create reading lists.", "info", {
        action: {
          label: "Sign in",
          onClick: () => signIn.social({ provider: "google", callbackURL: window.location.pathname }),
        },
        duration: 8000,
      });
      return false;
    }
    if (!activeCollectionId) return false;
    const col = collections.find(c => c.id === activeCollectionId);
    if (!col) return false;
    const shortId = work.id.replace("https://openalex.org/", "");
    const exists = col.papers.some(p => p.id === shortId);

    if (exists) {
      removePaperFromCollection(activeCollectionId, shortId);
      if (loggedIn) cloud.removePaper(activeCollectionId, shortId);
      refresh();
      return false;
    } else {
      addPaperToCollection(activeCollectionId, work);
      if (loggedIn) cloud.addPaper(activeCollectionId, work);
      refresh();
      return true;
    }
  }, [activeCollectionId, collections, loggedIn, refresh, session, toast]);

  const add = useCallback((work: Work) => {
    if (!session) {
      toast("Sign in to save papers and create reading lists.", "info", {
        action: {
          label: "Sign in",
          onClick: () => signIn.social({ provider: "google", callbackURL: window.location.pathname }),
        },
        duration: 8000,
      });
      return false;
    }
    if (!activeCollectionId) return false;
    const res = addPaperToCollection(activeCollectionId, work);
    if (res && loggedIn) cloud.addPaper(activeCollectionId, work);
    refresh();
    return !!res;
  }, [activeCollectionId, loggedIn, refresh, session, toast]);

  const movePaper = useCallback((paperId: string, fromId: string, toId: string) => {
    const col = collections.find(c => c.id === fromId);
    const paper = col?.papers.find(p => p.id === paperId);
    if (!paper) return;

    addPaperToCollection(toId, paper.work);
    removePaperFromCollection(fromId, paperId);
    if (loggedIn) cloud.movePaper(paperId, fromId, toId, paper.work);
    refresh();
  }, [collections, loggedIn, refresh]);

  const activeCollection = collections.find(c => c.id === activeCollectionId);
  const ids = new Set((activeCollection?.papers || []).map(p => p.id));

  return (
    <Ctx.Provider value={{
      collections,
      activeCollectionId,
      activeCollection,
      count: ids.size,
      ids,
      setActiveCollectionId,
      createFolder,
      updateFolder,
      deleteFolder,
      updateNotes,
      updateTags,
      removePaper,
      toggle,
      add,
      movePaper,
      refresh
    }}>
      {children}
    </Ctx.Provider>
  );
}

export const useList = () => useContext(Ctx);
