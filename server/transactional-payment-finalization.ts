import crypto from 'node:crypto';
import mysql from 'mysql2/promise';
import { parseAndValidateFlutterwaveTxRef } from './flutterwave';
import { assertPeacefulVerifiedPayment } from './payment-verification';
import type { PendingCheckoutRecord } from './pending-checkouts';

let pool: mysql.Pool | null = null;
let poolUrl: string | null = null;

export function transactionalPaymentFinalizationEnabled(env: Record<string, string | undefined> = process.env) {
  const mode = env.PEACEFUL_TRANSACTIONAL_PAYMENT_MODE || 'off';
  if (mode === 'off') return false;
  if (mode !== 'enforce') throw new Error('Unsupported Peaceful Taste payment finalization mode');
  return true;
}

function paymentPool(env: Record<string, string | undefined> = process.env) {
  if (!transactionalPaymentFinalizationEnabled(env)) throw new Error('Transactional payment finalization is disabled');
  const url = env.DATABASE_URL;
  if (!url) throw new Error('Peaceful Taste order database is not configured');
  const parsed = new URL(url);
  if (parsed.protocol !== 'mysql:' || !parsed.hostname || !parsed.pathname || parsed.pathname === '/') throw new Error('Peaceful Taste order database URL is invalid');
  if (pool && poolUrl !== url) throw new Error('Peaceful Taste order database target changed during process lifetime');
  if (!pool) {
    pool = mysql.createPool({ uri: url, connectionLimit: 5, waitForConnections: true, queueLimit: 20 });
    poolUrl = url;
  }
  return pool;
}

export async function closeTransactionalPaymentPoolForTests() {
  if (pool) await pool.end();
  pool = null;
  poolUrl = null;
}

type Verified = Parameters<typeof assertPeacefulVerifiedPayment>[0]['verified'];
type FinalizationInput = {
  pending: PendingCheckoutRecord;
  txRef: string;
  providerTransactionId: string;
  verified: Verified;
  expectedSubaccountId: string | null;
};

type FinalizationRow = {
  checkout_reference: string;
  tx_ref: string;
  provider_transaction_id: string;
  order_number: string;
  customer_email: string;
  amount: string;
  currency: string;
  status: 'paid' | 'review_required';
};

function paymentFacts(input: FinalizationInput) {
  const reference = parseAndValidateFlutterwaveTxRef(input.txRef);
  if (reference.checkoutReference !== input.pending.checkoutReference) throw new Error('Checkout ownership mismatch');
  if (input.pending.status === 'cancelled') throw new Error('Checkout is cancelled');
  if (!input.verified.customer?.email) throw new Error('Verified customer identity is missing');
  assertPeacefulVerifiedPayment({
    transactionId: input.providerTransactionId,
    txRef: input.txRef,
    amount: Number(input.pending.totalAmount),
    customerEmail: input.pending.customerEmail,
    expectedSubaccountId: input.expectedSubaccountId,
    verified: input.verified,
  });
  const amountMinor = Math.round(Number(input.pending.totalAmount) * 100);
  if (!Number.isSafeInteger(amountMinor) || amountMinor <= 0 || amountMinor > 999999999999) throw new Error('Checkout amount is invalid');
  return { checkoutReference: input.pending.checkoutReference, txRef: input.txRef, providerTransactionId: input.providerTransactionId, customerEmail: input.pending.customerEmail.trim().toLowerCase(), amount: (amountMinor / 100).toFixed(2), currency: 'NGN' };
}

function sameFinalization(row: FinalizationRow, facts: ReturnType<typeof paymentFacts>) {
  return row.checkout_reference === facts.checkoutReference && row.tx_ref === facts.txRef && row.provider_transaction_id === facts.providerTransactionId && row.customer_email.toLowerCase() === facts.customerEmail && Number(row.amount) === Number(facts.amount) && row.currency === facts.currency;
}

function duplicateKey(error: unknown) {
  return Boolean(error && typeof error === 'object' && 'code' in error && error.code === 'ER_DUP_ENTRY');
}

