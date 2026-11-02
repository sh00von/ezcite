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
          className="relative flex flex-col gap-3 rounded-2xl border border-border bg-card p-5 shadow-soft"
        >
          <div className="flex items-center justify-between">
            <span className="flex size-11 items-center justify-center rounded-xl bg-accent text-accent-foreground">
              <Icon className="size-5" weight="duotone" />
            </span>
            <span className="font-heading text-[13px] font-bold tabular-nums text-muted-foreground">
              {step}
            </span>
          </div>
          <h3 className="mt-1 text-[16px] font-bold text-foreground">{title}</h3>
          <p className="text-[13.5px] text-muted-foreground leading-relaxed">{desc}</p>
        </li>
      ))}
    </ol>
  );
}
