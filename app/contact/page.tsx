import { EnvelopeSimple, Question } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Contact & Support",
  description: "Get help with EzyCite — bug reports, account questions, and data deletion requests.",
};

const CHANNELS = [
  {
    icon: EnvelopeSimple,
    title: "Email support",
    body: "For bug reports, account questions, or data deletion requests.",
    action: { label: "authryai@gmail.com", href: "mailto:authryai@gmail.com" },
  },
  {
    icon: Question,
    title: "Help center",
    body: "Guides for searching papers, building your library, and using the citation graph.",
    action: { label: "Visit Help", href: "/help" },
  },
];

export default function ContactPage() {
  return (
    <div className="bg-background">
      {/* ── Hero ── */}
      <section className="border-b border-border">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10 sm:py-14">
          <p className="text-[11px] font-bold text-primary uppercase tracking-[0.15em] mb-3">Support</p>
          <h1 className="font-heading text-[1.75rem] sm:text-[2.25rem] font-extrabold tracking-tight text-foreground leading-tight mb-2">
            Contact &amp; Support
          </h1>
          <p className="text-[15px] text-muted-foreground">
            Questions about EzyCite? We usually reply within 1–2 days.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10 space-y-12">
        {/* ── Channels ── */}
        <div className="grid gap-4 sm:grid-cols-2">
          {CHANNELS.map((c) => (
            <div key={c.title} className="rounded-xl border border-border bg-card p-6 flex flex-col gap-3">
              <div className="flex size-9 items-center justify-center rounded-lg border border-border bg-muted">
                <c.icon className="size-4 text-foreground" />
              </div>
              <div>
                <h2 className="text-[14px] font-bold text-foreground mb-1">{c.title}</h2>
                <p className="text-[13px] text-muted-foreground leading-relaxed">{c.body}</p>
              </div>
              {c.action.href.startsWith("mailto:") ? (
                <a href={c.action.href} className="text-[13px] font-medium text-primary hover:underline mt-auto">
                  {c.action.label}
                </a>
              ) : (
                <Link href={c.action.href} className="text-[13px] font-medium text-primary hover:underline mt-auto">
                  {c.action.label}
                </Link>
              )}
            </div>
          ))}
        </div>

      </div>
    </div>
  );
}
