"use client";

import { House, ListBullets, MagnifyingGlass, type IconWeight } from "@phosphor-icons/react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useList } from "@/components/list/list-context";
import { cn } from "@/lib/utils";
import { trackEvent } from "@/hooks/useAnalytics";
import { ThemeToggle } from "@/components/layout/theme-toggle";

const NAV_ITEMS = [
  { href: "/", label: "Home", icon: House },
  { href: "/list", label: "My List", icon: ListBullets },
];

export function Nav({ authButton }: { authButton?: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { count } = useList();
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (pathname === "/search") {
      setQuery(searchParams.get("q") || "");
    }
  }, [pathname, searchParams]);

  if (pathname.startsWith("/admin")) return null;

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50 h-16 border-b border-border bg-background">
        <div className="relative mx-auto flex h-full w-full max-w-6xl items-center justify-between gap-6 px-6 lg:px-8">
          {/* ── Brand ── */}
          <Link href="/" className="flex items-center shrink-0 group">
            <Image
              src="/logo.png"
              alt="EzyCite"
              width={120}
              height={34}
              priority
              className="h-6 sm:h-8 w-auto"
            />
          </Link>

          {/* ── Center Search Bar ── */}
          {pathname !== "/" && (
            <form
              className="hidden sm:block flex-1 max-w-lg mx-4"
              onSubmit={(e) => {
                e.preventDefault();
                if (!query.trim()) return;
                const isAi = searchParams.get("ai") === "true";
                trackEvent("search", { query: query.trim() });
                router.push(
                  `/search?q=${encodeURIComponent(query.trim())}${isAi ? "&ai=true" : ""}`,
                );
              }}
            >
              <div className="relative flex items-center">
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search or paste a DOI…"
                  className="w-full rounded-full border border-border bg-card py-2 sm:py-2.5 pl-4 sm:pl-6 pr-10 sm:pr-12 text-sm sm:text-[15px] outline-none transition focus:border-ring focus:ring-1 focus:ring-ring"
                />
                <button
                  type="submit"
                  className="absolute right-1 top-1/2 -translate-y-1/2 flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                >
                  <MagnifyingGlass className="size-3.5 sm:size-4" weight="bold" />
                </button>
              </div>
            </form>
          )}

          {/* ── Right Controls & Navigation Links ── */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <nav className="flex items-center gap-0.5 sm:gap-1">
              {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
                const active =
                  href === "/" ? pathname === "/" : pathname.startsWith(href);
                const iconWeight: IconWeight = active ? "fill" : "regular";
                return (
                  <Link
                    key={href}
                    href={href}
                    className={cn(
                      "relative flex items-center gap-1 rounded-lg px-2 sm:px-3 py-2.5 text-[13px] font-medium transition-all duration-150",
                      active
                        ? "bg-primary/10 text-primary"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted/60",
                    )}
                  >
                    <Icon
                      weight={iconWeight}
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

            {/* ── Theme Toggle ── */}
            <ThemeToggle />

            {/* ── Auth button (server-rendered, no flicker) ── */}
            {authButton}
          </div>
        </div>
      </header>
    </>
  );
}
