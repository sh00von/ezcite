"use client";

import { CaretDown, CaretUp, Check, LockOpen } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Select } from "@/components/ui/select";

const CURRENT_YEAR = new Date().getFullYear();

const FAQS = [
  {
    q: "How is EzCite different from Google Scholar?",
    a: "EzCite is built on the OpenAlex dataset — a fully open catalog of 250M+ scholarly works. Unlike Google Scholar, you can build citation networks, discover related papers through PageRank, and export references in multiple formats.",
  },
  {
    q: "How does the citation network work?",
    a: "When you save papers to your list, EzCite builds a graph of their references and citations. It then uses PageRank to rank which papers are most influential in that network, and bibliographic coupling to find similar papers.",
  },
  {
    q: "What export formats are supported?",
    a: "You can export your references in APA, MLA, Chicago, Harvard, IEEE, Vancouver, BibTeX, and RIS formats. You can copy to clipboard or download as a file.",
  },
  {
    q: "Is EzCite free to use?",
    a: "Yes, completely. EzCite is an open-source tool powered by the OpenAlex API, which provides free and open access to the world's scholarly metadata.",
  },
  {
    q: "Can I save and organize papers?",
    a: "Absolutely. Save any paper to your list, add tags and notes, then export when you're ready. Your list persists in your browser's local storage.",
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
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMounted(true);
    inputRef.current?.focus();
  }, []);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    const params = new URLSearchParams({ q });
    if (aiMode) params.set("ai", "true");
    if (oaOnly) params.set("oa", "true");
    if (since) params.set("from", since);
    params.set("type", type);
    router.push(`/search?${params.toString()}`);
  }

  if (!mounted) return null;

  return (
    <div className="bg-background">
      {/* ═══════════════════════════════════
          HERO
          ═══════════════════════════════════ */}
      <section className="mx-auto max-w-6xl px-6 pb-24 pt-16 sm:pt-24 flex flex-col items-center text-center">
        <h1 className="text-[2.5rem] sm:text-[3.25rem] font-extrabold leading-[1.12] tracking-tight text-foreground animate-fade-in-up">
          All the world&apos;s research,
          <br />
          <span className="animate-sweep-text font-extrabold pb-1">
            connected and open.
          </span>
        </h1>

        <p className="mt-6 max-w-2xl text-[15px] text-muted-foreground leading-relaxed">
          Inspired by the Library of Alexandria, we catalog 250&nbsp;million
          scholarly works, linking them to authors, institutions, funders, and
          more — all fully open.
        </p>

        {/* Search */}
        <form
          onSubmit={handleSearch}
          className="mt-10 w-full max-w-3xl text-left"
        >
          <div className="rounded-xl border border-border bg-card overflow-visible transition-colors focus-within:border-foreground/20">
            {/* Input Row */}
            <div className="relative">
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search 480M scholarly works"
                className="w-full bg-transparent px-5 py-4 text-[17px] text-foreground placeholder:text-muted-foreground/50 outline-none"
              />
            </div>

            {/* Toolbar Row */}
            <div className="flex items-center justify-between px-3 py-2 border-t border-border/50">
              {/* Left Toolbar — minimal filters */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setOaOnly((v) => !v)}
                  className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[13px] font-medium transition ${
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
                      { value: String(CURRENT_YEAR - 5), label: "Last 5 years" },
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
                    className="flex items-center gap-1.5 rounded-md bg-muted/40 hover:bg-muted px-3 py-1.5 text-[15px] font-medium text-foreground transition"
                  >
                    {aiMode ? "semantic" : "boolean"}
                    <CaretDown className="size-3.5 text-muted-foreground" />
                  </button>

                  {/* AI Menu Popover */}
                  {aiMenuOpen && (
                    <div className="absolute right-0 top-full mt-2 w-72 rounded-xl border border-border bg-card p-1.5 shadow-xl z-50">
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
                            Boolean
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
                              Semantic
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
          </div>
        </form>
      </section>

      {/* ═══════════════════════════════════
          BUILT FOR
          ═══════════════════════════════════ */}
      <section className="border-t border-border">
        <div className="mx-auto max-w-6xl px-6 py-16 sm:py-24">
          <h2 className="text-center text-2xl sm:text-[1.75rem] font-extrabold tracking-tight text-foreground">
            Built for researchers
          </h2>

          <div className="mt-12 sm:mt-16 grid grid-cols-1 sm:grid-cols-3 gap-10 sm:gap-12 text-center sm:text-left">
            {[
              {
                title: "Literature Review",
                desc: "Build citation networks from your saved papers. PageRank surfaces the most influential works, while bibliographic coupling discovers similar papers.",
              },
              {
                title: "Reference Management",
                desc: "Save papers to your list, organize with tags and notes, and export formatted references in APA, MLA, BibTeX, RIS, and more.",
              },
              {
                title: "Open Discovery",
                desc: "Search 250M+ works across every discipline. Filter by year, citations, and open access status — all powered by the open OpenAlex dataset.",
              },
            ].map(({ title, desc }) => (
              <div key={title}>
                <h3 className="text-[15px] font-bold text-foreground">
                  {title}
                </h3>
                <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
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
          <h2 className="text-center text-2xl sm:text-[1.75rem] font-extrabold tracking-tight text-foreground mb-10 sm:mb-14">
            Frequently asked questions
          </h2>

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
