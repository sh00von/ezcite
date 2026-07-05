"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { addToList, getListPapers, toggleInList } from "@/lib/storage";
import type { Work } from "@/lib/types";

interface ListCtx {
  count: number;
  ids: Set<string>;
  /** Toggle a paper; returns new state (true = now in list). */
  toggle: (work: Work) => boolean;
  /** Add without toggling off. Returns true if newly added. */
  add: (work: Work) => boolean;
  refresh: () => void;
}

const Ctx = createContext<ListCtx>({
  count: 0,
  ids: new Set(),
  toggle: () => false,
  add: () => false,
  refresh: () => {},
});

export function ListProvider({ children }: { children: React.ReactNode }) {
  const [ids, setIds] = useState<Set<string>>(new Set());

  const refresh = useCallback(() => {
    setIds(new Set(getListPapers().map((p) => p.id)));
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const toggle = useCallback((work: Work) => {
    const now = toggleInList(work);
    setIds(new Set(getListPapers().map((p) => p.id)));
    return now;
  }, []);

  const add = useCallback((work: Work) => {
    const added = addToList(work);
    setIds(new Set(getListPapers().map((p) => p.id)));
    return added;
  }, []);

  return (
    <Ctx.Provider value={{ count: ids.size, ids, toggle, add, refresh }}>
      {children}
    </Ctx.Provider>
  );
}

export function useList() {
  return useContext(Ctx);
}
