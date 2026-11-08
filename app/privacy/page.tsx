import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How EzyCite collects, uses, and protects your data.",
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10">
      <div className="max-w-3xl">
        <h1 className="font-heading text-3xl font-bold text-foreground mb-2">Privacy Policy</h1>
        <p className="text-sm text-muted-foreground mb-10">Last updated: July 18, 2026</p>

        <div className="space-y-8 text-sm leading-relaxed text-foreground">
        <section>
          <h2 className="text-lg font-semibold mb-2">1. Who we are</h2>
          <p className="text-muted-foreground">
            EzyCite (&quot;we&quot;, &quot;us&quot;) is a free AI-powered literature review assistant available at{" "}
            <span className="text-foreground">ezycite.vercel.app</span>. This policy explains what data we collect and how we use it.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold mb-2">2. Data we collect</h2>
          <ul className="list-disc pl-5 space-y-2 text-muted-foreground">
            <li>
              <span className="text-foreground font-medium">Account data</span> — when you sign in
              with Google, we receive your name, email address, and profile picture. We use this
              only to identify your account.
            </li>
            <li>
              <span className="text-foreground font-medium">Library data</span> — papers you save,
              collections you create, and notes you write are stored so you can access them across
              devices.
            </li>
            <li>
              <span className="text-foreground font-medium">Usage data</span> — basic analytics
              (page views, searches) to improve the product.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-semibold mb-2">3. What we don&apos;t do</h2>
          <ul className="list-disc pl-5 space-y-2 text-muted-foreground">
            <li>We do not sell your data to anyone.</li>
            <li>We do not share personal data with third parties, except as required to operate the service (hosting, database).</li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-semibold mb-2">4. Data storage and security</h2>
          <p className="text-muted-foreground">
            Data is stored on secure cloud infrastructure (Vercel and Neon PostgreSQL). All traffic
            is encrypted with HTTPS. API tokens are hashed with SHA-256 before storage.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold mb-2">5. Data deletion</h2>
          <p className="text-muted-foreground">
            You can revoke API tokens at any time from Settings. To delete your account and all
            associated data, contact us at the email below and we will remove it within 30 days.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold mb-2">6. Changes to this policy</h2>
          <p className="text-muted-foreground">
            We may update this policy from time to time. Material changes will be reflected by the
            &quot;Last updated&quot; date at the top of this page.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold mb-2">7. Contact</h2>
          <p className="text-muted-foreground">
            Questions about this policy: <span className="text-foreground">authryai@gmail.com</span>
          </p>
        </section>
      </div>
      </div>
    </div>
  );
}
