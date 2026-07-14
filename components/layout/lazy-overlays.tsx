"use client";

import dynamic from "next/dynamic";

const ListFab = dynamic(() => import("@/components/list/list-fab").then((m) => ({ default: m.ListFab })), { ssr: false });
const PaperDrawer = dynamic(() => import("@/components/paper/paper-drawer").then((m) => ({ default: m.PaperDrawer })), { ssr: false });
const AuthorDrawer = dynamic(() => import("@/components/author/author-drawer").then((m) => ({ default: m.AuthorDrawer })), { ssr: false });

export function LazyOverlays() {
  return (
    <>
      <ListFab />
      <PaperDrawer />
      <AuthorDrawer />
    </>
  );
}
