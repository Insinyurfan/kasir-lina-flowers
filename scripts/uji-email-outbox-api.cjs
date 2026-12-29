/* eslint-disable @typescript-eslint/no-require-imports -- Integrasi outbox pada PostgreSQL sementara. */
module.exports = async ({ db, assert, retailOrder, request }) => {
  const { randomUUID } = require("node:crypto");
  const { processRetailEmailOutbox } = require("./uji-akses.cjs").load("@/lib/retailEmailWorker");
  const order = await db.onlineOrder.findUniqueOrThrow({ where: { code: retailOrder.code } });
  const old = await db.retailEmailOutbox.findFirstOrThrow({ where: {
    onlineOrderId: order.id, kind: "ORDER_CREATED" } });
  const rotated = await db.retailEmailOutbox.findFirstOrThrow({ where: {
    onlineOrderId: order.id, kind: "ACCESS_ROTATED" } });
  assert.notEqual(old.proofHash, order.guestAccessHash);
  assert.equal(rotated.proofHash, order.guestAccessHash);
  await db.retailEmailOutbox.updateMany({ where: { id: { notIn: [old.id, rotated.id] } },
    data: { status: "REVIEW" } });
  const originalFetch = global.fetch;
  const beforeSales = await db.transaction.count();
  const listed = await request("email-retail", "GET", 1);
  assert(listed.rows.length > 0);
  assert(!JSON.stringify(listed).includes(rotated.ciphertext));
  await request("email-retail", "POST", 2, {action:"RETRY",id:rotated.id,version:0,reason:"uji"},403);
  await request("email-retail", "POST", 1, {action:"PROCESS",extra:true},400);
  process.env.RETAIL_EMAIL_ENABLED = "false";
  try { assert.equal((await request("email-retail", "POST", 2, {action:"PROCESS"})).processed,0); }
  finally { process.env.RETAIL_EMAIL_ENABLED = "true"; }
  const cron = require("./uji-akses.cjs").load("@/app/(backend)/api/email-retail/cron/route");
  assert.equal((await cron.GET(new Request("http://localhost/api/email-retail/cron"))).status,503);
  process.env.CRON_SECRET = "a".repeat(40);
  try {
    assert.equal((await cron.GET(new Request("http://localhost/api/email-retail/cron"))).status,401);
    process.env.RETAIL_EMAIL_ENABLED = "false";
    const authorised = await cron.GET(new Request("http://localhost/api/email-retail/cron",{
      headers:{authorization:`Bearer ${process.env.CRON_SECRET}`}}));
    assert.equal(authorised.status,200);
    assert.equal((await authorised.json()).processed,0);
  }
  finally { delete process.env.CRON_SECRET; process.env.RETAIL_EMAIL_ENABLED = "true"; }
  let calls = 0;
  try {
    global.fetch = async (_url, init) => {
      calls++;
      assert.equal(init.headers["Idempotency-Key"], `retail-email:${rotated.id}`);
      const payload = JSON.parse(init.body);
      assert.equal(payload.to[0], order.buyerEmail);
      assert.match(payload.text, /Kunci akses pribadi/);
      assert.doesNotMatch(payload.text, /lacak\?[\s\S]*[0-9a-f]{64}/);
      return { ok: true, status: 200, json: async () => ({ id: randomUUID() }) };
    };
    assert.equal((await processRetailEmailOutbox(5)).processed, 1);
    assert.equal(calls, 1);
    const stale = await db.retailEmailOutbox.findUniqueOrThrow({ where: { id: old.id } });
    const sent = await db.retailEmailOutbox.findUniqueOrThrow({ where: { id: rotated.id } });
    assert.equal(stale.status, "STALE");
    assert.equal(stale.ciphertext, null);
    assert.equal(sent.status, "SENT");
    assert.equal(sent.ciphertext, null);
    assert(sent.providerMessageId);
    const concurrent = await db.retailEmailOutbox.findFirstOrThrow({ where: { kind: "PAYMENT_READY" } });
    await db.retailEmailOutbox.update({ where: { id: concurrent.id }, data: { status: "PENDING" } });
    calls = 0;
    global.fetch = async () => { calls++; return { ok: true, status: 200,
      json: async () => ({ id: randomUUID() }) }; };
    await Promise.all([processRetailEmailOutbox(1), processRetailEmailOutbox(1)]);
    assert.equal(calls, 1);
    const crashed = await db.retailEmailOutbox.findFirstOrThrow({ where: { kind: "PAYMENT_EXPIRED" } });
    await db.retailEmailOutbox.update({ where: { id: crashed.id }, data: {
      status: "SENDING", leaseUntil: new Date(0), firstAttemptAt: new Date(), attemptCount: 1 } });
    calls = 0;
    await processRetailEmailOutbox(1);
    assert.equal(calls, 1);
    assert.equal((await db.retailEmailOutbox.findUniqueOrThrow({ where: { id: crashed.id } })).status, "SENT");
    const ambiguous = await db.retailEmailOutbox.findFirstOrThrow({ where: { kind: "PAYMENT_PAID" } });
    await db.retailEmailOutbox.update({ where: { id: ambiguous.id }, data: { status: "PENDING" } });
    calls = 0;
    global.fetch = async () => { calls++; throw Error("Putus setelah dikirim"); };
    await processRetailEmailOutbox(1);
    assert.equal(calls, 1);
    assert.equal((await db.retailEmailOutbox.findUniqueOrThrow({ where: { id: ambiguous.id } })).status, "UNKNOWN");
    await db.retailEmailOutbox.update({ where: { id: ambiguous.id }, data: {
      firstAttemptAt: new Date(Date.now() - 25 * 60 * 60 * 1000), nextAttemptAt: new Date(0) } });
    await processRetailEmailOutbox(1);
    assert.equal(calls, 1);
    const review = await db.retailEmailOutbox.findUniqueOrThrow({ where: { id: ambiguous.id } });
    assert.equal(review.status, "REVIEW");
    await request("email-retail","POST",1,{action:"RETRY",id:review.id,version:review.version,
      reason:"Coba setelah 24 jam"},409);
    await request("email-retail","POST",1,{action:"RESEND_NEW",id:review.id,version:review.version,
      reason:"Sudah cek dashboard"},400);
    await request("email-retail","POST",1,{action:"RESEND_NEW",id:review.id,version:review.version,
      reason:"Status di provider sudah diperiksa",providerChecked:true});
    assert.equal((await db.retailEmailOutbox.findUniqueOrThrow({where:{id:review.id}})).status,"CANCELLED");
    const renewed = await db.retailEmailOutbox.findFirstOrThrow({where:{eventKey:{startsWith:review.eventKey+":manual:"}}});
    assert.equal(renewed.status,"PENDING");
    assert.notEqual(renewed.id,review.id);
    await request("email-retail","POST",1,{action:"CANCEL",id:renewed.id,version:renewed.version,
      reason:"Tidak perlu"},409);
    assert.equal(await db.transaction.count(), beforeSales);
  } finally { global.fetch = originalFetch; }
  console.log("Email outbox: token lama batal, isi terenkripsi dibersihkan, klaim paralel dan ambiguitas 24 jam OK");
};
