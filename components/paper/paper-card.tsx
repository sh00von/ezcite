"use client";

import {
  ArrowSquareOut,
  Check,
  Lock,
  LockOpen,
  Plus,
  Quotes,
} from "@phosphor-icons/react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useList } from "@/components/list/list-context";
import { useToast } from "@/components/ui/toast";
import { signIn, useSession } from "@/lib/auth-client";
import { openAlexIdToShort } from "@/lib/openalex";
import type { Work } from "@/lib/types";
import { cn } from "@/lib/utils";

interface PaperCardProps {
  work: Work;
  className?: string;
  highlight?: string;
}

function yearDotColor(year: number): string {
  if (!year) return "#94a3b8";
  if (year >= 2020) return "#f43f5e";
  if (year >= 2015) return "#f97316";
  if (year >= 2010) return "#eab308";
  if (year >= 2000) return "#22c55e";
  if (year >= 1990) return "#06b6d4";
  return "#8b5cf6";
}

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
  const pathname = usePathname();
  const { data: session } = useSession();
  const shortId = openAlexIdToShort(work.id);
  const added = ids.has(shortId);

  const authors =
    work.authorships?.slice(0, 3).map((a) => a.author.display_name) ?? [];
  const moreAuthors = (work.authorships?.length ?? 0) - 3;
  const isOA = work.open_access?.is_oa;
  const journal = work.primary_location?.source?.display_name;
  const year = work.publication_year ?? 0;
  const dotColor = yearDotColor(year);
  const externalUrl =
    work.open_access?.oa_url ||
    work.primary_location?.landing_page_url ||
    (work.doi ? `https://doi.org/${work.doi}` : undefined);

  function handleToggle() {
    const now = toggle(work);
    if (now && !session) {
      const nudgeShown = localStorage.getItem("ezycite:saveNudgeShown");
      if (!nudgeShown) {
        localStorage.setItem("ezycite:saveNudgeShown", "1");
        toast("Saved! Sign in to sync across devices & never lose it.", "info", {
          action: { label: "Sign in", onClick: () => signIn.social({ provider: "google", callbackURL: pathname }) },
          duration: 8000,
        });
        return;
      }
    }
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
        "group flex items-start gap-3 py-4 border-b border-border/60 last:border-0 transition-all",
        added && "bg-primary/5 -mx-4 px-4 rounded-xl border-transparent",
        className,
      )}
    >
      {/* Year dot */}
      <span
        className="mt-[7px] size-2 rounded-full shrink-0"
        style={{ background: dotColor }}
        title={year ? String(year) : "Unknown year"}
      />

      {/* Main content */}
      <div className="flex-1 min-w-0">
        {/* Title row */}
        <div className="flex items-start gap-3 justify-between">
          <Link
            href={drawerUrl}
            scroll={false}
            className="text-sm font-semibold leading-snug text-primary hover:underline transition-colors line-clamp-2"
            data-analytics="paper_title_link"
          >
            {highlightTerms(work.display_name || work.title || "", highlight)}
          </Link>
          {isOA && (
            <span className="shrink-0 flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
              <LockOpen weight="fill" className="size-2.5" />
              OA
            </span>
          )}
        </div>

        {/* Meta line */}
        <p className="mt-1 text-[12px] text-muted-foreground line-clamp-1">
          {authors.join(", ")}
          {moreAuthors > 0 && (
            <span className="text-muted-foreground/60"> +{moreAuthors}</span>
          )}
          {year ? ` · ${year}` : ""}
          {journal ? ` · ${journal}` : ""}
        </p>

        {/* Bottom row */}
        <div className="flex items-center justify-between gap-2 mt-2.5">
          <span className="flex items-center gap-1 text-[12px] text-muted-foreground/70">
            <Quotes className="size-3" />
            {(work.cited_by_count ?? 0).toLocaleString()} citations
            {!isOA && (
              <Lock className="size-2.5 ml-1.5 text-muted-foreground/40" />
            )}
          </span>

          <div className="flex shrink-0 items-center gap-1.5">
            {externalUrl && (
              <a
                href={externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                title="Open paper"
                data-analytics="open_external_paper"
              >
                <ArrowSquareOut className="size-3.5" />
              </a>
            )}

            <button
              type="button"
              onClick={handleToggle}
              data-analytics="toggle_paper_list"
              className={cn(
                "flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] font-medium transition-colors",
                added
                  ? "bg-primary text-primary-foreground hover:bg-primary/90"
                  : "border border-border text-muted-foreground hover:border-primary/40 hover:bg-primary/5 hover:text-primary",
              )}
            >
              {added ? (
                <Check weight="bold" className="size-3" />
              ) : (
                <Plus className="size-3" />
              )}
              {added ? "Added" : "Add"}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
