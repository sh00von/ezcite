"use client";

import { Stack } from "@phosphor-icons/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useSidebar } from "../layout/sidebar-context";
import { useList } from "./list-context";

export function ListFab() {
  const { count } = useList();
  const pathname = usePathname();
  const { collapsed } = useSidebar();

  // Hide when empty or already on the list page
  if (count === 0 || pathname === "/library" || pathname.startsWith("/admin")) return null;

  return (
    <div className={cn(
      "fixed bottom-0 inset-x-0 z-50 pointer-events-none animate-in slide-in-from-bottom-2 fade-in duration-300 transition-[padding] duration-200 ease-in-out",
      collapsed ? "lg:pl-[56px]" : "lg:pl-[220px]"
    )}>
      <div className="bg-primary text-primary-foreground pointer-events-auto flex items-center justify-between px-4 sm:px-6 py-3 shadow-[0_-4px_12px_rgba(0,0,0,0.1)]">
        <div className="flex items-center gap-3">
          <Stack weight="fill" className="size-5 shrink-0" />
          <span className="text-[14px] font-medium">
            {count} paper{count !== 1 ? "s" : ""} selected
          </span>
        </div>
        <Link
          href="/library"
          className="shrink-0 flex items-center justify-center rounded-md bg-primary-foreground text-primary px-4 py-1.5 text-[14px] font-bold hover:bg-white/90 transition-colors shadow-sm"
        >
          View Library
        </Link>
      </div>
    </div>
  );
}
