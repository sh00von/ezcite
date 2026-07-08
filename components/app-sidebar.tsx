"use client";

import {
  Browser,
  BookmarkSimple,
  ChartLineUp,
  ChartPieSlice,
  CursorClick,
  MagnifyingGlass,
  Sparkle,
  Users,
} from "@phosphor-icons/react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import type * as React from "react";
import { AdminLogoutButton } from "@/components/admin-logout-button";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarRail,
} from "@/components/ui/sidebar";

const data = {
  navMain: [
    {
      title: "Overview",
      icon: ChartPieSlice,
      url: "/admin?tab=overview",
      tab: "overview",
    },
    {
      title: "Reports",
      icon: ChartLineUp,
      url: "#",
      tab: "reports",
      items: [
        {
          title: "Page Performance",
          icon: Browser,
          url: "/admin?tab=pages",
          tab: "pages",
        },
        {
          title: "Clicks & Actions",
          icon: CursorClick,
          url: "/admin?tab=clicks",
          tab: "clicks",
        },
        {
          title: "Search Analysis",
          icon: MagnifyingGlass,
          url: "/admin?tab=search",
          tab: "search",
        },
      ],
    },
    {
      title: "Users",
      icon: Users,
      url: "/admin?tab=users",
      tab: "users",
    },
    {
      title: "Library",
      icon: BookmarkSimple,
      url: "/admin?tab=library",
      tab: "library",
    },
    {
      title: "AI Summaries",
      icon: Sparkle,
      url: "/admin?tab=ai",
      tab: "ai",
    },
  ],
};

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const searchParams = useSearchParams();
  const currentTab = searchParams.get("tab") || "overview";

  return (
    <Sidebar {...props}>
      <SidebarHeader className="flex justify-start pt-6 px-4 pb-2">
        <a href="/admin" className="focus-visible:outline-none">
          <Image
            src="/logo.png"
            alt="Logo"
            width={96}
            height={96}
            className="rounded-lg object-contain"
          />
        </a>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarMenu>
            {data.navMain.map((item) => {
              const hasSubItems = !!item.items?.length;
              const isMainActive = !hasSubItems && currentTab === item.tab;
              const _isSubActive =
                hasSubItems &&
                item.items?.some((sub) => currentTab === sub.tab);

              return (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    isActive={isMainActive}
                    render={
                      <a
                        href={item.url}
                        className="font-medium flex items-center gap-2"
                      />
                    }
                  >
                    <item.icon className="size-4 text-muted-foreground" />
                    <span>{item.title}</span>
                  </SidebarMenuButton>

                  {hasSubItems ? (
                    <SidebarMenuSub>
                      {item.items?.map((subItem) => (
                        <SidebarMenuSubItem key={subItem.title}>
                          <SidebarMenuSubButton
                            isActive={currentTab === subItem.tab}
                            render={
                              <a
                                href={subItem.url}
                                className="flex items-center gap-2"
                              />
                            }
                          >
                            <subItem.icon className="size-3.5 text-muted-foreground" />
                            <span>{subItem.title}</span>
                          </SidebarMenuSubButton>
                        </SidebarMenuSubItem>
                      ))}
                    </SidebarMenuSub>
                  ) : null}
                </SidebarMenuItem>
              );
            })}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="p-4 border-t border-sidebar-border">
        <AdminLogoutButton />
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}
