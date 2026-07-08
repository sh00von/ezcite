import { auth } from "@/lib/better-auth";
import { headers } from "next/headers";
import { SignInButton, UserMenu } from "./auth-client-buttons";

export async function AuthButton() {
  const session = await auth.api.getSession({ headers: await headers() });

  if (session) {
    return <UserMenu name={session.user.name} />;
  }

  return <SignInButton />;
}
