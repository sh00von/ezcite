"use client";

import { CaretDown, CaretUp } from "@phosphor-icons/react";
import { useState } from "react";

const FAQS = [
  {
    q: "What exactly is a citation network and why does it matter?",
    a: "A citation network is a visual map of how papers reference each other. When researchers cite a paper, they're vouching for its importance. EzyCite traces those connections — so instead of guessing which papers matter, you see it clearly: the bigger the node, the more influential the paper in your personal research space.",
  },
  {
    q: "How is EzyCite different from Google Scholar?",
    a: "Google Scholar ranks by keywords and overall citation count globally. EzyCite builds a network from your saved papers specifically, then uses PageRank to surface papers that are most influential within that network — not the most cited in the world, but the most relevant to your exact research direction.",
  },
  {
    q: "Do I need to know which paper to start with?",
    a: "No. You can start with a keyword or topic in natural language — EzyCite's semantic search finds papers by meaning, not just matching words. Save a few you find interesting, then let the citation graph show you what else is connected.",
  },
  {
    q: "What export formats are supported?",
    a: "You can export references in APA, MLA, Chicago, BibTeX, and RIS formats — copy to clipboard or download as a file. Perfect for pasting into Word, LaTeX, Zotero, or Mendeley.",
  },
  {
    q: "What does the Quick Breakdown feature do?",
    a: "When you open any paper in EzyCite, you'll see a floating 'Quick Breakdown' button. Click it to get a structured breakdown of the paper: what's new (Contribution), how they did it (Method), what they found (Result), and what's missing (Limitation). It's generated once and cached — so the same paper is instant for everyone after the first time. Requires a free account, limited to 10 summaries per day.",
  },
  {
    q: "Is EzyCite free to use?",
    a: "Yes, completely free. EzyCite is powered by OpenAlex, the world's largest open scholarly database with 250M+ works. No paywalls, no sign-up required to search.",
  },
  {
    q: "Where is my saved paper list stored?",
    a: "Your list is saved in your browser automatically — no account needed to get started. Sign in with Google to sync your library to the cloud, access it from any device, and share collections with others via a link.",
  },
];

function FAQ({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-border">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between py-5 text-left text-[15px] font-medium text-foreground hover:text-primary transition-colors"
      >
        {q}
        {open ? (
          <CaretUp className="size-4 shrink-0 text-muted-foreground" />
        ) : (
          <CaretDown className="size-4 shrink-0 text-muted-foreground" />
        )}
      </button>
      {open && (
        <p className="pb-5 text-sm text-muted-foreground leading-relaxed -mt-1">{a}</p>
      )}
    </div>
  );
}

export function FaqList() {
  return (
    <div className="mx-auto max-w-3xl border-t border-border">
      {FAQS.map((faq) => (
        <FAQ key={faq.q} q={faq.q} a={faq.a} />
      ))}
    </div>
  );
}
