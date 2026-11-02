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
    desc: "Every feature — search, personal library, citation networks, AI summaries, and exports — is free. No storage caps, no premium tier, no paywalls.",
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
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:gap-5">
      {REASONS.map(({ icon: Icon, title, desc, note }) => (
        <div
          key={title}
          className="flex gap-4 rounded-2xl border border-border bg-card p-6 shadow-soft"
        >
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
            <Icon className="size-5" weight="duotone" />
          </span>
          <div className="flex min-w-0 flex-col gap-2">
            <h3 className="text-[16px] font-bold text-foreground">{title}</h3>
            <p className="text-[13.5px] text-muted-foreground leading-relaxed">{desc}</p>
            <p className="mt-1 self-start rounded-full bg-muted px-2.5 py-1 text-[11.5px] font-medium text-muted-foreground">
              {note}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
