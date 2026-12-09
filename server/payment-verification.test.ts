import { describe, expect, it } from 'vitest';
import { assertPeacefulVerifiedPayment } from './payment-verification';

const base = { transactionId: '172703', txRef: 'ptflw.signed.ref', amount: 3000, customerEmail: 'buyer@example.test', verified: { id: 172703, status: 'successful', tx_ref: 'ptflw.signed.ref', amount: 3000, currency: 'NGN', customer: { email: 'buyer@example.test' } } };

describe('Flutterwave order payment binding', () => {
  it('accepts the exact provider transaction', () => expect(assertPeacefulVerifiedPayment(base)).toBe(true));
  for (const [name, change] of [
    ['transaction ID', { transactionId: '172704' }],
    ['reference', { txRef: 'other' }],
    ['amount', { amount: 2999 }],
    ['currency', { verified: { ...base.verified, currency: 'USD' } }],
    ['customer', { customerEmail: 'other@example.test' }],
    ['status', { verified: { ...base.verified, status: 'failed' } }],
    ['subaccount', { verified: { ...base.verified, subaccount_id: 'RS_WRONG' } }],
  ] as const) it(`rejects a wrong ${name}`, () => expect(() => assertPeacefulVerifiedPayment({ ...base, ...change })).toThrow());
  it('does not accept customer metadata as settlement evidence', () => expect(() => assertPeacefulVerifiedPayment({ ...base, expectedSubaccountId: `RS_${'C'.repeat(32)}`, verified: { ...base.verified, meta: { subaccount_id: `RS_${'C'.repeat(32)}` } } })).toThrow());
});
