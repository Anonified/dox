import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { aiStatus } from "@/lib/ai";

export const runtime = "nodejs";

export async function GET() {
  const user = await getCurrentUser();
  return NextResponse.json(await aiStatus(user?.id));
}
