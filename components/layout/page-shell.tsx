"use client";

import { CaretRight } from "@phosphor-icons/react";
import Link from "next/link";

interface Crumb {
  label: string;
  href?: string;
}

interface PageShellProps {
  title: string;
  description?: React.ReactNode;
  breadcrumbs?: Crumb[];
  actions?: React.ReactNode;
  children: React.ReactNode;
  /** Max content width. Defaults to 5xl. */
  width?: "3xl" | "4xl" | "5xl" | "6xl" | "full";
}

const WIDTHS = {
  "3xl": "max-w-3xl",
  "4xl": "max-w-4xl",
  "5xl": "max-w-5xl",
  "6xl": "max-w-6xl",
  full: "max-w-none",
} as const;

export function PageShell({
  title,
  description,
  breadcrumbs,
  actions,
  children,
  width = "6xl",
}: PageShellProps) {
  return (
    <div className="min-h-screen bg-background">
      {/* Page header */}
      <header className="border-b border-border/50 bg-card/50">
        <div className={`mx-auto ${WIDTHS[width]} px-4 sm:px-6`}>
          {breadcrumbs && breadcrumbs.length > 0 && (
            <nav className="flex items-center gap-1 pt-4 text-xs text-muted-foreground">
              {breadcrumbs.map((c, i) => (
                <span key={i} className="flex items-center gap-1">
                  {i > 0 && (
                    <CaretRight className="size-3 text-muted-foreground/40" />
                  )}
                  {c.href ? (
                    <Link
                      href={c.href}
                      className="hover:text-primary transition-colors font-medium"
                    >
                      {c.label}
                    </Link>
                  ) : (
                    <span className="text-foreground/75 font-semibold">
                      {c.label}
                    </span>
                  )}
                </span>
              ))}
            </nav>
          )}
          <div className="flex flex-col gap-4 py-4 sm:py-6">
            <div className="min-w-0 max-w-4xl">
              <h1 className="font-heading text-xl sm:text-2xl lg:text-[1.75rem] font-bold leading-snug tracking-tight text-foreground text-balance">
                {title}
              </h1>
              {description && (
                <div className="mt-2 text-sm text-muted-foreground">
                  {description}
                </div>
              )}
            </div>
            {actions && (
              <div className="flex flex-wrap items-center gap-2">{actions}</div>
            )}
          </div>
        </div>
      </header>

      {/* Content */}
      <div className={`mx-auto ${WIDTHS[width]} px-4 sm:px-6 py-6 sm:py-8`}>{children}</div>
    </div>
  );
}
