"use client";

import Link from "next/link";
import {
  ArrowSquareOut,
  LockOpen,
  Lock,
  Quotes,
  CalendarBlank,
  Plus,
  Check,
} from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import type { Work } from "@/lib/types";
import { openAlexIdToShort, reconstructAbstract } from "@/lib/openalex";
import { useList } from "@/components/list/list-context";
import { useToast } from "@/components/ui/toast";

interface PaperCardProps {
  work: Work;
  className?: string;
}

export function PaperCard({ work, className }: PaperCardProps) {
  const { ids, toggle } = useList();
  const toast = useToast();
  const shortId = openAlexIdToShort(work.id);
  const added = ids.has(shortId);

  const abstract = reconstructAbstract(work.abstract_inverted_index);
  const authors = work.authorships?.slice(0, 3).map((a) => a.author.display_name) ?? [];
  const moreAuthors = (work.authorships?.length ?? 0) - 3;
  const isOA = work.open_access?.is_oa;
  const journal = work.primary_location?.source?.display_name;
  const concepts = work.concepts?.slice(0, 3) ?? [];
  const externalUrl =
    work.open_access?.oa_url ||
    work.primary_location?.landing_page_url ||
    (work.doi ? `https://doi.org/${work.doi}` : undefined);

  function handleToggle() {
    const now = toggle(work);
    toast(now ? "Added to your list" : "Removed from list", now ? "success" : "info");
  }

  return (
    <article
      className={cn(
        "group relative flex flex-col gap-3 rounded-xl border bg-card p-4 transition-all hover:shadow-md",
        added ? "border-primary/40 ring-1 ring-primary/10" : "border-border hover:border-primary/25",
        className
      )}
    >
      {isOA && (
        <span className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
          <LockOpen weight="fill" className="size-2.5" />
          Open Access
        </span>
      )}

      <Link
        href={`/paper/${shortId}`}
        className="text-sm font-semibold leading-snug text-foreground hover:text-primary line-clamp-2 pr-20 transition-colors"
      >
        {work.display_name || work.title}
      </Link>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
        {authors.length > 0 && (
          <span className="truncate max-w-[260px]">
            {authors.join(", ")}
            {moreAuthors > 0 && <span className="text-muted-foreground/60"> +{moreAuthors}</span>}
          </span>
        )}
        {work.publication_year && (
          <span className="flex items-center gap-1 shrink-0">
            <CalendarBlank className="size-3" />
            {work.publication_year}
          </span>
        )}
        {journal && <span className="italic truncate max-w-[180px] shrink-0">{journal}</span>}
      </div>

      {abstract && (
        <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">{abstract}</p>
      )}

      <div className="flex items-center justify-between gap-2 pt-0.5">
        <div className="flex flex-wrap gap-1.5">
          {concepts.map((c) => (
            <span
              key={c.id}
              className="inline-flex rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground border border-border/60"
            >
              {c.display_name}
            </span>
          ))}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            <Quotes className="size-3" />
            {work.cited_by_count?.toLocaleString() ?? 0}
          </span>

          {!isOA && <Lock className="size-3 text-muted-foreground/50" />}

          {externalUrl && (
            <a
              href={externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-md p-1 text-muted-foreground hover:text-foreground transition-colors"
              title="Open paper"
            >
              <ArrowSquareOut className="size-3.5" />
            </a>
          )}

          {/* Add / added toggle */}
          <button
            type="button"
            onClick={handleToggle}
            className={cn(
              "flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors",
              added
                ? "bg-primary text-primary-foreground"
                : "border border-border text-muted-foreground hover:text-foreground hover:bg-muted"
            )}
          >
            {added ? <Check weight="bold" className="size-3.5" /> : <Plus className="size-3.5" />}
            {added ? "Added" : "Add"}
          </button>
        </div>
      </div>
    </article>
  );
}
