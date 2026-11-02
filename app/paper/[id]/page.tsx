"use client";

import {
  ArrowSquareOut,
  Article,
  BookmarkSimple,
  BookOpen,
  CalendarBlank,
  CheckCircle,
  Export,
  Graph,
  Lock,
  LockOpen,
  Quotes,
  Sparkle,
  SpinnerGap,
  Tag,
  Users,
} from "@phosphor-icons/react";
import Link from "next/link";
import { use, useEffect, useRef, useState } from "react";
import { signIn, useSession } from "@/lib/auth/client";
import { PageShell } from "@/components/layout/page-shell";
import { ExportModal } from "@/components/paper/export-modal";
import { SaveToCollectionModal } from "@/components/paper/save-to-collection-modal";
import { useToast } from "@/components/ui/toast";
import { bareDoi, safeExternalUrl, doiUrl as toDoiUrl } from "@/lib/utils";
import {
  getCitingWorks,
  getWork,
  getWorksByIds,
  openAlexIdToShort,
  reconstructAbstract,
} from "@/lib/openalex";
import { useList } from "@/components/list/list-context";
import type { Work } from "@/lib/types";

export default function PaperDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const toast = useToast();
  const { data: session } = useSession();
  const [work, setWork] = useState<Work | null>(null);
  const [refs, setRefs] = useState<Work[]>([]);
  const [citing, setCiting] = useState<Work[]>([]);
  const [tab, setTab] = useState<"references" | "citations">("references");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [exportOpen, setExportOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const { collections } = useList();

  // Quick Breakdown state
  const [summary, setSummary] = useState<{ contribution: string; method: string; result: string; limitation: string } | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryError, setSummaryError] = useState("");
  const [summaryUsage, setSummaryUsage] = useState<{ used: number; remaining: number; limit: number } | null>(null);
  const [summaryProgress, setSummaryProgress] = useState(0);
  const [summaryStatusIdx, setSummaryStatusIdx] = useState(0);
  const summaryStatusTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const summaryProgressTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  const BREAKDOWN_STEPS = [
    { icon: "📄", text: "Reading the abstract…" },
    { icon: "🔍", text: "Identifying the contribution…" },
    { icon: "🧪", text: "Analysing the methodology…" },
    { icon: "📊", text: "Extracting key results…" },
    { icon: "⚠️", text: "Noting limitations…" },
    { icon: "✨", text: "Polishing the breakdown…" },
  ];

  useEffect(() => {
    if (summaryLoading) {
      setSummaryStatusIdx(0);
      setSummaryProgress(0);
      summaryStatusTimer.current = setInterval(() => {
        setSummaryStatusIdx((i) => (i + 1) % BREAKDOWN_STEPS.length);
      }, 2000);
      const DURATION = 12000;
      const TICK = 80;
      let elapsed = 0;
      summaryProgressTimer.current = setInterval(() => {
        elapsed += TICK;
        setSummaryProgress(Math.min(90 * (1 - Math.exp(-3 * (elapsed / DURATION))), 90));
      }, TICK);
    } else {
      if (summaryStatusTimer.current) clearInterval(summaryStatusTimer.current);
      if (summaryProgressTimer.current) clearInterval(summaryProgressTimer.current);
      if (summary) setSummaryProgress(100);
    }
    return () => {
      if (summaryStatusTimer.current) clearInterval(summaryStatusTimer.current);
      if (summaryProgressTimer.current) clearInterval(summaryProgressTimer.current);
    };
  }, [summaryLoading]);

  async function handleSummarize() {
    if (!work) return;
    setSummaryLoading(true);
    setSummaryError("");
    try {
      const ab = reconstructAbstract(work.abstract_inverted_index);
      if (!ab) {
        setSummaryError("No abstract available for AI summarization.");
        setSummaryLoading(false);
        return;
      }
      const authors = (work.authorships ?? []).slice(0, 5).map((a) => a.author.display_name).join(", ");
      const res = await fetch("/api/paper/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paperId: openAlexIdToShort(work.id), title: work.display_name || work.title, abstract: ab, authors, year: work.publication_year }),
      });
      const data = await res.json();
      if (!res.ok) setSummaryError(data.error || "Failed to generate summary");
      else {
        setSummary(data);
        fetch("/api/paper/summarize").then((r) => r.json()).then((d) => setSummaryUsage(d)).catch(() => {});
      }
    } catch {
      setSummaryError("Failed to generate summary");
    } finally {
      setSummaryLoading(false);
    }
  }

  const isSaved = work
    ? collections.some((c) =>
        c.papers.some((p) => p.id === work.id.replace("https://openalex.org/", "")),
      )
    : false;

  useEffect(() => {
    async function load() {
      try {
        const data = await getWork(id);
        setWork(data);

        const refPromise = data.referenced_works?.length
          ? getWorksByIds(
              data.referenced_works.slice(0, 20).map(openAlexIdToShort),
            )
          : Promise.resolve([]);

        const citingPromise = getCitingWorks(data.id, 1, 20);

        const [refWorks, citingWorks] = await Promise.all([
          refPromise,
          citingPromise,
        ]);
        setRefs(refWorks);
        setCiting(citingWorks);
        // Pre-fetch summary usage quota
        fetch("/api/paper/summarize").then((r) => r.json()).then((d) => setSummaryUsage(d)).catch(() => {});
      } catch {
        setError("Could not load paper.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32 gap-2 text-sm text-muted-foreground">
        <SpinnerGap className="size-4 animate-spin" />
        Loading paper…
      </div>
    );
  }

  if (error || !work) {
    return (
      <PageShell
        title="Paper not found"
        breadcrumbs={[{ label: "Search", href: "/search" }]}
      >
        <p className="text-sm text-destructive">
          {error || "This paper could not be loaded."}
        </p>
      </PageShell>
    );
  }

  const abstract = reconstructAbstract(work.abstract_inverted_index);
  const authors = work.authorships ?? [];
  const isOA = work.open_access?.is_oa;
  const pdfUrl = safeExternalUrl(work.open_access?.oa_url || work.primary_location?.pdf_url);
  const landingUrl = safeExternalUrl(work.primary_location?.landing_page_url);
  const doiUrl = toDoiUrl(work.doi);
  const externalUrl = pdfUrl || landingUrl || doiUrl;
  const journal = work.primary_location?.source?.display_name;
  const concepts = work.concepts?.filter((c) => c.level <= 2).slice(0, 8) ?? [];
  const shortId = openAlexIdToShort(work.id);

  return (
    <PageShell
      title={work.display_name || work.title}
      description={
        <p className="leading-relaxed">
          {authors.length > 0 && (
            <span className="text-foreground/85">
              {authors
                .slice(0, BYLINE_AUTHORS)
                .map((a) => a.author.display_name)
                .join(", ")}
              {authors.length > BYLINE_AUTHORS && (
                <span className="text-muted-foreground">
                  {" "}+{authors.length - BYLINE_AUTHORS} more
                </span>
              )}
            </span>
          )}
          {[
            work.publication_year ? String(work.publication_year) : null,
            journal,
            `${(work.cited_by_count ?? 0).toLocaleString()} citations`,
          ]
            .filter(Boolean)
            .map((part) => (
              <span key={part}>
                <span className="mx-1.5 text-muted-foreground/50">·</span>
                {part}
              </span>
            ))}
        </p>
      }
      breadcrumbs={[{ label: "Search", href: "/search" }, { label: "Paper" }]}
      actions={
        <>
          <Link
            href={`/library?ids=${openAlexIdToShort(work.id)}`}
            className="flex items-center gap-1.5 rounded-lg border border-border px-3.5 py-2 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          >
            <Graph className="size-4" />
            Explore network
          </Link>
          <button
            type="button"
            onClick={() => setExportOpen(true)}
            className="flex items-center gap-1.5 rounded-lg border border-border px-3.5 py-2 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          >
            <Export className="size-4" />
            Export
          </button>
          <button
            type="button"
            onClick={() => {
              if (!session) {
                signIn.social({ provider: "google", callbackURL: window.location.href });
              } else {
                setSaving(true);
              }
            }}
            title={!session ? "Sign in to save papers" : undefined}
            className={`flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-sm font-medium transition-colors ${
              isSaved
                ? "border-primary/30 bg-primary/10 text-primary font-semibold"
                : "border-border text-muted-foreground hover:text-foreground hover:bg-muted"
            }`}
          >
            {!session ? (
              <Lock className="size-4" />
            ) : (
              <BookmarkSimple
                weight={isSaved ? "fill" : "regular"}
                className="size-4"
              />
            )}
            {!session ? "Sign in to save" : isSaved ? "Saved" : "Save to Library"}
          </button>
          {externalUrl && (
            <a
              href={externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
            >
              <ArrowSquareOut className="size-4" />
              {pdfUrl ? "Open PDF" : "Open"}
            </a>
          )}
        </>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_260px] gap-8">
        {/* Main column */}
        <div className="min-w-0">
          {/* Abstract */}
          {abstract ? (
            <section className="mb-8">
              <h2 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <Article className="size-3.5" /> Abstract
              </h2>
              <p className="text-sm leading-relaxed text-foreground/80">
                {abstract}
              </p>
            </section>
          ) : (
            <p className="mb-8 text-sm text-muted-foreground italic">
              No abstract available.
            </p>
          )}

          {/* Concepts */}
          {concepts.length > 0 && (
            <section className="mb-8">
              <h2 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <Tag className="size-3.5" /> Topics &amp; Concepts
              </h2>
              <div className="flex flex-wrap gap-2">
                {concepts.map((c) => (
                  <span
                    key={c.id}
                    className="rounded-full border border-border bg-muted/50 px-3 py-1 text-xs font-medium text-foreground"
                    title={`Relevance: ${(c.score * 100).toFixed(0)}%`}
                  >
                    {c.display_name}
                  </span>
                ))}
              </div>
            </section>
          )}

          {/* Tab selectors for References and Citations */}
          <div className="flex gap-1 mb-6 border-b border-border">
            <button
              type="button"
              onClick={() => setTab("references")}
              className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold uppercase tracking-wider border-b-2 -mb-px transition-colors ${
                tab === "references"
                  ? "border-primary text-foreground font-bold"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              <BookOpen className="size-3.5" /> References ({refs.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("citations")}
              className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold uppercase tracking-wider border-b-2 -mb-px transition-colors ${
                tab === "citations"
                  ? "border-primary text-foreground font-bold"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              <Quotes className="size-3.5" /> Cited by ({(work.cited_by_count ?? citing.length).toLocaleString()})
            </button>
          </div>

          {/* References tab content */}
          {tab === "references" && (
            <section>
              {refs.length === 0 ? (
                <p className="text-xs text-muted-foreground italic py-4">
                  No references found.
                </p>
              ) : (
                <div className="flex flex-col gap-2">
                  {refs.map((ref) => {
                    const refShort = openAlexIdToShort(ref.id);
                    const refAuthors =
                      ref.authorships
                        ?.slice(0, 2)
                        .map((a) => a.author.display_name) ?? [];
                    return (
                      <Link
                        key={ref.id}
                        href={`/paper/${refShort}`}
                        className="group rounded-lg border border-border bg-card p-3 hover:border-foreground/15 transition-all"
                      >
                        <p className="text-sm font-medium text-foreground group-hover:text-primary line-clamp-2 transition-colors">
                          {ref.display_name || ref.title}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {refAuthors.join(", ")}
                          {ref.publication_year && ` · ${ref.publication_year}`}
                          {ref.cited_by_count != null &&
                            ` · ${ref.cited_by_count.toLocaleString()} citations`}
                        </p>
                      </Link>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* Citations tab content */}
          {tab === "citations" && (
            <section>
              {citing.length > 0 && (work.cited_by_count ?? 0) > citing.length && (
                <p className="mb-3 text-xs text-muted-foreground">
                  Showing the {citing.length} most-cited papers that cite this work.
                </p>
              )}
              {citing.length === 0 ? (
                <p className="text-xs text-muted-foreground italic py-4">
                  No citations found in the system.
                </p>
              ) : (
                <div className="flex flex-col gap-2">
                  {citing.map((c) => {
                    const citeShort = openAlexIdToShort(c.id);
                    const citeAuthors =
                      c.authorships
                        ?.slice(0, 2)
                        .map((a) => a.author.display_name) ?? [];
                    return (
                      <Link
                        key={c.id}
                        href={`/paper/${citeShort}`}
                        className="group rounded-lg border border-border bg-card p-3 hover:border-foreground/15 transition-all"
                      >
                        <p className="text-sm font-medium text-foreground group-hover:text-primary line-clamp-2 transition-colors">
                          {c.display_name || c.title}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {citeAuthors.join(", ")}
                          {c.publication_year && ` · ${c.publication_year}`}
                          {c.cited_by_count != null &&
                            ` · ${c.cited_by_count.toLocaleString()} citations`}
                        </p>
                      </Link>
                    );
                  })}
                </div>
              )}
            </section>
          )}
        </div>

        {/* Sticky meta sidebar */}
        <aside className="lg:sticky lg:top-24 h-fit">
          <div className="rounded-2xl border border-border bg-card p-4 flex flex-col gap-4">
            {/* Access badge */}
            <div>
              {isOA ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-500/10 dark:border-emerald-500/30 dark:text-emerald-400">
                  <LockOpen weight="fill" className="size-3" /> Open Access
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-muted border border-border px-2.5 py-1 text-xs font-medium text-muted-foreground">
                  <Lock className="size-3" /> Closed Access
                </span>
              )}
            </div>

            <MetaRow
              icon={Quotes}
              label="Citations"
              value={(work.cited_by_count ?? 0).toLocaleString()}
            />
            {work.publication_year && (
              <MetaRow
                icon={CalendarBlank}
                label="Published"
                value={String(work.publication_year)}
              />
            )}
            {journal && (
              <MetaRow icon={BookOpen} label="Source" value={journal} />
            )}

            {work.doi && (
              <div className="border-t border-border pt-3">
                <a
                  href={doiUrl!}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 text-xs text-primary hover:underline break-all"
                >
                  <ArrowSquareOut className="size-3.5 shrink-0" />
                  {bareDoi(work.doi)}
                </a>
              </div>
            )}
          </div>

          {/* Authors */}
          {authors.length > 0 && (
            <div className="mt-4">
              <h3 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <Users className="size-3.5" /> Authors
              </h3>
              <div className="flex flex-col gap-1.5">
                {authors.map((a, i) => (
                  <div key={i} className="text-xs">
                    <span className="font-medium text-foreground">
                      {a.author.display_name}
                    </span>
                    {a.institutions?.[0] && (
                      <span className="block text-muted-foreground">
                        {a.institutions[0].display_name}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Quick Breakdown */}
          <div className="mt-4 rounded-2xl border border-border bg-card p-4">
            <h3 className="mb-3 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <Sparkle className="size-3.5" weight="fill" /> Quick Breakdown
            </h3>

            {summaryLoading && (
              <div className="flex flex-col gap-3">
                <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                  <div className="h-full rounded-full bg-primary transition-all duration-300 ease-out" style={{ width: `${summaryProgress}%` }} />
                </div>
                <p className="text-[13px] text-muted-foreground text-center">
                  {BREAKDOWN_STEPS[summaryStatusIdx].icon} {BREAKDOWN_STEPS[summaryStatusIdx].text}
                </p>
              </div>
            )}

            {!summaryLoading && summary && (
              <div className="flex flex-col gap-0">
                {([
                  { key: "contribution" as const, label: "Contribution", color: "bg-primary/10 text-primary" },
                  { key: "method" as const, label: "Method", color: "bg-violet-500/10 text-violet-600 dark:text-violet-400" },
                  { key: "result" as const, label: "Result", color: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400" },
                  { key: "limitation" as const, label: "Limitation", color: "bg-amber-500/10 text-amber-700 dark:text-amber-400" },
                ]).map(({ key, label, color }) => (
                  <div key={key} className="py-2.5 border-b border-border last:border-0">
                    <span className={`inline-block text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full mb-1 ${color}`}>{label}</span>
                    <p className="text-xs text-foreground leading-relaxed">{summary[key]}</p>
                  </div>
                ))}
              </div>
            )}

            {!summaryLoading && !summary && !session && (
              <div className="flex flex-col items-center gap-3 py-2 text-center">
                <p className="text-xs text-muted-foreground">Sign in to get an AI-generated breakdown — free, 10/day.</p>
                <button
                  type="button"
                  onClick={() => signIn.social({ provider: "google", callbackURL: window.location.href })}
                  className="flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground hover:bg-primary/90 transition-colors"
                >
                  <Sparkle className="size-3.5" /> Sign in free
                </button>
              </div>
            )}

            {!summaryLoading && !summary && session && (
              <div className="flex flex-col items-center gap-3 py-2 text-center">
                {summaryError ? (
                  <p className="text-xs text-destructive">{summaryError}</p>
                ) : (
                  <p className="text-xs text-muted-foreground">Get a structured breakdown of contribution, method, results &amp; limitations.</p>
                )}
                <button
                  type="button"
                  onClick={handleSummarize}
                  disabled={summaryUsage?.remaining === 0}
                  className="flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Sparkle className="size-3.5" />
                  {summaryUsage?.remaining === 0 ? "Daily limit reached" : "Generate Breakdown"}
                </button>
                {summaryUsage && summaryUsage.limit !== Infinity && (
                  <p className="text-[10px] text-muted-foreground">{summaryUsage.used}/{summaryUsage.limit} used today</p>
                )}
              </div>
            )}
          </div>
        </aside>
      </div>

      <ExportModal
        work={work}
        open={exportOpen}
        onClose={() => setExportOpen(false)}
      />

      {saving && (
        <SaveToCollectionModal
          work={work}
          onClose={() => setSaving(false)}
        />
      )}
    </PageShell>
  );
}

const BYLINE_AUTHORS = 6;

function MetaRow({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Quotes;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-2.5">
      <Icon className="size-4 shrink-0 text-muted-foreground mt-0.5" />
      <div className="min-w-0">
        <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
          {label}
        </p>
        <p className="text-sm font-medium text-foreground">{value}</p>
      </div>
    </div>
  );
}
