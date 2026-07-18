import {
  BookmarkSimple,
  FileDoc,
  Graph,
  MagnifyingGlass,
  Sparkle,
  UploadSimple,
  UserCircle,
} from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "About",
  description:
    "Learn what EzyCite is, how it works, and why it's the fastest way to conduct a literature review using citation network analysis.",
  openGraph: {
    title: "About EzyCite",
    description:
      "Free academic research tool — search 250M+ papers, build citation networks, and export references instantly.",
    images: [{ url: `${process.env.NEXT_PUBLIC_APP_URL}/banner.png`, width: 1200, height: 630, alt: "EzyCite — Academic Literature Search" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "About EzyCite",
    description:
      "Free academic research tool — search 250M+ papers, build citation networks, and export references instantly.",
    images: [`${process.env.NEXT_PUBLIC_APP_URL}/banner.png`],
  },
};

const SECTIONS = [
  {
    icon: MagnifyingGlass,
    title: "Search 250M+ papers",
    body: (
      <>
        EzyCite is powered by{" "}
        <a
          href="https://openalex.org"
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary hover:underline"
        >
          OpenAlex
        </a>{" "}
        — the world's largest open scholarly database with over 250 million
        works across every discipline. Search by topic, title, author, or paste
        a DOI directly.
      </>
    ),
  },
  {
    icon: Graph,
    title: "Citation network graph",
    body: "Save papers to your library and EzyCite automatically builds an interactive citation graph — a visual map showing how your papers reference each other. Node size reflects influence score calculated using PageRank. The bigger the node, the more central that paper is to your research area.",
  },
  {
    icon: Sparkle,
    title: "Semantic search",
    body: "Don't know the exact title? Switch to semantic mode and describe the concept in plain English. EzyCite expands your query using AI to find papers by meaning — not just keyword matching. Great for exploring unfamiliar fields.",
  },
  {
    icon: UploadSimple,
    title: "Export & import references",
    body: "Export your saved papers in APA, MLA, Chicago, BibTeX, or RIS format — ready to paste into Word, LaTeX, Zotero, or Mendeley. Already have a .bib file? Import it directly and EzyCite will look up each paper and add it to your library.",
  },
  {
    icon: FileDoc,
    title: "Cite while you write in Google Docs",
    body: (
      <>
        The EzyCite add-on for Google Docs brings your library into your
        document. Place your cursor, click Cite, and insert in-text citations in
        APA, MLA, Chicago, IEEE, or BibTeX. The bibliography stays in sync
        automatically as you add or remove citations — just like Zotero or
        Mendeley, but free. Connect it with an API token from{" "}
        <Link href="/settings" className="text-primary hover:underline">
          Settings
        </Link>
        .
      </>
    ),
  },
  {
    icon: UserCircle,
    title: "Free, with sync across devices",
    body: "Sign in with Google and your library follows you everywhere — the website, the citation graph, and the Google Docs add-on all share the same saved papers. No paywall, no premium tier.",
  },
];

export default function AboutPage() {
  return (
    <div className="bg-background">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-16 sm:py-24">
        <div className="max-w-3xl">
        {/* Header */}
        <div className="mb-14">
          <p className="text-[13px] font-medium text-primary uppercase tracking-widest mb-4">
            About
          </p>
          <h1 className="text-[2.25rem] sm:text-[2.75rem] font-extrabold tracking-tight text-foreground leading-[1.1]">
            What is EzyCite?
          </h1>
          <p className="mt-5 text-[16px] text-muted-foreground leading-relaxed max-w-2xl">
            EzyCite is a free, personal research tool that helps you find, map,
            and cite academic papers — faster than any traditional literature
            search.
          </p>
        </div>

        <div className="border-t border-border mb-14" />

        {/* Sections */}
        <div className="space-y-12">
          {SECTIONS.map(({ icon: Icon, title, body }) => (
            <section key={title} className="flex flex-col sm:flex-row gap-5">
              <div className="shrink-0">
                <div className="flex size-9 items-center justify-center rounded-lg border border-border bg-muted">
                  <Icon className="size-4 text-foreground" />
                </div>
              </div>
              <div>
                <h2 className="text-[17px] font-bold text-foreground mb-2">
                  {title}
                </h2>
                <p className="text-[15px] text-muted-foreground leading-relaxed">
                  {body}
                </p>
              </div>
            </section>
          ))}
        </div>

        <div className="border-t border-border my-14" />

        {/* Data source */}
        <section>
          <h2 className="text-[17px] font-bold text-foreground mb-3">
            Data source
          </h2>
          <p className="text-[15px] text-muted-foreground leading-relaxed">
            All scholarly metadata is provided by{" "}
            <a
              href="https://openalex.org"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline"
            >
              OpenAlex
            </a>
            , an open and free index of the global research system. OpenAlex
            data is made available under the{" "}
            <a
              href="https://creativecommons.org/publicdomain/zero/1.0/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline"
            >
              CC0 license
            </a>
            . EzyCite does not own or host any paper content — we provide search
            and discovery tools over this open dataset.
          </p>
        </section>

        {/* CTA */}
        <div className="mt-14 flex flex-col sm:flex-row gap-3">
          <Link
            href="/"
            className="rounded-full bg-primary px-6 py-3 text-[14px] font-semibold text-primary-foreground shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md text-center"
          >
            Start searching
          </Link>
          <Link
            href="/help"
            className="rounded-full border border-border bg-background px-6 py-3 text-[14px] font-medium text-foreground transition-colors hover:bg-muted text-center"
          >
            How to use EzyCite →
          </Link>
        </div>
      </div>
      </div>
    </div>
  );
}
