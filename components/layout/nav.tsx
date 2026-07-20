"use client";

import {
  ListBullets,
  Lock,
  MagnifyingGlass,
  Moon,
  Sun,
  ArrowLineLeft,
  ArrowLineRight,
  GearSix,
  FileDoc,
  type IconWeight,
} from "@phosphor-icons/react";
import Image from "next/image";
import Link from "next/link";
import { Logo } from "./logo";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useList } from "@/components/list/list-context";
import { useSidebar } from "@/components/layout/sidebar-context";
import { useTheme } from "@/components/layout/theme-provider";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { cn } from "@/lib/utils";
import { useSession } from "@/lib/auth/client";

const NAV_ITEMS = [
  { href: "/search", label: "Research", icon: MagnifyingGlass, requiresAuth: false },
  { href: "/library", label: "Library", icon: ListBullets, requiresAuth: true },
  { href: "/google-docs-addon", label: "Write & Cite", icon: FileDoc, requiresAuth: false },
  { href: "/settings", label: "Settings", icon: GearSix, requiresAuth: true },
];

// ─── Sidebar row — consistent icon+label layout ───────────────────────────────
function SidebarRow({
  icon: Icon,
  label,
  collapsed,
  onClick,
  active,
  title,
  children,
}: {
  icon?: React.ElementType;
  label?: string;
  collapsed: boolean;
  onClick?: () => void;
  active?: boolean;
  title?: string;
  /** Replaces the icon slot entirely (e.g. for avatar) */
  children?: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title ?? (collapsed ? label : undefined)}
      className={cn(
        "flex items-center gap-3 rounded-md px-3 py-2.5 text-[13px] font-medium transition-all duration-150 whitespace-nowrap w-full",
        active
          ? "bg-primary/10 text-primary"
          : "text-muted-foreground hover:text-foreground hover:bg-muted/60",
      )}
    >
      {/* Icon slot */}
      {children ?? (Icon && <Icon className="size-4 shrink-0" />)}

      {/* Label fades out when collapsed */}
      <span
        className={cn(
          "transition-[opacity,transform] duration-150 truncate text-left",
          collapsed
            ? "opacity-0 -translate-x-1 pointer-events-none select-none w-0 overflow-hidden"
            : "opacity-100 translate-x-0",
        )}
      >
        {label}
      </span>
    </button>
  );
}

