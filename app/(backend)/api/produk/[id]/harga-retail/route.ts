import { retailHandler } from "@/lib/hargaRetailServer";

export const GET = retailHandler("read");
export const PUT = retailHandler("write");
