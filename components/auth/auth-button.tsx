import { auth } from "@/lib/better-auth";
import { headers } from "next/headers";
import { SignInButton, UserMenu } from "./auth-client-buttons";

interface AuthButtonProps {
  /** When defined, renders the sidebar-row variant. Pass collapsed state. */
  sidebarCollapsed?: boolean;
}

export async function AuthButton({ sidebarCollapsed }: AuthButtonProps = {}) {
  const session = await auth.api.getSession({ headers: await headers() });

  if (session) {
    return <UserMenu name={session.user.name} sidebarCollapsed={sidebarCollapsed} />;
  }

  return <SignInButton sidebarCollapsed={sidebarCollapsed} />;
}
