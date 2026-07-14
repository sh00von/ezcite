"use client";

import { MagnifyingGlass, SpinnerGap } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import { autocompleteWorks } from "@/lib/openalex";
import { trackEvent } from "@/hooks/use-analytics";

interface Suggestion {
  id: string;
  title: string;
  year?: number;
  authors?: string;
  cited?: number;
}

export function PaperSearchInput({
  placeholder = "Search for a paper by title…",
  onSelect,
}: {
  placeholder?: string;
  onSelect: (s: Suggestion) => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Suggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    if (!query.trim()) {
      setResults([]);
      return;
    }
    setLoading(true);
    timer.current = setTimeout(async () => {
      const r = await autocompleteWorks(query);
      setResults(r);
      setActive(0);
      setOpen(true);
      setLoading(false);
    }, 280);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [query]);

  function pick(s: Suggestion) {
    if (query.trim()) {
      trackEvent("search", { query: query.trim() });
    }
    onSelect(s);
    setQuery("");
    setResults([]);
    setOpen(false);
  }

  return (
    <div className="relative">
      <div className="relative">
        <MagnifyingGlass className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        {loading && (
          <SpinnerGap className="absolute right-3.5 top-1/2 size-4 -translate-y-1/2 animate-spin text-muted-foreground" />
        )}
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => results.length && setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActive((a) => Math.min(a + 1, results.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((a) => Math.max(a - 1, 0));
            } else if (e.key === "Enter" && results[active]) {
              e.preventDefault();
              pick(results[active]);
            }
          }}
          placeholder={placeholder}
          className="w-full rounded-xl border border-border bg-card py-2.5 pl-10 pr-10 text-sm outline-none transition focus:border-ring focus:ring-2 focus:ring-ring/20"
        />
      </div>

      {open && results.length > 0 && (
        <div className="absolute z-30 mt-2 w-full rounded-xl border border-border bg-card overflow-hidden max-h-80 overflow-y-auto">
          {results.map((s, i) => (
            <button
              key={s.id}
              type="button"
              data-analytics="search_suggestion_click"
              onMouseDown={(e) => e.preventDefault()}
              onMouseEnter={() => setActive(i)}
              onClick={() => pick(s)}
              className={`flex w-full flex-col items-start gap-0.5 px-3.5 py-2.5 text-left transition-colors ${
                i === active ? "bg-muted" : ""
              }`}
            >
              <span className="text-sm font-medium text-foreground line-clamp-1">
                {s.title}
              </span>
              <span className="text-xs text-muted-foreground line-clamp-1">
                {[
                  s.authors,
                  s.year,
                  s.cited != null
                    ? `${s.cited.toLocaleString()} citations`
                    : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
