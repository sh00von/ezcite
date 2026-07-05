import type { Metadata } from "next";
import { Inter, Urbanist } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import { Nav } from "@/components/layout/nav";
import { SidebarProvider } from "@/components/layout/sidebar-context";
import { MainWrapper } from "@/components/layout/main-wrapper";
import { Footer } from "@/components/layout/footer";
import { ToastProvider } from "@/components/ui/toast";
import { DialogProvider } from "@/components/ui/prompt";
import { ListProvider } from "@/components/list/list-context";
import { ListFab } from "@/components/list/list-fab";
import { PaperDrawer } from "@/components/paper/paper-drawer";

// Body text uses Work Sans; headings use Inter.
const workSans = Work_Sans({ subsets: ["latin"], variable: "--font-sans" });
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
      className={cn("h-full antialiased", workSans.variable, inter.variable)}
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
