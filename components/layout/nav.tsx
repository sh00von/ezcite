"use client";

import {
  House,
  ListBullets,
  MagnifyingGlass,
  Moon,
  Sun,
} from "@phosphor-icons/react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useList } from "@/components/list/list-context";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "Home", icon: House },
  { href: "/list", label: "My List", icon: ListBullets },
];

export function Nav() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { count } = useList();
  const [dark, setDark] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (pathname === "/search") {
      setQuery(searchParams.get("q") || "");
    }
  }, [pathname, searchParams]);

  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
  }, []);

  function toggleTheme() {
    const next = !dark;
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("theme", next ? "dark" : "light");
    setDark(next);
  }

  if (pathname.startsWith("/admin")) return null;

  return (
    <header className="fixed inset-x-0 top-0 z-50 h-16 border-b border-border bg-background">
      <div className="relative mx-auto flex h-full w-full max-w-6xl items-center justify-between gap-6 px-6 lg:px-8">
        {/* ── Brand ── */}
        <Link href="/" className="flex items-center shrink-0 group">
          <Image
            src="/logo.png"
            alt="EzCite"
            width={120}
            height={34}
            priority
            className="h-8 w-auto"
          />
        </Link>

        {/* ── Center Nav / Search Bar ── */}
        {pathname !== "/" ? (
          <form
            className="flex-1 max-w-4xl"
            onSubmit={(e) => {
              e.preventDefault();
              if (!query.trim()) return;
              const isAi = searchParams.get("ai") === "true";
              router.push(
                `/search?q=${encodeURIComponent(query.trim())}${isAi ? "&ai=true" : ""}`,
              );
            }}
          >
            <div className="relative flex items-center">
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search 250M+ scholarly works…"
                className="w-full rounded-full border border-border bg-card py-2.5 pl-6 pr-12 text-[15px] outline-none transition focus:border-ring focus:ring-1 focus:ring-ring"
              />
              <button
                type="submit"
                className="absolute right-1 top-1/2 -translate-y-1/2 flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
              >
                <MagnifyingGlass className="size-4" weight="bold" />
              </button>
            </div>
          </form>
        ) : (
          <nav className="absolute left-1/2 flex -translate-x-1/2 items-center gap-1">
            {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
              const active =
                href === "/" ? pathname === "/" : pathname.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  className={cn(
                    "relative flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-medium transition-all duration-150",
                    active
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted/60",
                  )}
                >
                  <Icon
                    weight={active ? "fill" : "regular"}
                    className="size-4"
                  />
                  <span className="hidden sm:inline">{label}</span>
                  {href === "/list" && count > 0 && (
                    <span className="ml-0.5 flex size-4 items-center justify-center rounded-full bg-primary text-[9px] font-bold text-primary-foreground">
                      {count}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        )}
        {/* ── Right Controls ── */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            title={dark ? "Light mode" : "Dark mode"}
            className="flex size-8 items-center justify-center rounded-lg border border-border bg-background/60 text-muted-foreground hover:text-foreground hover:border-primary/25 transition-all"
          >
            {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </button>
        </div>
      </div>
    </header>
  );
}
