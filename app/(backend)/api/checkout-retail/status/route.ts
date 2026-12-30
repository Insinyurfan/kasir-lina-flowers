import { NextResponse } from "next/server";
import { checkoutEnabled, retailPublicCutoverEnabled } from "@/lib/retailCheckoutServer";

export async function GET() {
  return NextResponse.json({ enabled: checkoutEnabled(), publicCutover: retailPublicCutoverEnabled() },
    { headers: { "Cache-Control": "no-store" } });
}