export async function finalizeVerifiedPaymentAtomically(input: FinalizationInput, env: Record<string, string | undefined> = process.env) {
  const facts = paymentFacts(input);
  const database = paymentPool(env);
  const connection = await database.getConnection();
  try {
    await connection.beginTransaction();
    const [reversals] = await connection.execute<mysql.RowDataPacket[]>(
      'SELECT provider_event_id FROM payment_reversal_reviews WHERE provider_transaction_id = ? OR tx_ref = ? LIMIT 1 FOR UPDATE',
      [facts.providerTransactionId, facts.txRef],
    );
    if (reversals.length) throw new Error('Payment reversal requires review');
    if (input.pending.orderNumber) {
      const [prior] = await connection.execute<mysql.RowDataPacket[]>(
        'SELECT checkout_reference, tx_ref, provider_transaction_id, order_number, customer_email, amount, currency, status FROM payment_finalizations WHERE checkout_reference = ? FOR UPDATE',
        [facts.checkoutReference],
      );
      if (prior.length !== 1 || !sameFinalization(prior[0] as FinalizationRow, facts) || prior[0].order_number !== input.pending.orderNumber) throw new Error('Existing checkout order is not the verified payment');
      await connection.commit();
      return { orderNumber: String(prior[0].order_number), duplicate: true, fulfillmentQueued: true };
    }
    const orderNumber = `ORD-${Date.now()}-${crypto.randomBytes(3).toString('hex').slice(0, 5)}`;
    await connection.execute(
      'INSERT INTO payment_finalizations (checkout_reference, tx_ref, provider_transaction_id, order_number, customer_email, amount, currency) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [facts.checkoutReference, facts.txRef, facts.providerTransactionId, orderNumber, facts.customerEmail, facts.amount, facts.currency],
    );
    await connection.execute(
      'INSERT INTO orders (orderNumber, customerEmail, customerName, customerPhone, items, subtotal, shippingCost, tax, totalAmount, status, paymentMethod, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [orderNumber, facts.customerEmail, input.pending.customerName, input.pending.customerPhone || null, JSON.stringify(input.pending.items), input.pending.subtotal, input.pending.shippingCost, input.pending.tax, facts.amount, 'paid', 'flutterwave', 'Provider-verified payment; fulfillment queued'],
    );
    await connection.execute(
      'INSERT INTO payment_fulfillment_outbox (checkout_reference, order_number) VALUES (?, ?)',
      [facts.checkoutReference, orderNumber],
    );
    await connection.commit();
    return { orderNumber, duplicate: false, fulfillmentQueued: true };
  } catch (error) {
    await connection.rollback();
    if (!duplicateKey(error)) throw error;
    const [rows] = await database.execute<mysql.RowDataPacket[]>(
      'SELECT checkout_reference, tx_ref, provider_transaction_id, order_number, customer_email, amount, currency, status FROM payment_finalizations WHERE checkout_reference = ? OR provider_transaction_id = ? OR tx_ref = ?',
      [facts.checkoutReference, facts.providerTransactionId, facts.txRef],
    );
    if (rows.length !== 1 || !sameFinalization(rows[0] as FinalizationRow, facts) ||
        (input.pending.orderNumber && input.pending.orderNumber !== rows[0].order_number)) throw new Error('Provider transaction, reference, or checkout belongs to another order');
    return { orderNumber: String(rows[0].order_number), duplicate: true, fulfillmentQueued: true };
  } finally {
    connection.release();
  }
}

