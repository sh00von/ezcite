"use client";

import {
  ArrowUp,
  BookmarkSimple,
  CaretDown,
  CaretUp,
  Check,
  ClockCounterClockwise,
  Cloud,
  Graph,
  LockOpen,
  MagnifyingGlass,
  Sparkle,
  Upload,
  UsersThree,
  X,
} from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { trackEvent } from "@/hooks/useAnalytics";
import { ImportBibtexDialog } from "@/components/import-bibtex-dialog";
import { Select } from "@/components/ui/select";

const CURRENT_YEAR = new Date().getFullYear();

const FAQS = [
  {
    q: "What exactly is a citation network and why does it matter?",
    a: "A citation network is a visual map of how papers reference each other. When researchers cite a paper, they're vouching for its importance. EzyCite traces those connections — so instead of guessing which papers matter, you see it clearly: the bigger the node, the more influential the paper in your personal research space.",
  },
  {
    q: "How is EzyCite different from Google Scholar?",
    a: "Google Scholar ranks by keywords and overall citation count globally. EzyCite builds a network from your saved papers specifically, then uses PageRank to surface papers that are most influential within that network — not the most cited in the world, but the most relevant to your exact research direction.",
  },
  {
    q: "Do I need to know which paper to start with?",
    a: "No. You can start with a keyword or topic in natural language — EzyCite's semantic search finds papers by meaning, not just matching words. Save a few you find interesting, then let the citation graph show you what else is connected.",
  },
  {
    q: "What export formats are supported?",
    a: "You can export references in APA, MLA, Chicago, BibTeX, and RIS formats — copy to clipboard or download as a file. Perfect for pasting into Word, LaTeX, Zotero, or Mendeley.",
  },
  {
    q: "What does the AI Summary feature do?",
    a: "When you open any paper in EzyCite, you'll see a floating 'AI Summary' button. Click it to get a structured breakdown of the paper: what's new (Contribution), how they did it (Method), what they found (Result), and what's missing (Limitation). It's generated once and cached — so the same paper is instant for everyone after the first time. Requires a free account, limited to 10 summaries per day.",
  },
  {
    q: "Is EzyCite free to use?",
    a: "Yes, completely free. EzyCite is powered by OpenAlex, the world's largest open scholarly database with 250M+ works. No paywalls, no sign-up required to search.",
  },
  {
    q: "Where is my saved paper list stored?",
    a: "Your list is saved in your browser automatically — no account needed to get started. Sign in with Google to sync your library to the cloud, access it from any device, and share collections with others via a link.",
  },
];

function FAQ({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-border">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between py-5 text-left text-[15px] font-medium text-foreground hover:text-primary transition-colors"
      >
        {q}
        {open ? (
          <CaretUp className="size-4 shrink-0 text-muted-foreground" />
        ) : (
          <CaretDown className="size-4 shrink-0 text-muted-foreground" />
        )}
      </button>
      {open && (
        <p className="pb-5 text-sm text-muted-foreground leading-relaxed -mt-1">
          {a}
        </p>
      )}
    </div>
  );
}

