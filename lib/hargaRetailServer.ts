import { NextResponse } from "next/server";
import { actorFromUser, requireRole } from "@/lib/apiAuth";
import type { Prisma } from "@/lib/generated/prisma";
import prisma from "@/lib/prisma";
import { lockProducts, productError, ProductConflict, productIdOf } from "@/lib/integritasProduk";
import { availability, orderable, positive } from "@/lib/mto";
import { shopDays } from "@/lib/mtoServer";
import { faktorPcs } from "@/lib/satuan";
import { checkUnits, retailAmount, retailTotal, type PriceConfig, type PriceRule, type PricePreview } from "@/lib/hargaRetail";

type Tx = Prisma.TransactionClient;
type Actor = ReturnType<typeof actorFromUser>;
type Context = {params: Promise<{id:string}>};
const reject = (message: string): never => { throw new ProductConflict(400,message); };

function fields(input: unknown, allowed: string[]) {
  if (!input || typeof input !== "object" || Array.isArray(input) ||
      Object.keys(input).some(key=>!allowed.includes(key))) {
    return reject("Kolom pengaturan harga tidak sah.");
  }
  return input as Record<string,unknown>;
}

function parseRule(input: unknown): PriceRule {
  const {variantId,mode,amount} = fields(input,["variantId","mode","amount"]);
  if (variantId !== null && !positive(variantId)) return reject("ID variasi tidak sah.");
  if (mode === "OWN" && positive(amount)) return {variantId,mode,amount};
  if ((mode === "OFF" || (mode === "INHERIT" && variantId !== null)) && amount === null) {
    return {variantId,mode,amount};
  }
  return reject("Pilih aturan yang sah dan gunakan rupiah bulat positif untuk harga sendiri.");
}

async function readConfig(tx: Tx, productId: number): Promise<PriceConfig> {
  const product = await tx.product.findUniqueOrThrow({
    where:{id:productId},
    select:{
      satuanHarga:true, isArchived:true, fulfillment:true, stok:true,
      mtoStatus:true, mtoMin:true, mtoMax:true,
      variants:{orderBy:[{order:"asc"},{id:"asc"}],select:{id:true,name:true,mtoStatus:true,mtoMin:true,mtoMax:true}},
      retailUnits:{select:{code:true, factor:true, active:true, version:true}},
    },
  });
  const prices = await tx.productPrice.findMany({
    where:{productId,channel:"RETAIL",unitCode:"pcs"},
    select:{variantId:true,mode:true,amount:true},
  });
  const rules = new Map(prices.map(row=>[row.variantId,parseRule(row)]));
  const basis = product.satuanHarga;
  const unitIssue = checkUnits(basis,product.retailUnits);
  const version = product.retailUnits.find(u=>u.code==="pcs")?.version ?? 0;
  const days = await shopDays(tx,true);
  const options = [null,...product.variants].map(v=>{
    const variantId = v?.id ?? null;
    const rule = rules.get(variantId) ?? {variantId,mode:"OFF" as const,amount:null};
    const effective = unitIssue ? null : retailAmount(rule,rules.get(null));
    const quote = availability(product,v ?? undefined,days);
    const blocked = product.isArchived ? "Produk diarsipkan." :
      !v && product.variants.length ? "Pilih variasi untuk pratinjau." :
      quote?.status === "HIDDEN" ? "Pilihan disembunyikan." :
      !orderable(quote) || (!quote && product.stok <= 0) ? "Pilihan sementara tidak tersedia." : null;
    return {...rule,name:v?.name ?? "Harga produk",effective,blocked};
  });
  return {basis,version,unitIssue,options};
}

