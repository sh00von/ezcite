"use client";

import {
  ArrowsClockwise,
  CheckCircle,
  Copy,
  Eye,
  EyeSlash,
  GearSix,
  Key,
  Trash,
} from "@phosphor-icons/react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { signIn, useSession } from "@/lib/auth/client";

interface TokenInfo {
  id: string;
  label: string;
  createdAt: string;
  lastUsedAt: string | null;
}

export default function SettingsPage() {
  const { data: session, isPending } = useSession();
  const [token, setToken] = useState<TokenInfo | null>(null);
  const [rawToken, setRawToken] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [revoking, setRevoking] = useState(false);

  useEffect(() => {
    if (!session) return;
    fetch("/api/settings/tokens")
      .then((r) => r.json())
      .then((data) => {
        setToken(data[0] ?? null);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [session]);

  async function generate() {
    setGenerating(true);
    setRawToken(null);
    const res = await fetch("/api/settings/tokens", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ label: "Google Docs Add-on" }),
    });
    const data = await res.json();
    setToken({ id: data.id, label: "Google Docs Add-on", createdAt: new Date().toISOString(), lastUsedAt: null });
    setRawToken(data.raw);
    setRevealed(true);
    setGenerating(false);
  }

  async function revoke() {
    if (!token) return;
    if (!confirm("Revoke this token? The Google Docs add-on will stop working until you generate a new one.")) return;
    setRevoking(true);
    await fetch("/api/settings/tokens", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: token.id }),
    });
    setToken(null);
    setRawToken(null);
    setRevealed(false);
    setRevoking(false);
  }

  async function copy() {
    if (!rawToken) return;
    await navigator.clipboard.writeText(rawToken);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  // ── Auth gate ────────────────────────────────────────────────────────────
  if (!isPending && !session) {
    return (
      <div className="min-h-[75vh] flex flex-col items-center justify-center px-6 text-center gap-5">
        <div className="flex size-14 items-center justify-center rounded-2xl border border-border bg-muted">
          <GearSix className="size-7 text-muted-foreground" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-foreground mb-1">Sign in to access Settings</h2>
          <p className="text-sm text-muted-foreground">Manage your API tokens and integrations.</p>
        </div>
        <button
          type="button"
          onClick={() => signIn.social({ provider: "google", callbackURL: "/settings" })}
          className="rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"
        >
          Sign in with Google
        </button>
      </div>
    );
  }

  return (
    <div className="bg-background">
      {/* ── Hero ── */}
      <section className="border-b border-border">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10 sm:py-14">
          <p className="text-[11px] font-bold text-primary uppercase tracking-[0.15em] mb-3">Settings</p>
          <h1 className="font-heading text-[1.75rem] sm:text-[2.25rem] font-extrabold tracking-tight text-foreground leading-tight mb-2">
            Account & Integrations
          </h1>
          <p className="text-[15px] text-muted-foreground max-w-xl">
            Manage your EzyCite API tokens and connect external tools like the Google Docs add-on.
          </p>
        </div>
      </section>

      {/* ── Content ── */}
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10">
        <div className="grid lg:grid-cols-3 gap-10">

          {/* Left: token manager */}
          <div className="lg:col-span-2">
            <div className="flex items-center gap-2 mb-1">
              <Key className="size-4 text-primary" />
              <h2 className="text-sm font-semibold text-foreground">Google Docs Add-on Token</h2>
            </div>
            <p className="text-[13px] text-muted-foreground mb-6 leading-relaxed">
              Use this token to link the EzyCite Google Docs add-on to your library.
              Treat it like a password — anyone with it can read your library.{" "}
              <Link href="/google-docs-addon" className="text-primary hover:underline">
                Learn more →
              </Link>
            </p>

            {isPending || (session && loading) ? (
              <div className="h-10 w-full rounded-lg bg-muted animate-pulse" />
            ) : token ? (
              <div className="space-y-3">
                {/* Token row */}
                <div className="flex items-center gap-2">
                  <div className="flex-1 flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2.5 font-mono text-sm min-w-0">
                    <span className="flex-1 truncate text-foreground">
                      {rawToken
                        ? revealed ? rawToken : rawToken.slice(0, 8) + "•".repeat(24)
                        : `ezc_${token.id}${"•".repeat(24)}`}
                    </span>
                    {rawToken && (
                      <button
                        type="button"
                        onClick={() => setRevealed((v) => !v)}
                        className="text-muted-foreground hover:text-foreground transition-colors shrink-0"
                        title={revealed ? "Hide" : "Show"}
                      >
                        {revealed ? <EyeSlash className="size-4" /> : <Eye className="size-4" />}
                      </button>
                    )}
                  </div>
                  {rawToken && (
                    <button
                      type="button"
                      onClick={copy}
                      className="flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-2.5 text-sm font-medium text-foreground hover:bg-muted transition-colors shrink-0"
                    >
                      {copied ? <CheckCircle className="size-4 text-emerald-500" /> : <Copy className="size-4" />}
                      {copied ? "Copied!" : "Copy"}
                    </button>
                  )}
                </div>

                {rawToken && (
                  <p className="text-xs text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-lg px-3 py-2">
                    Copy this token now — it won&apos;t be shown again after you leave this page.
                  </p>
                )}

                <div className="flex items-center justify-between text-xs text-muted-foreground pt-1">
                  <span>
                    Created {new Date(token.createdAt).toLocaleDateString()} ·{" "}
                    {token.lastUsedAt ? `Last used ${new Date(token.lastUsedAt).toLocaleDateString()}` : "Never used"}
                  </span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={generate}
                      disabled={generating}
                      className="flex items-center gap-1 hover:text-foreground transition-colors disabled:opacity-50"
                    >
                      <ArrowsClockwise className={`size-3.5 ${generating ? "animate-spin" : ""}`} />
                      Regenerate
                    </button>
                    <button
                      type="button"
                      onClick={revoke}
                      disabled={revoking}
                      className="flex items-center gap-1 text-destructive hover:text-destructive/70 transition-colors disabled:opacity-50"
                    >
                      <Trash className="size-3.5" />
                      Revoke
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground">No token generated yet.</p>
                <button
                  type="button"
                  onClick={generate}
                  disabled={generating}
                  className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-60"
                >
                  <ArrowsClockwise className={`size-4 ${generating ? "animate-spin" : ""}`} />
                  {generating ? "Generating…" : "Generate Token"}
                </button>
              </div>
            )}
          </div>

          {/* Right: setup guide */}
          <div className="rounded-xl border border-border bg-card/40 p-5">
            <h3 className="text-sm font-semibold text-foreground mb-4">How to set up</h3>
            <ol className="space-y-4">
              {[
                "Generate a token above and copy it.",
                <>Open Google Docs → <span className="font-medium text-foreground">Extensions → EzyCite → Open</span>.</>,
                <>Paste your token and click <span className="font-medium text-foreground">Connect</span>.</>,
                "Your saved papers appear. Click any paper to insert a citation.",
              ].map((step, i) => (
                <li key={i} className="flex gap-3 text-[13px] text-muted-foreground leading-relaxed">
                  <span className="shrink-0 flex size-5 items-center justify-center rounded-full bg-primary/10 text-primary text-[11px] font-bold mt-0.5">
                    {i + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
            <div className="mt-5 pt-4 border-t border-border">
              <Link
                href="/google-docs-addon"
                className="text-[13px] font-medium text-primary hover:underline"
              >
                Full add-on guide →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
