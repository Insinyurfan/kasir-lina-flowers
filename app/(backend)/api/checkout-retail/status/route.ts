import { NextResponse } from "next/server";
import { checkoutEnabled } from "@/lib/retailCheckoutServer";

export async function GET() {
  return NextResponse.json({ enabled: checkoutEnabled() }, { headers: { "Cache-Control": "no-store" } });
}
