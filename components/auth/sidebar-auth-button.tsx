import { auth } from "@/lib/auth/server";
import { headers } from "next/headers";
import { SignInButton, UserMenu } from "./auth-client-buttons";

/**
 * Sidebar variant of AuthButton.
 * Always renders in sidebar-row style.
 * The `sidebarCollapsed` prop controls label visibility — pass `false` and let
 * the CSS width transition handle the visual collapse from the parent sidebar.
 */
export async function SidebarAuthButton() {
  const session = await auth.api.getSession({ headers: await headers() });

  if (session) {
    return <UserMenu name={session.user.name} sidebarCollapsed={false} />;
  }

  return <SignInButton sidebarCollapsed={false} />;
}