export default function HomePage() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [aiMode, setAiMode] = useState(false);
  const [aiMenuOpen, setAiMenuOpen] = useState(false);
  const [oaOnly, setOaOnly] = useState(false);
  const [since, setSince] = useState("");
  const [type, setType] = useState("article");
  const [mounted, setMounted] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [searchHistory, setSearchHistory] = useState<string[]>([]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const historyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
    inputRef.current?.focus();
    try {
      const stored = localStorage.getItem("ezycite_search_history");
      if (stored) setSearchHistory(JSON.parse(stored));
    } catch {}
  }, []);

  function saveToHistory(q: string) {
    const updated = [q, ...searchHistory.filter((h) => h !== q)].slice(0, 5);
    setSearchHistory(updated);
    try {
      localStorage.setItem("ezycite_search_history", JSON.stringify(updated));
    } catch {}
  }

  function removeFromHistory(q: string) {
    const updated = searchHistory.filter((h) => h !== q);
    setSearchHistory(updated);
    try {
      localStorage.setItem("ezycite_search_history", JSON.stringify(updated));
    } catch {}
  }

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    saveToHistory(q);
    setHistoryOpen(false);
    trackEvent("search", { query: q });
    const params = new URLSearchParams({ q });
    if (aiMode) params.set("ai", "true");
    if (oaOnly) params.set("oa", "true");
    if (since) params.set("from", since);
    params.set("type", type);
    router.push(`/search?${params.toString()}`);
  }

  function handleHistorySelect(h: string) {
    setQuery(h);
    setHistoryOpen(false);
    saveToHistory(h);
    trackEvent("search", { query: h });
    const params = new URLSearchParams({ q: h });
    if (aiMode) params.set("ai", "true");
    if (oaOnly) params.set("oa", "true");
    if (since) params.set("from", since);
    params.set("type", type);
    router.push(`/search?${params.toString()}`);
  }

  if (!mounted) return null;

  return (
    <div className="bg-background">
      {showImport && (
        <ImportBibtexDialog
          onClose={() => setShowImport(false)}
          onImported={() => {
            setShowImport(false);
            router.push("/list");
          }}
        />
      )}
      {/* ═══════════════════════════════════
          HERO
          ═══════════════════════════════════ */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 pb-16 sm:pb-24 pt-10 sm:pt-24 flex flex-col items-center text-center">
        <h1 className="text-[2rem] sm:text-[2.5rem] lg:text-[3.25rem] font-extrabold leading-[1.12] tracking-tight text-foreground animate-fade-in-up">
          Your literature review,
          <br />
          <span className="text-primary">done faster.</span>
        </h1>

        <p className="mt-6 max-w-xl text-[15px] text-muted-foreground leading-relaxed">
          Search 250M+ papers, get instant AI summaries, map citation networks,
          and export references — all in one place, all free.
        </p>

        {/* Search */}
        <form
          onSubmit={handleSearch}
          className="mt-10 w-full max-w-3xl text-left"
        >
          <div className="rounded-xl border border-border bg-card overflow-visible transition-colors focus-within:border-foreground/20 relative">
            {/* Input Row */}
            <div className="relative">
              <div className="flex items-center">
                <input
                  ref={inputRef}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onFocus={() => setHistoryOpen(true)}
                  onBlur={() => setTimeout(() => setHistoryOpen(false), 150)}
                  placeholder="Search by topic, title, author, or paste a DOI…"
                  className="flex-1 min-w-0 bg-transparent px-5 py-4 text-[17px] text-foreground placeholder:text-muted-foreground/50 outline-none truncate"
                />
                <button
                  type="submit"
                  disabled={!query.trim()}
                  className="mr-2 flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2.5 text-[13px] font-semibold text-primary-foreground hover:bg-primary/90 transition disabled:opacity-40"
                >
                  <MagnifyingGlass className="size-3.5" />
                  Search
                </button>
              </div>
            </div>

            {/* Toolbar Row */}
            <div className="flex items-center justify-between px-3 py-2 border-t border-border/50">
              {/* Left Toolbar — minimal filters */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setOaOnly((v) => !v)}
                  className={`flex items-center gap-1.5 rounded-md px-2.5 py-2 text-[13px] font-medium transition ${
                    oaOnly
                      ? "bg-emerald-50 text-emerald-700"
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
                      {
                        value: String(CURRENT_YEAR - 1),
                        label: "Since last year",
                      },
                      {
                        value: String(CURRENT_YEAR - 5),
                        label: "Last 5 years",
                      },
                      {
                        value: String(CURRENT_YEAR - 10),
                        label: "Last 10 years",
                      },
                    ]}
                  />
                </div>
              </div>

              {/* Right Toolbar */}
              <div className="flex items-center gap-2">
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setAiMenuOpen(!aiMenuOpen)}
                    className="flex items-center gap-1.5 rounded-md bg-muted/40 hover:bg-muted px-3 py-2 text-[13px] font-medium text-foreground transition"
                  >
                    {aiMode ? "AI Search" : "Keyword"}
                    <CaretDown className="size-3.5 text-muted-foreground" />
                  </button>

                  {/* AI Menu Popover */}
                  {aiMenuOpen && (
                    <div className="absolute right-0 top-full mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-border bg-card p-1.5 shadow-xl z-50">
                      <button
                        type="button"
                        onClick={() => {
                          setAiMode(false);
                          setAiMenuOpen(false);
                        }}
                        className="flex w-full items-start justify-between rounded-lg p-3 text-left hover:bg-muted transition"
                      >
                        <div>
                          <p className="text-sm font-medium text-foreground">
                            Keyword
                          </p>
                          <p className="mt-0.5 text-[13px] text-muted-foreground">
                            Keyword search with operators
                          </p>
                        </div>
                        {!aiMode && (
                          <Check className="size-4 text-muted-foreground mt-0.5" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setAiMode(true);
                          setAiMenuOpen(false);
                        }}
                        className="flex w-full items-start justify-between rounded-lg p-3 text-left hover:bg-muted transition"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-medium text-foreground">
                              AI Search
                            </p>
                            <span className="rounded-full bg-muted-foreground/15 px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                              beta
                            </span>
                          </div>
                          <p className="mt-0.5 text-[13px] text-muted-foreground">
                            AI-powered meaning search
                          </p>
                        </div>
                        {aiMode && (
                          <Check className="size-4 text-muted-foreground mt-0.5" />
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Search history dropdown */}
            {(() => {
              const filteredHistory = query.trim()
                ? searchHistory.filter((h) =>
                    h.toLowerCase().includes(query.toLowerCase().trim()),
                  )
                : searchHistory;

              if (!historyOpen || filteredHistory.length === 0) return null;

              return (
                <div
                  ref={historyRef}
                  className="absolute left-0 right-0 top-full mt-1 z-50 rounded-xl border border-border bg-card shadow-lg overflow-hidden"
                >
                  <div className="px-3 py-2 border-b border-border/50">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      {query.trim() ? "Matching searches" : "Recent searches"}
                    </span>
                  </div>
                  {filteredHistory.map((h) => (
                    <div
                      key={h}
                      className="flex items-center gap-3 px-4 py-2.5 hover:bg-muted transition-colors group cursor-pointer"
                      onMouseDown={() => handleHistorySelect(h)}
                    >
                      <ClockCounterClockwise className="size-3.5 shrink-0 text-muted-foreground" />
                      <span className="flex-1 text-sm text-foreground">
                        {h}
                      </span>
                      <button
                        type="button"
                        onMouseDown={(e) => {
                          e.stopPropagation();
                          removeFromHistory(h);
                        }}
                        className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-muted-foreground/10 transition"
                      >
                        <X className="size-3 text-muted-foreground" />
                      </button>
                    </div>
                  ))}
                </div>
              );
            })()}
          </div>
        </form>

        {/* Example search suggestions */}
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
                router.push(`/search?q=${encodeURIComponent(suggestion)}`);
              }}
              className="rounded-full border border-border px-3 py-2 text-[13px] text-muted-foreground hover:border-foreground/30 hover:text-foreground transition"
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
      </section>

      {/* ═══════════════════════════════════
          HOW IT WORKS
          ═══════════════════════════════════ */}
      <section className="border-t border-border">
        <div className="mx-auto max-w-6xl px-6 py-16 sm:py-24">
          <h2 className="text-center text-2xl sm:text-[1.75rem] font-extrabold tracking-tight text-foreground">
            How EzyCite works
          </h2>
          <p className="mt-3 text-center text-sm text-muted-foreground max-w-lg mx-auto">
            Three steps from a topic idea to a fully mapped literature review.
          </p>

          <div className="mt-12 sm:mt-16 grid grid-cols-1 sm:grid-cols-3 gap-8 relative">
            {/* connector line on desktop */}
            <div className="hidden sm:block absolute top-5 left-[calc(33%+1rem)] right-[calc(33%+1rem)] h-px bg-border" />

            {[
              {
                step: "1",
                title: "Search by topic or keyword",
                desc: "Type a topic in plain English — or paste an exact title. EzyCite searches 250M+ papers using either keyword matching or AI search. Filter by date, paper type, or open access.",
              },
              {
                step: "2",
                title: "Save papers to your list",
                desc: "Click the bookmark on any result to add it to your personal list. Add tags and notes to stay organized. Your list is saved automatically in your browser — no account needed.",
              },
              {
                step: "3",
                title: "Explore the citation network",
                desc: "Go to your List page. EzyCite builds an interactive graph of how your saved papers reference each other. Larger nodes = more influential papers. Click any node to read it. Export your citations when ready.",
              },
            ].map(({ step, title, desc }) => (
              <div key={step} className="relative flex flex-col gap-3">
                <div className="flex items-center gap-3 sm:flex-col sm:items-start sm:gap-2">
                  <div className="size-10 rounded-full border-2 border-foreground/15 bg-muted flex items-center justify-center text-sm font-bold text-foreground shrink-0">
                    {step}
                  </div>
                  <h3 className="text-[15px] font-bold text-foreground leading-snug">
                    {title}
                  </h3>
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed sm:pl-0">
                  {desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════
          FEATURES
          ═══════════════════════════════════ */}
      <section className="border-t border-border">
        <div className="mx-auto max-w-6xl px-6 py-16 sm:py-24">
          <h2 className="text-center text-2xl sm:text-[1.75rem] font-extrabold tracking-tight text-foreground">
            Everything you need for a literature review
          </h2>

          <div className="mt-12 sm:mt-16 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {[
              {
                icon: <Graph className="size-8 text-primary/70" />,
                title: "Citation Network Graph",
                desc: "Your saved papers are drawn as an interactive graph. Lines = citation links. Node size = influence score (PageRank). Instantly see which paper is the backbone of your research area.",
              },
              {
                icon: <Sparkle className="size-8 text-primary/70" />,
                title: "AI Search & Summaries",
                desc: "Search by meaning, not just keywords. Open any paper and get an instant AI breakdown — contribution, method, result, and limitations — so you decide in seconds if it's worth reading.",
              },
              {
                icon: <BookmarkSimple className="size-8 text-primary/70" />,
                title: "Save & Organize",
                desc: "Bookmark papers with one click. Add notes, tags, and organize into collections. Sign in to sync your library across devices and share collections with a link.",
              },
              {
                icon: <Upload className="size-8 text-primary/70" />,
                title: "Export References",
                desc: "Export your saved papers in APA, MLA, Chicago, BibTeX, or RIS format. Copy to clipboard or download as a file — ready to paste into Word, LaTeX, Zotero, or Mendeley.",
              },
              {
                icon: <Cloud className="size-8 text-primary/70" />,
                title: "Cloud Sync & Sharing",
                desc: "Sign in with Google to back up your library to the cloud. Access your collections from any device. Share a collection with anyone via a private link — they can view and clone it.",
              },
              {
                icon: <UsersThree className="size-8 text-primary/70" />,
                title: "250M+ Open Papers",
                desc: "Powered by OpenAlex — the world's largest open scholarly database. No paywalls, no sign-up required to search. Filter by open access, date range, and paper type.",
              },
            ].map(({ icon, title, desc }) => (
              <div key={title} className="flex flex-col gap-3 rounded-xl border border-border bg-card/40 p-5">
                <div className="leading-none">{icon}</div>
                <h3 className="text-[14px] font-bold text-foreground">
                  {title}
                </h3>
                <p className="text-[13px] text-muted-foreground leading-relaxed">
                  {desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════
          FAQ
          ═══════════════════════════════════ */}
      <section className="border-t border-border">
        <div className="mx-auto max-w-6xl px-6 py-16 sm:py-24">
          <h2 className="text-center text-2xl sm:text-[1.75rem] font-extrabold tracking-tight text-foreground mb-3">
            Common questions
          </h2>
          <p className="text-center text-sm text-muted-foreground mb-10 sm:mb-14">
            Still unsure? These should clear it up.
          </p>

          <div className="mx-auto max-w-3xl border-t border-border">
            {FAQS.map((faq) => (
              <FAQ key={faq.q} q={faq.q} a={faq.a} />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
