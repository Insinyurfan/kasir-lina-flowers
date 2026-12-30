import { connection } from "next/server";
import RetailCheckoutClient from "@/components/RetailCheckoutClient";
import { checkoutEnabled } from "@/lib/retailCheckoutServer";

export default async function RetailCheckoutPage() {
  await connection();
  return <RetailCheckoutClient checkoutOpen={checkoutEnabled()} />;
}
