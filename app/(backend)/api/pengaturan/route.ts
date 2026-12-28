import { positive } from "@/lib/mto";
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { recordActivityLog } from "@/lib/activityLog";
import { actorFromUser, requireRole, requireStaff, singleMode, invalidMode } from "@/lib/apiAuth";

export const dynamic = "force-dynamic";

type StoreSettingRow = {
  mtoMin: number;
  mtoMax: number;
  id: number;
  brand: string;
  address: string;
  footer: string;
  logo: string | null;
  receiptLogo: string | null;
  whatsapp: string | null;
};

type StoreSettingPayload = Partial<Omit<StoreSettingRow, "id">>;
type StoreSettingRequestPayload = StoreSettingPayload & {
  actorId?: number;
  actorName?: string;
  actorRole?: string;
};

const defaultStoreSetting: StoreSettingRow = {
  id: 1, mtoMin:2, mtoMax:4,
  brand: "Lina Flowers",
  address: "Pasar Pagi Asemka, Jakarta Barat",
  footer: "Terima Kasih Atas Kunjungan Anda",
  logo: null,
  receiptLogo: null,
  whatsapp: null,
};

const noStoreHeaders = { "Cache-Control": "no-store" };

// Nomor WhatsApp hanya boleh angka; format internasional tanpa tanda plus.
// "+62 812-4700-0600" dan "0812 4700 0600" sama-sama dinormalkan ke
// 6281247000600 supaya tautan wa.me selalu terbentuk benar.
const cleanWhatsapp = (value: string) => {
  const digits = value.replace(/\D/g, "");
  if (!digits) return null;
  if (digits.startsWith("0")) return `62${digits.slice(1)}`;
  if (digits.startsWith("62")) return digits;
  if (digits.startsWith("8")) return `62${digits}`;
  return digits;
};

const ensureOptionalColumns = async () => {
  await prisma.$executeRawUnsafe(`
    ALTER TABLE "StoreSetting"
    ADD COLUMN IF NOT EXISTS "receiptLogo" TEXT
  `);
  await prisma.$executeRawUnsafe(`
    ALTER TABLE "StoreSetting"
    ADD COLUMN IF NOT EXISTS "whatsapp" TEXT
  `);
};

const getErrorMessage = (error: unknown) => (error instanceof Error ? error.message : "Error tidak diketahui");

const getStoreSetting = async () => {
  await ensureOptionalColumns();

  const rows = await prisma.$queryRaw<StoreSettingRow[]>`
    SELECT id, "mtoMin", "mtoMax", brand, address, footer, logo, "receiptLogo", whatsapp
    FROM "StoreSetting"
    ORDER BY id ASC
    LIMIT 1
  `;

  if (rows[0]) return rows[0];

  await prisma.$executeRaw`
    INSERT INTO "StoreSetting" (id, brand, address, footer, logo, "receiptLogo", whatsapp)
    VALUES (
      ${defaultStoreSetting.id},
      ${defaultStoreSetting.brand},
      ${defaultStoreSetting.address},
      ${defaultStoreSetting.footer},
      ${defaultStoreSetting.logo},
      ${defaultStoreSetting.receiptLogo},
      ${defaultStoreSetting.whatsapp}
    )
    ON CONFLICT (id) DO NOTHING
  `;

  return defaultStoreSetting;
};

