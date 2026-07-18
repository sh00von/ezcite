"use client";

import { ArrowRight, Check, FileDoc } from "@phosphor-icons/react";
import Link from "next/link";

const FEATURES = [
  "Works with your existing EzyCite library",
  "Inserts in-text citations and auto-formats references",
  "Bibliography syncs as you write",
  "Supports APA, MLA, Chicago, IEEE, and BibTeX",
  "Free from the Google Workspace Marketplace",
];

function DocsMockup() {
  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden shadow-sm">
      {/* Window chrome */}
      <div className="flex items-center gap-1.5 px-4 py-3 border-b border-border bg-muted/30">
        <div className="size-2.5 rounded-full bg-red-400/70" />
        <div className="size-2.5 rounded-full bg-yellow-400/70" />
        <div className="size-2.5 rounded-full bg-green-400/70" />
        <span className="ml-3 text-[11px] text-muted-foreground truncate">
          Literature Review Draft — Google Docs
        </span>
      </div>
      {/* Content area */}
      <div className="flex min-h-[240px]">
        {/* Document */}
        <div className="flex-1 p-5 space-y-2.5 border-r border-border">
          <div className="h-2 bg-muted rounded w-3/4" />
          <div className="h-2 bg-muted rounded w-full" />
          <div className="h-2 bg-muted rounded w-5/6" />
          <div className="flex items-center gap-1.5">
            <div className="h-2 bg-muted rounded w-2/3" />
            <span className="text-[10px] font-medium text-primary bg-primary/10 px-1.5 py-0.5 rounded shrink-0">
              [1]
            </span>
          </div>
          <div className="h-2 bg-muted rounded w-full" />
          <div className="h-2 bg-muted rounded w-4/5" />
          <div className="flex items-center gap-1.5">
            <div className="h-2 bg-muted rounded w-1/2" />
            <span className="text-[10px] font-medium text-primary bg-primary/10 px-1.5 py-0.5 rounded shrink-0">
              [2]
            </span>
          </div>
          <div className="h-2 bg-muted rounded w-full" />
          <div className="h-2 bg-muted rounded w-3/5" />
          <div className="mt-5 pt-4 border-t border-border">
            <p className="text-[10px] font-semibold text-foreground mb-2">References</p>
            <div className="space-y-1.5">
              <div className="h-2 bg-primary/15 rounded w-full" />
              <div className="h-2 bg-muted rounded w-4/5" />
              <div className="h-2 bg-primary/15 rounded w-full" />
              <div className="h-2 bg-muted rounded w-3/5" />
            </div>
          </div>
        </div>
        {/* EzyCite sidebar */}
        <div className="w-36 p-3 flex flex-col gap-2.5 bg-muted/10">
          <div className="flex items-center gap-1.5 mb-1">
            <div className="size-3 rounded bg-primary" />
            <span className="text-[10px] font-bold text-foreground">EzyCite</span>
          </div>
          <div className="h-5 rounded border border-border bg-card flex items-center px-1.5">
            <div className="h-1.5 bg-muted-foreground/20 rounded w-full" />
          </div>
          {[
            { title: "CRISPR gene editing in mammalian cells", cited: true },
            { title: "Off-target effects: a review", cited: false },
            { title: "Base editing advances 2023", cited: true },
          ].map(({ title, cited }) => (
            <div
              key={title}
              className={`rounded-lg border p-1.5 ${
                cited ? "border-primary/30 bg-primary/5" : "border-border bg-card"
              }`}
            >
              <p className="text-[9px] text-foreground leading-tight line-clamp-2">{title}</p>
              <div
                className={`mt-1.5 text-[8px] font-semibold px-1.5 py-0.5 rounded inline-flex items-center gap-0.5 ${
                  cited ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground"
                }`}
              >
                {cited ? "✓ Cited" : "Cite"}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function DocsSpotlight() {
  return (
    <div className="bg-primary/[0.03]">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-16 sm:py-24">
        <div className="flex flex-col lg:flex-row items-center gap-10 lg:gap-16">
          {/* Left: content */}
          <div className="flex-1 text-center lg:text-left">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-[11px] font-semibold text-primary mb-5">
              <FileDoc className="size-3.5" weight="fill" />
              Google Docs Add-on
            </div>
            <h2 className="text-2xl sm:text-[1.75rem] font-extrabold tracking-tight text-foreground">
              Cite directly in Google Docs
            </h2>
            <p className="mt-4 text-[15px] text-muted-foreground leading-relaxed max-w-lg">
              Like Mendeley's Word plugin or Zotero Connector — but built for Google Docs. The
              EzyCite add-on connects your library to your document. Click to insert a citation,
              and your bibliography formats itself automatically.
            </p>
            <ul className="mt-6 flex flex-col gap-2.5">
              {FEATURES.map((f) => (
                <li key={f} className="flex items-start gap-2.5 text-[13px] text-muted-foreground">
                  <Check className="size-4 text-emerald-500 shrink-0 mt-0.5" weight="bold" />
                  {f}
                </li>
              ))}
            </ul>
            <Link
              href="/google-docs-addon"
              className="mt-8 inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-3 text-[14px] font-semibold text-white hover:bg-primary/90 transition-colors"
            >
              Set up the add-on
              <ArrowRight className="size-4" />
            </Link>
          </div>
          {/* Right: mockup */}
          <div className="flex-1 w-full max-w-sm lg:max-w-none">
            <DocsMockup />
          </div>
        </div>
      </div>
    </div>
  );
}
