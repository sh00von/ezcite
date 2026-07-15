"use client";

import { Check, Copy, Quotes } from "@phosphor-icons/react";
import { useMemo, useState } from "react";
import { formatCitation, generateBibTeX } from "@/lib/citation";
import type { Work } from "@/lib/types";
import { cn } from "@/lib/utils";

const STYLES = [
  { key: "apa", label: "APA 7" },
  { key: "mla", label: "MLA" },
  { key: "chicago", label: "Chicago" },
  { key: "harvard", label: "Harvard" },
  { key: "ieee", label: "IEEE" },
  { key: "bibtex", label: "BibTeX" },
] as const;

type Style = (typeof STYLES)[number]["key"];

function formatHarvard(work: Work): string {
  const authors = work.authorships?.map((a) => a.author.display_name) ?? [];
  const year = work.publication_year;
  const title = work.display_name || work.title;
  const journal = work.primary_location?.source?.display_name ?? "";
  const doi = work.doi ?? "";
  const authorStr =
    authors.length === 0
      ? "Unknown"
      : authors.length === 1
        ? authors[0]
        : authors.length <= 3
          ? `${authors.slice(0, -1).join(", ")} and ${authors[authors.length - 1]}`
          : `${authors[0]} et al.`;
  return `${authorStr} (${year}) '${title}'${journal ? `, *${journal}*` : ""}${doi ? `, doi:${doi}` : ""}.`;
}

function formatIeee(work: Work, index: number): string {
  const authors = work.authorships?.map((a) => {
    const parts = a.author.display_name.split(" ");
    const last = parts.pop() ?? "";
    const initials = parts.map((p) => `${p[0]}.`).join(" ");
    return initials ? `${initials} ${last}` : last;
  }) ?? [];
  const authorStr =
    authors.length === 0 ? "Unknown" : authors.length <= 3 ? authors.join(", ") : `${authors[0]} et al.`;
  const title = work.display_name || work.title;
  const journal = work.primary_location?.source?.display_name ?? "";
  const year = work.publication_year;
  const doi = work.doi ?? "";
  return `[${index}] ${authorStr}, "${title},"${journal ? ` *${journal}*,` : ""} ${year}${doi ? `, doi: ${doi}` : ""}.`;
}

function formatWork(work: Work, style: Style, index: number): string {
  if (style === "bibtex") return generateBibTeX(work);
  if (style === "harvard") return formatHarvard(work);
  if (style === "ieee") return formatIeee(work, index);
  return formatCitation(work, style);
}

function inTextCitation(work: Work, style: Style, index: number): string {
  const authors = work.authorships?.map((a) => a.author.display_name) ?? [];
  const year = work.publication_year ?? "n.d.";
  const first = authors[0]?.split(" ").pop() ?? "Unknown";
  const et = authors.length > 1 ? " et al." : "";
  if (style === "ieee") return `[${index}]`;
  if (style === "bibtex") return `\\cite{${(first + year).toLowerCase()}}`;
  if (style === "mla") return `(${first}${et})`;
  return `(${first}${et}, ${year})`;
}

export function ReferencesPanel({ works }: { works: Work[] }) {
  const [style, setStyle] = useState<Style>("apa");
  const [copiedAll, setCopiedAll] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const sorted = useMemo(() => {
    if (style === "ieee") return works;
    return [...works].sort((a, b) => {
      const aName = a.authorships?.[0]?.author.display_name ?? "";
      const bName = b.authorships?.[0]?.author.display_name ?? "";
      return aName.localeCompare(bName);
    });
  }, [works, style]);

  const formatted = useMemo(
    () => sorted.map((w, i) => ({ work: w, text: formatWork(w, style, i + 1) })),
    [sorted, style],
  );

  async function copyAll() {
    const text = formatted.map((f) => f.text).join("\n\n");
    await navigator.clipboard.writeText(text);
    setCopiedAll(true);
    setTimeout(() => setCopiedAll(false), 1800);
  }

  async function copyOne(work: Work, index: number) {
    const text = inTextCitation(work, style, index);
    await navigator.clipboard.writeText(text);
    const id = work.id;
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  }

  if (works.length === 0) return null;

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col gap-3 mb-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Quotes className="size-4 text-primary shrink-0" />
          <div>
            <p className="text-sm font-semibold text-foreground">References</p>
            <p className="text-[11px] text-muted-foreground">
              {works.length} paper{works.length !== 1 ? "s" : ""} · click a row to copy in-text citation
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {/* Style picker */}
          <div className="flex rounded-lg border border-border bg-muted/40 p-0.5 gap-0.5">
            {STYLES.map((s) => (
              <button
                key={s.key}
                type="button"
                onClick={() => setStyle(s.key)}
                className={cn(
                  "rounded px-2 py-1 text-[10px] font-bold transition-all",
                  style === s.key
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {s.label}
              </button>
            ))}
          </div>
          {/* Copy all */}
          <button
            type="button"
            onClick={copyAll}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-all",
              copiedAll
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                : "border-border bg-background text-foreground hover:bg-muted",
            )}
          >
            {copiedAll ? <Check className="size-3" weight="bold" /> : <Copy className="size-3" />}
            {copiedAll ? "Copied!" : "Copy all"}
          </button>
        </div>
      </div>

      {/* Reference list */}
      <div className="rounded-lg border border-border divide-y divide-border/60 overflow-hidden">
        {formatted.map(({ work, text }, i) => {
          const isCopied = copiedId === work.id;
          return (
            <button
              key={work.id}
              type="button"
              onClick={() => copyOne(work, i + 1)}
              title="Click to copy in-text citation"
              className={cn(
                "group w-full px-4 py-3 text-left text-[12px] leading-relaxed transition-colors",
                isCopied
                  ? "bg-primary/5 text-primary"
                  : "text-foreground hover:bg-muted/40",
              )}
            >
              <span className="whitespace-pre-wrap">{text}</span>
              <span
                className={cn(
                  "ml-2 inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-medium transition-all",
                  isCopied
                    ? "bg-primary/10 text-primary"
                    : "opacity-0 group-hover:opacity-100 bg-muted text-muted-foreground",
                )}
              >
                {isCopied ? <Check className="size-2.5" weight="bold" /> : <Copy className="size-2.5" />}
                {isCopied ? "Copied" : inTextCitation(work, style, i + 1)}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );

}
