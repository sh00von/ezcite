"use client";

import Link from "next/link";
import { House, Warning } from "@phosphor-icons/react";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-6">
      <div className="text-center max-w-sm">
        <div className="inline-flex size-14 items-center justify-center rounded-xl bg-muted text-muted-foreground mb-6">
          <Warning className="size-6" />
        </div>
        <h1 className="text-xl font-bold tracking-tight text-foreground">
          404 — Page not found
        </h1>
        <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
          Sorry, we couldn&apos;t find the page you&apos;re looking for.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition"
        >
          <House className="size-4" />
          Go home
        </Link>
      </div>
    </div>
  );
}
