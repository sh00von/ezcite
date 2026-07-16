"use client";

import { Check, LinkSimple } from "@phosphor-icons/react";
import { useState } from "react";
import { useSession } from "@/lib/auth/client";
import { useList } from "@/components/list/list-context";
import { useToast } from "@/components/ui/toast";

export function ShareCollectionButton() {
  const { data: session } = useSession();
  const { activeCollectionId } = useList();
  const toast = useToast();
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!session) return null;

  async function handleShare() {
    setLoading(true);
    try {
      const res = await fetch("/api/library/share", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ collectionId: activeCollectionId }),
      });
      const { token } = await res.json();
      const url = `${window.location.origin}/shared/${token}`;
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast("Share link copied to clipboard!", "success");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast("Failed to generate share link", "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      onClick={handleShare}
      disabled={loading}
      className="flex items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted transition-colors whitespace-nowrap disabled:opacity-50"
    >
      {copied ? (
        <>
          <Check className="size-3.5 text-green-500" />
          <span>Copied!</span>
        </>
      ) : (
        <>
          <LinkSimple className="size-3.5 text-primary" />
          <span>Share</span>
        </>
      )}
    </button>
  );
}
