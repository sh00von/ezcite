"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  SlidersHorizontal,
  CaretDown,
  MagnifyingGlass,
} from "@phosphor-icons/react";

const TYPES = ["works", "authors", "sources", "institutions", "concepts"] as const;
type SearchType = (typeof TYPES)[number];

export default function DashboardPage() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [type, setType] = useState<SearchType>("works");
  const [typeOpen, setTypeOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMounted(true);
    inputRef.current?.focus();
  }, []);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    router.push(`/search?q=${encodeURIComponent(q)}&type=${type}`);
  }

  if (!mounted) return null;

  return (
    <div className="flex min-h-screen flex-col">
      {/* ── HERO ── */}
      <section className="flex flex-1 items-center justify-center px-8 pb-16 pt-16">
        <div className="w-full max-w-2xl">
        <h1 className="text-[3.5rem] font-black leading-[1.08] tracking-tight text-foreground">
          All the world&apos;s research,<br />
          connected and open.
        </h1>

        <p className="mt-5 max-w-lg text-base leading-relaxed text-muted-foreground">
          Search 250M+ scholarly works, save papers into collections,
          and visualise connections with mind maps — all fully free.
        </p>

        {/* Search card */}
        <form
          onSubmit={handleSearch}
          className="mt-8 max-w-xl rounded-xl border border-border bg-card shadow-sm overflow-hidden"
        >
          {/* Input area */}
          <div className="flex items-center px-4 pt-4 pb-3">
            <MagnifyingGlass className="size-4 shrink-0 text-muted-foreground mr-3" />
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search ${type === "works" ? "250M" : type === "authors" ? "90M" : "230K"}+ ${type}…`}
              className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground/60 outline-none"
            />
          </div>

          {/* Bottom toolbar inside card */}
          <div className="flex items-center justify-between border-t border-border px-3 py-2">
            {/* Type selector */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setTypeOpen((v) => !v)}
                className="flex items-center gap-1.5 rounded-md border border-border bg-muted px-2.5 py-1 text-xs font-medium text-foreground hover:bg-accent transition-colors"
              >
                {type}
                <CaretDown className={`size-3 transition-transform ${typeOpen ? "rotate-180" : ""}`} />
              </button>
              {typeOpen && (
                <div className="absolute left-0 top-8 z-20 min-w-[120px] rounded-lg border border-border bg-card shadow-lg overflow-hidden">
                  {TYPES.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => { setType(t); setTypeOpen(false); }}
                      className={`flex w-full items-center px-3 py-2 text-xs transition-colors ${
                        t === type
                          ? "bg-primary/10 text-primary font-medium"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground"
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Right side actions */}
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <Link
                href="/search"
                className="flex items-center gap-1 hover:text-foreground transition-colors"
              >
                <SlidersHorizontal className="size-3.5" />
                filters
              </Link>
              <button
                type="submit"
                className="rounded-md bg-foreground px-3 py-1 text-xs font-semibold text-background hover:bg-foreground/80 transition-colors"
              >
                Search
              </button>
            </div>
          </div>
        </form>

        {/* Quick searches */}
        <div className="mt-4 flex flex-wrap gap-2">
          {["machine learning", "climate change", "CRISPR", "large language models", "cancer immunotherapy"].map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => router.push(`/search?q=${encodeURIComponent(q)}`)}
              className="rounded-full border border-border px-3 py-1 text-xs text-muted-foreground hover:border-primary/40 hover:text-foreground transition-colors"
            >
              {q}
            </button>
          ))}
        </div>
        </div>
      </section>

    </div>
  );
}
