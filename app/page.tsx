import { SearchHero } from "@/components/home/search-hero";
import { FaqList } from "@/components/home/faq-list";
import { FeaturesGrid } from "@/components/home/features-grid";
import { WorkflowSteps } from "@/components/home/workflow-steps";
import { DocsSpotlight } from "@/components/home/docs-spotlight";
import { WhyEzyCite } from "@/components/home/why-ezycite";
import Link from "next/link";

export default function HomePage() {
  return (
    <div className="bg-background">
      {/* ═══════════════════════════════════
          HERO
          ═══════════════════════════════════ */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 pb-16 sm:pb-24 pt-10 sm:pt-20 flex flex-col items-center text-center">
        {/* Category label */}
        <p className="mb-5 text-[11px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
          AI-Powered Literature Review · Free · No Installation
        </p>

        <h1 className="font-heading text-[2rem] sm:text-[2.75rem] lg:text-[3.5rem] font-extrabold leading-[1.1] tracking-tight text-foreground animate-fade-in-up">
          The AI-powered reference manager
          <br />
          <span className="text-primary">for literature reviews.</span>
        </h1>

        <p className="mt-6 max-w-2xl text-[16px] text-muted-foreground leading-relaxed">
          EzyCite is your AI-powered literature review assistant. Search 250M+ papers,
          get instant AI summaries that break down any paper's contribution and method,
          map citation networks, and export references in any format — all free.
        </p>

        <SearchHero />
      </section>

      {/* ═══════════════════════════════════
          WORKFLOW
          ═══════════════════════════════════ */}
      <section className="border-t border-border bg-muted/20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-16 sm:py-24">
          <div className="text-center mb-12 sm:mb-16">
            <h2 className="text-2xl sm:text-[1.75rem] font-extrabold tracking-tight text-foreground">
              Your complete research workflow
            </h2>
            <p className="mt-3 text-sm text-muted-foreground max-w-lg mx-auto">
              From finding a paper to citing it in your thesis — EzyCite covers every step.
            </p>
          </div>
          <WorkflowSteps />
        </div>
      </section>

      {/* ═══════════════════════════════════
          FEATURES
          ═══════════════════════════════════ */}
      <section className="border-t border-border">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-16 sm:py-24">
          <h2 className="text-center text-2xl sm:text-[1.75rem] font-extrabold tracking-tight text-foreground">
            Everything in one reference manager
          </h2>
          <p className="mt-3 text-center text-sm text-muted-foreground max-w-lg mx-auto">
            Built for students, researchers, and academics who need more than basic bookmarks.
          </p>
          <FeaturesGrid />
        </div>
      </section>

      {/* ═══════════════════════════════════
          GOOGLE DOCS SPOTLIGHT
          ═══════════════════════════════════ */}
      <section className="border-t border-border">
        <DocsSpotlight />
      </section>

      {/* ═══════════════════════════════════
          WHY EZYCITE
          ═══════════════════════════════════ */}
      <section className="border-t border-border">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-16 sm:py-24">
          <div className="text-center mb-12">
            <h2 className="text-2xl sm:text-[1.75rem] font-extrabold tracking-tight text-foreground">
              Why researchers choose EzyCite
            </h2>
            <p className="mt-3 text-sm text-muted-foreground max-w-lg mx-auto">
              No downloads, no fees, no friction — just research.
            </p>
          </div>
          <WhyEzyCite />
        </div>
      </section>

      {/* ═══════════════════════════════════
          FAQ
          ═══════════════════════════════════ */}
      <section className="border-t border-border bg-muted/20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-16 sm:py-24">
          <h2 className="text-center text-2xl sm:text-[1.75rem] font-extrabold tracking-tight text-foreground mb-3">
            Frequently asked questions
          </h2>
          <p className="text-center text-sm text-muted-foreground mb-10 sm:mb-14">
            Everything you need to know before switching to EzyCite.
          </p>
          <FaqList />
        </div>
      </section>

      {/* ═══════════════════════════════════
          BOTTOM CTA
          ═══════════════════════════════════ */}
      <section className="border-t border-border">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-16 sm:py-24 flex flex-col items-center text-center gap-4">
          <h2 className="text-2xl sm:text-[1.75rem] font-extrabold tracking-tight text-foreground">
            Ready to manage your research?
          </h2>
          <p className="text-sm text-muted-foreground max-w-md">
            Start searching right now — no account, no download, no credit card.
          </p>
          <div className="flex flex-col sm:flex-row items-center gap-3 mt-4">
            <Link
              href="/search"
              className="rounded-lg bg-primary px-6 py-3 text-[14px] font-semibold text-white hover:bg-primary/90 transition-colors"
            >
              Search 250M+ papers
            </Link>
            <Link
              href="/library"
              className="rounded-lg border border-border bg-card px-6 py-3 text-[14px] font-semibold text-foreground hover:bg-muted transition-colors"
            >
              View my library
            </Link>
          </div>
          <p className="text-[12px] text-muted-foreground mt-2">
            Sign in to sync across devices and share collections.
          </p>
        </div>
      </section>
    </div>
  );
}