// ─── Mobile top navbar (unchanged on sm/md) ───────────────────────────────────
function MobileNav({
  query,
  setQuery,
  authButton,
}: {
  query: string;
  setQuery: (q: string) => void;
  authButton?: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { count } = useList();
  const { data: session } = useSession();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <header className="lg:hidden fixed inset-x-0 top-0 z-50 h-16 border-b border-border bg-background">
      <div className="relative mx-auto flex h-full w-full max-w-6xl items-center justify-between gap-6 px-4 sm:px-6">
        {/* Brand */}
        <Link href="/" className="flex items-center shrink-0">
          <Logo className="h-6 sm:h-8" />
        </Link>

        {/* Center search bar */}
        {pathname !== "/" && (
          <form
            className="hidden sm:block flex-1 max-w-lg mx-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (!query.trim()) return;
              const isAi = searchParams.get("ai") === "true";
              router.push(`/search?q=${encodeURIComponent(query.trim())}${isAi ? "&ai=true" : ""}`);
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

        {/* Right controls */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <nav className="flex items-center gap-0.5 sm:gap-1">
            {NAV_ITEMS.filter((item) => item.href !== "/settings").map(({ href, label, icon: Icon, requiresAuth }) => {
              const active = pathname.startsWith(href) || (href === "/search" && pathname === "/");
              const iconWeight: IconWeight = active ? "fill" : "regular";
              const showLock = requiresAuth && !session && !active;
              return (
                <Link
                  key={href}
                  href={href}
                  className={cn(
                    "relative flex items-center gap-1 rounded-lg px-2 sm:px-3 py-2.5 text-[13px] font-medium transition-all duration-150",
                    active ? "bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground hover:bg-muted/60",
                  )}
                >
                  <Icon weight={iconWeight} className="size-4" />
                  <span className="hidden sm:inline">{label}</span>
                  {href === "/library" && mounted && (
                    <span className={cn(
                      "ml-0.5 flex items-center justify-center rounded-full text-[9px] font-bold transition-colors",
                      count === 0
                        ? "px-1.5 py-0.5 bg-muted text-muted-foreground border border-border"
                        : "size-4 bg-primary text-primary-foreground",
                    )}>
                      {count === 0 ? "new" : count}
                    </span>
                  )}
                  {showLock && (
                    <Lock className="size-2.5 shrink-0 text-muted-foreground/50" />
                  )}
                </Link>
              );
            })}
          </nav>
          <ThemeToggle />
          {authButton}
        </div>
      </div>
    </header>
  );
}

// ─── Desktop sidebar ───────────────────────────────────────────────────────────
function DesktopSidebar({ authButton }: { authButton?: React.ReactNode }) {
  const pathname = usePathname();
  const { collapsed, toggle } = useSidebar();
  const { theme, toggle: toggleTheme } = useTheme();
  const { count } = useList();
  const { data: session } = useSession();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <aside
      style={{ width: collapsed ? 56 : 220 }}
      className="hidden lg:flex flex-col fixed inset-y-0 left-0 z-50 bg-background border-r border-border transition-[width] duration-200 ease-in-out"
    >
      {/* ── Logo ── */}
      <div className="flex items-center h-16 px-3 border-b border-border shrink-0 overflow-hidden">
        <Link href="/" className="flex items-center min-w-0">
          <Logo className="h-7" showCite={!collapsed} />
        </Link>
      </div>

      {/* ── Nav items ── */}
      <nav className="flex flex-col gap-0.5 p-2 flex-1 overflow-y-auto overflow-x-hidden">
        {NAV_ITEMS.map(({ href, label, icon: Icon, requiresAuth }) => {
          const active = pathname.startsWith(href) || (href === "/search" && pathname === "/");
          const iconWeight: IconWeight = active ? "fill" : "regular";
          const showLock = requiresAuth && !session && !active;
          return (
            <Link
              key={href}
              href={href}
              title={collapsed ? label : undefined}
              className={cn(
                "relative flex items-center gap-3 rounded-md px-3 py-2.5 text-[13px] font-medium transition-all duration-150 whitespace-nowrap",
                active
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/60",
              )}
            >
              {/* Icon with badge overlay */}
              <span className="relative shrink-0">
                <Icon weight={iconWeight} className="size-4" />
                {href === "/library" && mounted && (
                  <span className={cn(
                    "absolute -top-1.5 -right-1.5 flex items-center justify-center rounded-full text-[8px] font-bold leading-none",
                    count === 0
                      ? "min-w-[14px] h-[14px] px-[3px] bg-muted text-muted-foreground border border-border"
                      : "min-w-[14px] h-[14px] px-[3px] bg-primary text-primary-foreground",
                  )}>
                    {count === 0 ? "new" : count}
                  </span>
                )}
              </span>
              <span
                className={cn(
                  "transition-[opacity,transform] duration-150",
                  collapsed ? "opacity-0 -translate-x-1 pointer-events-none select-none w-0 overflow-hidden" : "opacity-100 translate-x-0",
                )}
              >
                {label}
              </span>
              {/* Inline count badge (expanded only, complements icon badge) */}
              {href === "/library" && !collapsed && mounted && count > 0 && (
                <span className="ml-auto flex size-4 items-center justify-center rounded-full bg-primary text-[9px] font-bold text-primary-foreground shrink-0">
                  {count}
                </span>
              )}
              {/* Auth required lock icon */}
              {showLock && !collapsed && (
                <Lock className="ml-auto size-3 shrink-0 text-muted-foreground/50" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* ── Bottom controls — all uniform rows ── */}
      <div className="flex flex-col gap-0.5 p-2 border-t border-border shrink-0">

        {/* Auth */}
        {authButton && (
          <div className="w-full">{authButton}</div>
        )}

        {/* Theme */}
        <button
          type="button"
          onClick={toggleTheme}
          title={collapsed ? (theme === "dark" ? "Light mode" : "Dark mode") : undefined}
          className="flex items-center gap-3 rounded-md px-3 py-2.5 text-[13px] font-medium text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-all duration-150 whitespace-nowrap w-full"
        >
          {theme === "dark" ? (
            <Sun className="size-4 shrink-0" weight="bold" />
          ) : (
            <Moon className="size-4 shrink-0" weight="bold" />
          )}
          <span
            className={cn(
              "transition-[opacity,transform] duration-150",
              collapsed ? "opacity-0 -translate-x-1 pointer-events-none select-none w-0 overflow-hidden" : "opacity-100 translate-x-0",
            )}
          >
            {theme === "dark" ? "Light mode" : "Dark mode"}
          </span>
        </button>

        {/* Collapse toggle */}
        <button
          type="button"
          onClick={toggle}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="flex items-center gap-3 rounded-md px-3 py-2.5 text-[13px] font-medium text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-all duration-150 whitespace-nowrap w-full"
        >
          {collapsed ? (
            <ArrowLineRight className="size-4 shrink-0" weight="bold" />
          ) : (
            <ArrowLineLeft className="size-4 shrink-0" weight="bold" />
          )}
          <span
            className={cn(
              "transition-[opacity,transform] duration-150",
              collapsed ? "opacity-0 -translate-x-1 pointer-events-none select-none w-0 overflow-hidden" : "opacity-100 translate-x-0",
            )}
          >
            Collapse
          </span>
        </button>
      </div>
    </aside>
  );
}

// ─── Public composite Nav ─────────────────────────────────────────────────────
export function Nav({
  authButton,
  sidebarAuthButton,
}: {
  authButton?: React.ReactNode;
  sidebarAuthButton?: React.ReactNode;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (pathname === "/search") {
      setQuery(searchParams.get("q") || "");
    }
  }, [pathname, searchParams]);

  if (pathname.startsWith("/admin")) return null;

  return (
    <>
      <MobileNav query={query} setQuery={setQuery} authButton={authButton} />
      <DesktopSidebar authButton={sidebarAuthButton} />
    </>
  );
}
