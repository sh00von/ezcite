"use client";

import Link from "next/link";
import { House, Warning } from "@phosphor-icons/react";
import { PageShell } from "@/components/layout/page-shell";

export default function NotFound() {
  return (
    <PageShell title="Page Not Found">
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <div className="flex size-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground mb-6">
          <Warning className="size-6" />
        </div>
        <h1 className="text-xl font-bold tracking-tight text-foreground">
          404 - Page not found
        </h1>
        <p className="mt-2 text-xs text-muted-foreground max-w-sm">
          Sorry, we couldn’t find the page you’re looking for. It might have been moved, deleted, or never existed.
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <Link
            href="/"
            className="flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors shadow-sm"
          >
            <House className="size-4" />
            Go to Dashboard
          </Link>
        </div>
      </div>
    </PageShell>
  );
}
