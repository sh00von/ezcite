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
    desc: "Export to APA, MLA, Chicago, BibTeX, or RIS. Use the Google Docs add-on to insert citations and keep your bibliography in sync automatically.",
  },
];

export function WorkflowSteps() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-8">
      {STEPS.map(({ step, icon: Icon, title, desc }) => (
        <div key={step} className="flex flex-col gap-3">
          <span className="text-[11px] font-bold text-primary tracking-[0.15em] uppercase">
            {step}
          </span>
          <Icon className="size-6 text-foreground/70 mt-1" />
          <h3 className="text-[15px] font-bold text-foreground">{title}</h3>
          <p className="text-[13px] text-muted-foreground leading-relaxed">{desc}</p>
        </div>
      ))}
    </div>
  );
}
