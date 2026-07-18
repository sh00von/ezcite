import { SearchHero } from "@/components/home/search-hero";
import { FaqList } from "@/components/home/faq-list";
import { FeaturesGrid } from "@/components/home/features-grid";

export default function HomePage() {
  return (
    <div className="bg-background">
      {/* ═══════════════════════════════════
          HERO
          ═══════════════════════════════════ */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 pb-16 sm:pb-24 pt-10 sm:pt-24 flex flex-col items-center text-center">
        <h1 className="font-heading text-[2rem] sm:text-[2.5rem] lg:text-[3.25rem] font-extrabold leading-[1.12] tracking-tight text-foreground animate-fade-in-up">
          Search 250M papers.
          <br />
          <span className="text-primary">Cite in seconds.</span>
        </h1>

        <p className="mt-6 max-w-xl text-[15px] text-muted-foreground leading-relaxed">
          Search 250M+ papers, get instant AI summaries, map citation networks,
          and export references — all in one place, all free.
        </p>

        <SearchHero />
      </section>

      {/* ═══════════════════════════════════
          HOW IT WORKS
          ═══════════════════════════════════ */}
      <section className="border-t border-border">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-16 sm:py-24">
          <h2 className="text-center text-2xl sm:text-[1.75rem] font-extrabold tracking-tight text-foreground">
            How EzyCite works
          </h2>
          <p className="mt-3 text-center text-sm text-muted-foreground max-w-lg mx-auto">
            Three steps from a topic idea to a fully mapped literature review.
          </p>

          <div className="stagger mt-12 sm:mt-16 grid grid-cols-1 sm:grid-cols-3 gap-8 relative">
            <div className="hidden sm:block absolute top-5 left-[calc(33%+1rem)] right-[calc(33%+1rem)] h-px bg-border" />

            {[
              {
                step: "1",
                title: "Search by topic or keyword",
                desc: "Type a topic in plain English — or paste an exact title. EzyCite searches 250M+ papers using either keyword matching or AI search. Filter by date, paper type, or open access.",
              },
              {
                step: "2",
                title: "Save papers to your library",
                desc: "Click the bookmark on any result to add it to your personal library. Add tags and notes to stay organized. Your library is saved automatically in your browser — no account needed.",
              },
              {
                step: "3",
                title: "Explore the citation network",
                desc: "Go to your Library. EzyCite builds an interactive graph of how your saved papers reference each other. Larger nodes = more influential papers. Click any node to read it. Export your citations when ready.",
              },
            ].map(({ step, title, desc }) => (
              <div key={step} className="relative flex flex-col gap-3">
                <div className="flex items-center gap-3 sm:flex-col sm:items-start sm:gap-2">
                  <div className="size-10 rounded-full border-2 border-foreground/15 bg-muted flex items-center justify-center text-sm font-bold text-foreground shrink-0">
                    {step}
                  </div>
                  <h3 className="text-[15px] font-bold text-foreground leading-snug">
                    {title}
                  </h3>
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed sm:pl-0">
                  {desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════
          FEATURES
          ═══════════════════════════════════ */}
      <section className="border-t border-border">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-16 sm:py-24">
          <h2 className="text-center text-2xl sm:text-[1.75rem] font-extrabold tracking-tight text-foreground">
            Everything you need for a literature review
          </h2>

          <FeaturesGrid />
        </div>
      </section>

      {/* ═══════════════════════════════════
          FAQ
          ═══════════════════════════════════ */}
      <section className="border-t border-border">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-16 sm:py-24">
          <h2 className="text-center text-2xl sm:text-[1.75rem] font-extrabold tracking-tight text-foreground mb-3">
            Common questions
          </h2>
          <p className="text-center text-sm text-muted-foreground mb-10 sm:mb-14">
            Still unsure? These should clear it up.
          </p>

          <FaqList />
        </div>
      </section>
    </div>
  );
}
