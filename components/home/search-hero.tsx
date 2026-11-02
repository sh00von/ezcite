"use client";

import {
  ArrowUp,
  BookmarkSimple,
  CaretDown,
  CaretUp,
  Check,
  Cloud,
  Graph,
  Lock,
  LockOpen,
  MagnifyingGlass,
  Sparkle,
  Upload,
  UsersThree,
} from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ImportBibtexDialog } from "@/components/import-bibtex-dialog";
import { Select } from "@/components/ui/select";
import { useSession } from "@/lib/auth/client";

const CURRENT_YEAR = new Date().getFullYear();

export function SearchHero() {
  const router = useRouter();
  const { data: session } = useSession();
  const [query, setQuery] = useState("");
  // Default on the server and first client render; the saved preference is
  // applied after mount so hydration markup always matches.
  const [aiMode, setAiMode] = useState(true);
  useEffect(() => {
    try {
      const saved = localStorage.getItem("EzyCite:aiMode");
      if (saved !== null) setAiMode(saved === "true");
    } catch {}
  }, []);

  function setAiModeAndPersist(v: boolean) {
    setAiMode(v);
    try {
      localStorage.setItem("EzyCite:aiMode", String(v));
    } catch {}
  }
  const [aiMenuOpen, setAiMenuOpen] = useState(false);
  const [oaOnly, setOaOnly] = useState(false);
  const [since, setSince] = useState("");
  const [type, setType] = useState("article");
  const [showImport, setShowImport] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Only autofocus on pointer/large screens. On touch devices this would
    // pop the on-screen keyboard and scroll the hero off-view on page load.
    const isTouch =
      typeof window !== "undefined" &&
      (window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 1024);
    if (!isTouch) inputRef.current?.focus();
  }, []);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    go(query);
  }

  function go(raw: string) {
    const q = raw.trim();
    if (!q) return;
    const params = new URLSearchParams({ q });
    if (aiMode) params.set("ai", "true");
    if (oaOnly) params.set("oa", "true");
    if (since) params.set("from", since);
    params.set("type", type);
    router.push(`/search?${params.toString()}`);
  }

  return (
    <>
      {showImport && (
        <ImportBibtexDialog
          onClose={() => setShowImport(false)}
          onImported={() => {
            setShowImport(false);
            router.push("/library");
          }}
        />
      )}

      <form onSubmit={handleSearch} className="mt-10 w-full max-w-3xl text-left">
        <div className="relative overflow-visible rounded-2xl border border-border bg-card shadow-raised transition-[border-color,box-shadow] focus-within:border-primary/50 focus-within:ring-4 focus-within:ring-ring/25">
          {/* Input Row */}
          <div className="relative">
            <div className="flex items-center">
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search papers, authors, or paste a DOI…"
                aria-label="Search papers"
                enterKeyHint="search"
                className="flex-1 min-w-0 bg-transparent px-5 py-4 text-[17px] text-foreground placeholder:text-muted-foreground/70 outline-none truncate"
              />
              <button
                type="submit"
                aria-label="Search"
                disabled={!query.trim()}
                className="press mr-2 flex min-h-11 items-center gap-1.5 rounded-lg bg-primary px-4 py-2.5 text-[13px] font-semibold text-primary-foreground hover:bg-primary/90 transition disabled:opacity-40"
              >
                <MagnifyingGlass className="size-4 sm:size-3.5" />
                <span className="hidden sm:inline">Search</span>
              </button>
            </div>
          </div>

          {/* Toolbar Row */}
          <div className="flex items-center justify-between px-3 py-2 border-t border-border/50">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setOaOnly((v) => !v)}
                aria-pressed={oaOnly}
                className={`flex items-center gap-1.5 rounded-md px-2.5 py-2 text-[13px] font-medium transition ${
                  oaOnly
                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400"
                    : "text-muted-foreground hover:bg-muted"
                }`}
              >
                <LockOpen className="size-3.5" />
                Open Access
              </button>
              <div className="hidden sm:flex items-center gap-2">
                <Select
                  value={type}
                  onChange={setType}
                  options={[
                    { value: "article", label: "Articles" },
                    { value: "review", label: "Review papers" },
                    { value: "book-chapter", label: "Books" },
                    { value: "dataset", label: "Datasets" },
                    { value: "", label: "Any type" },
                  ]}
                />
                <Select
                  value={since}
                  onChange={setSince}
                  options={[
                    { value: "", label: "Any time" },
                    { value: String(CURRENT_YEAR - 1), label: "Since last year" },
                    { value: String(CURRENT_YEAR - 5), label: "Last 5 years" },
                    { value: String(CURRENT_YEAR - 10), label: "Last 10 years" },
                  ]}
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setAiMenuOpen(!aiMenuOpen)}
                  className="flex items-center gap-1.5 rounded-md bg-muted/40 hover:bg-muted px-3 py-2 text-[13px] font-medium text-foreground transition"
                >
                  {aiMode && !session && <Lock className="size-3 text-amber-500" />}
                  {aiMode ? "AI Search" : "Keyword"}
                  <CaretDown className="size-3.5 text-muted-foreground" />
                </button>

                {aiMenuOpen && (
                  <div className="absolute right-0 top-full mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-border bg-card p-1.5 shadow-xl z-50">
                    <button
                      type="button"
                      onClick={() => { setAiModeAndPersist(false); setAiMenuOpen(false); }}
                      className="flex w-full items-start justify-between rounded-lg p-3 text-left hover:bg-muted transition"
                    >
                      <div>
                        <p className="text-sm font-medium text-foreground">Keyword</p>
                        <p className="mt-0.5 text-[13px] text-muted-foreground">Keyword search with operators</p>
                      </div>
                      {!aiMode && <Check className="size-4 text-muted-foreground mt-0.5" />}
                    </button>

                    <button
                      type="button"
                      onClick={() => { setAiModeAndPersist(true); setAiMenuOpen(false); }}
                      className="flex w-full items-start justify-between rounded-lg p-3 text-left hover:bg-muted transition"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium text-foreground">AI Search</p>
                          <span className="rounded-full bg-muted-foreground/15 px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                            beta
                          </span>
                          {!session && (
                            <span className="flex items-center gap-0.5 rounded-full bg-amber-50 border border-amber-200 px-1.5 py-0.5 text-[10px] font-medium text-amber-700">
                              <Lock className="size-2.5" />
                              Sign in
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-[13px] text-muted-foreground">AI-powered meaning search</p>
                      </div>
                      {aiMode && <Check className="size-4 text-muted-foreground mt-0.5" />}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </form>

      {/* Suggestions */}
      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
        <span className="text-[12px] text-muted-foreground mr-1">Try:</span>
        {[
          "CRISPR gene editing",
          "large language models",
          "climate change mitigation",
          "mRNA vaccines",
          "deep learning",
        ].map((suggestion) => (
          <button
            key={suggestion}
            type="button"
            onClick={() => {
              setQuery(suggestion);
              go(suggestion);
            }}
            className="press rounded-full border border-border px-3 py-2 text-[13px] text-muted-foreground hover:border-foreground/30 hover:text-foreground transition"
          >
            {suggestion}
          </button>
        ))}
      </div>

      <div className="mt-5 flex flex-col items-center gap-3">
        <span className="text-[14px] text-muted-foreground">
          or{" "}
          <button
            type="button"
            onClick={() => setShowImport(true)}
            className="text-primary font-medium hover:underline"
          >
            import BibTeX
          </button>
        </span>
      </div>
    </>
  );
}