export async function recordPaymentReversalForReview(input: { providerEventId: string; providerTransactionId: string; txRef?: string; reason: string }, env: Record<string, string | undefined> = process.env) {
  if (!input.providerEventId || !/^[1-9]\d*$/.test(input.providerTransactionId) || !input.reason.trim()) throw new Error('Invalid reversal review facts');
  const database = paymentPool(env);
  const connection = await database.getConnection();
  try {
    await connection.beginTransaction();
    await connection.execute(
      'INSERT INTO payment_reversal_reviews (provider_event_id, provider_transaction_id, tx_ref, reason) VALUES (?, ?, ?, ?)',
      [input.providerEventId, input.providerTransactionId, input.txRef || null, input.reason.slice(0, 300)],
    );
    await connection.execute('UPDATE payment_finalizations SET status = ? WHERE provider_transaction_id = ?', ['review_required', input.providerTransactionId]);
    await connection.execute("UPDATE payment_fulfillment_outbox o JOIN payment_finalizations p ON p.checkout_reference = o.checkout_reference SET o.status = 'blocked' WHERE p.provider_transaction_id = ? AND o.status IN ('pending', 'claimed')", [input.providerTransactionId]);
    await connection.commit();
    return { reviewRequired: true };
  } catch (error) {
    await connection.rollback();
    if (duplicateKey(error)) {
      const [rows] = await database.execute<mysql.RowDataPacket[]>('SELECT provider_transaction_id, tx_ref, reason FROM payment_reversal_reviews WHERE provider_event_id = ?', [input.providerEventId]);
      const prior = rows[0];
      if (rows.length === 1 && prior.provider_transaction_id === input.providerTransactionId && (prior.tx_ref || null) === (input.txRef || null) && prior.reason === input.reason.slice(0, 300)) return { reviewRequired: true, duplicate: true };
      throw new Error('Reversal event ID belongs to another payment');
    }
    throw error;
  } finally {
    connection.release();
  }
}

// Claim only. External work must use orderNumber as its idempotency key, then
// acknowledge it separately. A crashed claim can be recovered after the lease.
export async function processOnePendingFulfillmentInstruction(env: Record<string, string | undefined> = process.env) {
  const database = paymentPool(env);
  const connection = await database.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute<mysql.RowDataPacket[]>(
      "SELECT o.checkout_reference, o.order_number, o.attempt_count FROM payment_fulfillment_outbox o JOIN payment_finalizations p ON p.checkout_reference = o.checkout_reference WHERE (o.status = 'pending' OR (o.status = 'claimed' AND o.updated_at < NOW() - INTERVAL 5 MINUTE)) AND p.status = 'paid' ORDER BY o.created_at, o.checkout_reference LIMIT 1 FOR UPDATE SKIP LOCKED",
    );
    if (!rows.length) { await connection.commit(); return null; }
    const row = rows[0];
    const [outboxUpdate] = await connection.execute<mysql.ResultSetHeader>(
      "UPDATE payment_fulfillment_outbox SET status = 'claimed', attempt_count = attempt_count + 1, updated_at = NOW() WHERE checkout_reference = ? AND status IN ('pending', 'claimed')",
      [row.checkout_reference],
    );
    if (outboxUpdate.affectedRows !== 1) throw new Error('Fulfillment instruction claim failed');
    await connection.commit();
    return { checkoutReference: String(row.checkout_reference), orderNumber: String(row.order_number), attemptCount: Number(row.attempt_count) + 1 };
  } catch (error) { await connection.rollback(); throw error; }
  finally { connection.release(); }
}

export async function acknowledgeFulfillmentInstruction(input: { checkoutReference: string; orderNumber: string }, env: Record<string, string | undefined> = process.env) {
  const database = paymentPool(env);
  const connection = await database.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute<mysql.RowDataPacket[]>(
      'SELECT o.status AS outbox_status, p.status AS payment_status FROM payment_fulfillment_outbox o JOIN payment_finalizations p ON p.checkout_reference = o.checkout_reference WHERE o.checkout_reference = ? AND o.order_number = ? FOR UPDATE',
      [input.checkoutReference, input.orderNumber],
    );
    if (rows.length !== 1 || rows[0].outbox_status !== 'claimed' || rows[0].payment_status !== 'paid') throw new Error('Fulfillment claim is unavailable or payment requires review');
    const [orderUpdate] = await connection.execute<mysql.ResultSetHeader>("UPDATE orders SET status = 'processing' WHERE orderNumber = ? AND status = 'paid'", [input.orderNumber]);
    if (orderUpdate.affectedRows !== 1) throw new Error('Canonical paid order is unavailable for fulfillment');
    await connection.execute("UPDATE payment_fulfillment_outbox SET status = 'delivered' WHERE checkout_reference = ? AND status = 'claimed'", [input.checkoutReference]);
    await connection.commit();
  } catch (error) { await connection.rollback(); throw error; }
  finally { connection.release(); }
}
