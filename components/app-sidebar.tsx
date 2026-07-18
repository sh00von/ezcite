"use client";

import {
  BookmarkSimple,
  ChartPieSlice,
  Moon,
  Sparkle,
  Sun,
  Users,
} from "@phosphor-icons/react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import type * as React from "react";
import { AdminLogoutButton } from "@/components/admin-logout-button";
import { useTheme } from "@/components/layout/theme-provider";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar";

const NAV_ITEMS = [
  { title: "Overview",     icon: ChartPieSlice,  url: "/admin?tab=overview", tab: "overview" },
  { title: "Users",        icon: Users,          url: "/admin?tab=users",    tab: "users"    },
  { title: "Library",      icon: BookmarkSimple, url: "/admin?tab=library",  tab: "library"  },
  { title: "AI Summaries", icon: Sparkle,        url: "/admin?tab=ai",       tab: "ai"       },
];

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const searchParams = useSearchParams();
  const currentTab = searchParams.get("tab") || "overview";
  const { theme, toggle } = useTheme();

  return (
    <Sidebar {...props}>
      <SidebarHeader className="flex justify-start pt-5 px-4 pb-3 border-b border-sidebar-border">
        <a href="/admin" className="focus-visible:outline-none flex items-center gap-2.5">
          <Image
            src="/logo.png"
            alt="EzyCite"
            width={28}
            height={28}
            className="rounded-md object-contain"
          />
          <span className="text-sm font-bold text-foreground tracking-tight">EzyCite Admin</span>
        </a>
      </SidebarHeader>

      <SidebarContent className="pt-2">
        <SidebarGroup>
          <p className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/60">
            Dashboard
          </p>
          <SidebarMenu>
            {NAV_ITEMS.map((item) => (
              <SidebarMenuItem key={item.title}>
                <SidebarMenuButton
                  isActive={currentTab === item.tab}
                  render={
                    <a href={item.url} className="font-medium flex items-center gap-2" />
                  }
                >
                  <item.icon
                    className={
                      currentTab === item.tab
                        ? "size-4 text-primary"
                        : "size-4 text-muted-foreground"
                    }
                  />
                  <span>{item.title}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="p-3 border-t border-sidebar-border space-y-1">
        {/* Theme toggle */}
        <button
          type="button"
          onClick={toggle}
          className="w-full flex items-center gap-2.5 rounded-md px-3 py-2 text-[13px] font-medium text-muted-foreground hover:text-foreground hover:bg-sidebar-accent transition-colors"
        >
          {theme === "dark" ? (
            <>
              <Sun className="size-4 shrink-0" />
              <span>Light mode</span>
            </>
          ) : (
            <>
              <Moon className="size-4 shrink-0" />
              <span>Dark mode</span>
            </>
          )}
        </button>

        {/* Back to site */}
        <a
          href="/"
          className="w-full flex items-center gap-2.5 rounded-md px-3 py-2 text-[13px] font-medium text-muted-foreground hover:text-foreground hover:bg-sidebar-accent transition-colors"
        >
          <span className="text-base leading-none">←</span>
          <span>Back to site</span>
        </a>

        <AdminLogoutButton />
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}
