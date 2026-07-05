"use client";

import { useSidebar } from "./sidebar-context";
import { cn } from "@/lib/utils";

export function MainWrapper({ children }: { children: React.ReactNode }) {
  const { collapsed } = useSidebar();
  return (
    <main
      className={cn(
        "min-h-screen transition-all duration-200",
        collapsed ? "ml-14" : "ml-56"
      )}
    >
      {children}
    </main>
  );
}
