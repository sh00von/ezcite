"use client";

import {
  Graph,
  Sparkle,
  BookmarkSimple,
  Upload,
  UsersThree,
  ArrowRight,
} from "@phosphor-icons/react";
import Link from "next/link";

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
          className="lift flex gap-4 rounded-xl border border-border bg-card p-4 sm:flex-col sm:gap-3.5 sm:p-6"
        >
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
            <Icon className="size-5" weight="fill" />
          </span>
          <div className="min-w-0">
            <h3 className="text-[15px] font-bold text-foreground">{title}</h3>
            <p className="mt-1 sm:mt-2 text-[13.5px] text-muted-foreground leading-relaxed">{desc}</p>
          </div>
        </div>
      ))}
      {/* Completes the 3×2 grid and gives readers the obvious next step. */}
      <Link
        href="/search"
        className="group flex flex-col justify-between gap-6 rounded-xl bg-primary p-6 text-primary-foreground transition-colors hover:bg-primary/90"
      >
        <div>
          <h3 className="text-[15px] font-bold">Try it now — free</h3>
          <p className="mt-2 text-[13.5px] leading-relaxed opacity-85">
            No account needed to search, save papers, and export references.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 text-[14px] font-semibold">
          Start searching
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" weight="bold" />
        </span>
      </Link>
    </div>
  );
}
