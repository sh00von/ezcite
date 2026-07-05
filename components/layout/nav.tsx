"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  MagnifyingGlass,
  BookBookmark,
  Books,
  Export,
  BookOpen,
} from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

const links = [
  { href: "/", icon: BookOpen, label: "Dashboard" },
  { href: "/search", icon: MagnifyingGlass, label: "Search" },
  { href: "/library", icon: Books, label: "Library" },
  { href: "/export", icon: Export, label: "Export" },
];

export function Nav() {
  const pathname = usePathname();

  return (
    <aside className="fixed inset-y-0 left-0 z-40 flex w-56 flex-col border-r border-border bg-sidebar">
      <div className="flex h-14 items-center gap-2 border-b border-border px-4">
        <BookBookmark weight="duotone" className="size-5 text-primary" />
        <span className="text-sm font-semibold tracking-tight text-foreground">EzCite</span>
      </div>

      <nav className="flex flex-1 flex-col gap-0.5 p-2 pt-3">
        {links.map(({ href, icon: Icon, label }) => {
          const active =
            href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                active
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              <Icon
                weight={active ? "fill" : "regular"}
                className="size-4 shrink-0"
              />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-border p-3">
        <p className="text-[10px] text-muted-foreground">
          Powered by{" "}
          <a
            href="https://openalex.org"
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:text-foreground"
          >
            OpenAlex
          </a>
        </p>
      </div>
    </aside>
  );
}
