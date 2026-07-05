"use client";

import Link from "next/link";
import {
  ArrowSquareOut,
  BookmarkSimple,
  LockOpen,
  Lock,
  Quotes,
} from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import type { Work } from "@/lib/types";
import { openAlexIdToShort, reconstructAbstract } from "@/lib/openalex";

interface PaperCardProps {
  work: Work;
  isSaved?: boolean;
  onSave?: (work: Work) => void;
  className?: string;
}

export function PaperCard({ work, isSaved, onSave, className }: PaperCardProps) {
  const shortId = openAlexIdToShort(work.id);
  const abstract = reconstructAbstract(work.abstract_inverted_index);
  const authors = work.authorships?.slice(0, 3).map((a) => a.author.display_name) ?? [];
  const moreAuthors = (work.authorships?.length ?? 0) - 3;
  const isOA = work.open_access?.is_oa;
  const journal = work.primary_location?.source?.display_name;
  const concepts = work.concepts?.slice(0, 4) ?? [];

  return (
    <article
      className={cn(
        "group relative flex flex-col gap-3 rounded-lg border border-border bg-card p-4 transition-shadow hover:shadow-sm",
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <Link
            href={`/paper/${shortId}`}
            className="text-sm font-semibold leading-snug text-foreground hover:text-primary line-clamp-2"
          >
            {work.display_name || work.title}
          </Link>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {onSave && (
            <button
              type="button"
              onClick={() => onSave(work)}
              className={cn(
                "rounded p-1.5 transition-colors",
                isSaved
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
              title={isSaved ? "Saved" : "Save to library"}
            >
              <BookmarkSimple weight={isSaved ? "fill" : "regular"} className="size-4" />
            </button>
          )}
          <a
            href={work.open_access?.oa_url || work.primary_location?.landing_page_url || `https://doi.org/${work.doi}`}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded p-1.5 text-muted-foreground transition-colors hover:text-foreground"
            title="Open paper"
          >
            <ArrowSquareOut className="size-4" />
          </a>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
        {authors.length > 0 && (
          <span>
            {authors.join(", ")}
            {moreAuthors > 0 && ` +${moreAuthors} more`}
          </span>
        )}
        {work.publication_year && (
          <span className="font-medium text-foreground/60">{work.publication_year}</span>
        )}
        {journal && <span className="italic truncate max-w-[160px]">{journal}</span>}
      </div>

      {abstract && (
        <p className="text-xs text-muted-foreground line-clamp-3 leading-relaxed">
          {abstract}
        </p>
      )}

      <div className="flex items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1">
          {concepts.map((c) => (
            <span
              key={c.id}
              className="inline-flex rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground"
            >
              {c.display_name}
            </span>
          ))}
        </div>
        <div className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <Quotes className="size-3" />
            {work.cited_by_count?.toLocaleString() ?? 0}
          </span>
          {isOA ? (
            <span className="flex items-center gap-1 text-emerald-600">
              <LockOpen weight="fill" className="size-3" />
              OA
            </span>
          ) : (
            <span className="flex items-center gap-1">
              <Lock className="size-3" />
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
