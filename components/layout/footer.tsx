"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const FOOTER_LINKS = [
  {
    heading: "Product",
    links: [
      { label: "Search", href: "/" },
      { label: "My List", href: "/list" },
    ],
  },
  {
    heading: "Resources",
    links: [
      { label: "Semantic Search API", href: "#" },
      { label: "Documentation", href: "#" },
      { label: "Changelog", href: "#" },
    ],
  },
  {
    heading: "Legal",
    links: [
      { label: "Privacy Policy", href: "#" },
      { label: "Terms of Service", href: "#" },
    ],
  },
];

export function Footer() {
  const pathname = usePathname();
  const [views, setViews] = useState<number | null>(null);

  useEffect(() => {
    if (pathname.startsWith("/admin")) return;
    fetch("/api/analytics/views")
      .then((res) => res.json())
      .then((data) => {
        if (typeof data.views === "number") {
          setViews(data.views);
        }
      })
      .catch(() => {});
  }, [pathname]);

  if (pathname.startsWith("/admin")) return null;

  return (
    <footer className="border-t border-border bg-card/50">
      <div className="mx-auto max-w-6xl px-6 py-12">
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
          {/* Brand column */}
          <div className="col-span-2 sm:col-span-1">
            <Link href="/" className="flex items-center group">
              <Image
                src="/logo.png"
                alt="EzCite"
                width={110}
                height={30}
                className="h-7 w-auto"
              />
            </Link>
            <p className="mt-3 text-xs text-muted-foreground leading-relaxed max-w-[200px]">
              Your personal, proprietary semantic search platform for literature review.
            </p>
          </div>

          {/* Link columns */}
          {FOOTER_LINKS.map((col) => (
            <div key={col.heading}>
              <h4 className="text-xs font-semibold text-foreground uppercase tracking-wider">
                {col.heading}
              </h4>
              <ul className="mt-3 flex flex-col gap-2">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom bar */}
        <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-border pt-6">
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} EzCite. All rights reserved.
          </p>
          <div className="flex items-center gap-4">
            {views !== null && (
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground font-mono">
                Total views: {views.toLocaleString()}
              </span>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}