function preview(config: PriceConfig, input: unknown): PricePreview {
  const {quantity,variantId = null} = fields(input,["quantity","variantId"]);
  if (!positive(quantity)) return reject("Jumlah pcs harus berupa bilangan bulat positif.");
  const option = config.options.find(o=>o.variantId === variantId);
  if (!option || (variantId === null && config.options.length > 1)) return reject("Pilih variasi milik produk ini.");
  const unitPrice = option.effective;
  const subtotal = unitPrice === null ? null : retailTotal([{quantity,unitPrice}]);
  if (unitPrice !== null && subtotal === null) return reject("Subtotal melampaui batas penyimpanan.");
  const blocked = config.unitIssue ?? option.blocked ?? (unitPrice === null ? "Harga retail belum siap." : null);
  return {version:config.version,quantity,unitPrice,subtotal,blocked};
}

async function save(tx: Tx, productId: number, actor: Actor, config: PriceConfig, input: unknown) {
  const {version,basis,rules} = fields(input,["version","basis","rules"]);
  if (!Array.isArray(rules) || !rules.length || (version !== 0 && !positive(version)) || typeof basis !== "string") {
    return reject("Periksa versi, satuan dan aturan harga.");
  }
  if (version !== config.version || basis !== config.basis) {
    throw new ProductConflict(409,"Konfigurasi sudah berubah. Tinjau harga terbaru sebelum menyimpan.");
  }
  if (!faktorPcs(basis)) return reject("Periksa satuan dasar produk sebelum mengatur harga.");
  const changes = rules.map(parseRule);
  const ids = new Set(changes.map(row=>row.variantId));
  if (ids.size !== changes.length || changes.some(row=>!config.options.some(o=>o.variantId===row.variantId))) {
    return reject("Periksa variasi yang ganda atau bukan milik produk ini.");
  }

  // Produk sudah dikunci sebelum pembacaan, termasuk penyimpanan pertama.
  const next = version + 1;
  for (const code of new Set(["pcs",basis])) {
    const data = {factor:faktorPcs(code)!,active:true,version:next};
    await tx.productUnit.upsert({
      where:{productId_code:{productId,code}},create:{productId,code,...data},update:data,
    });
  }
  const before = config.options.filter(o=>ids.has(o.variantId)).map(({variantId,mode,amount})=>({variantId,mode,amount}));
  for (const row of changes) {
    const key = {productId,variantId:row.variantId,unitCode:"pcs",channel:"RETAIL"};
    const changed = await tx.productPrice.updateMany({where:key,data:{mode:row.mode,amount:row.amount}});
    if (!changed.count) await tx.productPrice.create({data:{...key,...row}});
  }
  // Audit wajib ikut rollback. Helper log umum dapat mengabaikan kegagalan.
  await tx.activityLog.create({data:{
    entity:"Harga Retail",entityId:String(productId),action:"UPDATE",title:"Pengaturan harga retail",
    description:"Aturan harga per pcs diperbarui.",actorId:actor.id,actorRole:actor.role,actorName:actor.name,
    metadata:{version:next,basis,before,after:changes},
  }});
  return readConfig(tx,productId);
}

export function retailHandler(operation: "read" | "write" | "preview") {
  return async (request: Request, context: Context) => {
    const headers = {"Cache-Control":"private, no-store"};
    try {
      const auth = await requireRole(request,["Owner"]);
      if (!auth.ok) {
        auth.response.headers.set("Cache-Control",headers["Cache-Control"]);
        return auth.response;
      }
      const productId = productIdOf((await context.params).id);
      if (new URL(request.url).search) return reject("Parameter tidak didukung.");
      const body = operation === "read" ? undefined : await request.json().catch(()=>null);
      const result = await prisma.$transaction(async tx=>{
        await lockProducts(tx,[{productId}],true);
        const config = await readConfig(tx,productId);
        if (operation === "write") return save(tx,productId,actorFromUser(auth.user),config,body);
        return operation === "preview" ? preview(config,body) : config;
      });
      return NextResponse.json(result,{headers});
    } catch(error) {
      const response = productError(error) ?? NextResponse.json({error:"Gagal memproses harga retail."},{status:500});
      response.headers.set("Cache-Control",headers["Cache-Control"]);
      return response;
    }
  };
}
