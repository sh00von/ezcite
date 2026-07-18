"use client";

import { useEffect, useState } from "react";
import { Copy, Trash, Eye, EyeSlash, ArrowsClockwise, CheckCircle } from "@phosphor-icons/react";

interface TokenInfo {
  id: string;
  label: string;
  createdAt: string;
  lastUsedAt: string | null;
}

export default function SettingsPage() {
  const [token, setToken] = useState<TokenInfo | null>(null);
  const [rawToken, setRawToken] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [revoking, setRevoking] = useState(false);

  useEffect(() => {
    fetch("/api/settings/tokens")
      .then((r) => r.json())
      .then((data) => {
        setToken(data[0] ?? null);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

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

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-6">

      {/* Page header */}
      <div className="mb-8 pb-4 border-b border-border">
        <h1 className="font-heading text-2xl font-bold text-foreground">Settings</h1>
        <p className="text-sm text-muted-foreground mt-1">Manage your EzyCite account and integrations.</p>
      </div>

      {/* Google Docs Add-on section */}
      <section className="max-w-2xl">
        <h2 className="text-sm font-semibold text-foreground uppercase tracking-wide mb-4">
          Google Docs Add-on
        </h2>

        <p className="text-sm text-muted-foreground mb-6 leading-relaxed">
          Use this token to connect the EzyCite Google Docs add-on to your library.
          Treat it like a password — anyone with this token can read your library.{" "}
          <a href="/google-docs-addon" className="text-primary hover:underline">
            Learn more about the add-on →
          </a>
        </p>

        {loading ? (
          <div className="h-10 w-full rounded-lg bg-muted animate-pulse" />
        ) : token ? (
          <div className="space-y-3">
            {/* Token row */}
            <div className="flex items-center gap-2">
              <div className="flex-1 flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2.5 font-mono text-sm">
                <span className="flex-1 truncate text-foreground">
                  {rawToken
                    ? revealed ? rawToken : rawToken.slice(0, 8) + "•".repeat(24)
                    : `ezc_${token.id}${"•".repeat(24)}`}
                </span>
                {rawToken && (
                  <button
                    onClick={() => setRevealed((v) => !v)}
                    className="text-muted-foreground hover:text-foreground transition-colors shrink-0"
                    title={revealed ? "Hide token" : "Show token"}
                  >
                    {revealed ? <EyeSlash className="size-4" /> : <Eye className="size-4" />}
                  </button>
                )}
              </div>
              {rawToken && (
                <button
                  onClick={copy}
                  className="flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-2.5 text-sm font-medium text-foreground hover:bg-muted transition-colors shrink-0"
                >
                  {copied ? <CheckCircle className="size-4 text-emerald-500" /> : <Copy className="size-4" />}
                  {copied ? "Copied!" : "Copy"}
                </button>
              )}
            </div>

            {/* One-time warning */}
            {rawToken && (
              <p className="text-xs text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-lg px-3 py-2">
                Copy this token now — it won't be shown again after you leave this page.
              </p>
            )}

            {/* Meta + actions */}
            <div className="flex items-center justify-between text-xs text-muted-foreground pt-1">
              <span>
                Created {new Date(token.createdAt).toLocaleDateString()}&nbsp;·&nbsp;
                {token.lastUsedAt ? `Last used ${new Date(token.lastUsedAt).toLocaleDateString()}` : "Never used"}
              </span>
              <div className="flex items-center gap-3">
                <button
                  onClick={generate}
                  disabled={generating}
                  className="flex items-center gap-1 hover:text-foreground transition-colors disabled:opacity-50"
                >
                  <ArrowsClockwise className={`size-3.5 ${generating ? "animate-spin" : ""}`} />
                  Regenerate
                </button>
                <button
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
              onClick={generate}
              disabled={generating}
              className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-60"
            >
              <ArrowsClockwise className={`size-4 ${generating ? "animate-spin" : ""}`} />
              {generating ? "Generating…" : "Generate Token"}
            </button>
          </div>
        )}

        {/* Divider */}
        <div className="border-t border-border mt-8 pt-6">
          <h3 className="text-sm font-semibold text-foreground mb-4">How to set up the add-on</h3>
          <ol className="space-y-3 text-sm text-muted-foreground">
            <li className="flex gap-3">
              <span className="shrink-0 size-5 rounded-full bg-muted flex items-center justify-center text-[11px] font-bold text-foreground">1</span>
              Generate a token above and copy it.
            </li>
            <li className="flex gap-3">
              <span className="shrink-0 size-5 rounded-full bg-muted flex items-center justify-center text-[11px] font-bold text-foreground">2</span>
              Open Google Docs and go to <span className="font-medium text-foreground mx-1">Extensions → EzyCite → Open</span>.
            </li>
            <li className="flex gap-3">
              <span className="shrink-0 size-5 rounded-full bg-muted flex items-center justify-center text-[11px] font-bold text-foreground">3</span>
              Paste your token in the sidebar and click <span className="font-medium text-foreground mx-1">Connect</span>.
            </li>
            <li className="flex gap-3">
              <span className="shrink-0 size-5 rounded-full bg-muted flex items-center justify-center text-[11px] font-bold text-foreground">4</span>
              Your saved papers will appear. Click any paper to insert a citation at your cursor.
            </li>
          </ol>
        </div>
      </section>
    </div>
  );
}
