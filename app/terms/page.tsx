import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "Terms of service for using EzyCite and the EzyCite Google Docs add-on.",
};

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10">
      <div className="max-w-3xl">
        <h1 className="font-heading text-3xl font-bold text-foreground mb-2">Terms of Service</h1>
        <p className="text-sm text-muted-foreground mb-10">Last updated: July 18, 2026</p>

        <div className="space-y-8 text-sm leading-relaxed text-foreground">
        <section>
          <h2 className="text-lg font-semibold mb-2">1. Acceptance of terms</h2>
          <p className="text-muted-foreground">
            By using EzyCite at ezycite.vercel.app or the EzyCite Google Docs add-on
            (together, the &quot;Service&quot;), you agree to these terms. If you do not agree,
            do not use the Service.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold mb-2">2. The service</h2>
          <p className="text-muted-foreground">
            EzyCite is a free tool for searching scholarly literature, organizing a paper library,
            building citation networks, and inserting citations into Google Docs. Scholarly
            metadata is provided by{" "}
            <a
              href="https://openalex.org"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline"
            >
              OpenAlex
            </a>
            . We do not host or distribute the full text of papers.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold mb-2">3. Your account</h2>
          <p className="text-muted-foreground">
            You are responsible for activity under your account and for keeping your API tokens
            confidential. Treat tokens like passwords — anyone with your token can read your
            library. You can revoke tokens at any time in Settings.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold mb-2">4. Acceptable use</h2>
          <ul className="list-disc pl-5 space-y-2 text-muted-foreground">
            <li>Do not attempt to disrupt, overload, or gain unauthorized access to the Service.</li>
            <li>Do not scrape or bulk-download data through the Service in ways that violate our providers&apos; terms.</li>
            <li>Do not use the Service for any unlawful purpose.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-semibold mb-2">5. Citations and accuracy</h2>
          <p className="text-muted-foreground">
            Citations and bibliographies are generated automatically from metadata. While we aim
            for accuracy, formatting may contain errors — always verify citations against your
            institution&apos;s style requirements before submission. EzyCite is provided
            &quot;as is&quot; without warranties of any kind.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold mb-2">6. Limitation of liability</h2>
          <p className="text-muted-foreground">
            To the maximum extent permitted by law, EzyCite is not liable for any indirect,
            incidental, or consequential damages arising from your use of the Service, including
            loss of data or academic consequences of citation errors.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold mb-2">7. Termination</h2>
          <p className="text-muted-foreground">
            We may suspend or terminate access for violations of these terms. You may stop using
            the Service and request deletion of your data at any time.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold mb-2">8. Changes</h2>
          <p className="text-muted-foreground">
            We may update these terms; continued use after changes constitutes acceptance. Material
            changes will be reflected by the &quot;Last updated&quot; date above.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold mb-2">9. Contact</h2>
          <p className="text-muted-foreground">
            Questions: <span className="text-foreground">authryai@gmail.com</span>
          </p>
        </section>
      </div>
      </div>
    </div>
  );
}
