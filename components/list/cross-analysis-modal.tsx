"use client";

import { ArrowCounterClockwise, Check, Copy, DownloadSimple, Sparkle, SpinnerGap, X } from "@phosphor-icons/react";
import { useState, useEffect, useRef } from "react";
import dynamic from "next/dynamic";
const ReactMarkdown = dynamic(() => import("react-markdown"));
import type { SavedPaper, Work } from "@/lib/types";
import { trackEvent } from "@/hooks/use-analytics";

interface Usage {
  used: number;
  remaining: number;
  limit: number;
}

function buildApa(w: Work): string {
  const authors = (w.authorships ?? [])
    .slice(0, 6)
    .map((a) => {
      const parts = a.author.display_name.split(" ");
      const last = parts.pop() ?? a.author.display_name;
      const initials = parts.map((p) => p[0] + ".").join(" ");
      return initials ? `${last}, ${initials}` : last;
    })
    .join(", ");
  const et = (w.authorships?.length ?? 0) > 6 ? ", et al." : "";
  const year = w.publication_year ? `(${w.publication_year})` : "";
  const title = w.display_name || w.title || "Untitled";
  const journal = w.primary_location?.source?.display_name ?? "";
  const doi = w.doi ? `https://doi.org/${w.doi}` : "";
  return [authors + et, year, title + ".", journal ? `${journal}.` : "", doi]
    .filter(Boolean)
    .join(" ");
}

function buildExportText(papers: SavedPaper[], markdown: string): string {
  const citations = papers
    .slice(0, 15)
    .filter((sp) => sp.work.abstract_inverted_index)
    .map((sp, i) => `[${i + 1}] ${buildApa(sp.work)}`)
    .join("\n");

  return `# Cross-Analysis Report\n\n## Analysed Papers\n\n${citations}\n\n---\n\n${markdown}`;
}

function reconstructAbstract(invertedIndex: Record<string, number[]>): string {
  if (!invertedIndex) return "";
  const words: { word: string; pos: number }[] = [];
  for (const [word, positions] of Object.entries(invertedIndex)) {
    for (const pos of positions) words.push({ word, pos });
  }
  words.sort((a, b) => a.pos - b.pos);
  return words.map((w) => w.word).join(" ");
}

