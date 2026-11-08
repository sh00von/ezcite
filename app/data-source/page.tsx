import {
  ArrowSquareOut,
  Database,
  FileText,
  Globe,
  ShieldCheck,
} from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Data Source",
  description:
    "EzyCite is powered by OpenAlex — the world's largest open scholarly database with 250M+ works under a CC0 license.",
  openGraph: {
    title: "EzyCite Data Source — OpenAlex",
    description:
      "All paper metadata comes from OpenAlex, a free and open index of global research under the CC0 public domain license.",
    images: [{ url: `${process.env.NEXT_PUBLIC_APP_URL}/banner.png`, width: 1200, height: 630, alt: "EzyCite — AI-Powered Literature Review Assistant" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "EzyCite Data Source — OpenAlex",
    description:
      "All paper metadata comes from OpenAlex, a free and open index of global research under the CC0 public domain license.",
    images: [`${process.env.NEXT_PUBLIC_APP_URL}/banner.png`],
  },
};

const FACTS = [
  {
    icon: Database,
    label: "Total works indexed",
    value: "250M+",
  },
  {
    icon: Globe,
    label: "Countries covered",
    value: "240+",
  },
  {
    icon: FileText,
    label: "Open access papers",
    value: "~50%",
  },
  {
    icon: ShieldCheck,
    label: "License",
    value: "CC0 (Public Domain)",
  },
];

const WORK_TYPES = [
  {
    type: "Articles",
    desc: "Peer-reviewed journal papers across all disciplines",
  },
  { type: "Reviews", desc: "Systematic and narrative literature reviews" },
  {
    type: "Book chapters",
    desc: "Chapters from scholarly books and edited volumes",
  },
  { type: "Conference papers", desc: "Proceedings from academic conferences" },
  { type: "Datasets", desc: "Published research datasets with DOIs" },
  {
    type: "Preprints",
    desc: "Early-stage research from arXiv, bioRxiv, SSRN, and others",
  },
];

export default function DataSourcePage() {
  return (
    <div className="bg-background">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-16 sm:py-24">
        <div className="max-w-3xl">
        {/* Header */}
        <div className="mb-14">
          <p className="text-[13px] font-medium text-primary uppercase tracking-widest mb-4">
            Data Source
          </p>
          <h1 className="text-[2.25rem] sm:text-[2.75rem] font-extrabold tracking-tight text-foreground leading-[1.1]">
            Where does EzyCite's data come from?
          </h1>
          <p className="mt-5 text-[16px] text-muted-foreground leading-relaxed">
            EzyCite does not collect or host scholarly content. All paper
            metadata — titles, authors, abstracts, citations, and DOIs — is
            sourced from OpenAlex, a free and open index of global research.
          </p>
        </div>

        <div className="border-t border-border mb-14" />

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 mb-14">
          {FACTS.map(({ icon: Icon, label, value }) => (
            <div key={label}>
              <Icon className="size-5 text-muted-foreground mb-2" />
              <p className="text-[22px] font-extrabold text-foreground leading-none">
                {value}
              </p>
              <p className="text-[12px] text-muted-foreground mt-1">{label}</p>
            </div>
          ))}
        </div>

        <div className="border-t border-border mb-14" />

        {/* About OpenAlex */}
        <section className="mb-14">
          <div className="flex items-center gap-4 mb-6">
            <Image
              src="/openalex-logo.png"
              alt="OpenAlex"
              width={320}
              height={80}
              className="h-16 w-auto object-contain"
            />
          </div>
          <h2 className="text-[17px] font-bold text-foreground mb-4">
            About OpenAlex
          </h2>
          <div className="space-y-4 text-[15px] text-muted-foreground leading-relaxed">
            <p>
              OpenAlex is a free, open, and comprehensive catalog of the world's
              scholarly works, built and maintained by{" "}
              <a
                href="https://ourresearch.org"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline"
              >
                OurResearch
              </a>
              . It launched in 2022 as a replacement for the discontinued
              Microsoft Academic Graph.
            </p>
            <p>
              OpenAlex indexes works from publishers, repositories, preprint
              servers, and institutional databases — including Crossref, PubMed,
              arXiv, DOAJ, and thousands of institutional repositories
              worldwide.
            </p>
            <p>
              All data is available under the{" "}
              <a
                href="https://creativecommons.org/publicdomain/zero/1.0/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline"
              >
                CC0 1.0 Universal Public Domain Dedication
              </a>
              , meaning it can be freely used, shared, and built upon with no
              restrictions.
            </p>
          </div>
          <a
            href="https://openalex.org"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-flex items-center gap-1.5 text-[14px] font-medium text-primary hover:underline"
          >
            Visit OpenAlex <ArrowSquareOut className="size-3.5" />
          </a>
        </section>

        {/* What's indexed */}
        <section className="mb-14">
          <h2 className="text-[17px] font-bold text-foreground mb-5">
            What types of works are indexed?
          </h2>
          <div className="divide-y divide-border border-t border-b border-border">
            {WORK_TYPES.map(({ type, desc }) => (
              <div
                key={type}
                className="flex items-start justify-between gap-4 py-3.5"
              >
                <span className="text-[14px] font-medium text-foreground shrink-0">
                  {type}
                </span>
                <span className="text-[13px] text-muted-foreground text-right">
                  {desc}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* What EzyCite does NOT store */}
        <section className="mb-14">
          <h2 className="text-[17px] font-bold text-foreground mb-4">
            What EzyCite does not store
          </h2>
          <ul className="space-y-2 text-[15px] text-muted-foreground">
            {[
              "Full paper text or PDF files",
              "Full-text PDFs — open any paper on its publisher page to read the full text",
              "Your saved paper library (stored locally in your browser only)",
              "Any data beyond what OpenAlex makes publicly available",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2">
                <span className="mt-1.5 size-1.5 rounded-full bg-muted-foreground/50 shrink-0" />
                {item}
              </li>
            ))}
          </ul>
        </section>

        {/* Attribution */}
        <section className="rounded-xl border border-border bg-muted/30 px-6 py-5">
          <h2 className="text-[14px] font-bold text-foreground mb-2">
            Attribution
          </h2>
          <p className="text-[13px] text-muted-foreground leading-relaxed">
            Scholarly metadata provided by{" "}
            <a
              href="https://openalex.org"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline"
            >
              OpenAlex
            </a>{" "}
            under{" "}
            <a
              href="https://creativecommons.org/publicdomain/zero/1.0/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline"
            >
              CC0 1.0
            </a>
            . EzyCite is not affiliated with OpenAlex or OurResearch.
          </p>
        </section>

        {/* CTA */}
        <div className="mt-14 flex flex-col sm:flex-row gap-3">
          <Link
            href="/"
            className="rounded-full bg-primary px-6 py-3 text-[14px] font-semibold text-primary-foreground transition-all text-center"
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
