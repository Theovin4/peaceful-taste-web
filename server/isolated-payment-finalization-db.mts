import assert from 'node:assert/strict';
import { createHmac, randomInt, randomUUID } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import mysql from 'mysql2/promise';
import { createFlutterwaveTxRef } from './flutterwave';
import { acknowledgeFulfillmentInstruction, closeTransactionalPaymentPoolForTests, finalizeVerifiedPaymentAtomically, processOnePendingFulfillmentInstruction, recordPaymentReversalForReview } from './transactional-payment-finalization';
import { dispatchOneFulfillmentInstruction } from './fulfillment-dispatch';
import type { PendingCheckoutRecord } from './pending-checkouts';

const url = process.env.DATABASE_URL || '';
let parsed: URL;
try { parsed = new URL(url); } catch { throw new Error('isolated Peaceful Taste database URL missing'); }
if (process.env.PEACE_DB_TEST_ENABLE !== 'ISOLATED_20261123' || parsed.protocol !== 'mysql:' ||
    parsed.hostname !== '127.0.0.1' || parsed.port !== '33307' ||
    parsed.pathname !== '/peaceful_payment_test_20261123' || parsed.username !== 'peace_test_login' ||
    !parsed.password || !process.env.JWT_SECRET?.startsWith('synthetic-')) throw new Error('isolated Peaceful Taste test guard rejected');

const pool = mysql.createPool({ uri: url, connectionLimit: 3 });
const checkouts = new Set<string>();
const events = new Set<string>();
let providerId = randomInt(100000000, 900000000);
let completed = 0;
let failure: unknown = null;
let cleaned = false;
let firstCheckout = '';

