"use client";

import { Plus } from "@phosphor-icons/react";
import Link from "next/link";
import { openAlexIdToShort } from "@/lib/openalex";
import type { NetNode } from "@/lib/network";

function yearDotColor(year: number): string {
  if (!year) return "#94a3b8";
  const currentYear = new Date().getFullYear();
  const age = currentYear - year;
  if (age <= 2) return "#10b981";
  if (age <= 5) return "#3b82f6";
  if (age <= 10) return "#8b5cf6";
  if (age <= 20) return "#f59e0b";
  return "#94a3b8";
}

interface SimilarCardProps {
  node: NetNode;
  onAdd: () => void;
}

export function SimilarCard({ node, onAdd }: SimilarCardProps) {
  const w = node.work;
  const shortId = openAlexIdToShort(w.id);
  const authors = w.authorships?.slice(0, 2).map((a) => a.author.display_name) ?? [];
  const moreAuthors = (w.authorships?.length ?? 0) - 2;
  const journal = w.primary_location?.source?.display_name ?? "";
  const year = w.publication_year ?? 0;
  const dotColor = yearDotColor(year);
  const currentYear = new Date().getFullYear();

  const isFoundational =
    !node.isSeed && (node.importance ?? 0) >= 0.65 && (w.cited_by_count ?? 0) >= 50;
  const isRecent =
    !node.isSeed && year >= currentYear - 2 && (node.sharedRefsCount ?? 0) >= 2;

  return (
    <div className="group flex items-start justify-between gap-4 py-4 border-b border-border/60 last:border-0">
      <div className="flex items-start gap-3 min-w-0">
        <span
          className="mt-1.5 size-2 rounded-full shrink-0"
          style={{ background: dotColor }}
          title={year ? String(year) : "Unknown year"}
        />
        <div className="min-w-0">
          <Link
            href={`/list?v=${shortId}`}
            scroll={false}
            className="text-sm font-medium text-foreground hover:text-primary hover:underline line-clamp-2 leading-snug"
          >
            {w.display_name || w.title}
          </Link>
          <p className="mt-1 text-[12px] text-muted-foreground line-clamp-1">
            {authors.join(", ")}
            {moreAuthors > 0 && <span className="text-muted-foreground/60"> +{moreAuthors}</span>}
            {year ? ` · ${year}` : ""}
            {journal ? ` · ${journal}` : ""}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <span className="text-[12px] text-muted-foreground/75">
              {(w.cited_by_count ?? 0).toLocaleString()} citations
            </span>
            {(node.sharedRefsCount ?? 0) > 0 && (
              <>
                <span className="text-muted-foreground/30 text-[10px]">·</span>
                <span className="text-[12px] text-primary/80 font-medium bg-primary/5 px-1.5 py-0.5 rounded">
                  {node.sharedRefsCount} shared {node.sharedRefsCount === 1 ? "ref" : "refs"}
                </span>
              </>
            )}
            {isFoundational && (
              <span className="inline-flex items-center gap-0.5 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 border border-amber-200/50">
                🏛️ Foundational
              </span>
            )}
            {isRecent && (
              <span className="inline-flex items-center gap-0.5 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 border border-emerald-200/50">
                ⚡ Recent
              </span>
            )}
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={onAdd}
        className="shrink-0 flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 text-[12px] font-medium text-muted-foreground hover:border-primary/40 hover:bg-primary/5 hover:text-primary transition-colors"
      >
        <Plus className="size-3.5" />
        Add
      </button>
    </div>
  );
}