// GET /api/pengaturan
//   (tanpa parameter)   -> lengkap, termasuk logo & receiptLogo
//   ?tampilan=1         -> logo saja, TANPA receiptLogo
//   ?ringkas=1          -> tanpa gambar sama sekali
//
// KENAPA ADA PILIHAN INI: logo toko dan logo struk disimpan sebagai base64 di
// dalam basis data — masing-masing 1,2 MB dan 2,8 MB. Endpoint ini dipanggil
// dari app/layout.tsx, yang berarti SETIAP pemuatan halaman dulu menyeret ~4 MB
// walau yang dipakai cuma nama toko dan logo kecil di header. Itu penyebab
// terbesar kuota egress Supabase jebol sampai Storage diblokir.
export async function GET(request: Request) {
  try {
    const mode = singleMode(new URL(request.url).searchParams, ["tampilan", "ringkas"]);
    if (mode === false) return invalidMode();
    if (mode) {
      const store = await prisma.storeSetting.findFirst({
        orderBy: { id: "asc" },
        select: { brand: true, logo: mode === "tampilan", whatsapp: true },
      });
      return NextResponse.json({
        brand: store?.brand || defaultStoreSetting.brand,
        whatsapp: store?.whatsapp ?? null,
        ...(mode === "tampilan" ? { logo: store?.logo ?? null } : {}),
      }, { headers: noStoreHeaders });
    }
    const auth = await requireStaff(request);
    if (!auth.ok) return auth.response;
    return NextResponse.json(await getStoreSetting(), { headers: noStoreHeaders });
  } catch {
    return NextResponse.json({ error: "Gagal memuat pengaturan." }, { status: 500, headers: noStoreHeaders });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireRole(request, ["Owner"]);
    if (!auth.ok) return auth.response;
    const actor = actorFromUser(auth.user);

    if (new URL(request.url).search) return invalidMode();
    const body = (await request.json()) as StoreSettingRequestPayload;
    if (body.mtoMin !== undefined || body.mtoMax !== undefined) {
      if (Object.keys(body).some(key => key !== "mtoMin" && key !== "mtoMax")) {
        return NextResponse.json({error:"Simpan waktu produksi terpisah dari informasi toko."},{status:400});
      }
      const { mtoMin, mtoMax } = body;
      if (!positive(mtoMin) || !positive(mtoMax) || mtoMin > mtoMax) {
        return NextResponse.json({error:"Rentang hari produksi tidak sah."},{status:400});
      }
      const {current,updated} = await prisma.$transaction(async tx => {
        const [current] = await tx.$queryRaw<{mtoMin:number;mtoMax:number}[]>`
          SELECT "mtoMin","mtoMax" FROM "StoreSetting" WHERE id=1 FOR UPDATE`;
        if (!current) throw new Error("Pengaturan toko belum disiapkan.");
        const updated = await tx.storeSetting.update({where:{id:1},data:{mtoMin,mtoMax}});
        return {current,updated};
      });
      await recordActivityLog({
        action:"UPDATE", actor, entity:"Pengaturan", entityId:updated.id,
        title:"Waktu pengerjaan toko", description:`Produksi ${mtoMin}–${mtoMax} hari kalender`,
        metadata:{sebelum:[current.mtoMin,current.mtoMax],sesudah:[mtoMin,mtoMax]},
      });
      return NextResponse.json(updated,{headers:noStoreHeaders});
    }
    const current = await getStoreSetting();
    const next = {
      brand: body.brand !== undefined ? body.brand : current.brand,
      address: body.address !== undefined ? body.address : current.address,
      footer: body.footer !== undefined ? body.footer : current.footer,
      logo: body.logo !== undefined ? body.logo || null : current.logo,
      receiptLogo: body.receiptLogo !== undefined ? body.receiptLogo || null : current.receiptLogo,
      whatsapp: body.whatsapp !== undefined ? cleanWhatsapp(String(body.whatsapp || "")) : current.whatsapp,
    };

    await prisma.$executeRaw`
      UPDATE "StoreSetting"
      SET
        brand = ${next.brand},
        address = ${next.address},
        footer = ${next.footer},
        logo = ${next.logo},
        "receiptLogo" = ${next.receiptLogo},
        whatsapp = ${next.whatsapp}
      WHERE id = ${current.id}
    `;

    const updated = await getStoreSetting();
    const changedFields = (["brand", "address", "footer", "logo", "receiptLogo", "whatsapp"] as const).filter(
      (field) => body[field] !== undefined && current[field] !== updated[field]
    );
    if (changedFields.length > 0) {
      await recordActivityLog({
        action: "UPDATE",
        entity: "Pengaturan",
        entityId: updated.id,
        title: "Pengaturan toko diperbarui",
        description: `${actor.name} memperbarui ${changedFields.join(", ")} pada pengaturan toko.`,
        actor,
        metadata: {
          changedFields,
          sebelum: {
            brand: current.brand,
            address: current.address,
            footer: current.footer,
            whatsapp: current.whatsapp,
            punyaLogoNavbar: Boolean(current.logo),
            punyaLogoStruk: Boolean(current.receiptLogo),
          },
          sesudah: {
            brand: updated.brand,
            address: updated.address,
            footer: updated.footer,
            whatsapp: updated.whatsapp,
            punyaLogoNavbar: Boolean(updated.logo),
            punyaLogoStruk: Boolean(updated.receiptLogo),
          },
        },
      });
    }
    return NextResponse.json(updated, { headers: noStoreHeaders });
  } catch (error) {
    return NextResponse.json(
      { error: "Gagal menyimpan pengaturan", detail: getErrorMessage(error) },
      { status: 500, headers: noStoreHeaders }
    );
  }
}
