"use client";

import { Stack } from "@phosphor-icons/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useList } from "./list-context";

export function ListFab() {
  const { count } = useList();
  const pathname = usePathname();

  // Hide when empty or already on the list page
  if (count === 0 || pathname === "/list" || pathname.startsWith("/admin")) return null;

  return (
    <Link
      href="/list"
      title={`${count} paper${count !== 1 ? "s" : ""} in your list`}
      className="group fixed bottom-6 right-6 z-50 animate-in slide-in-from-bottom-4 fade-in duration-300"
    >
      <span className="flex items-center gap-2.5 rounded-full bg-primary px-5 py-3 text-primary-foreground shadow-lg shadow-primary/25 transition-all hover:-translate-y-1 hover:shadow-xl hover:shadow-primary/30">
        <Stack weight="fill" className="size-5" />
        <span className="text-[14px] font-bold">View list</span>
        <span className="flex h-5 items-center justify-center rounded-full bg-primary-foreground/20 px-2 text-[11px] font-bold tabular-nums">
          {count}
        </span>
      </span>
    </Link>
  );
}
