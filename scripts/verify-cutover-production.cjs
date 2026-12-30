/* eslint-disable @typescript-eslint/no-require-imports -- Skrip pemeriksaan Production. */
const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");

const base = process.argv[2] || "https://linaflowers.my.id";

(async () => {
  const browser = await chromium.launch({ headless: true, channel: process.env.PLAYWRIGHT_CHANNEL || "chrome" });
  try {
    const api = await browser.newContext({ baseURL: base });
    const status = await api.request.get("/api/checkout-retail/status");
    assert.equal(status.status(), 200);
    assert.deepEqual(await status.json(), { enabled: false, publicCutover: true });
    const create = await api.request.post("/api/request-pesanan", { data: {
      action: "create", customerName: "Uji Cutover", phone: "081234567890", items: [],
    } });
    assert.equal(create.status(), 410);
    assert.match((await create.json()).error, /ditutup/);
    assert.equal((await api.request.get("/api/laporan-kanal")).status(), 401);
    await api.close();

    for (const width of [1440, 390]) {
      const context = await browser.newContext({ baseURL: base, viewport: { width, height: 844 }, serviceWorkers: "block" });
      const page = await context.newPage();
      page.setDefaultTimeout(12000);
      await page.goto("/");
      assert.equal(await page.getByRole("link", { name: "Mau Pesan" }).getAttribute("href"), "/toko");
      assert.equal(await page.getByTitle("Aktifkan mode pesan").count(), 0);
      await page.goto("/pesan");
      await page.waitForURL("**/toko");
      await page.getByText("Pesanan baru dan pembayaran belum dapat diselesaikan saat ini.", { exact: false }).first().waitFor();
      const nav = page.getByRole("navigation", { name: "Navigasi toko" });
      assert.equal(await nav.getByRole("link", { name: "Etalase" }).count(), 0);
      assert(await nav.getByRole("link", { name: /Keranjang, 0 barang/ }).isVisible());
      const firstProduct = page.locator('main a[href^="/toko/p/"]').first();
      await firstProduct.waitFor();
      await firstProduct.click();
      await page.getByRole("button", { name: "Tambah ke keranjang" }).waitFor();
      assert.equal(await page.getByRole("link", { name: /katalog permintaan manual/i }).count(), 0);
      await page.goto("/toko/keranjang");
      await page.getByText("Pesanan baru dan pembayaran belum dapat diselesaikan saat ini.", { exact: false }).first().waitFor();
      await page.goto("/toko/checkout");
      await page.getByText("Pesanan baru dan pembayaran belum dapat diselesaikan saat ini.", { exact: false }).first().waitFor();
      await page.goto("/lacak");
      assert.equal(page.url().includes("/login"), false);
      await page.goto("/kasir/dashboard");
      await page.waitForURL("**/login");
      await page.goto("/toko/dashboard/laporan-kanal");
      await page.waitForURL("**/login");
      console.log(`Production public routes and anonymous guards OK ${width}`);
      await context.close();
    }
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
