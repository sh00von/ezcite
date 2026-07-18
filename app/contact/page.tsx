import { EnvelopeSimple, Question } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Contact & Support",
  description: "Get help with EzyCite or the EzyCite Google Docs add-on.",
};

const CHANNELS = [
  {
    icon: EnvelopeSimple,
    title: "Email support",
    body: "For bug reports, add-on issues, account questions, or data deletion requests.",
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
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10">
      <div className="max-w-3xl">
        <h1 className="font-heading text-3xl font-bold text-foreground mb-2">Contact &amp; Support</h1>
        <p className="text-sm text-muted-foreground mb-10">
          Questions about EzyCite or the Google Docs add-on? We usually reply within 1–2 days.
        </p>

      <div className="grid gap-4 sm:grid-cols-2 mb-12">
        {CHANNELS.map((c) => (
          <div key={c.title} className="rounded-xl border border-border bg-card p-5">
            <c.icon className="size-6 text-primary mb-3" />
            <h2 className="text-sm font-semibold text-foreground mb-1">{c.title}</h2>
            <p className="text-sm text-muted-foreground leading-relaxed mb-3">{c.body}</p>
            {c.action.href.startsWith("mailto:") ? (
              <a href={c.action.href} className="text-sm font-medium text-primary hover:underline">
                {c.action.label}
              </a>
            ) : (
              <Link href={c.action.href} className="text-sm font-medium text-primary hover:underline">
                {c.action.label}
              </Link>
            )}
          </div>
        ))}
      </div>

      <div className="border-t border-border pt-8">
        <h2 className="text-sm font-semibold text-foreground uppercase tracking-wide mb-4">
          Google Docs add-on — common issues
        </h2>
        <ul className="space-y-4 text-sm text-muted-foreground leading-relaxed">
          <li>
            <span className="font-medium text-foreground">&quot;Invalid token&quot;</span> — generate
            a fresh token in{" "}
            <Link href="/settings" className="text-primary hover:underline">
              Settings
            </Link>{" "}
            and paste it again. Tokens are shown only once.
          </li>
          <li>
            <span className="font-medium text-foreground">Citation not inserting</span> — click
            inside your document to place the cursor before clicking Cite.
          </li>
          <li>
            <span className="font-medium text-foreground">Sidebar not appearing</span> — refresh the
            document, then open it from the Extensions menu.
          </li>
        </ul>
      </div>
      </div>
    </div>
  );
}
