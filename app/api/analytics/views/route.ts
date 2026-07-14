import { NextResponse } from "next/server";
import { getPageViewCount } from "@/services/analytics";

export const revalidate = 60;

export async function GET() {
  try {
    const views = await getPageViewCount();
    return NextResponse.json({ views });
  } catch (error) {
    console.error("Failed to fetch views:", error);
    return NextResponse.json({ views: 0 }, { status: 500 });
  }
}