async function query<T extends mysql.RowDataPacket[]>(statement: string, values: unknown[] = []) {
  const [rows] = await pool.execute<T>(statement, values as any);
  return rows;
}
async function inventory() {
  const rows = await query<mysql.RowDataPacket[]>('SELECT DATABASE() AS db, CURRENT_USER() AS login, @@port AS port, @@datadir AS data_dir');
  assert.equal(rows[0].db, 'peaceful_payment_test_20261123');
  assert.equal(rows[0].login, 'peace_test_login@127.0.0.1');
  assert.equal(Number(rows[0].port), 33307);
  assert.match(String(rows[0].data_dir).replaceAll('\\', '/'), /PeacefulPaymentTest-20261123\/mysql8-33307\/?$/i);
  const tables = await query<mysql.RowDataPacket[]>('SELECT table_name FROM information_schema.tables WHERE table_schema = DATABASE() ORDER BY table_name');
  assert.deepEqual(tables.map(row => row.TABLE_NAME || row.table_name), ['orders', 'payment_finalizations', 'payment_fulfillment_outbox', 'payment_reversal_reviews']);
}
async function counts() {
  const rows = await query<mysql.RowDataPacket[]>('SELECT (SELECT count(*) FROM orders) AS orders, (SELECT count(*) FROM payment_finalizations) AS finalizations, (SELECT count(*) FROM payment_fulfillment_outbox) AS outbox, (SELECT count(*) FROM payment_reversal_reviews) AS reversals');
  return Object.fromEntries(Object.entries(rows[0]).map(([key, value]) => [key, Number(value)]));
}
function makeInput(overrides: Partial<PendingCheckoutRecord> = {}) {
  const checkoutReference = `CHK-${Date.now()}-${randomUUID().slice(0, 8)}`;
  checkouts.add(checkoutReference);
  const pending: PendingCheckoutRecord = {
    checkoutReference, createdAt: new Date().toISOString(), customerName: 'Synthetic Buyer',
    customerEmail: 'buyer@example.test', deliveryLocation: 'Synthetic', deliveryAddress: 'Synthetic location',
    items: [{ productId: 'synthetic', name: 'Synthetic item', quantity: 1, price: 100 }],
    subtotal: 100, tax: 0, shippingCost: 0, totalAmount: 100, status: 'flutterwave_initialized', ...overrides,
  };
  const txRef = createFlutterwaveTxRef({ checkoutReference });
  const providerTransactionId = String(providerId++);
  return { pending, txRef, providerTransactionId, expectedSubaccountId: null,
    verified: { id: Number(providerTransactionId), tx_ref: txRef, status: 'successful', amount: 100, currency: 'NGN', customer: { email: pending.customerEmail } } };
}
async function run(name: string, action: () => Promise<void>) {
  await action(); completed++;
  process.stdout.write(`${JSON.stringify({ test: name, result: 'PASS_REAL_MYSQL' })}\n`);
}
async function cleanup() {
  for (const event of Array.from(events)) await pool.execute('DELETE FROM payment_reversal_reviews WHERE provider_event_id = ?', [event]);
  for (const checkout of Array.from(checkouts)) {
    await pool.execute('DELETE FROM payment_fulfillment_outbox WHERE checkout_reference = ?', [checkout]);
    const rows = await query<mysql.RowDataPacket[]>('SELECT order_number FROM payment_finalizations WHERE checkout_reference = ?', [checkout]);
    for (const row of rows) await pool.execute('DELETE FROM orders WHERE orderNumber = ?', [row.order_number]);
    await pool.execute('DELETE FROM payment_finalizations WHERE checkout_reference = ?', [checkout]);
  }
  assert.deepEqual(await counts(), { orders: 0, finalizations: 0, outbox: 0, reversals: 0 });
}
async function main() {
try {
  await inventory();
  assert.deepEqual(await counts(), { orders: 0, finalizations: 0, outbox: 0, reversals: 0 });
  await run('concurrent_workers_return_one_canonical_order', async () => {
    const input = makeInput();
    firstCheckout = input.pending.checkoutReference;
    const results = await Promise.all([finalizeVerifiedPaymentAtomically(input), finalizeVerifiedPaymentAtomically(input)]);
    assert.equal(results[0].orderNumber, results[1].orderNumber);
    assert.equal(results.filter(row => row.duplicate).length, 1);
    const rows = await query<mysql.RowDataPacket[]>('SELECT (SELECT count(*) FROM orders WHERE orderNumber = ?) AS orders, (SELECT count(*) FROM payment_fulfillment_outbox WHERE checkout_reference = ?) AS outbox', [results[0].orderNumber, input.pending.checkoutReference]);
    assert.deepEqual([Number(rows[0].orders), Number(rows[0].outbox)], [1, 1]);
    assert.equal((await finalizeVerifiedPaymentAtomically(input)).orderNumber, results[0].orderNumber);
    input.pending.orderNumber = results[0].orderNumber;
    assert.equal((await finalizeVerifiedPaymentAtomically(input)).orderNumber, results[0].orderNumber);
    input.pending.orderNumber = 'ORD-WRONG';
    await assert.rejects(finalizeVerifiedPaymentAtomically(input));
  });
  await run('concurrent_outbox_claim_and_interruption_recovery', async () => {
    const claims = await Promise.all([processOnePendingFulfillmentInstruction(), processOnePendingFulfillmentInstruction()]);
    assert.equal(claims.filter(Boolean).length, 1);
    assert.equal(claims.find(Boolean)?.checkoutReference, firstCheckout);
    assert.equal(await processOnePendingFulfillmentInstruction(), null);
    const rows = await query<mysql.RowDataPacket[]>('SELECT o.status AS outbox_status, o.attempt_count, r.status AS order_status FROM payment_fulfillment_outbox o JOIN orders r ON r.orderNumber = o.order_number WHERE o.checkout_reference = ?', [firstCheckout]);
    assert.deepEqual([rows[0].outbox_status, Number(rows[0].attempt_count), rows[0].order_status], ['claimed', 1, 'paid']);
    await pool.execute("UPDATE payment_fulfillment_outbox SET updated_at = NOW() - INTERVAL 6 MINUTE WHERE checkout_reference = ?", [firstCheckout]);
    const recovered = await processOnePendingFulfillmentInstruction();
    assert.equal(recovered?.orderNumber, claims.find(Boolean)?.orderNumber);
    assert.equal(recovered?.attemptCount, 2);
    await acknowledgeFulfillmentInstruction(recovered!);
    await assert.rejects(acknowledgeFulfillmentInstruction(recovered!));
    assert.equal(await processOnePendingFulfillmentInstruction(), null);
    const complete = await query<mysql.RowDataPacket[]>('SELECT o.status AS outbox_status, o.attempt_count, r.status AS order_status FROM payment_fulfillment_outbox o JOIN orders r ON r.orderNumber = o.order_number WHERE o.checkout_reference = ?', [firstCheckout]);
    assert.deepEqual([complete[0].outbox_status, Number(complete[0].attempt_count), complete[0].order_status], ['delivered', 2, 'processing']);
  });
  await run('mock_dispatch_workers_use_one_stable_idempotency_key', async () => {
    const input = makeInput();
    const finalized = await finalizeVerifiedPaymentAtomically(input);
    const delivered = new Set<string>();
    let sends = 0;
    const adapter = {
      send: async ({ idempotencyKey }: { idempotencyKey: string }) => { sends++; delivered.add(idempotencyKey); return 'accepted' as const; },
      status: async (key: string) => delivered.has(key) ? 'delivered' as const : 'not_found' as const,
    };
    const env = { ...process.env, PEACEFUL_FULFILLMENT_DISPATCH_MODE: 'enforce' };
    const outcomes = await Promise.all([dispatchOneFulfillmentInstruction(adapter, env), dispatchOneFulfillmentInstruction(adapter, env)]);
    assert.equal(outcomes.filter(outcome => outcome.status === 'delivered').length, 1);
    assert.equal(sends, 1);
    assert.equal(outcomes.find(outcome => outcome.status === 'delivered')?.idempotencyKey, `peaceful_taste:order:${finalized.orderNumber}`);
    assert.equal((await dispatchOneFulfillmentInstruction(adapter, env)).status, 'empty');
  });
  await run('uncertain_dispatch_ack_recovers_without_second_send', async () => {
    const input = makeInput();
    await finalizeVerifiedPaymentAtomically(input);
    const env = { ...process.env, PEACEFUL_FULFILLMENT_DISPATCH_MODE: 'enforce' };
    const delivered = new Set<string>();
    let sends = 0, statusKnown = false;
    const adapter = {
      send: async ({ idempotencyKey }: { idempotencyKey: string }) => { sends++; delivered.add(idempotencyKey); return 'uncertain' as const; },
      status: async (key: string) => statusKnown ? (delivered.has(key) ? 'delivered' as const : 'not_found' as const) : 'unknown' as const,
    };
    assert.equal((await dispatchOneFulfillmentInstruction(adapter, env)).status, 'uncertain');
    assert.equal(sends, 1);
    await pool.execute("UPDATE payment_fulfillment_outbox SET updated_at = NOW() - INTERVAL 6 MINUTE WHERE checkout_reference = ?", [input.pending.checkoutReference]);
    statusKnown = true;
    assert.equal((await dispatchOneFulfillmentInstruction(adapter, env)).status, 'recovered');
    assert.equal(sends, 1);
    const rows = await query<mysql.RowDataPacket[]>('SELECT status, attempt_count FROM payment_fulfillment_outbox WHERE checkout_reference = ?', [input.pending.checkoutReference]);
    assert.deepEqual([rows[0].status, Number(rows[0].attempt_count)], ['delivered', 2]);
  });
  await run('provider_id_cannot_finalize_another_checkout', async () => {
    const a = makeInput(); const b = makeInput();
    b.providerTransactionId = a.providerTransactionId;
    b.verified.id = Number(a.providerTransactionId);
    const results = await Promise.allSettled([finalizeVerifiedPaymentAtomically(a), finalizeVerifiedPaymentAtomically(b)]);
    assert.equal(results.filter(result => result.status === 'fulfilled').length, 1);
    assert.equal(results.filter(result => result.status === 'rejected').length, 1);
  });
  await run('failed_order_insert_rolls_back_and_retry_succeeds', async () => {
    const input = makeInput({ customerName: 'X'.repeat(300) });
    await assert.rejects(finalizeVerifiedPaymentAtomically(input));
    assert.equal((await query<mysql.RowDataPacket[]>('SELECT count(*) AS total FROM payment_finalizations WHERE checkout_reference = ?', [input.pending.checkoutReference]))[0].total, 0);
    input.pending.customerName = 'Synthetic Buyer';
    const result = await finalizeVerifiedPaymentAtomically(input);
    assert.equal(result.duplicate, false);
  });
  await run('reversal_blocks_pending_fulfillment_without_new_order', async () => {
    const input = makeInput();
    await finalizeVerifiedPaymentAtomically(input);
    const eventId = `synthetic-peace-${randomUUID()}`; events.add(eventId);
    await recordPaymentReversalForReview({ providerEventId: eventId, providerTransactionId: input.providerTransactionId, txRef: input.txRef, reason: 'synthetic reversal' });
    const rows = await query<mysql.RowDataPacket[]>('SELECT p.status AS payment_status, o.status AS outbox_status FROM payment_finalizations p JOIN payment_fulfillment_outbox o ON o.checkout_reference = p.checkout_reference WHERE p.checkout_reference = ?', [input.pending.checkoutReference]);
    assert.deepEqual([rows[0].payment_status, rows[0].outbox_status], ['review_required', 'blocked']);
    const duplicate = await recordPaymentReversalForReview({ providerEventId: eventId, providerTransactionId: input.providerTransactionId, txRef: input.txRef, reason: 'synthetic reversal' });
    assert.equal(duplicate.duplicate, true);
  });
  await run('actual_verification_route_uses_canonical_mysql_order', async () => {
    const priorCwd = process.cwd();
    const temporaryStore = fs.mkdtempSync(path.join(os.tmpdir(), 'peaceful-isolated-gateway-'));
    const originalFetch = globalThis.fetch;
    const oldSecret = process.env.FLW_SECRET_KEY;
    const oldReceiverMode = process.env.FLUTTERWAVE_GATEWAY_RECEIVER_MODE;
    const oldDeliverySecret = process.env.FLUTTERWAVE_GATEWAY_DELIVERY_SECRET;
    process.chdir(temporaryStore);
    process.env.FLW_SECRET_KEY = 'synthetic-provider-test-key';
    try {
      const { createPendingCheckout } = await import('./pending-checkouts');
      const pending = await createPendingCheckout({ customerName: 'Synthetic Route Buyer', customerEmail: 'route@example.test',
        deliveryLocation: 'Synthetic', deliveryAddress: 'Synthetic location', items: [{ productId: 'synthetic', name: 'Synthetic item', quantity: 1, price: 100 }],
        subtotal: 100, tax: 0, shippingCost: 0, totalAmount: 100 });
      checkouts.add(pending.checkoutReference);
      const txRef = createFlutterwaveTxRef({ checkoutReference: pending.checkoutReference });
      const transactionId = String(providerId++);
      globalThis.fetch = (async () => Response.json({ status: 'success', data: { id: Number(transactionId), tx_ref: txRef,
        status: 'successful', amount: 100, currency: 'NGN', customer: { email: pending.customerEmail } } })) as typeof fetch;
      const { appRouter } = await import('./routers');
      const caller = appRouter.createCaller({ req: {} as any, res: {} as any, user: null, isAdminSession: false, adminSession: null, adminUser: null });
      const [a, b] = await Promise.all([caller.orders.verifyFlutterwavePayment({ transactionId, txRef }), caller.orders.verifyFlutterwavePayment({ transactionId, txRef })]);
      assert.equal(a.orderNumber, b.orderNumber);
      const rows = await query<mysql.RowDataPacket[]>('SELECT (SELECT count(*) FROM payment_finalizations WHERE checkout_reference = ?) AS finalizations, (SELECT count(*) FROM payment_fulfillment_outbox WHERE checkout_reference = ?) AS outbox', [pending.checkoutReference, pending.checkoutReference]);
      assert.deepEqual([Number(rows[0].finalizations), Number(rows[0].outbox)], [1, 1]);
      const { receivePeacefulGatewayDelivery } = await import('./gateway-delivery');
      const deliverySecret = 'synthetic-peaceful-gateway-delivery-secret-20261123';
      process.env.FLUTTERWAVE_GATEWAY_RECEIVER_MODE = 'enforce';
      process.env.FLUTTERWAVE_GATEWAY_DELIVERY_SECRET = deliverySecret;
      const gatewayPending = await createPendingCheckout({ customerName: 'Synthetic Gateway Buyer', customerEmail: 'gateway@example.test',
        deliveryLocation: 'Synthetic', deliveryAddress: 'Synthetic location', items: [{ productId: 'synthetic', name: 'Synthetic item', quantity: 1, price: 100 }],
        subtotal: 100, tax: 0, shippingCost: 0, totalAmount: 100 });
      checkouts.add(gatewayPending.checkoutReference);
      const gatewayRef = createFlutterwaveTxRef({ checkoutReference: gatewayPending.checkoutReference });
      const gatewayProviderId = String(providerId++);
      const providerFixture = { id: Number(gatewayProviderId), tx_ref: gatewayRef, status: 'successful', amount: 100, currency: 'NGN', customer: { email: gatewayPending.customerEmail } };
      const delivery = { schemaVersion: 1, deliveryId: `synthetic-${randomUUID()}`, eventId: 'synthetic-event', applicationId: 'peaceful_taste',
        eventType: 'charge.completed', internalEntityId: gatewayPending.checkoutReference,
        ownership: { source: 'intent', txRef: gatewayRef, providerSubscriptionId: null },
        verification: { kind: 'provider_transaction', apiVersion: 'v3', providerTransactionId: gatewayProviderId,
          status: 'successful', amountMinor: '10000', currency: 'NGN', financialUpdateAllowed: true } };
      const signedRequest = (body = delivery, appId = 'peaceful_taste', invalid = false) => {
        const raw = JSON.stringify(body), timestamp = Math.floor(Date.now() / 1000);
        const signature = createHmac('sha256', deliverySecret).update(`${timestamp}.${body.deliveryId}.${raw}`).digest('base64');
        return new Request('http://localhost/api/internal/flutterwave-gateway', { method: 'POST', headers: {
          'x-gateway-app-id': appId, 'x-gateway-timestamp': String(timestamp), 'x-gateway-delivery-id': body.deliveryId,
          'x-gateway-signature': invalid ? `${signature}wrong` : signature,
        }, body: raw });
      };
      const verifyImpl = async () => providerFixture;
      assert.equal((await receivePeacefulGatewayDelivery(signedRequest(), { env: { ...process.env, FLUTTERWAVE_GATEWAY_RECEIVER_MODE: 'off' }, verifyImpl })).status, 503);
      assert.equal((await receivePeacefulGatewayDelivery(signedRequest(delivery, 'apply'), { verifyImpl })).status, 401);
      assert.equal((await receivePeacefulGatewayDelivery(signedRequest(delivery, 'peaceful_taste', true), { verifyImpl })).status, 401);
      assert.equal((await receivePeacefulGatewayDelivery(signedRequest({ ...delivery, verification: { ...delivery.verification, amountMinor: '1' } }), { verifyImpl })).status, 409);
      assert.equal((await receivePeacefulGatewayDelivery(signedRequest(), { verifyImpl: async () => { throw new Error('synthetic outage'); } })).status, 503);
      const [deliveredA, deliveredB] = await Promise.all([receivePeacefulGatewayDelivery(signedRequest(), { verifyImpl }), receivePeacefulGatewayDelivery(signedRequest(), { verifyImpl })]);
      assert.deepEqual([deliveredA.status, deliveredB.status], [200, 200]);
      assert.equal((await receivePeacefulGatewayDelivery(signedRequest(), { verifyImpl })).status, 200);
      const receiptRows = await query<mysql.RowDataPacket[]>('SELECT (SELECT count(*) FROM payment_finalizations WHERE checkout_reference = ?) AS finalizations, (SELECT count(*) FROM payment_fulfillment_outbox WHERE checkout_reference = ?) AS outbox', [gatewayPending.checkoutReference, gatewayPending.checkoutReference]);
      assert.deepEqual([Number(receiptRows[0].finalizations), Number(receiptRows[0].outbox)], [1, 1]);
      process.stdout.write(`${JSON.stringify({ test: 'signed_gateway_receiver_durable_mysql_ack', result: 'PASS_REAL_MYSQL', checks: 8 })}\n`);
    } finally {
      globalThis.fetch = originalFetch;
      if (oldSecret === undefined) delete process.env.FLW_SECRET_KEY; else process.env.FLW_SECRET_KEY = oldSecret;
      if (oldReceiverMode === undefined) delete process.env.FLUTTERWAVE_GATEWAY_RECEIVER_MODE; else process.env.FLUTTERWAVE_GATEWAY_RECEIVER_MODE = oldReceiverMode;
      if (oldDeliverySecret === undefined) delete process.env.FLUTTERWAVE_GATEWAY_DELIVERY_SECRET; else process.env.FLUTTERWAVE_GATEWAY_DELIVERY_SECRET = oldDeliverySecret;
      process.chdir(priorCwd);
      const resolvedStore = path.resolve(temporaryStore), resolvedTemp = path.resolve(os.tmpdir());
      if (!resolvedStore.startsWith(`${resolvedTemp}${path.sep}`) || !path.basename(resolvedStore).startsWith('peaceful-isolated-gateway-')) throw new Error('Synthetic store cleanup target invalid');
      fs.rmSync(resolvedStore, { recursive: true, force: true });
    }
  });
} catch (error) { failure = error; }
finally {
  try { await cleanup(); cleaned = true; } catch (error) { failure ||= error; }
  await pool.end();
  await closeTransactionalPaymentPoolForTests();
}
if (failure) {
  const code = failure && typeof failure === 'object' && 'code' in failure ? String(failure.code) : 'assertion_or_setup_failure';
  process.stdout.write(`${JSON.stringify({ result: 'FAIL', completed, fixturesCleaned: cleaned, code })}\n`);
  process.exitCode = 1;
} else process.stdout.write(`${JSON.stringify({ result: 'PASS_REAL_MYSQL', cases: completed, fixturesCleaned: cleaned })}\n`);
}
main().catch((error) => {
  const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : 'runner_failure';
  process.stdout.write(`${JSON.stringify({ result: 'FAIL', code })}\n`);
  process.exitCode = 1;
});
