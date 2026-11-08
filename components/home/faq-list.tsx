"use client";

import { CaretDown } from "@phosphor-icons/react";
import { useId, useState } from "react";

const FAQS = [
  {
    q: "What is EzyCite?",
    a: "EzyCite is a free AI-powered literature review assistant that runs entirely in your browser — no software to install. Search 250M+ scholarly papers, get instant AI breakdowns of any paper's contribution and method, save papers to a personal library, organize them with tags and collections, map citation networks, and export references in APA, MLA, Chicago, BibTeX, or RIS format.",
  },
  {
    q: "How is EzyCite different from Zotero or Mendeley?",
    a: "Three key differences: (1) No installation — EzyCite works in any browser on any device, no desktop app or browser extension needed. (2) Built-in AI — semantic search and AI paper summaries are included, not add-ons. (3) Citation network visualization — see how your saved papers reference each other in an interactive graph, revealing the most influential papers in your research area. Like Zotero and Mendeley, EzyCite supports BibTeX import/export and has a Google Docs integration.",
  },
  {
    q: "Can I import my existing Zotero or Mendeley library?",
    a: "Yes. Export your library as a BibTeX (.bib) file from Zotero (File → Export Library → BibTeX) or Mendeley (File → Export → BibTeX), then click 'Import BibTeX' on the EzyCite homepage or library page. Your references are imported instantly with no account required.",
  },
  {
    q: "What citation formats does EzyCite support?",
    a: "EzyCite exports references in APA, MLA, Chicago, BibTeX, and RIS formats.",
  },
  {
    q: "Is my library saved if I close the browser?",
    a: "Yes — your library is stored locally in your browser and persists between sessions automatically. No account needed. Sign in with Google to sync your library to the cloud, access it from multiple devices, and share collections with colleagues via a link.",
  },
  {
    q: "What is the citation network visualization?",
    a: "When you save papers to your library, EzyCite builds an interactive graph showing how your papers reference each other. Papers cited widely within your library appear as larger nodes — these are the backbone papers of your research area. Click any node to open that paper. It's the fastest way to understand the structure of a field you're new to.",
  },
  {
    q: "What does the AI Quick Breakdown do?",
    a: "When you open any paper in EzyCite, there's a 'Quick Breakdown' button. Click it for a structured summary: what's new (Contribution), how they did it (Method), what they found (Result), and what's missing (Limitation). Generated once and cached — so the same paper is instant for everyone after the first time. Requires a free account, limited to 10 per day.",
  },
  {
    q: "Is EzyCite free?",
    a: "Yes, completely free — no premium tier, no storage limits, no paywalls. EzyCite is powered by OpenAlex, the world's largest open scholarly database. All features including search, personal library, citation networks, AI summaries, and exports are free. AI summaries require a free Google sign-in and are limited to 10 per day per user.",
  },
];

function FAQ({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className="border-b border-border last:border-b-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={id}
        className="group flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-[15px] font-semibold text-foreground hover:text-primary transition-colors"
      >
        {q}
        <CaretDown
          className={`size-4 shrink-0 text-muted-foreground transition-transform duration-200 ${open ? "rotate-180 text-primary" : ""}`}
        />
      </button>
      {open && (
        <p id={id} className="px-5 pb-5 -mt-1 text-[14px] text-muted-foreground leading-relaxed">
          {a}
        </p>
      )}
    </div>
  );
}

export function FaqList() {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      {FAQS.map((faq) => (
        <FAQ key={faq.q} q={faq.q} a={faq.a} />
      ))}
    </div>
  );
}
