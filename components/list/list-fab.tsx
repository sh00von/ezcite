"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Stack, ArrowRight } from "@phosphor-icons/react";
import { useList } from "./list-context";

export function ListFab() {
  const { count } = useList();
  const pathname = usePathname();

  // Hide when empty or already on the list page
  if (count === 0 || pathname === "/list") return null;

  return (
    <Link
      href="/list"
      className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 flex items-center gap-3 rounded-full bg-primary py-3 pl-5 pr-4 text-sm font-semibold text-primary-foreground shadow-xl shadow-primary/25 hover:bg-primary/90 transition-all animate-in slide-in-from-bottom-4 fade-in duration-300"
    >
      <span className="flex items-center gap-2">
        <Stack weight="fill" className="size-4" />
        {count} paper{count !== 1 ? "s" : ""} added
      </span>
      <span className="flex items-center gap-1 rounded-full bg-primary-foreground/15 px-2.5 py-1 text-xs">
        View list
        <ArrowRight className="size-3.5" />
      </span>
    </Link>
  );
}
