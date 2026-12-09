import { afterEach, describe, expect, it, vi } from 'vitest';
import { createFlutterwaveTxRef } from './flutterwave';
import { finalizeVerifiedPaymentAtomically, transactionalPaymentFinalizationEnabled } from './transactional-payment-finalization';
import type { PendingCheckoutRecord } from './pending-checkouts';

const pending: PendingCheckoutRecord = {
  checkoutReference: 'CHK-1760000000000-ABC123', createdAt: new Date().toISOString(), customerName: 'Synthetic Buyer', customerEmail: 'buyer@example.test', deliveryLocation: 'Synthetic', deliveryAddress: 'Synthetic location', items: [{ productId: 'synthetic', name: 'Synthetic item', quantity: 1, price: 100 }], subtotal: 100, tax: 0, shippingCost: 0, totalAmount: 100, status: 'flutterwave_initialized',
};

afterEach(() => vi.unstubAllEnvs());

describe('review-only transactional finalization guard', () => {
  it('is disabled by default and cannot reach MySQL', async () => {
    expect(transactionalPaymentFinalizationEnabled({})).toBe(false);
    vi.stubEnv('JWT_SECRET', 'synthetic-signing-secret');
    const txRef = createFlutterwaveTxRef({ checkoutReference: pending.checkoutReference });
    await expect(finalizeVerifiedPaymentAtomically({ pending, txRef, providerTransactionId: '172703', verified: { id: 172703, tx_ref: txRef, status: 'successful', amount: 100, currency: 'NGN', customer: { email: pending.customerEmail } }, expectedSubaccountId: null }, {})).rejects.toThrow(/disabled/);
  });

  it('rejects another checkout and provider mismatch before opening a connection', async () => {
    vi.stubEnv('JWT_SECRET', 'synthetic-signing-secret');
    const txRef = createFlutterwaveTxRef({ checkoutReference: 'CHK-1760000000000-OTHER1' });
    await expect(finalizeVerifiedPaymentAtomically({ pending, txRef, providerTransactionId: '172703', verified: { id: 172703, tx_ref: txRef, status: 'successful', amount: 100, currency: 'NGN' }, expectedSubaccountId: null }, {})).rejects.toThrow(/ownership/);
    const ownRef = createFlutterwaveTxRef({ checkoutReference: pending.checkoutReference });
    await expect(finalizeVerifiedPaymentAtomically({ pending, txRef: ownRef, providerTransactionId: '172703', verified: { id: 172704, tx_ref: ownRef, status: 'successful', amount: 100, currency: 'NGN', customer: { email: pending.customerEmail } }, expectedSubaccountId: null }, {})).rejects.toThrow(/transaction ID/);
  });

  it('requires a provider verified customer before any database connection', async () => {
    vi.stubEnv('JWT_SECRET', 'synthetic-signing-secret');
    const txRef = createFlutterwaveTxRef({ checkoutReference: pending.checkoutReference });
    await expect(finalizeVerifiedPaymentAtomically({ pending, txRef, providerTransactionId: '172703', verified: { id: 172703, tx_ref: txRef, status: 'successful', amount: 100, currency: 'NGN' }, expectedSubaccountId: null }, {})).rejects.toThrow(/customer identity/);
  });
});
