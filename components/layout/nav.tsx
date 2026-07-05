"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  MagnifyingGlass,
  BookBookmark,
  Stack,
  Export,
  Gauge,
  ArrowLineRight,
  ArrowLineLeft,
  Books,
} from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import { useSidebar } from "./sidebar-context";
import { useList } from "@/components/list/list-context";

const links = [
  { href: "/", icon: Gauge, label: "Dashboard" },
  { href: "/list", icon: Stack, label: "My List" },
  { href: "/export", icon: Export, label: "Export" },
];

function openPalette() {
  window.dispatchEvent(new Event("open-command-palette"));
}

export function Nav() {
  const pathname = usePathname();
  const { collapsed, toggle } = useSidebar();
  const { count } = useList();

  return (
    <aside
      className={cn(
        "fixed inset-y-0 left-0 z-40 flex flex-col border-r border-border bg-sidebar transition-all duration-200",
        collapsed ? "w-14" : "w-56"
      )}
    >
      {/* Logo */}
      <Link
        href="/"
        className={cn(
          "flex h-14 items-center border-b border-border hover:opacity-70 transition-opacity",
          collapsed ? "justify-center" : "gap-2 px-4"
        )}
        title="EzCite"
      >
        <div className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary">
          <BookBookmark weight="fill" className="size-4 text-primary-foreground" />
        </div>
        {!collapsed && (
          <span className="text-sm font-bold tracking-tight text-foreground">EzCite</span>
        )}
      </Link>

      {/* Command palette trigger */}
      <div className="px-2 pt-3">
        <button
          type="button"
          onClick={openPalette}
          title="Search  ⌘K"
          className={cn(
            "flex w-full items-center rounded-lg border border-border bg-background text-muted-foreground hover:text-foreground hover:border-foreground/20 transition-colors",
            collapsed ? "justify-center p-2.5" : "gap-2 px-2.5 py-2"
          )}
        >
          <MagnifyingGlass className="size-4 shrink-0" />
          {!collapsed && (
            <>
              <span className="text-sm">Search…</span>
              <kbd className="ml-auto rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] font-medium">
                ⌘K
              </kbd>
            </>
          )}
        </button>
      </div>

      {/* Nav links */}
      <nav className="flex flex-1 flex-col gap-0.5 px-2 py-3">
        {links.map(({ href, icon: Icon, label }) => {
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              title={collapsed ? label : undefined}
              className={cn(
                "relative flex items-center rounded-lg transition-colors",
                collapsed ? "justify-center p-2.5" : "gap-2.5 px-2.5 py-2",
                active
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              <Icon weight={active ? "fill" : "regular"} className="size-4 shrink-0" />
              {!collapsed && <span className="text-sm font-medium">{label}</span>}
              {href === "/list" && count > 0 && (
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums",
                    collapsed
                      ? "absolute -right-0.5 -top-0.5 min-w-4 text-center"
                      : "ml-auto",
                    active ? "bg-primary-foreground/20 text-primary-foreground" : "bg-primary/10 text-primary"
                  )}
                >
                  {count}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Footer status */}
      {!collapsed && (
        <div className="px-4 py-2.5 border-t border-border">
          <div className="flex items-center gap-2">
            <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-[10px] font-medium text-muted-foreground">OpenAlex · 250M+ works</span>
          </div>
        </div>
      )}

      {/* Collapse toggle */}
      <button
        type="button"
        onClick={toggle}
        title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        className={cn(
          "flex items-center border-t border-border py-3 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors",
          collapsed ? "justify-center" : "gap-2 px-4"
        )}
      >
        {collapsed ? (
          <ArrowLineRight className="size-4" />
        ) : (
          <>
            <ArrowLineLeft className="size-4" />
            <span className="text-xs font-medium">Collapse</span>
          </>
        )}
      </button>
    </aside>
  );
}
