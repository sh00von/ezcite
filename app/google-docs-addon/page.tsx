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
    "Insert citations and auto-updating bibliographies in Google Docs from your EzyCite library. APA, MLA, Chicago, IEEE, and BibTeX. Free.",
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
    desc: "Place your cursor, click Cite — the in-text citation lands exactly where you're writing.",
  },
  {
    icon: ListNumbers,
    title: "Self-updating bibliography",
    desc: "Insert it once. Add or remove citations and the reference list rebuilds automatically.",
  },
  {
    icon: TextT,
    title: "Five citation styles",
    desc: "APA, MLA, Chicago, IEEE, BibTeX. Switch styles and every citation converts in one click.",
  },
  {
    icon: Note,
    title: "Notes beside your writing",
    desc: "Reading notes from your library appear in the sidebar while you write.",
  },
];

const STEPS = [
  {
    n: "01",
    title: "Generate your API token",
    body: (
      <>
        Go to{" "}
        <Link href="/settings" className="text-primary hover:underline font-medium">
          Settings
        </Link>{" "}
        → Generate Token. Copy it — it&apos;s your library key.
      </>
    ),
  },
  {
    n: "02",
    title: "Open EzyCite in Google Docs",
    body: (
      <>
        In any Doc go to{" "}
        <span className="font-medium text-foreground">Extensions → EzyCite → Open sidebar</span>.
      </>
    ),
  },
  {
    n: "03",
    title: "Connect your library",
    body: "Paste the token and click Connect. All your papers appear instantly.",
  },
  {
    n: "04",
    title: "Cite while you write",
    body: "Click Cite on any paper, choose a style, then Insert Bibliography — it stays in sync.",
  },
];

