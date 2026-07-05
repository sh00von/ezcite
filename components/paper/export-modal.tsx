"use client";

import { useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import { DownloadSimple, CopySimple, Check } from "@phosphor-icons/react";
import { formatCitation, generateBibTeX, generateRIS } from "@/lib/storage";
import { useToast } from "@/components/ui/toast";
import type { Work } from "@/lib/types";

interface ExportModalProps {
  work: Work;
  open: boolean;
  onClose: () => void;
}

type Format = "apa" | "mla" | "chicago" | "bibtex" | "ris";

export function ExportModal({ work, open, onClose }: ExportModalProps) {
  const toast = useToast();
  const [format, setFormat] = useState<Format>("apa");
  const [copied, setCopied] = useState(false);

  function getFormatted() {
    if (format === "bibtex") return generateBibTeX(work);
    if (format === "ris") return generateRIS(work);
    return formatCitation(work, format);
  }

  async function handleCopy() {
    await navigator.clipboard.writeText(getFormatted());
    setCopied(true);
    toast("Copied to clipboard", "success");
    setTimeout(() => setCopied(false), 2000);
  }

  function handleDownload() {
    const content = getFormatted();
    let mimeType = "text/plain";
    let extension = "txt";
    if (format === "bibtex") {
      mimeType = "text/x-bibtex";
      extension = "bib";
    } else if (format === "ris") {
      mimeType = "application/x-research-info-systems";
      extension = "ris";
    }

    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `citation-${format}-${work.id.split("/").pop()}.${extension}`;
    a.click();
    URL.revokeObjectURL(url);
    toast("Citation downloaded", "success");
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Export Citation"
      description={work.display_name || work.title}
    >
      <div className="flex flex-col gap-4 mt-2">
        <div>
          <label className="text-[11px] font-medium text-muted-foreground mb-1.5 block">
            Format
          </label>
          <div className="flex flex-wrap gap-1 rounded-lg border border-border p-0.5 bg-muted/30">
            {(["apa", "mla", "chicago", "bibtex", "ris"] as Format[]).map(
              (f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFormat(f)}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold uppercase transition-all ${
                    format === f
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {f}
                </button>
              ),
            )}
          </div>
        </div>

        <div className="relative">
          <pre className="rounded-lg bg-muted/40 p-3 text-xs text-foreground/80 leading-relaxed whitespace-pre-wrap max-h-40 overflow-y-auto border border-border font-mono">
            {getFormatted()}
          </pre>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:bg-muted transition-colors"
          >
            Close
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          >
            {copied ? (
              <Check className="size-3.5 text-emerald-600" />
            ) : (
              <CopySimple className="size-3.5" />
            )}
            {copied ? "Copied" : "Copy"}
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            <DownloadSimple className="size-3.5" />
            Download
          </button>
        </div>
      </div>
    </Dialog>
  );
}
