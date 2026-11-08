import type { Metadata } from "next";
import { Geist, Geist_Mono, Bricolage_Grotesque } from "next/font/google";
import { Suspense } from "react";
import { cookies, headers } from "next/headers";
import "./globals.css";
import { AuthButton } from "@/components/auth/auth-button";
import { SidebarAuthButton } from "@/components/auth/sidebar-auth-button";
import { GoogleOneTap } from "@/components/auth/google-one-tap";
import { Footer } from "@/components/layout/footer";
import { LazyOverlays } from "@/components/layout/lazy-overlays";
import { MainWrapper } from "@/components/layout/main-wrapper";
import { Nav } from "@/components/layout/nav";
import { SidebarProvider } from "@/components/layout/sidebar-context";
import { ListProvider } from "@/components/list/list-context";
import { DialogProvider } from "@/components/ui/prompt";
import { ToastProvider } from "@/components/ui/toast";
import { ThemeProvider } from "@/components/layout/theme-provider";
import { ThemeScript } from "@/components/layout/theme-script";
import { cn } from "@/lib/utils";
import { NuqsAdapter } from "nuqs/adapters/next/app";

// Single Roboto instance covers all weights used by body and headings.
// Two separate Roboto() calls would each produce their own <link> tag and download
// duplicate subsets for the overlapping weights (400, 500, 700).
const geist = Geist({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
});

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-heading",
  display: "swap",
});

const SITE_URL =
  process.env.NEXT_PUBLIC_APP_URL || "https://ezycite.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "EzyCite — AI-Powered Literature Review Assistant",
    template: "%s | EzyCite",
  },
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
  },
  description:
    "AI-powered literature review assistant. Search 250M+ papers, get instant AI summaries, map citation networks, and export references in any format — all free.",
  keywords: [
    "academic search",
    "AI literature review assistant",
    "literature review",
    "citation network",
    "scholarly search",
    "research papers",
    "BibTeX export",
    "semantic search",
    "OpenAlex",
    "bibliography",
    "citation graph",
    "paper discovery",
  ],
  authors: [{ name: "EzyCite" }],
  creator: "EzyCite",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: SITE_URL,
    siteName: "EzyCite",
    title: "EzyCite — AI-Powered Literature Review Assistant",
    description:
      "Search 250M+ scholarly papers, build citation networks, and export references in APA, BibTeX, RIS and more.",
    images: [
      {
        url: `${SITE_URL}/banner.png`,
        width: 1200,
        height: 630,
        alt: "EzyCite — AI-Powered Literature Review Assistant",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "EzyCite — AI-Powered Literature Review Assistant",
    description:
      "Search 250M+ scholarly papers, build citation networks, and export references in APA, BibTeX, RIS and more.",
    images: [`${SITE_URL}/banner.png`],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  const sidebarCookie = cookieStore.get("sidebar_collapsed")?.value;
  const defaultCollapsed =
    sidebarCookie === undefined ? true : sidebarCookie === "1";

  return (
    <html
      lang="en"
      // ThemeScript adds the `dark` class before hydration; that's intended.
      suppressHydrationWarning
      className={cn(
        "h-full antialiased",
        geist.variable,
        geistMono.variable,
        bricolage.variable,
      )}
    >
      <head>
        <ThemeScript nonce={nonce} />
      </head>
      <body className="min-h-full bg-background text-foreground overflow-x-hidden">
        <NuqsAdapter>
          <ThemeProvider>
            <ToastProvider>
              <DialogProvider>
                <ListProvider>
                  <SidebarProvider defaultCollapsed={defaultCollapsed}>
                    <div className="flex flex-col flex-1 w-full min-h-screen">
                      <GoogleOneTap />
                      <Suspense fallback={null}>
                        <Nav
                          authButton={<AuthButton />}
                          sidebarAuthButton={<SidebarAuthButton />}
                        />
                      </Suspense>
                      <MainWrapper>{children}</MainWrapper>
                      <Footer />
                      <LazyOverlays />
                    </div>
                  </SidebarProvider>
                </ListProvider>
              </DialogProvider>
            </ToastProvider>
          </ThemeProvider>
        </NuqsAdapter>
      </body>
    </html>
  );
}
