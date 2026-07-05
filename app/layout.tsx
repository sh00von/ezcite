import type { Metadata } from "next";
import { Inter, Nunito } from "next/font/google";
import "./globals.css";
import { AnalyticsTracker } from "@/components/analytics-tracker";
import { Footer } from "@/components/layout/footer";
import { MainWrapper } from "@/components/layout/main-wrapper";
import { Nav } from "@/components/layout/nav";
import { SidebarProvider } from "@/components/layout/sidebar-context";
import { ListProvider } from "@/components/list/list-context";
import { ListFab } from "@/components/list/list-fab";
import { PaperDrawer } from "@/components/paper/paper-drawer";
import { DialogProvider } from "@/components/ui/prompt";
import { ToastProvider } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

// Body text uses Nunito; headings use Inter.
const nunito = Nunito({ subsets: ["latin"], variable: "--font-sans" });
const inter = Inter({ subsets: ["latin"], variable: "--font-heading" });

export const metadata: Metadata = {
  title: "EzCite — Literature Review",
  description: "Search, save, and organize academic papers with OpenAlex.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={cn("h-full antialiased", nunito.variable, inter.variable)}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                if (localStorage.getItem('theme') === 'dark' || (!localStorage.getItem('theme') && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
                  document.documentElement.classList.add('dark');
                } else {
                  document.documentElement.classList.remove('dark');
                }
              } catch (_) {}
            `,
          }}
        />
      </head>
      <body className="min-h-full bg-background text-foreground">
        <ToastProvider>
          <DialogProvider>
            <ListProvider>
              <SidebarProvider>
                <AnalyticsTracker />
                <Nav />
                <MainWrapper>{children}</MainWrapper>
                <Footer />
                <ListFab />
                <PaperDrawer />
              </SidebarProvider>
            </ListProvider>
          </DialogProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
