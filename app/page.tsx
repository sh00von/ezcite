import Link from "next/link";
import { FaqList } from "@/components/home/faq-list";
import { FeaturesGrid } from "@/components/home/features-grid";
import { SearchHero } from "@/components/home/search-hero";
import { WhyEzyCite } from "@/components/home/why-ezycite";
import { WorkflowSteps } from "@/components/home/workflow-steps";

function SectionHeading({
  eyebrow,
  title,
  subtitle,
  align = "center",
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  align?: "center" | "left";
}) {
  return (
    <div
      className={
        align === "center" ? "mx-auto max-w-2xl text-center" : "max-w-md"
      }
    >
      <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-primary">
        {eyebrow}
      </p>
      <h2 className="mt-3 font-heading text-[1.65rem] sm:text-[2rem] font-extrabold leading-tight tracking-tight text-foreground text-balance">
        {title}
      </h2>
      {subtitle && (
        <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground text-balance">
          {subtitle}
        </p>
      )}
    </div>
  );
}

const TRUST = [
  { value: "250M+", label: "scholarly works" },
  { value: "5", label: "citation formats" },
  { value: "Free", label: "no paywalls, ever" },
];

export default function HomePage() {
  return (
    <div className="bg-background">
      {/* ── Hero ── */}
      <section className="relative isolate overflow-hidden">
        {/* Decorative backdrop: brand glow + faint dot grid, faded at the edges */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 [background:radial-gradient(60%_55%_at_50%_0%,color-mix(in_srgb,var(--primary)_14%,transparent),transparent_70%)]"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 opacity-60 [background-image:radial-gradient(color-mix(in_srgb,var(--foreground)_14%,transparent)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:radial-gradient(70%_60%_at_50%_30%,black,transparent)]"
        />

        <div className="mx-auto max-w-6xl px-4 sm:px-6 pb-16 sm:pb-24 pt-12 sm:pt-20 flex flex-col items-center text-center">
          <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-card/80 px-3.5 py-1.5 text-[12px] font-medium text-muted-foreground shadow-soft backdrop-blur">
            <span className="size-1.5 rounded-full bg-saved" />
            Free · No installation · Powered by OpenAlex
          </p>

          <h1 className="max-w-4xl font-heading text-[2.1rem] sm:text-[3rem] lg:text-[3.6rem] font-extrabold leading-[1.06] tracking-tight text-foreground text-balance animate-fade-in-up">
            The AI-powered reference manager{" "}
            <span className="text-primary">for literature reviews.</span>
          </h1>

          <p className="mt-5 sm:mt-6 max-w-2xl text-[15px] sm:text-[17px] text-muted-foreground leading-relaxed text-balance">
            Search 250M+ papers, get instant AI breakdowns of any paper&apos;s
            contribution and method, map citation networks, and export
            references in any format.
          </p>

          <SearchHero />

          <dl className="mt-12 grid w-full max-w-xl grid-cols-3 divide-x divide-border rounded-2xl border border-border bg-card/70 shadow-soft backdrop-blur">
            {TRUST.map((t) => (
              <div key={t.label} className="px-3 py-4">
                <dt className="sr-only">{t.label}</dt>
                <dd className="font-heading text-xl sm:text-2xl font-extrabold tracking-tight text-foreground">
                  {t.value}
                </dd>
                <dd className="mt-0.5 text-[11px] sm:text-[12px] text-muted-foreground">
                  {t.label}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ── Workflow ── */}
      <section className="border-t border-border bg-card/40">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-16 sm:py-24">
          <SectionHeading
            eyebrow="How it works"
            title="Your complete research workflow"
            subtitle="From finding a paper to citing it in your thesis — EzyCite covers every step."
          />
          <div className="mt-12 sm:mt-14">
            <WorkflowSteps />
          </div>
        </div>
      </section>

      {/* ── Features ── */}
      <section className="border-t border-border">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-16 sm:py-24">
          <SectionHeading
            eyebrow="Features"
            title="Everything in one reference manager"
            subtitle="Built for students, researchers, and academics who need more than basic bookmarks."
          />
          <FeaturesGrid />
        </div>
      </section>

      {/* ── Why ── */}
      <section className="border-t border-border bg-card/40">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-16 sm:py-24">
          <SectionHeading
            eyebrow="Why EzyCite"
            title="Why researchers choose EzyCite"
            subtitle="No downloads, no fees, no friction — just research."
          />
          <div className="mt-12">
            <WhyEzyCite />
          </div>
        </div>
      </section>

      {/* ── FAQ ── */}
      <section className="border-t border-border">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-16 sm:py-24 grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:gap-16">
          <div className="lg:sticky lg:top-24 lg:self-start">
            <SectionHeading
              align="left"
              eyebrow="FAQ"
              title="Frequently asked questions"
              subtitle="Everything you need to know before switching to EzyCite."
            />
            <p className="mt-6 text-sm text-muted-foreground">
              Still stuck?{" "}
              <Link
                href="/help"
                className="font-medium text-primary hover:underline"
              >
                Visit the help center
              </Link>
            </p>
          </div>
          <FaqList />
        </div>
      </section>

      {/* ── Closing CTA ── */}
      <section className="px-4 sm:px-6 pb-16 sm:pb-24">
        <div className="relative isolate mx-auto max-w-6xl overflow-hidden rounded-3xl bg-primary px-6 py-14 sm:py-16 text-center text-primary-foreground shadow-raised">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 -z-10 opacity-25 [background-image:radial-gradient(currentColor_1px,transparent_1px)] [background-size:20px_20px] [mask-image:radial-gradient(60%_80%_at_50%_0%,black,transparent)]"
          />
          <h2 className="font-heading text-2xl sm:text-[2rem] font-extrabold tracking-tight text-balance">
            Ready to manage your research?
          </h2>
          <p className="mx-auto mt-3 max-w-md text-[15px] opacity-85">
            Start searching right now — no account, no download, no credit card.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href="/search"
              className="press w-full sm:w-auto rounded-xl bg-primary-foreground px-6 py-3 text-[14px] font-semibold text-primary hover:opacity-90 transition-opacity"
            >
              Search 250M+ papers
            </Link>
            <Link
              href="/library"
              className="press w-full sm:w-auto rounded-xl border border-current/30 px-6 py-3 text-[14px] font-semibold hover:bg-primary-foreground/10 transition-colors"
            >
              View my library
            </Link>
          </div>
          <p className="mt-5 text-[12px] opacity-75">
            Sign in to sync across devices and share collections.
          </p>
        </div>
      </section>
    </div>
  );
}
