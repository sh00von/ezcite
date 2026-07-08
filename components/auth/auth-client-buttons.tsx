"use client";

import { signIn, signOut } from "@/lib/auth-client";
import { SignIn, SignOut } from "@phosphor-icons/react";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

export function SignInButton() {
  const pathname = usePathname();
  return (
    <button
      type="button"
      onClick={() => signIn.social({ provider: "google", callbackURL: pathname })}
      className="flex items-center gap-1.5 rounded-lg px-3 py-2 sm:py-1.5 text-[13px] font-medium bg-primary text-primary-foreground hover:bg-primary/90 transition-colors touch-manipulation"
    >
      <SignIn className="size-4" />
      <span className="hidden sm:inline">Sign in</span>
    </button>
  );
}

export function UserMenu({ name }: { name: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const initial = name.trim()[0]?.toUpperCase() ?? "?";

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

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="size-9 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-[13px] font-semibold ring-2 ring-transparent hover:ring-primary/40 transition-all touch-manipulation"
        aria-label="Account menu"
      >
        {initial}
      </button>

      {open && (
        <div className="absolute right-0 top-10 z-50 min-w-[160px] rounded-xl border border-border bg-background shadow-lg py-1">
          <div className="px-3 py-2 border-b border-border">
            <p className="text-[13px] font-medium truncate">{name}</p>
          </div>
          <button
            type="button"
            onClick={() => signOut()}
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
