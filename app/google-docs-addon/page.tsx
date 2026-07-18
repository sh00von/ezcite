import {
  ArrowRight,
  ArrowsClockwise,
  Cursor,
  FileDoc,
  Key,
  ListNumbers,
  Note,
  TextT,
} from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Google Docs Add-on — Cite While You Write",
  description:
    "Insert citations and auto-updating bibliographies in Google Docs from your EzyCite library. APA, MLA, Chicago, IEEE, and BibTeX. Free alternative to Zotero and Mendeley for Google Docs.",
  openGraph: {
    title: "EzyCite for Google Docs — Cite While You Write",
    description:
      "Insert citations and auto-updating bibliographies in Google Docs from your saved paper library. Free.",
    images: [{ url: `${process.env.NEXT_PUBLIC_APP_URL}/banner.png`, width: 1200, height: 630, alt: "EzyCite for Google Docs" }],
  },
};

const FEATURES = [
  {
    icon: Cursor,
    title: "Cite at your cursor",
    desc: "Place your cursor anywhere in the document and click Cite — the in-text citation is inserted exactly where you're writing.",
  },
  {
    icon: ListNumbers,
    title: "Self-updating bibliography",
    desc: "Insert the bibliography once. Add or remove citations afterwards and the reference list rebuilds itself automatically — just like Zotero.",
  },
  {
    icon: TextT,
    title: "Five citation styles",
    desc: "APA, MLA, Chicago, IEEE, and BibTeX. Switch styles anytime — every existing citation and the bibliography convert in one click.",
  },
  {
    icon: Note,
    title: "Your notes, beside your writing",
    desc: "Notes you saved on papers in your library appear right in the sidebar, so your reading insights are there while you write.",
  },
];

const STEPS = [
  {
    n: "1",
    title: "Generate your API token",
    body: (
      <>
        Go to{" "}
        <Link href="/settings" className="text-primary hover:underline font-medium">
          Settings
        </Link>{" "}
        and click Generate Token. Copy it — it&apos;s shown only once and works like a password for
        your library.
      </>
    ),
  },
  {
    n: "2",
    title: "Open the add-on in Google Docs",
    body: (
      <>
        In any Google Doc, go to{" "}
        <span className="font-medium text-foreground">Extensions → EzyCite → Open sidebar</span>.
      </>
    ),
  },
  {
    n: "3",
    title: "Connect your library",
    body: "Paste the token into the sidebar and click Connect. All your saved papers and collections appear instantly.",
  },
  {
    n: "4",
    title: "Cite while you write",
    body: "Place your cursor, click Cite on any paper, and pick your style. When you're done, click Insert Bibliography — it stays in sync from then on.",
  },
];

export default function GoogleDocsAddonPage() {
  return (
    <div className="bg-background">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-16 sm:py-24">
        <div className="max-w-3xl">
        {/* Hero */}
        <div className="mb-14 text-center sm:text-left">
          <p className="text-[13px] font-medium text-primary uppercase tracking-widest mb-4">
            Google Docs Add-on
          </p>
          <h1 className="font-heading text-[2.25rem] sm:text-[2.75rem] font-extrabold tracking-tight text-foreground leading-[1.1]">
            Cite while you write.
            <br />
            <span className="text-primary">Right inside Google Docs.</span>
          </h1>
          <p className="mt-5 text-[16px] text-muted-foreground leading-relaxed max-w-2xl">
            Your EzyCite library, in a sidebar next to your document. Insert citations at your
            cursor, and keep a bibliography that updates itself — a free alternative to Zotero and
            Mendeley for Google Docs.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center sm:justify-start">
            <a
              href="#setup"
              className="rounded-full bg-primary px-6 py-3 text-[14px] font-semibold text-primary-foreground shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md text-center inline-flex items-center justify-center gap-2"
            >
              Get started
              <ArrowRight className="size-4" />
            </a>
            <Link
              href="/settings"
              className="rounded-full border border-border bg-background px-6 py-3 text-[14px] font-medium text-foreground transition-colors hover:bg-muted text-center"
            >
              Generate a token
            </Link>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            <FileDoc className="inline size-3.5 mr-1 align-[-2px]" />
            Coming soon to the Google Workspace Marketplace
          </p>
        </div>

        <div className="border-t border-border mb-14" />

        {/* Features */}
        <div className="grid gap-8 sm:grid-cols-2 mb-14">
          {FEATURES.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="flex flex-col gap-3">
              <div className="flex size-9 items-center justify-center rounded-lg border border-border bg-muted">
                <Icon className="size-4 text-foreground" />
              </div>
              <h2 className="text-[15px] font-bold text-foreground">{title}</h2>
              <p className="text-[14px] text-muted-foreground leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>

        <div className="border-t border-border mb-14" />

        {/* Setup steps */}
        <div id="setup" className="scroll-mt-24">
          <h2 className="text-[1.5rem] font-extrabold tracking-tight text-foreground mb-8">
            Set it up in two minutes
          </h2>
          <div className="space-y-0">
            {STEPS.map((step, i) => (
              <div key={step.n} className="flex gap-6 pb-10">
                <div className="flex flex-col items-center">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-full border-2 border-foreground/15 bg-muted text-[13px] font-bold text-foreground">
                    {step.n}
                  </div>
                  {i < STEPS.length - 1 && <div className="mt-3 w-px flex-1 bg-border" />}
                </div>
                <div className="pb-2 min-w-0">
                  <h3 className="text-[16px] font-bold text-foreground mb-2 leading-snug">
                    {step.title}
                  </h3>
                  <p className="text-[14px] text-muted-foreground leading-relaxed">{step.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Security note */}
        <div className="rounded-xl border border-border bg-card/40 p-5 mb-14">
          <div className="flex gap-3">
            <Key className="size-5 text-primary shrink-0 mt-0.5" />
            <div>
              <h3 className="text-[14px] font-bold text-foreground mb-1">Private by design</h3>
              <p className="text-[13px] text-muted-foreground leading-relaxed">
                The add-on only accesses the document you&apos;re editing and talks only to
                EzyCite&apos;s servers. Your document content is never read, stored, or shared. API
                tokens are stored hashed and can be revoked anytime in{" "}
                <Link href="/settings" className="text-primary hover:underline">
                  Settings
                </Link>
                .
              </p>
            </div>
          </div>
        </div>

        {/* CTA */}
        <div className="flex flex-col sm:flex-row gap-3">
          <Link
            href="/settings"
            className="rounded-full bg-primary px-6 py-3 text-[14px] font-semibold text-primary-foreground shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md text-center inline-flex items-center justify-center gap-2"
          >
            <ArrowsClockwise className="size-4" />
            Generate your token
          </Link>
          <Link
            href="/help"
            className="rounded-full border border-border bg-background px-6 py-3 text-[14px] font-medium text-foreground transition-colors hover:bg-muted text-center"
          >
            Read the full guide →
          </Link>
        </div>
        </div>
      </div>
    </div>
  );
}
