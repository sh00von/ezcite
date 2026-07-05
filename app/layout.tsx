import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import { Nav } from "@/components/layout/nav";
import { SidebarProvider } from "@/components/layout/sidebar-context";
import { MainWrapper } from "@/components/layout/main-wrapper";
import { CommandPalette } from "@/components/layout/command-palette";
import { ToastProvider } from "@/components/ui/toast";
import { DialogProvider } from "@/components/ui/prompt";
import { ListProvider } from "@/components/list/list-context";
import { ListFab } from "@/components/list/list-fab";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });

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
    <html lang="en" className={cn("h-full antialiased", inter.variable)}>
      <body className="min-h-full bg-background text-foreground">
        <ToastProvider>
          <DialogProvider>
            <ListProvider>
              <SidebarProvider>
                <Nav />
                <MainWrapper>{children}</MainWrapper>
                <CommandPalette />
                <ListFab />
              </SidebarProvider>
            </ListProvider>
          </DialogProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
