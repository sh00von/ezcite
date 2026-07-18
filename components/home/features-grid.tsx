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
    icon: Graph,
    title: "Citation Network Graph",
    desc: "Your saved papers are drawn as an interactive graph. Lines = citation links. Node size = influence score (PageRank). Instantly see which paper is the backbone of your research area.",
  },
  {
    icon: Sparkle,
    title: "AI Search & Summaries",
    desc: "Search by meaning, not just keywords. Open any paper and get an instant AI breakdown — contribution, method, result, and limitations — so you decide in seconds if it's worth reading.",
  },
  {
    icon: FileDoc,
    title: "Cite in Google Docs",
    desc: "The EzyCite add-on brings your library into Google Docs. Place your cursor, click Cite, and the bibliography keeps itself in sync — APA, MLA, Chicago, IEEE, or BibTeX.",
    href: "/google-docs-addon",
    cta: "Set it up",
  },
  {
    icon: BookmarkSimple,
    title: "Save & Organize",
    desc: "Bookmark papers with one click. Add notes, tags, and organize into collections. Sign in to sync your library across devices and share collections with a link.",
  },
  {
    icon: Upload,
    title: "Export References",
    desc: "Export your saved papers in APA, MLA, Chicago, BibTeX, or RIS format. Copy to clipboard or download as a file — ready to paste into Word, LaTeX, Zotero, or Mendeley.",
  },
  {
    icon: UsersThree,
    title: "250M+ Open Papers",
    desc: "Powered by OpenAlex — the world's largest open scholarly database. No paywalls, no sign-up required to search. Filter by open access, date range, and paper type.",
  },
];

export function FeaturesGrid() {
  return (
    <div className="stagger mt-12 sm:mt-16 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
      {FEATURES.map(({ icon: Icon, title, desc, href, cta }) => {
        const card = (
          <>
            <Icon className="size-8 text-primary/70" />
            <h3 className="text-[14px] font-bold text-foreground">{title}</h3>
            <p className="text-[13px] text-muted-foreground leading-relaxed">{desc}</p>
            {href && cta && (
              <span className="mt-auto inline-flex items-center gap-1 text-[13px] font-medium text-primary">
                {cta}
                <ArrowRight className="size-3.5" />
              </span>
            )}
          </>
        );
        return href ? (
          <Link
            key={title}
            href={href}
            className="lift flex flex-col gap-3 rounded-xl border border-border bg-card/40 p-5 hover:border-primary/40 transition-colors"
          >
            {card}
          </Link>
        ) : (
          <div key={title} className="lift flex flex-col gap-3 rounded-xl border border-border bg-card/40 p-5">
            {card}
          </div>
        );
      })}
    </div>
  );
}
