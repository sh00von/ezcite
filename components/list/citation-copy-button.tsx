"use client";

import { Check, Copy, Quotes } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import { formatCitation, generateBibTeX } from "@/lib/citation";
import type { Work } from "@/lib/types";
import { cn } from "@/lib/utils";

const FORMATS = [
  { key: "apa", label: "APA" },
  { key: "mla", label: "MLA" },
  { key: "chicago", label: "Chicago" },
  { key: "bibtex", label: "BibTeX" },
] as const;

type Format = (typeof FORMATS)[number]["key"];

export function CitationCopyButton({ work }: { work: Work }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState<Format | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  function getText(fmt: Format) {
    if (fmt === "bibtex") return generateBibTeX(work);
    return formatCitation(work, fmt);
  }

  async function copy(fmt: Format) {
    await navigator.clipboard.writeText(getText(fmt));
    setCopied(fmt);
    setTimeout(() => {
      setCopied(null);
      setOpen(false);
    }, 1200);
  }

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        title="Copy citation"
        onClick={() => setOpen((o) => !o)}
        className="inline-flex size-9 items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition"
      >
        <Quotes className="size-3.5" />
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-1 z-50 w-36 rounded-xl border border-border bg-popover shadow-overlay p-1">
          {FORMATS.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              onClick={() => copy(key)}
              className={cn(
                "flex w-full items-center justify-between gap-2 rounded-md px-3 py-1.5 text-xs font-medium transition",
                copied === key
                  ? "bg-primary/10 text-primary"
                  : "text-foreground hover:bg-muted",
              )}
            >
              {label}
              {copied === key ? (
                <Check className="size-3 text-primary" weight="bold" />
              ) : (
                <Copy className="size-3 text-muted-foreground" />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
