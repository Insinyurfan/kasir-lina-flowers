/* eslint-disable @typescript-eslint/no-require-imports -- Tangkapan layar manual pada salinan lokal. */
const { chromium } = require("playwright-core");
const fs = require("node:fs");
const path = require("node:path");

async function main() {
  const base = process.argv[2] || "http://127.0.0.1:3001";
  const output = process.argv[3];
  if (!["127.0.0.1", "localhost"].includes(new URL(base).hostname) || !output) {
    throw Error("Gunakan URL lokal dan direktori output eksplisit.");
  }
  fs.mkdirSync(output, { recursive: true });
  const catalog = await (await fetch(base + "/api/katalog-retail")).json();
  const product = catalog.find(row => !row.slug.startsWith("uji-") &&
    row.options.length === 1 && row.options[0].available);
  if (!product) throw Error("Tidak ada contoh produk aktif satu pilihan.");
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    for (const [label, width, height] of [["desktop", 1440, 900], ["ponsel", 390, 844]]) {
      const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
      const page = await context.newPage();
      const errors = [];
      page.on("pageerror", error => errors.push(error.message));
      const capture = async (route, slug) => {
        await page.goto(base + route);
        await page.locator("main").waitFor();
        await page.waitForTimeout(450);
        if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)) {
          throw Error(route + " melampaui lebar layar " + label);
        }
        await page.screenshot({ path: path.join(output, label + "-" + slug + ".png"), fullPage: true });
      };
      await capture("/", "galeri");
      await capture("/toko", "etalase");
      await capture("/toko/p/" + encodeURIComponent(product.slug), "detail");
      await page.getByRole("button", { name: "Tambah ke keranjang" }).click();
      await page.getByRole("link", { name: "Lihat keranjang" }).click();
      await page.getByRole("heading", { name: "Keranjang retail" }).waitFor();
      await page.getByText("Subtotal sementara").waitFor();
      await page.screenshot({ path: path.join(output, label + "-keranjang.png"), fullPage: true });
      await page.getByRole("link", { name: /checkout/i }).click();
      await page.getByRole("heading", { name: "Checkout retail" }).waitFor();
      await page.getByRole("heading", { name: "Kontak dan alamat pengiriman" }).waitFor();
      await page.screenshot({ path: path.join(output, label + "-checkout.png"), fullPage: true });
      await capture("/lacak", "lacak");
      await page.route("**/api/checkout-retail/status", route => route.fulfill({
        status: 200, contentType: "application/json", body: JSON.stringify({ enabled: true, publicCutover: true }),
      }));
      await page.goto(base + "/");
      await page.locator('input[placeholder="Cari produk..."]:visible').fill("LN 56 - BANDO MUTIARA");
      const card = page.locator("article").filter({ hasText: "LN 56 - BANDO MUTIARA" }).first();
      await card.getByRole("link", { name: /Pesan LN 56 - BANDO MUTIARA/ }).waitFor();
      await card.click();
      await page.getByRole("group", { name: "Pilih variasi" }).getByRole("button", { name: "SIZE 6 & 12" }).click();
      const productLink = page.getByRole("link", { name: "Pesan di toko online" });
      if (await productLink.getAttribute("href") !== "/toko/p/ln-56-bando-mutiara-104?varian=935") {
        throw Error("Tautan variasi galeri tidak cocok.");
      }
      await productLink.click();
      await page.getByRole("button", { name: "SIZE 6 & 12" }).waitFor();
      if (await page.getByRole("button", { name: "SIZE 6 & 12" }).getAttribute("aria-pressed") !== "true") {
        throw Error("Variasi pilihan galeri tidak terbuka di etalase.");
      }
      await page.unroute("**/api/checkout-retail/status");
      await page.route("**/api/pengaturan?tampilan=1", route => route.fulfill({
        status: 200, contentType: "application/json",
        body: JSON.stringify({ brand: "Lina Baru", logo: "/retail/uji-buket-mini.webp" }),
      }));
      await page.goto(base + "/toko");
      const changedBrand = page.getByRole("link", { name: "Lina Baru" });
      await changedBrand.waitFor();
      if (!(await changedBrand.locator("img").getAttribute("src")).includes("uji-buket-mini.webp")) {
        throw Error("Logo toko tidak mengikuti pengaturan.");
      }
      await page.unroute("**/api/pengaturan?tampilan=1");
      if (errors.length) throw Error(label + ": " + errors.join("; "));
      console.log(label + ": galeri, etalase, detail, keranjang, checkout, lacak OK");
      await context.close();
    }
  } finally { await browser.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
