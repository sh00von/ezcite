"use client";

import {
  ArrowSquareOut,
  CalendarBlank,
  Check,
  Lock,
  LockOpen,
  Plus,
  Quotes,
} from "@phosphor-icons/react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useList } from "@/components/list/list-context";
import { useToast } from "@/components/ui/toast";
import { openAlexIdToShort, reconstructAbstract } from "@/lib/openalex";
import type { Work } from "@/lib/types";
import { cn } from "@/lib/utils";

interface PaperCardProps {
  work: Work;
  className?: string;
  /** Query string whose terms get highlighted in the title. */
  highlight?: string;
}

/** Wrap query terms in the text with <mark> for readability. */
function highlightTerms(text: string, query?: string): React.ReactNode {
  const q = query?.trim();
  if (!q) return text;
  const terms = [...new Set(q.split(/\s+/).filter((t) => t.length > 2))].map(
    (t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
  );
  if (!terms.length) return text;
  const splitRe = new RegExp(`(${terms.join("|")})`, "gi");
  const testRe = new RegExp(`^(${terms.join("|")})$`, "i");
  return text.split(splitRe).map((part, i) =>
    testRe.test(part) ? (
      <mark
        key={i}
        className="rounded-[3px] bg-yellow-200 px-0.5 font-semibold text-foreground dark:bg-yellow-400/30 dark:text-yellow-100"
      >
        {part}
      </mark>
    ) : (
      part
    ),
  );
}

export function PaperCard({ work, className, highlight }: PaperCardProps) {
  const { ids, toggle } = useList();
  const toast = useToast();
  const searchParams = useSearchParams();
  const shortId = openAlexIdToShort(work.id);
  const added = ids.has(shortId);

  const abstract = reconstructAbstract(work.abstract_inverted_index);
  const authors =
    work.authorships?.slice(0, 3).map((a) => a.author.display_name) ?? [];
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
    toast(
      now ? "Added to your list" : "Removed from list",
      now ? "success" : "info",
    );
  }

  const drawerUrl = (() => {
    const params = new URLSearchParams(searchParams);
    params.set("v", shortId);
    return `?${params.toString()}`;
  })();

  return (
    <article
      className={cn(
        "group relative flex flex-col gap-2 py-5 border-b border-border/60 transition-all",
        added && "bg-primary/5 -mx-4 px-4 rounded-lg border-transparent",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <Link
          href={drawerUrl}
          scroll={false}
          className="text-base font-semibold leading-snug text-primary hover:underline transition-colors"
          data-analytics="paper_title_link"
        >
          {highlightTerms(work.display_name || work.title || "", highlight)}
        </Link>
        {isOA && (
          <span className="shrink-0 flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-700">
            <LockOpen weight="fill" className="size-2.5" />
            Open Access
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
        {authors.length > 0 && (
          <span className="truncate max-w-[260px]">
            {authors.join(", ")}
            {moreAuthors > 0 && (
              <span className="text-muted-foreground/60"> +{moreAuthors}</span>
            )}
          </span>
        )}
        {work.publication_year && (
          <span className="flex items-center gap-1 shrink-0">
            <CalendarBlank className="size-3" />
            {work.publication_year}
          </span>
        )}
        {journal && (
          <span className="italic truncate max-w-[180px] shrink-0">
            {journal}
          </span>
        )}
      </div>

      {/* Abstract removed per user request */}

      <div className="flex items-center justify-between gap-2 pt-0.5 mt-2">
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <span className="flex items-center gap-1 font-medium">
            <Quotes className="size-3.5" />
            {work.cited_by_count?.toLocaleString() ?? 0} Citations
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {!isOA && <Lock className="size-3 text-muted-foreground/50" />}

          {externalUrl && (
            <a
              href={externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-md p-1 text-muted-foreground hover:text-foreground transition-colors"
              title="Open paper"
              data-analytics="open_external_paper"
            >
              <ArrowSquareOut className="size-3.5" />
            </a>
          )}

          {/* Add / added toggle */}
          <button
            type="button"
            onClick={handleToggle}
            data-analytics="toggle_paper_list"
            className={cn(
              "flex items-center gap-1 rounded-md px-2 py-1 text-sm font-medium transition-colors",
              added
                ? "bg-primary text-primary-foreground"
                : "border border-border text-muted-foreground hover:text-foreground hover:bg-muted",
            )}
          >
            {added ? (
              <Check weight="bold" className="size-3.5" />
            ) : (
              <Plus className="size-3.5" />
            )}
            {added ? "Added" : "Add"}
          </button>
        </div>
      </div>
    </article>
  );
}
