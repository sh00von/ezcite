"use client";

import { useEffect, useState } from "react";
import { use } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowSquareOut,
  BookmarkSimple,
  Quotes,
  LockOpen,
  Lock,
  SpinnerGap,
  Tag,
} from "@phosphor-icons/react";
import { getWork, reconstructAbstract, getWorksByIds, openAlexIdToShort } from "@/lib/openalex";
import { isPaperSaved } from "@/lib/storage";
import type { Work } from "@/lib/types";
import { SaveToCollectionModal } from "@/components/paper/save-to-collection-modal";

export default function PaperDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [work, setWork] = useState<Work | null>(null);
  const [refs, setRefs] = useState<Work[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const data = await getWork(id);
        setWork(data);
        setIsSaved(isPaperSaved(data.id).saved);
        if (data.referenced_works?.length) {
          const refIds = data.referenced_works.slice(0, 20).map(openAlexIdToShort);
          const refWorks = await getWorksByIds(refIds);
          setRefs(refWorks);
        }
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
        Loading paper...
      </div>
    );
  }

  if (error || !work) {
    return (
      <div className="p-8 text-sm text-destructive">{error || "Paper not found."}</div>
    );
  }

  const abstract = reconstructAbstract(work.abstract_inverted_index);
  const authors = work.authorships ?? [];
  const isOA = work.open_access?.is_oa;
  const pdfUrl = work.open_access?.oa_url || work.primary_location?.pdf_url;
  const landingUrl = work.primary_location?.landing_page_url;
  const doiUrl = work.doi ? `https://doi.org/${work.doi}` : null;
  const externalUrl = pdfUrl || landingUrl || doiUrl;
  const journal = work.primary_location?.source?.display_name;
  const concepts = work.concepts?.filter((c) => c.level <= 2).slice(0, 8) ?? [];

  return (
    <div className="p-8 max-w-4xl">
      <Link
        href="/search"
        className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground mb-6"
      >
        <ArrowLeft className="size-3.5" />
        Back to search
      </Link>

      <div className="flex items-start justify-between gap-4 mb-6">
        <h1 className="text-xl font-bold leading-snug text-foreground flex-1">
          {work.display_name || work.title}
        </h1>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setSaving(true)}
            className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          >
            <BookmarkSimple weight={isSaved ? "fill" : "regular"} className="size-4 text-primary" />
            {isSaved ? "Saved" : "Save"}
          </button>
          {externalUrl && (
            <a
              href={externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
            >
              <ArrowSquareOut className="size-4" />
              {pdfUrl ? "Open PDF" : "Open"}
            </a>
          )}
        </div>
      </div>

      {/* Meta */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-muted-foreground mb-6">
        {work.publication_year && (
          <span className="font-medium text-foreground">{work.publication_year}</span>
        )}
        {journal && <span className="italic">{journal}</span>}
        <span className="flex items-center gap-1">
          <Quotes className="size-3.5" />
          {work.cited_by_count?.toLocaleString() ?? 0} citations
        </span>
        {isOA ? (
          <span className="flex items-center gap-1 text-emerald-600 font-medium">
            <LockOpen weight="fill" className="size-3.5" />
            Open Access
          </span>
        ) : (
          <span className="flex items-center gap-1">
            <Lock className="size-3.5" />
            Closed Access
          </span>
        )}
        {work.doi && (
          <a
            href={doiUrl!}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary hover:underline text-xs"
          >
            DOI: {work.doi}
          </a>
        )}
      </div>

      {/* Authors */}
      {authors.length > 0 && (
        <div className="mb-6">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Authors</h2>
          <div className="flex flex-wrap gap-2">
            {authors.map((a, i) => (
              <span
                key={i}
                className="rounded-full bg-muted px-3 py-1 text-xs text-foreground"
              >
                {a.author.display_name}
                {a.institutions?.[0] && (
                  <span className="text-muted-foreground"> · {a.institutions[0].display_name}</span>
                )}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Abstract */}
      {abstract && (
        <div className="mb-6">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Abstract</h2>
          <p className="text-sm leading-relaxed text-foreground/80">{abstract}</p>
        </div>
      )}

      {/* Concepts */}
      {concepts.length > 0 && (
        <div className="mb-8">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1.5">
            <Tag className="size-3.5" />
            Topics & Concepts
          </h2>
          <div className="flex flex-wrap gap-2">
            {concepts.map((c) => (
              <span
                key={c.id}
                className="rounded-full border border-border bg-muted/50 px-3 py-1 text-xs font-medium text-foreground"
                title={`Score: ${(c.score * 100).toFixed(0)}%`}
              >
                {c.display_name}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Referenced works */}
      {refs.length > 0 && (
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
            Referenced Works ({refs.length})
          </h2>
          <div className="flex flex-col gap-2">
            {refs.map((ref) => {
              const refShort = openAlexIdToShort(ref.id);
              const refAuthors = ref.authorships?.slice(0, 2).map((a) => a.author.display_name) ?? [];
              return (
                <Link
                  key={ref.id}
                  href={`/paper/${refShort}`}
                  className="flex items-start gap-3 rounded-lg border border-border bg-card p-3 hover:shadow-sm transition-shadow group"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground group-hover:text-primary line-clamp-1 transition-colors">
                      {ref.display_name || ref.title}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {refAuthors.join(", ")}
                      {ref.publication_year && ` · ${ref.publication_year}`}
                      {ref.cited_by_count != null && ` · ${ref.cited_by_count.toLocaleString()} citations`}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {saving && (
        <SaveToCollectionModal
          work={work}
          onClose={() => {
            setSaving(false);
            setIsSaved(isPaperSaved(work.id).saved);
          }}
        />
      )}
    </div>
  );
}
