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
} from "@/lib/storage";
import { cloud } from "@/lib/cloud-library";
import { useSession } from "@/lib/auth-client";
import type { Collection, Work } from "@/lib/types";

interface ListCtx {
  collections: Collection[];
  activeCollectionId: string;
  activeCollection: Collection | undefined;
  count: number;
  ids: Set<string>;
  setActiveCollectionId: (id: string) => void;
  createFolder: (name: string) => void;
  updateFolder: (id: string, name: string) => void;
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
  const { data: session } = useSession();
  const loggedIn = !!session;

  const refresh = useCallback(() => {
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
  }, [activeCollectionId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const setActiveCollectionId = useCallback((id: string) => {
    setActiveCollectionIdState(id);
  }, []);

  const createFolder = useCallback((name: string) => {
    const col = createCollection(name);
    if (loggedIn) cloud.createCollection(col);
    refresh();
  }, [loggedIn, refresh]);

  const updateFolder = useCallback((id: string, name: string) => {
    updateCollection(id, { name });
    if (loggedIn) cloud.updateCollection(id, { name });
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
  }, [activeCollectionId, collections, loggedIn, refresh]);

  const add = useCallback((work: Work) => {
    if (!activeCollectionId) return false;
    const res = addPaperToCollection(activeCollectionId, work);
    if (res && loggedIn) cloud.addPaper(activeCollectionId, work);
    refresh();
    return !!res;
  }, [activeCollectionId, loggedIn, refresh]);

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
