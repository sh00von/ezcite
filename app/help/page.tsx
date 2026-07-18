import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Help",
  description:
    "Step-by-step guide to using EzyCite — from searching papers to building citation networks and exporting references.",
  openGraph: {
    title: "How to use EzyCite",
    description:
      "Step-by-step guide: search papers, save them, explore citation networks, and export references in any format.",
    images: [{ url: `${process.env.NEXT_PUBLIC_APP_URL}/banner.png`, width: 1200, height: 630, alt: "EzyCite — Academic Literature Search" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "How to use EzyCite",
    description:
      "Step-by-step guide: search papers, save them, explore citation networks, and export references in any format.",
    images: [`${process.env.NEXT_PUBLIC_APP_URL}/banner.png`],
  },
};

const STEPS = [
  {
    number: "01",
    title: "Search for a topic or paper",
    body: "Go to the home page and type a topic, paper title, author name, or paste a DOI directly into the search bar. Hit Enter.",
    tip: "Tip: Use semantic mode (toggle bottom-right of the search box) when you want to describe a concept rather than match exact keywords.",
  },
  {
    number: "02",
    title: "Browse results and open a paper",
    body: "Results appear ranked by relevance. Click any paper to open a drawer showing its abstract, authors, journal, citation count, and open access status.",
    tip: "Tip: Click the external link icon to open the full paper on its publisher page or a free PDF when available.",
  },
  {
    number: "03",
    title: "Save papers to your library",
    body: "Click the bookmark icon on any result or in the paper drawer to add it to your library. The counter in the top nav updates instantly.",
    tip: "Tip: Save at least 3–5 papers before building the graph — the more you add, the richer the citation network.",
  },
  {
    number: "04",
    title: "Explore the citation network graph",
    body: "Go to Library. EzyCite automatically builds a force-directed graph from your saved papers. Each node is a paper — lines between nodes are citation links. Node size = influence (PageRank score).",
    tip: "Tip: Scroll to zoom, drag to pan, click any node to open that paper. Use Fit to reset the view.",
  },
  {
    number: "05",
    title: "Discover similar papers",
    body: "Below the graph, EzyCite lists suggested papers discovered through bibliographic coupling — papers that share many of the same references as your saved ones. Add them to your library with one click.",
    tip: "Tip: Adding suggested papers and rebuilding the graph iteratively is the best way to find every important paper in a field.",
  },
  {
    number: "06",
    title: "Export your references",
    body: "When you're ready, click Export at the bottom of your library. Choose APA, MLA, Chicago, BibTeX, or RIS. Copy to clipboard or download as a file.",
    tip: "Tip: Use BibTeX or RIS for LaTeX / Zotero / Mendeley. Use APA or MLA for Word documents.",
  },
  {
    number: "07",
    title: "Cite while you write in Google Docs",
    body: "Install the EzyCite add-on for Google Docs, generate an API token in Settings, and paste it into the add-on sidebar. Your whole library appears next to your document — place your cursor, click Cite, and the in-text citation is inserted in your chosen style (APA, MLA, Chicago, IEEE, or BibTeX). Click Insert Bibliography once and it keeps itself up to date as you add or remove citations.",
    tip: "Tip: Changing the style dropdown and clicking Apply converts every existing citation and the bibliography to the new style in one go.",
  },
];

const FAQS = [
  {
    q: "Can I import papers I already have in Zotero or Mendeley?",
    a: 'Export your library from Zotero or Mendeley as a .bib file, then click "or import BibTeX" on the home page or the Import BibTeX button in Library. EzyCite will look up each paper by DOI and add it automatically.',
  },
  {
    q: "Why is a paper missing from the graph?",
    a: "The graph uses up to 10 of your saved papers to build the network. If a paper has very few citation links in OpenAlex (common for very new or niche papers), it may appear as an isolated node with no connections.",
  },
  {
    q: "My library disappeared — what happened?",
    a: "If you were browsing without an account, your library lives in that browser's local storage — clearing browser data or switching devices loses it. Sign in with Google to sync your library to your account so it follows you across devices and into the Google Docs add-on.",
  },
  {
    q: "How do I set up the Google Docs add-on?",
    a: "Install EzyCite from the Google Workspace Marketplace, then go to Settings on ezycite.vercel.app and generate an API token. In any Google Doc, open Extensions → EzyCite → Open sidebar and paste the token. Your saved papers appear immediately — the token is shown only once, so copy it right away.",
  },
  {
    q: "The Cite button doesn't insert anything in my document",
    a: "Click inside the document text first so your cursor has a position, then click Cite. If the sidebar shows an 'Invalid token' message instead, generate a fresh token in Settings and reconnect.",
  },
  {
    q: "Can I change citation style after I've already cited papers?",
    a: "Yes. Pick a new style from the dropdown in the add-on sidebar and click Apply — every in-text citation in the document converts to the new style, and the bibliography regenerates to match. IEEE numbering also re-flows automatically when you remove a citation.",
  },
  {
    q: "How do I search by DOI?",
    a: "Paste the DOI directly into the search bar in any of these formats: bare DOI (10.xxxx/xxxxx), full URL (https://doi.org/10.xxxx/xxxxx), or with a prefix (doi:10.xxxx/xxxxx). EzyCite detects it automatically and skips to the exact paper.",
  },
  {
    q: "What does semantic search do differently?",
    a: "Boolean (default) search matches your exact keywords. Semantic search uses AI to understand the meaning of your query, expand it with related terms, and find papers that match the concept — even if they use different wording.",
  },
];

export default function HelpPage() {
  return (
    <div className="bg-background">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-16 sm:py-24">
        <div className="max-w-3xl">
        {/* Header */}
        <div className="mb-14">
          <p className="text-[13px] font-medium text-primary uppercase tracking-widest mb-4">
            Help
          </p>
          <h1 className="text-[2.25rem] sm:text-[2.75rem] font-extrabold tracking-tight text-foreground leading-[1.1]">
            How to use EzyCite
          </h1>
          <p className="mt-5 text-[16px] text-muted-foreground leading-relaxed">
            From your first search to a fully mapped literature review — here's
            the step-by-step workflow.
          </p>
        </div>

        {/* Steps */}
        <div className="space-y-0">
          {STEPS.map((step, i) => (
            <div key={step.number} className="flex gap-6 pb-12">
              {/* Left: number + line */}
              <div className="flex flex-col items-center">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-full border-2 border-foreground/15 bg-muted text-[13px] font-bold text-foreground">
                  {step.number}
                </div>
                {i < STEPS.length - 1 && (
                  <div className="mt-3 w-px flex-1 bg-border" />
                )}
              </div>

              {/* Right: content */}
              <div className="pb-2 min-w-0">
                <h2 className="text-[17px] font-bold text-foreground mb-2 leading-snug">
                  {step.title}
                </h2>
                <p className="text-[15px] text-muted-foreground leading-relaxed mb-3">
                  {step.body}
                </p>
                <p className="text-[13px] text-muted-foreground/70 italic leading-relaxed">
                  {step.tip}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Divider */}
        <div className="border-t border-border mb-14" />

        {/* FAQ */}
        <div>
          <h2 className="text-[1.5rem] font-extrabold tracking-tight text-foreground mb-8">
            Common questions
          </h2>
          <div className="space-y-8">
            {FAQS.map((faq) => (
              <div key={faq.q}>
                <h3 className="text-[15px] font-semibold text-foreground mb-2">
                  {faq.q}
                </h3>
                <p className="text-[14px] text-muted-foreground leading-relaxed">
                  {faq.a}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Divider */}
        <div className="border-t border-border my-14" />

        {/* CTA */}
        <div className="mt-14 flex flex-col sm:flex-row gap-3">
          <Link
            href="/"
            className="rounded-full bg-primary px-6 py-3 text-[14px] font-semibold text-primary-foreground shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md text-center"
          >
            Start searching
          </Link>
          <Link
            href="/about"
            className="rounded-full border border-border bg-background px-6 py-3 text-[14px] font-medium text-foreground transition-colors hover:bg-muted text-center"
          >
            About EzyCite →
          </Link>
        </div>
        </div>
      </div>
    </div>
  );
}
