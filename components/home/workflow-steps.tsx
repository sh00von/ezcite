"use client";

import { MagnifyingGlass, BookmarkSimple, Tag, FileDoc } from "@phosphor-icons/react";

const STEPS = [
  {
    step: "01",
    icon: MagnifyingGlass,
    title: "Discover",
    desc: "Search 250M+ papers by topic, title, author, or DOI. Use AI semantic search to find papers by meaning — not just keyword matches. Filter by open access, date, and publication type.",
  },
  {
    step: "02",
    icon: BookmarkSimple,
    title: "Collect",
    desc: "Save papers to your personal library with one click. Import existing references via BibTeX from Zotero, Mendeley, or any reference manager. No account needed to start.",
  },
  {
    step: "03",
    icon: Tag,
    title: "Organize",
    desc: "Add notes, tags, and organize papers into named collections. Sign in to sync your library across devices and share collections with collaborators via a link.",
  },
  {
    step: "04",
    icon: FileDoc,
    title: "Cite",
    desc: "Export to APA, MLA, Chicago, BibTeX, or RIS. Copy formatted citations straight into your document or reference manager.",
  },
];

export function WorkflowSteps() {
  return (
    <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-5">
      {STEPS.map(({ step, icon: Icon, title, desc }) => (
        <li
          key={step}
          className="flex gap-4 rounded-xl border border-border bg-card p-4 sm:flex-col sm:gap-3 sm:p-5"
        >
          {/* Phones: compact row (icon | text). sm+: stacked card. */}
          <div className="flex shrink-0 items-start justify-between sm:items-center">
            <span className="flex size-10 sm:size-11 items-center justify-center rounded-xl bg-accent text-accent-foreground">
              <Icon className="size-5" weight="fill" />
            </span>
            <span className="hidden sm:inline font-heading text-[13px] font-bold tabular-nums text-muted-foreground">
              {step}
            </span>
          </div>
          <div className="min-w-0">
            <h3 className="text-[15px] sm:mt-1 sm:text-[16px] font-bold text-foreground">
              <span className="mr-1.5 font-heading text-[12px] tabular-nums text-muted-foreground sm:hidden">
                {step}
              </span>
              {title}
            </h3>
            <p className="mt-1 sm:mt-2 text-[13.5px] text-muted-foreground leading-relaxed">{desc}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
