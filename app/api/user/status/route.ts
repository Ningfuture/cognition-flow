import { NextResponse } from "next/server";
import { getUserStatus } from "@/utils/user-status";

export async function GET() {
  const status = await getUserStatus();
  return NextResponse.json(status);
}
