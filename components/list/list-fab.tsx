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
      title={`${count} paper${count !== 1 ? "s" : ""} in your list`}
      className="group fixed right-0 top-1/2 z-50 -translate-y-1/2 animate-in slide-in-from-right-4 fade-in duration-300"
    >
      {/* Hover-revealed label to the left of the tab */}
      <span className="pointer-events-none absolute right-full top-1/2 mr-2 flex -translate-y-1/2 translate-x-2 items-center gap-1 whitespace-nowrap rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground opacity-0 shadow-lg transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100">
        View list
        <ArrowRight className="size-3.5" />
      </span>

      {/* Vertical tab */}
      <span className="flex flex-col items-center gap-1 rounded-l-2xl bg-primary py-3.5 pl-3 pr-2.5 text-primary-foreground shadow-lg transition-colors group-hover:bg-primary/90">
        <Stack weight="fill" className="size-5" />
        <span className="text-sm font-bold leading-none tabular-nums">
          {count}
        </span>
      </span>
    </Link>
  );
}
