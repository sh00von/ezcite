"use client";

import {
  Graph,
  Sparkle,
  BookmarkSimple,
  Upload,
  FileDoc,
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
    icon: FileDoc,
    title: "Google Docs Integration",
    desc: "The EzyCite add-on brings your library into Google Docs. Place your cursor, select a paper, and your in-text citation and bibliography update automatically. Supports APA, MLA, Chicago, IEEE, and BibTeX.",
    href: "/google-docs-addon",
    cta: "Set it up",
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
    <div className="mt-12 sm:mt-16 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-10 lg:gap-x-16">
      {FEATURES.map(({ icon: Icon, title, desc, href, cta }) => {
        const content = (
          <>
            <Icon className="size-6 text-primary/70 mb-1" />
            <h3 className="text-[14px] font-bold text-foreground">{title}</h3>
            <p className="text-[13px] text-muted-foreground leading-relaxed">{desc}</p>
            {href && cta && (
              <span className="mt-1 inline-flex items-center gap-1 text-[13px] font-medium text-primary">
                {cta}
                <ArrowRight className="size-3.5" />
              </span>
            )}
          </>
        );
        return href ? (
          <Link key={title} href={href} className="flex flex-col gap-2 group">
            {content}
          </Link>
        ) : (
          <div key={title} className="flex flex-col gap-2">
            {content}
          </div>
        );
      })}
    </div>
  );
}
