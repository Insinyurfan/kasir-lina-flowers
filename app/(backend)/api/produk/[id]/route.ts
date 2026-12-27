import { hapusProduk } from "@/lib/hapusProduk";

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return hapusProduk(request, params);
}
