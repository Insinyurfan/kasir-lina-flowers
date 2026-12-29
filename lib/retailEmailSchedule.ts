import { after } from "next/server";
import { retailEmailEnabled } from "./retailEmail";
import { processRetailEmailOutbox } from "./retailEmailWorker";

// Outbox tetap sumber kebenaran bila callback setelah respons tidak sempat berjalan.
export function scheduleRetailEmailDelivery() {
  if (process.env.VERCEL !== "1" || !retailEmailEnabled()) return;
  after(async () => {
    try { await processRetailEmailOutbox(2); }
    catch { /* Pekerjaan tetap tersimpan untuk cron/staf. */ }
  });
}
