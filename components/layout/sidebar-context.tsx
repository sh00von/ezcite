"use client";

import { createContext, useContext, useEffect, useState } from "react";

interface SidebarCtx {
  collapsed: boolean;
  toggle: () => void;
}

const Ctx = createContext<SidebarCtx>({ collapsed: false, toggle: () => {} });

export function SidebarProvider({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem("sidebar_collapsed");
    // If no stored value yet, default is collapsed (true)
    if (stored === "0") setCollapsed(false);
  }, []);

  function toggle() {
    setCollapsed((v) => {
      const next = !v;
      // "0" = explicitly expanded, "1" = collapsed (also the default)
      localStorage.setItem("sidebar_collapsed", next ? "1" : "0");
      return next;
    });
  }

  return <Ctx.Provider value={{ collapsed, toggle }}>{children}</Ctx.Provider>;
}

export function useSidebar() {
  return useContext(Ctx);
}
