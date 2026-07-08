import { cookies } from "next/headers";
import { type NextRequest, NextResponse } from "next/server";
import { signToken } from "@/lib/auth";
import { rateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);

    // Rate limit: 5 login attempts per 15 minutes
    const limitResult = rateLimit(`login_${ip}`, 5, 15 * 60 * 1000);
    if (!limitResult.success) {
      const retryAfter = Math.max(
        0,
        Math.ceil((limitResult.reset - Date.now()) / 1000),
      );
      return NextResponse.json(
        { error: "Too many login attempts. Please try again later." },
        {
          status: 429,
          headers: {
            "Retry-After": retryAfter.toString(),
          },
        },
      );
    }

    const body = await req.json();
    const { password } = body;

    const expectedPassword = process.env.ADMIN_PASSWORD || "admin";

    if (process.env.NODE_ENV === "production" && expectedPassword === "admin") {
      return NextResponse.json(
        { error: "Insecure configuration: ADMIN_PASSWORD is set to default." },
        { status: 500 },
      );
    }

    if (password === expectedPassword) {
      const token = await signToken({ authenticated: true });
      const cookieStore = await cookies();
      cookieStore.set("admin_session", token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        path: "/",
        maxAge: 60 * 60 * 24, // 1 day
      });
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Invalid password" }, { status: 401 });
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json({ error: "Failed to login" }, { status: 500 });
  }
}

export async function DELETE() {
  const cookieStore = await cookies();
  cookieStore.set("admin_session", "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 0,
  });
  return NextResponse.json({ success: true });
}