export function CrossAnalysisModal({
  papers,
  open,
  onClose,
}: {
  papers: SavedPaper[];
  open: boolean;
  onClose: () => void;
}) {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [usage, setUsage] = useState<Usage | null>(null);
  const [copied, setCopied] = useState(false);
  const [statusIdx, setStatusIdx] = useState(0);
  const [progress, setProgress] = useState(0);
  const statusTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const progressTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const LOADING_STEPS = [
    { icon: "📄", text: "Reading abstracts…" },
    { icon: "🔍", text: "Identifying key themes…" },
    { icon: "🧩", text: "Mapping research methods…" },
    { icon: "📊", text: "Comparing findings across papers…" },
    { icon: "🔗", text: "Detecting citation patterns…" },
    { icon: "⚗️",  text: "Synthesising common conclusions…" },
    { icon: "📝", text: "Drafting cross-analysis report…" },
    { icon: "✨", text: "Polishing the output…" },
  ];

  useEffect(() => {
    if (loading) {
      setStatusIdx(0);
      setProgress(0);

      // Cycle status messages
      statusTimerRef.current = setInterval(() => {
        setStatusIdx((i) => (i + 1) % LOADING_STEPS.length);
      }, 2500);

      // Smooth progress bar — fills to ~90% over 18s, stalls until done
      const DURATION = 18000;
      const TICK = 80;
      let elapsed = 0;
      progressTimerRef.current = setInterval(() => {
        elapsed += TICK;
        // Ease-out curve: fast start, slows near 90%
        const pct = 90 * (1 - Math.exp(-3 * (elapsed / DURATION)));
        setProgress(Math.min(pct, 90));
      }, TICK);
    } else {
      // Clear timers and snap progress to 100 on completion
      if (statusTimerRef.current) clearInterval(statusTimerRef.current);
      if (progressTimerRef.current) clearInterval(progressTimerRef.current);
      if (result) setProgress(100);
    }
    return () => {
      if (statusTimerRef.current) clearInterval(statusTimerRef.current);
      if (progressTimerRef.current) clearInterval(progressTimerRef.current);
    };
  }, [loading]);

  useEffect(() => {
    if (open) fetchUsage();
  }, [open]);

  async function fetchUsage() {
    try {
      const r = await fetch("/api/library/cross-analysis");
      if (r.ok) setUsage(await r.json());
    } catch {
      // ignore
    }
  }

  async function handleAnalyze() {
    if (papers.length === 0) return;

    const payload = papers
      .slice(0, 15)
      .map((sp) => {
        const w = sp.work;
        return {
          title: w.display_name || w.title,
          authors: w.authorships?.map((a) => a.author.display_name).join(", "),
          year: w.publication_year,
          abstract: w.abstract_inverted_index
            ? reconstructAbstract(w.abstract_inverted_index)
            : "",
        };
      })
      .filter((p) => p.abstract);

    if (payload.length === 0) {
      setError("None of the selected papers have an abstract available for synthesis.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/library/cross-analysis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ papers: payload }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to generate cross-analysis");
      setResult(data.markdown);
      trackEvent("cross_analysis_generate", { paperCount: payload.length });
      fetchUsage();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  function handleReset() {
    setResult(null);
    setError(null);
  }

  async function handleCopy() {
    if (!result) return;
    await navigator.clipboard.writeText(buildExportText(papers, result));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function handleExport() {
    if (!result) return;
    const text = buildExportText(papers, result);
    const blob = new Blob([text], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "cross-analysis.md";
    a.click();
    URL.revokeObjectURL(url);
    trackEvent("cross_analysis_export", { paperCount: papers.length });
  }

  if (!open) return null;

  const paperCount = Math.min(papers.length, 15);

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-[100] bg-black/20 animate-in fade-in duration-150"
        onClick={onClose}
      />

      {/* Drawer panel */}
      <div className="fixed inset-y-0 right-0 z-[101] flex w-full max-w-2xl flex-col border-l border-border bg-card animate-in slide-in-from-right duration-150 ease-out">

        {/* Header */}
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-border px-4">
          <div className="flex items-center gap-2">
            <Sparkle className="size-4 text-primary" weight="fill" />
            <h2 className="text-sm font-semibold text-foreground">Cross-Analysis</h2>
            {usage && (
              <span className={`ml-1 rounded-full px-2 py-0.5 text-xs font-medium ${
                usage.remaining === 0 ? "bg-destructive/10 text-destructive" :
                usage.remaining <= 1 ? "bg-amber-500/10 text-amber-600" :
                "bg-muted text-muted-foreground"
              }`}>
                {usage.remaining}/{usage.limit} left today
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">

          {/* Idle state */}
          {!result && !loading && !error && (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="mb-4 flex size-14 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Sparkle className="size-7" weight="fill" />
              </div>
              <h3 className="mb-1 text-base font-semibold text-foreground">
                Analyze {paperCount} paper{paperCount !== 1 ? "s" : ""}
              </h3>
              <p className="mb-6 max-w-sm text-sm text-muted-foreground leading-relaxed">
                Compare themes, methods, and findings across your selected papers and get a structured cross-analysis report.
              </p>
              {usage?.remaining === 0 ? (
                <p className="text-sm font-medium text-destructive">
                  Daily limit reached. Try again tomorrow.
                </p>
              ) : (
                <button
                  type="button"
                  onClick={handleAnalyze}
                  className="flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
                >
                  <Sparkle className="size-3.5" weight="fill" />
                  Run Cross-Analysis
                </button>
              )}
            </div>
          )}

          {/* Loading state */}
          {loading && (
            <div className="flex flex-col items-center justify-center py-16 gap-6 px-4">
              {/* Animated icon */}
              <div className="relative flex size-14 items-center justify-center rounded-xl bg-primary/10">
                <Sparkle className="size-7 text-primary animate-pulse" weight="fill" />
                <span className="absolute inset-0 rounded-xl ring-2 ring-primary/30 animate-ping" />
              </div>

              {/* Cycling status */}
              <div className="text-center min-h-[44px] flex flex-col items-center gap-1">
                <p
                  key={statusIdx}
                  className="text-sm font-medium text-foreground animate-fade-in-up"
                >
                  <span className="mr-1.5">{LOADING_STEPS[statusIdx].icon}</span>
                  {LOADING_STEPS[statusIdx].text}
                </p>
                <p className="text-xs text-muted-foreground">
                  Analysing {Math.min(papers.length, 15)} paper{papers.length !== 1 ? "s" : ""} · may take ~20 s
                </p>
              </div>

              {/* Progress bar */}
              <div className="w-full max-w-xs">
                <div className="h-1 w-full rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-full rounded-full bg-primary transition-all duration-100 ease-out"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <div className="mt-1.5 flex justify-between text-[10px] text-muted-foreground">
                  <span>Step {Math.min(statusIdx + 1, LOADING_STEPS.length)}/{LOADING_STEPS.length}</span>
                  <span>{Math.round(progress)}%</span>
                </div>
              </div>
            </div>
          )}

          {/* Error state */}
          {error && !loading && (
            <div className="rounded-lg border border-destructive/20 bg-destructive/5 p-4">
              <p className="text-sm text-destructive">{error}</p>
              <button
                type="button"
                onClick={handleReset}
                className="mt-3 flex items-center gap-1.5 text-sm font-medium text-foreground hover:text-primary transition-colors"
              >
                <ArrowCounterClockwise className="size-3.5" />
                Try again
              </button>
            </div>
          )}

          {/* Result */}
          {result && !loading && (
            <div className="prose prose-sm prose-neutral dark:prose-invert max-w-none
              [&_h1]:text-base [&_h1]:font-semibold [&_h1]:text-foreground [&_h1]:mt-6 [&_h1]:mb-2
              [&_h2]:text-sm [&_h2]:font-semibold [&_h2]:uppercase [&_h2]:tracking-wider [&_h2]:text-muted-foreground [&_h2]:mt-6 [&_h2]:mb-2
              [&_h3]:text-sm [&_h3]:font-semibold [&_h3]:text-foreground [&_h3]:mt-4 [&_h3]:mb-1
              [&_p]:text-sm [&_p]:text-foreground [&_p]:leading-relaxed
              [&_li]:text-sm [&_li]:text-foreground [&_li]:leading-relaxed
              [&_strong]:font-semibold [&_strong]:text-foreground
            ">
              <ReactMarkdown>{result}</ReactMarkdown>
            </div>
          )}
        </div>

        {/* Footer — only when result is ready */}
        {result && !loading && (
          <div className="flex shrink-0 items-center justify-between border-t border-border px-4 py-3">
            <button
              type="button"
              onClick={handleReset}
              className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            >
              <ArrowCounterClockwise className="size-3.5" />
              New analysis
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              >
                {copied ? (
                  <Check className="size-3.5 text-emerald-500" />
                ) : (
                  <Copy className="size-3.5" />
                )}
                {copied ? "Copied!" : "Copy"}
              </button>
              <button
                type="button"
                onClick={handleExport}
                className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              >
                <DownloadSimple className="size-3.5" />
                Export .md
              </button>
              <button
                type="button"
                onClick={onClose}
                className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