export default function GoogleDocsAddonPage() {
  return (
    <div className="bg-background">

      {/* ── Hero ── */}
      <section className="border-b border-border">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-16 sm:py-20 grid lg:grid-cols-2 gap-12 items-center">
          {/* Left */}
          <div>
            <p className="text-[11px] font-bold text-primary uppercase tracking-[0.15em] mb-4">
              Google Docs Add-on
            </p>
            <h1 className="font-heading text-[2.25rem] sm:text-[2.75rem] font-extrabold tracking-tight text-foreground leading-[1.1] mb-5">
              Cite while you write.
              <br />
              <span className="text-primary">Right inside Google Docs.</span>
            </h1>
            <p className="text-[15px] text-muted-foreground leading-relaxed mb-8">
              Your EzyCite library in a sidebar next to your document. Insert citations at your
              cursor and keep a bibliography that updates itself — free, no plugin install required.
            </p>
            <div className="flex flex-wrap gap-3">
              <a
                href="#setup"
                className="rounded-full bg-primary px-6 py-2.5 text-[14px] font-semibold text-primary-foreground shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md inline-flex items-center gap-2"
              >
                Get started <ArrowRight className="size-4" />
              </a>
              <Link
                href="/settings"
                className="rounded-full border border-border bg-background px-6 py-2.5 text-[14px] font-medium text-foreground transition-colors hover:bg-muted"
              >
                Generate a token
              </Link>
            </div>
            <p className="mt-4 text-xs text-muted-foreground flex items-center gap-1.5">
              <FileDoc className="size-3.5 shrink-0" />
              Coming soon to the Google Workspace Marketplace
            </p>
          </div>

          {/* Right — mock sidebar preview */}
          <div className="hidden lg:flex items-center justify-center">
            <div className="w-full max-w-sm rounded-2xl border border-border bg-card shadow-xl overflow-hidden">
              {/* Doc window chrome */}
              <div className="bg-muted/60 border-b border-border px-4 py-2.5 flex items-center gap-2">
                <div className="flex gap-1.5">
                  <span className="size-3 rounded-full bg-red-400/70" />
                  <span className="size-3 rounded-full bg-yellow-400/70" />
                  <span className="size-3 rounded-full bg-green-400/70" />
                </div>
                <span className="mx-auto text-[11px] text-muted-foreground font-medium">My Literature Review.docx</span>
              </div>
              <div className="flex divide-x divide-border" style={{ minHeight: 280 }}>
                {/* Doc body */}
                <div className="flex-1 p-4 space-y-2.5">
                  <div className="h-2.5 w-4/5 rounded bg-muted animate-pulse" />
                  <div className="h-2.5 w-full rounded bg-muted animate-pulse" />
                  <div className="h-2.5 w-3/4 rounded bg-muted animate-pulse" />
                  <div className="h-2 w-0 rounded" />
                  <div className="h-2.5 w-full rounded bg-muted animate-pulse" />
                  <div className="h-2.5 w-5/6 rounded bg-muted animate-pulse" />
                  <div className="inline-flex items-center gap-1 mt-1">
                    <span className="text-[10px] text-primary font-medium bg-primary/10 rounded px-1.5 py-0.5">(Smith, 2023)</span>
                  </div>
                  <div className="h-2.5 w-full rounded bg-muted animate-pulse" />
                  <div className="h-2.5 w-2/3 rounded bg-muted animate-pulse" />
                </div>
                {/* EzyCite sidebar */}
                <div className="w-36 bg-background p-3 flex flex-col gap-2">
                  <p className="text-[9px] font-bold text-primary uppercase tracking-widest">EzyCite</p>
                  {[
                    { title: "Deep learning in NLP", year: "2023" },
                    { title: "BERT and transformers", year: "2022" },
                    { title: "Attention is all you need", year: "2017" },
                  ].map((p) => (
                    <div key={p.title} className="rounded-md border border-border bg-muted/40 p-2">
                      <p className="text-[9px] font-medium text-foreground leading-tight line-clamp-2">{p.title}</p>
                      <p className="text-[8px] text-muted-foreground mt-0.5">{p.year}</p>
                      <button type="button" className="mt-1.5 w-full rounded text-[8px] font-semibold bg-primary text-primary-foreground py-0.5">
                        Cite
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Features ── */}
      <section className="border-b border-border">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-14">
          <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-[0.15em] mb-8">What it does</p>
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="flex flex-col gap-3">
                <div className="flex size-9 items-center justify-center rounded-lg border border-border bg-muted">
                  <Icon className="size-4 text-foreground" />
                </div>
                <h2 className="text-[14px] font-bold text-foreground">{title}</h2>
                <p className="text-[13px] text-muted-foreground leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Setup ── */}
      <section className="border-b border-border" id="setup">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-14 scroll-mt-20">
          <div className="grid lg:grid-cols-2 gap-12 items-start">
            <div>
              <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-[0.15em] mb-3">Setup</p>
              <h2 className="font-heading text-[1.75rem] font-extrabold tracking-tight text-foreground mb-2">
                Ready in two minutes
              </h2>
              <p className="text-[14px] text-muted-foreground">No installation. Works in any browser where Google Docs runs.</p>
            </div>
            <div className="space-y-0">
              {STEPS.map((step, i) => (
                <div key={step.n} className="flex gap-5 pb-8">
                  <div className="flex flex-col items-center shrink-0">
                    <div className="flex size-9 items-center justify-center rounded-full border-2 border-primary/30 bg-primary/5 text-[11px] font-bold text-primary">
                      {step.n}
                    </div>
                    {i < STEPS.length - 1 && <div className="mt-2 w-px flex-1 bg-border min-h-[24px]" />}
                  </div>
                  <div className="pt-1.5 min-w-0">
                    <h3 className="text-[14px] font-bold text-foreground mb-1">{step.title}</h3>
                    <p className="text-[13px] text-muted-foreground leading-relaxed">{step.body}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Security + CTA ── */}
      <section>
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-14 grid lg:grid-cols-2 gap-8 items-start">
          <div className="rounded-xl border border-border bg-card/40 p-5">
            <div className="flex gap-3">
              <Key className="size-5 text-primary shrink-0 mt-0.5" />
              <div>
                <h3 className="text-[14px] font-bold text-foreground mb-1">Private by design</h3>
                <p className="text-[13px] text-muted-foreground leading-relaxed">
                  The add-on only accesses the document you&apos;re editing and talks only to EzyCite&apos;s servers.
                  Your document content is never read or stored. Tokens are hashed and can be revoked anytime in{" "}
                  <Link href="/settings" className="text-primary hover:underline">Settings</Link>.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-4 lg:pt-2">
            <h3 className="text-[1.25rem] font-extrabold tracking-tight text-foreground">
              Start citing in your next document
            </h3>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/settings"
                className="rounded-full bg-primary px-6 py-2.5 text-[14px] font-semibold text-primary-foreground shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md inline-flex items-center gap-2"
              >
                <ArrowsClockwise className="size-4" />
                Generate your token
              </Link>
              <Link
                href="/help"
                className="rounded-full border border-border bg-background px-6 py-2.5 text-[14px] font-medium text-foreground transition-colors hover:bg-muted"
              >
                Read the guide →
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
