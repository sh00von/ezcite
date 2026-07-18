"use client";

import { Cloud, LockOpen, Sparkle, Graph } from "@phosphor-icons/react";

const REASONS = [
  {
    icon: Cloud,
    title: "No installation needed",
    desc: "EzyCite works entirely in your browser — any device, any OS. No desktop app to download, no browser extension required. Open the URL and start researching immediately.",
    note: "Unlike Zotero (desktop app) or Mendeley (requires download)",
  },
  {
    icon: LockOpen,
    title: "Completely free",
    desc: "Every feature — search, personal library, citation networks, AI summaries, exports, and the Google Docs add-on — is free. No storage caps, no premium tier, no paywalls.",
    note: "Mendeley has storage limits; Zotero offers 300MB free storage",
  },
  {
    icon: Sparkle,
    title: "Built-in AI",
    desc: "Search by meaning with semantic AI, not just keywords. Get instant structured paper summaries — contribution, method, result, and limitations — for any paper you find.",
    note: "AI-native, not a third-party add-on or paid upgrade",
  },
  {
    icon: Graph,
    title: "Citation network visualization",
    desc: "See how your saved papers reference each other in an interactive graph. Node size reflects influence (PageRank). Discover the backbone papers of your research area at a glance.",
    note: "Unique to EzyCite — not available in Zotero or Mendeley",
  },
];

export function WhyEzyCite() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-16 gap-y-10">
      {REASONS.map(({ icon: Icon, title, desc, note }) => (
        <div key={title} className="flex flex-col gap-2">
          <Icon className="size-6 text-primary/80 mb-1" />
          <h3 className="text-[16px] font-bold text-foreground">{title}</h3>
          <p className="text-[13px] text-muted-foreground leading-relaxed">{desc}</p>
          <p className="text-[11px] text-muted-foreground/50 font-medium mt-1">{note}</p>
        </div>
      ))}
    </div>
  );
}
