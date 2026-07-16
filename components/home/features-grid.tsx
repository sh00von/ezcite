"use client";

import {
  Graph,
  Sparkle,
  BookmarkSimple,
  Upload,
  Cloud,
  UsersThree,
} from "@phosphor-icons/react";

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
    icon: Cloud,
    title: "Cloud Sync & Sharing",
    desc: "Sign in with Google to back up your library to the cloud. Access your collections from any device. Share a collection with anyone via a private link — they can view and clone it.",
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
      {FEATURES.map(({ icon: Icon, title, desc }) => (
        <div key={title} className="lift flex flex-col gap-3 rounded-xl border border-border bg-card/40 p-5">
          <Icon className="size-8 text-primary/70" />
          <h3 className="text-[14px] font-bold text-foreground">{title}</h3>
          <p className="text-[13px] text-muted-foreground leading-relaxed">{desc}</p>
        </div>
      ))}
    </div>
  );
}
