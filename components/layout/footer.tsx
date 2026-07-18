"use client";

import Image from "next/image";
import Link from "next/link";
import { Logo } from "./logo";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useSidebar } from "@/components/layout/sidebar-context";
import { useList } from "@/components/list/list-context";
import { cn } from "@/lib/utils";

const FOOTER_LINKS = [
  {
    heading: "Product",
    links: [
      { label: "Search", href: "/" },
      { label: "Library", href: "/library" },
      { label: "Google Docs Add-on", href: "/google-docs-addon" },
    ],
  },
  {
    heading: "Learn",
    links: [
      { label: "About", href: "/about" },
      { label: "Help", href: "/help" },
      { label: "Data Source", href: "/data-source" },
      { label: "Landmark Papers", href: "/papers-that-changed-the-world" },
    ],
  },
  {
    heading: "Support",
    links: [
      { label: "Contact", href: "/contact" },
      { label: "Privacy Policy", href: "/privacy" },
      { label: "Terms of Service", href: "/terms" },
    ],
  },
];

export function Footer() {
  const pathname = usePathname();
  const { collapsed } = useSidebar();
  const { count } = useList();
  const [views, setViews] = useState<number | null>(null);

  // The ListFab bar is fixed to the bottom on these pages — pad the footer
  // so the copyright line stays visible above it
  const fabVisible = count > 0 && pathname !== "/library" && !pathname.startsWith("/admin");

  useEffect(() => {
    if (pathname.startsWith("/admin")) return;
    fetch("/api/analytics/views")
      .then((res) => res.json())
      .then((data) => {
        if (typeof data.views === "number") setViews(data.views);
      })
      .catch(() => {});
  }, [pathname]);

  if (pathname.startsWith("/admin")) return null;

  return (
    <footer
      className={cn(
        "relative border-t border-border overflow-hidden bg-background",
        "transition-[margin-left] duration-200 ease-in-out",
        collapsed ? "lg:ml-[56px]" : "lg:ml-[220px]",
        fabVisible && "pb-[56px]",
      )}
    >
      {/* Decorative background elements */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-[120px] -translate-y-1/2 pointer-events-none" />
      <div className="absolute top-0 right-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-[120px] -translate-y-1/2 pointer-events-none" />
      
      <div className="relative mx-auto max-w-6xl px-4 sm:px-6 pt-16 pb-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 md:gap-6 justify-between border-b border-border/50 pb-12">
          {/* Brand & Mission */}
          <div className="md:col-span-5 lg:col-span-4 flex flex-col items-start">
            <Link href="/" className="inline-flex items-center gap-2 group">
              <Logo className="h-8 group-hover:opacity-80 transition-opacity" />
            </Link>
            <p className="mt-6 text-sm text-muted-foreground leading-relaxed max-w-sm">
              Explore the frontiers of knowledge with our advanced semantic search and citation network explorer tailored for scholarly literature. Uncover connections that matter.
            </p>
          </div>

          {/* Spacer */}
          <div className="hidden lg:block lg:col-span-2"></div>

          {/* Links */}
          <div className="md:col-span-7 lg:col-span-6 grid grid-cols-2 sm:grid-cols-3 gap-8 sm:gap-12">
            {FOOTER_LINKS.map((col) => (
              <div key={col.heading}>
                <p className="text-sm font-semibold text-foreground tracking-wider mb-6">
                  {col.heading}
                </p>
                <ul className="flex flex-col gap-3">
                  {col.links.map((link) => (
                    <li key={link.label}>
                      <Link
                        href={link.href}
                        className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground hover:translate-x-1 transition-all duration-300 group"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-8 flex flex-col-reverse sm:flex-row items-center justify-between gap-6">
          <p className="text-sm text-muted-foreground text-center sm:text-left">
            © {new Date().getFullYear()} EzyCite. All rights reserved. Developed
            by{" "}
            <a
              href="https://shovon.bd"
              target="_blank"
              rel="noopener noreferrer"
              className="text-foreground hover:text-primary transition-colors font-medium relative group inline-block"
            >
              Md. Minaruzzaman Shovon
              <span className="absolute -bottom-0.5 left-0 w-full h-[2px] bg-primary scale-x-0 group-hover:scale-x-100 origin-left transition-transform duration-300"></span>
            </a>
          </p>
          {views !== null && (
            <div className="flex items-center gap-2">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
              </span>
              <p className="text-xs text-muted-foreground font-medium">
                Searches: <span className="text-foreground">{views.toLocaleString()}</span>
              </p>
            </div>
          )}
        </div>
      </div>
    </footer>
  );
}
