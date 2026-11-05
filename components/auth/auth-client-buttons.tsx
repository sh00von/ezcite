"use client";

import { signIn, signOut } from "@/lib/auth/client";
import { SignIn, SignOut, UserCircle } from "@phosphor-icons/react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useSidebar } from "@/components/layout/sidebar-context";

export function SignInButton({ sidebarCollapsed }: { sidebarCollapsed?: boolean }) {
  const pathname = usePathname();
  const [loading, setLoading] = useState(false);
  const { collapsed: ctxCollapsed } = useSidebar();
  const collapsed = sidebarCollapsed !== undefined ? ctxCollapsed : false;

  function handleSignIn() {
    setLoading(true);
    signIn.social({ provider: "google", callbackURL: pathname });
  }

  // Inside sidebar — render as a uniform nav row
  if (sidebarCollapsed !== undefined) {
    return (
      <button
        type="button"
        onClick={handleSignIn}
        disabled={loading}
        title="Sign in"
        className="flex items-center gap-3 rounded-md px-3 py-2.5 text-[13px] font-medium text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-all duration-150 whitespace-nowrap w-full"
      >
        {loading ? (
          <svg className="size-4 shrink-0 animate-spin" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
          </svg>
        ) : (
          <SignIn className="size-4 shrink-0" />
        )}
        <span className={cn(
          "transition-[opacity,transform] duration-150 text-left",
          collapsed ? "opacity-0 translate-x-1 pointer-events-none select-none w-0 overflow-hidden" : "opacity-100 translate-x-0",
        )}>
          {loading ? "Signing in…" : "Sign in"}
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleSignIn}
      disabled={loading}
      className="flex items-center gap-1.5 rounded-lg px-3 py-2 sm:py-1.5 text-[13px] font-medium bg-primary text-primary-foreground hover:bg-primary/90 transition-colors touch-manipulation disabled:opacity-80"
    >
      {loading ? (
        <svg className="size-4 animate-spin" viewBox="0 0 24 24" fill="none">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
        </svg>
      ) : (
        <SignIn className="size-4" />
      )}
      <span className="hidden sm:inline">{loading ? "Signing in…" : "Sign in"}</span>
    </button>
  );
}

export function UserMenu({ name, sidebarCollapsed }: { name: string; sidebarCollapsed?: boolean }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const initial = name.trim()[0]?.toUpperCase() ?? "?";
  const { collapsed: ctxCollapsed } = useSidebar();
  const collapsed = sidebarCollapsed !== undefined ? ctxCollapsed : false;

  useEffect(() => {
    function handleClick(e: MouseEvent | TouchEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    document.addEventListener("touchstart", handleClick);
    return () => {
      document.removeEventListener("mousedown", handleClick);
      document.removeEventListener("touchstart", handleClick);
    };
  }, []);

  // Sidebar variant — renders as a uniform nav row
  if (sidebarCollapsed !== undefined) {
    return (
      <div ref={ref} className="relative w-full">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          title={name}
          className="flex items-center gap-3 rounded-md px-3 py-2.5 text-[13px] font-medium text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-all duration-150 whitespace-nowrap w-full"
        >
          {/* Avatar circle acts as the icon */}
          <span className="size-4 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-[9px] font-bold shrink-0">
            {initial}
          </span>
          <span className={cn(
            "transition-[opacity,transform] duration-150 truncate text-left",
            collapsed ? "opacity-0 translate-x-1 pointer-events-none select-none w-0 overflow-hidden" : "opacity-100 translate-x-0",
          )}>
            {name}
          </span>
        </button>

        {open && (
          <div className={cn(
            "absolute z-50 min-w-[160px] rounded-xl border border-border bg-background shadow-overlay py-1",
            collapsed
              ? "left-full bottom-0 ml-2"
              : "bottom-full left-0 mb-1 w-full"
          )}>
            <div className="px-3 py-2 border-b border-border">
              <p className="text-[13px] font-medium truncate">{name}</p>
            </div>
            <button
              type="button"
              onClick={async () => {
                await signOut();
                window.location.reload();
              }}
              className="flex w-full items-center gap-2 px-3 py-2 text-[13px] text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            >
              <SignOut className="size-4" />
              Sign out
            </button>
          </div>
        )}
      </div>
    );
  }

  // Default (top nav) variant
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="size-7 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-[11px] font-semibold ring-2 ring-primary/60 ring-offset-2 ring-offset-background hover:ring-primary transition-all touch-manipulation"
        aria-label="Account menu"
      >
        {initial}
      </button>

      {open && (
        <div className="absolute right-0 top-10 z-50 min-w-[160px] rounded-xl border border-border bg-background shadow-overlay py-1">
          <div className="px-3 py-2 border-b border-border">
            <p className="text-[13px] font-medium truncate">{name}</p>
          </div>
          <button
            type="button"
            onClick={async () => {
              await signOut();
              window.location.reload();
            }}
            className="flex w-full items-center gap-2 px-3 py-2 text-[13px] text-muted-foreground hover:text-foreground hover:bg-muted transition-colors touch-manipulation"
          >
            <SignOut className="size-4" />
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}
