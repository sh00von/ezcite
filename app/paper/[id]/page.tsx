"use client";

import {
  ArrowSquareOut,
  Article,
  BookmarkSimple,
  BookOpen,
  CalendarBlank,
  Export,
  Graph,
  Lock,
  LockOpen,
  Quotes,
  SpinnerGap,
  Tag,
  Users,
} from "@phosphor-icons/react";
import Link from "next/link";
import { use, useEffect, useState } from "react";
import { PageShell } from "@/components/layout/page-shell";
import { ExportModal } from "@/components/paper/export-modal";
import { SaveToCollectionModal } from "@/components/paper/save-to-collection-modal";
import { useToast } from "@/components/ui/toast";
import { safeExternalUrl } from "@/lib/utils";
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
  const [work, setWork] = useState<Work | null>(null);
  const [refs, setRefs] = useState<Work[]>([]);
  const [citing, setCiting] = useState<Work[]>([]);
  const [tab, setTab] = useState<"references" | "citations">("references");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [exportOpen, setExportOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const { collections } = useList();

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

        const citingPromise = getCitingWorks(data.id, 20);

        const [refWorks, citingWorks] = await Promise.all([
          refPromise,
          citingPromise,
        ]);
        setRefs(refWorks);
        setCiting(citingWorks);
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
  const doiUrl = safeExternalUrl(work.doi ? `https://doi.org/${work.doi}` : null);
  const externalUrl = pdfUrl || landingUrl || doiUrl;
  const journal = work.primary_location?.source?.display_name;
  const concepts = work.concepts?.filter((c) => c.level <= 2).slice(0, 8) ?? [];
  const shortId = openAlexIdToShort(work.id);

  return (
    <PageShell
      title={work.display_name || work.title}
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
            onClick={() => setSaving(true)}
            className={`flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-sm font-medium transition-colors ${
              isSaved
                ? "border-primary/30 bg-primary/10 text-primary font-semibold"
                : "border-border text-muted-foreground hover:text-foreground hover:bg-muted"
            }`}
          >
            <BookmarkSimple
              weight={isSaved ? "fill" : "regular"}
              className="size-4"
            />
            {isSaved ? "Saved" : "Save to Library"}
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
              <Quotes className="size-3.5" /> Citations ({citing.length})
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
                        <p className="text-sm font-medium text-foreground group-hover:text-primary line-clamp-1 transition-colors">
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
                        <p className="text-sm font-medium text-foreground group-hover:text-primary line-clamp-1 transition-colors">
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
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-xs font-semibold text-emerald-700">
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
                  {work.doi}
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
