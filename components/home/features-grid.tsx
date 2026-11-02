"use client";

import {
  Graph,
  Sparkle,
  BookmarkSimple,
  Upload,
  UsersThree,
} from "@phosphor-icons/react";

const FEATURES = [
  {
    icon: BookmarkSimple,
    title: "Personal Reference Library",
    desc: "Save papers with one click and build a searchable personal library. Add notes, tags, and organize into named collections. Stored automatically in your browser — no account needed to start.",
  },
  {
    icon: Graph,
    title: "Citation Network Graph",
    desc: "Visualize how your saved papers reference each other in an interactive network graph. Node size reflects influence (PageRank). Instantly identify the backbone papers of your research area.",
  },
  {
    icon: Sparkle,
    title: "AI Search & Paper Summaries",
    desc: "Search by meaning, not just keywords — find papers even when you don't know the exact terms. Open any paper for a structured AI summary: contribution, method, result, and limitations.",
  },
  {
    icon: Upload,
    title: "Export in Any Format",
    desc: "Export your full library or selected papers in APA, MLA, Chicago, BibTeX, or RIS. Copy to clipboard or download a file. Import directly into Zotero, Mendeley, LaTeX, or Word.",
  },
  {
    icon: UsersThree,
    title: "250M+ Open Papers",
    desc: "Powered by OpenAlex — the world's largest open scholarly database. Search freely without paywalls or sign-up. Filter by open access status, date range, and publication type.",
  },
];

export function FeaturesGrid() {
  return (
    <div className="mt-12 sm:mt-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-5">
      {FEATURES.map(({ icon: Icon, title, desc }) => (
        <div
          key={title}
          className="lift flex flex-col gap-2.5 rounded-2xl border border-border bg-card p-6 shadow-soft hover:border-primary/30"
        >
          <span className="mb-1 flex size-10 items-center justify-center rounded-xl bg-accent text-accent-foreground">
            <Icon className="size-5" weight="duotone" />
          </span>
          <h3 className="text-[15px] font-bold text-foreground">{title}</h3>
          <p className="text-[13.5px] text-muted-foreground leading-relaxed">{desc}</p>
        </div>
      ))}
    </div>
  );
}
