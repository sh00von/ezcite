import { ArrowSquareOut, BookmarkSimple } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Papers That Changed the World",
  description:
    "Eight landmark research papers that redefined science — from the DNA double helix to AlphaFold and the Transformer. Explore each through EzyCite's citation network.",
  openGraph: {
    title: "Papers That Changed the World — EzyCite",
    description:
      "Attention Is All You Need, AlphaFold, CRISPR, DNA double helix — explore history's most influential research papers through EzyCite.",
    images: [{ url: `${process.env.NEXT_PUBLIC_APP_URL}/banner.png`, width: 1200, height: 630, alt: "EzyCite — AI-Powered Literature Review Assistant" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Papers That Changed the World — EzyCite",
    description:
      "Attention Is All You Need, AlphaFold, CRISPR, DNA double helix — explore history's most influential research papers through EzyCite.",
    images: [`${process.env.NEXT_PUBLIC_APP_URL}/banner.png`],
  },
};

interface Paper {
  rank: number;
  field: string;
  fieldColor: string;
  title: string;
  authors: string;
  year: number;
  journal: string;
  impact: string;
  why: string;
  citations: string;
  searchId: string; // OpenAlex short ID or DOI for search
  doi?: string;
}

const PAPERS: Paper[] = [
  {
    rank: 1,
    field: "Artificial Intelligence",
    fieldColor:
      "text-violet-600 bg-violet-50 dark:bg-violet-950/40 dark:text-violet-400",
    title: "Attention Is All You Need",
    authors: "Vaswani, A., Shazeer, N., Parmar, N., et al.",
    year: 2017,
    journal: "Advances in Neural Information Processing Systems",
    impact:
      "Invented the Transformer architecture — the foundation of ChatGPT, BERT, GPT-4, and every major AI system today.",
    why: "Before this paper, AI language models relied on recurrent networks that processed words one at a time. Transformers process everything in parallel using 'self-attention', making them dramatically faster and more powerful. Every large language model built after 2017 is based on this architecture.",
    citations: "120,000+",
    searchId: "10.65215/2q58a426",
  },
  {
    rank: 2,
    field: "Computer Science",
    fieldColor:
      "text-blue-600 bg-blue-50 dark:bg-blue-950/40 dark:text-blue-400",
    title: "ImageNet Classification with Deep Convolutional Neural Networks",
    authors: "Krizhevsky, A., Sutskever, I., Hinton, G.",
    year: 2012,
    journal: "Advances in Neural Information Processing Systems",
    impact:
      "AlexNet sparked the deep learning revolution. Reduced image recognition error rates by half overnight.",
    why: "When AlexNet won the 2012 ImageNet competition by a massive margin, it convinced the entire field that deep neural networks were the future. It triggered a decade of AI investment and research that led to self-driving cars, facial recognition, and modern AI.",
    citations: "75,000+",
    searchId: "10.1145/3065386",
  },
  {
    rank: 3,
    field: "Biology",
    fieldColor:
      "text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 dark:text-emerald-400",
    title: "Highly Accurate Protein Structure Prediction with AlphaFold",
    authors: "Jumper, J., Evans, R., Pritzel, A., et al.",
    year: 2021,
    journal: "Nature",
    impact:
      "Solved the 50-year-old protein folding problem, unlocking new drug discovery at a scale never before possible.",
    why: "Proteins are the building blocks of life, but predicting their 3D shape from a genetic sequence had stumped scientists for half a century. AlphaFold solved it with AI. Within a year, it predicted structures for nearly all known proteins — accelerating research in cancer, antibiotics, and rare diseases.",
    citations: "45,000+",
    searchId: "10.1038/s41586-021-03819-2",
  },
  {
    rank: 4,
    field: "Molecular Biology",
    fieldColor:
      "text-teal-600 bg-teal-50 dark:bg-teal-950/40 dark:text-teal-400",
    title:
      "A Programmable Dual-RNA–Guided DNA Endonuclease in Adaptive Bacterial Immunity",
    authors:
      "Jinek, M., Chylinski, K., Fonfara, I., Hauer, M., Doudna, J., Charpentier, E.",
    year: 2012,
    journal: "Science",
    impact:
      "Introduced CRISPR-Cas9 as a precise gene editing tool — giving scientists the ability to rewrite DNA like a word processor.",
    why: "Gene editing existed before CRISPR but was slow and imprecise. This paper showed that a bacterial immune system could be repurposed to cut DNA at any specific location with unprecedented accuracy. It opened the door to curing genetic diseases, creating disease-resistant crops, and eliminating inherited conditions.",
    citations: "17,000+",
    searchId: "10.1126/science.1225829",
  },
  {
    rank: 5,
    field: "Physics",
    fieldColor:
      "text-orange-600 bg-orange-50 dark:bg-orange-950/40 dark:text-orange-400",
    title: "Observation of Gravitational Waves from a Binary Black Hole Merger",
    authors:
      "Abbott, B.P., Abbott, R., Abbott, T.D., et al. (LIGO Scientific Collaboration)",
    year: 2016,
    journal: "Physical Review Letters",
    impact:
      "First direct detection of gravitational waves — confirmed Einstein's 100-year-old prediction and opened an entirely new way to observe the universe.",
    why: "Einstein predicted gravitational waves in 1916, but detecting them required measuring a distortion 1/1000th the width of a proton across a 4km detector. LIGO achieved this in 2015. The discovery didn't just confirm general relativity — it created gravitational wave astronomy, a new field that can observe cosmic events invisible to light telescopes.",
    citations: "14,000+",
    searchId: "10.1103/physrevlett.116.061102",
  },
  {
    rank: 6,
    field: "Genetics",
    fieldColor:
      "text-rose-600 bg-rose-50 dark:bg-rose-950/40 dark:text-rose-400",
    title:
      "Molecular Structure of Nucleic Acids: A Structure for Deoxyribose Nucleic Acid",
    authors: "Watson, J.D., Crick, F.H.C.",
    year: 1953,
    journal: "Nature",
    impact:
      "Discovered the double helix structure of DNA — the blueprint of all life on Earth.",
    why: "Before this paper, scientists knew DNA carried genetic information but had no idea how. The double helix revealed the mechanism: two complementary strands that can be unzipped and copied. This single page letter in Nature launched modern genetics, genomics, biotechnology, and forensic science.",
    citations: "13,000+",
    searchId: "10.1038/171737a0",
  },
  {
    rank: 7,
    field: "Computer Science",
    fieldColor:
      "text-blue-600 bg-blue-50 dark:bg-blue-950/40 dark:text-blue-400",
    title: "The PageRank Citation Ranking: Bringing Order to the Web",
    authors: "Page, L., Brin, S., Motwani, R., Winograd, T.",
    year: 1999,
    journal: "Stanford InfoLab Technical Report",
    impact:
      "The algorithm that built Google — and changed how the world finds information.",
    why: "Before PageRank, search engines ranked pages by keyword frequency, which was easy to manipulate. PageRank treated the web like a citation network: a page is important if many important pages link to it. This recursive idea became the foundation of Google, and the company built on it is now worth over $2 trillion.",
    citations: "16,000+",
    searchId: "W1854214752",
  },
  {
    rank: 8,
    field: "Medicine",
    fieldColor:
      "text-pink-600 bg-pink-50 dark:bg-pink-950/40 dark:text-pink-400",
    title:
      "Suppression of RNA Recognition by Toll-like Receptors: The Impact of Nucleoside Modification and the Evolutionary Origin of RNA",
    authors: "Karikó, K., Buckstein, M., Ni, H., Weissman, D.",
    year: 2005,
    journal: "Immunity",
    impact:
      "The overlooked paper that made mRNA vaccines possible — and enabled COVID-19 vaccines to be developed in under a year.",
    why: "mRNA therapy had been attempted for decades but always triggered dangerous immune reactions. Karikó and Weissman discovered that a simple chemical modification to mRNA molecules could bypass this problem. Initially ignored and rejected for funding, this 2005 paper became the scientific foundation of the Pfizer-BioNTech and Moderna COVID-19 vaccines, which saved millions of lives.",
    citations: "6,000+",
    searchId: "10.1016/j.immuni.2005.06.008",
  },
];

const FIELD_STATS = [
  { label: "Papers", value: "8" },
  { label: "Combined citations", value: "300,000+" },
  { label: "Fields covered", value: "6" },
  { label: "Years spanned", value: "1953–2021" },
];

export default function PapersThatChangedTheWorldPage() {
  return (
    <div className="bg-background">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-16 sm:py-24">
        <div className="max-w-3xl">
        {/* Header */}
        <div className="mb-14">
          <p className="text-[13px] font-medium text-primary uppercase tracking-widest mb-4">
            Landmark Research
          </p>
          <h1 className="text-[2.25rem] sm:text-[2.75rem] font-extrabold tracking-tight text-foreground leading-[1.1]">
            Papers that changed the world
          </h1>
          <p className="mt-5 text-[16px] text-muted-foreground leading-relaxed">
            Eight research papers that redefined what humanity knows — from the
            structure of DNA to the architecture of modern AI. Each one is
            explorable through EzyCite's citation network.
          </p>
        </div>

        {/* Stats bar */}
        <div className="grid grid-cols-4 gap-4 mb-14 border-t border-b border-border py-6">
          {FIELD_STATS.map(({ label, value }) => (
            <div key={label}>
              <p className="text-[20px] font-extrabold text-foreground">
                {value}
              </p>
              <p className="text-[12px] text-muted-foreground mt-0.5">
                {label}
              </p>
            </div>
          ))}
        </div>

        {/* Papers list */}
        <div className="space-y-0">
          {PAPERS.map((paper, i) => (
            <div
              key={paper.rank}
              className={`py-10 ${i < PAPERS.length - 1 ? "border-b border-border" : ""}`}
            >
              {/* Rank + field */}
              <div className="flex items-center gap-3 mb-4">
                <span className="text-[13px] font-bold text-muted-foreground/40 tabular-nums w-5">
                  {String(paper.rank).padStart(2, "0")}
                </span>
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${paper.fieldColor}`}
                >
                  {paper.field}
                </span>
              </div>

              {/* Title */}
              <h2 className="text-[20px] sm:text-[22px] font-extrabold text-foreground leading-tight mb-2 pl-8">
                {paper.title}
              </h2>

              {/* Authors + meta */}
              <p className="text-[13px] text-muted-foreground pl-8 mb-4">
                {paper.authors} &middot; {paper.year} &middot;{" "}
                <span className="italic">{paper.journal}</span>
              </p>

              {/* Impact statement */}
              <p className="text-[15px] font-semibold text-foreground pl-8 mb-3 leading-snug">
                {paper.impact}
              </p>

              {/* Why it matters */}
              <p className="text-[14px] text-muted-foreground pl-8 mb-5 leading-relaxed">
                {paper.why}
              </p>

              {/* Footer row */}
              <div className="pl-8 flex items-center justify-between gap-4">
                <span className="text-[12px] text-muted-foreground">
                  <span className="font-semibold text-foreground">
                    {paper.citations}
                  </span>{" "}
                  citations
                </span>
                <div className="flex items-center gap-2">
                  <Link
                    href={`/search?q=${encodeURIComponent(paper.searchId)}`}
                    className="flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-1.5 text-[13px] font-semibold text-primary-foreground hover:bg-primary/90 transition"
                  >
                    <BookmarkSimple className="size-3.5" />
                    Open in EzyCite
                  </Link>
                  {paper.doi && (
                    <a
                      href={`https://doi.org/${paper.doi}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-[13px] text-muted-foreground hover:text-foreground hover:bg-muted transition"
                    >
                      DOI <ArrowSquareOut className="size-3" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Footer note */}
        <div className="mt-14 border-t border-border pt-8">
          <p className="text-[13px] text-muted-foreground leading-relaxed">
            Citation counts are sourced from{" "}
            <a
              href="https://openalex.org"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline"
            >
              OpenAlex
            </a>{" "}
            and reflect data at time of publication. Click "Open in EzyCite" on
            any paper to explore its full citation network, find similar papers,
            and save references to your library.
          </p>
        </div>
        </div>
      </div>
    </div>
  );
}
