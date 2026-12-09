import { parseAndValidateFlutterwaveTxRef, verifyFlutterwaveTransaction } from './flutterwave';
import { verifyPeacefulGatewayDelivery } from './flutterwave-gateway';
import { peacefulTasteCheckoutSubaccount } from './flutterwave-subaccount';
import { getPendingCheckout, updatePendingCheckout } from './pending-checkouts';
import { assertPeacefulVerifiedPayment } from './payment-verification';
import { finalizeVerifiedPaymentAtomically, transactionalPaymentFinalizationEnabled } from './transactional-payment-finalization';

export async function receivePeacefulGatewayDelivery(request: Request, options: {
  env?: NodeJS.ProcessEnv;
  verifyImpl?: typeof verifyFlutterwaveTransaction;
  nowMs?: number;
} = {}) {
  const env = options.env ?? process.env;
  if (env.FLUTTERWAVE_GATEWAY_RECEIVER_MODE !== 'enforce' || !transactionalPaymentFinalizationEnabled(env)) {
    return Response.json({ error: 'receiver_disabled' }, { status: 503 });
  }
  const rawBody = await request.text();
  if (rawBody.length > 16_384) return Response.json({ error: 'payload_too_large' }, { status: 413 });
  const signed = verifyPeacefulGatewayDelivery({ rawBody, headers: request.headers, secret: env.FLUTTERWAVE_GATEWAY_DELIVERY_SECRET, nowMs: options.nowMs });
  if (!signed.ok) return Response.json({ error: 'gateway_auth_failed' }, { status: signed.reason === 'secret_missing' ? 503 : 401 });
  const event = signed.envelope;
  if (!['charge.completed', 'payment.completed', 'transaction.completed'].includes(event.eventType) ||
      event.ownership.txRef !== event.ownership.txRef?.trim() || event.ownership.providerSubscriptionId !== null ||
      event.verification.apiVersion !== 'v3' || event.verification.financialUpdateAllowed !== true ||
      event.verification.status !== 'successful') return Response.json({ error: 'unsupported_delivery' }, { status: 409 });
  try {
    const reference = parseAndValidateFlutterwaveTxRef(event.ownership.txRef);
    if (reference.checkoutReference !== event.internalEntityId) return Response.json({ error: 'checkout_ownership_mismatch' }, { status: 409 });
    const pending = await getPendingCheckout(reference.checkoutReference);
    if (!pending || pending.status === 'cancelled' || String(Math.round(pending.totalAmount * 100)) !== event.verification.amountMinor || event.verification.currency !== 'NGN') {
      return Response.json({ error: 'checkout_facts_mismatch' }, { status: 409 });
    }
    const provider = await (options.verifyImpl ?? verifyFlutterwaveTransaction)(event.verification.providerTransactionId);
    const expectedSubaccountId = peacefulTasteCheckoutSubaccount(env);
    assertPeacefulVerifiedPayment({ transactionId: event.verification.providerTransactionId, txRef: event.ownership.txRef,
      amount: pending.totalAmount, customerEmail: pending.customerEmail, expectedSubaccountId, verified: provider });
    if (provider.status !== event.verification.status || provider.currency !== event.verification.currency ||
        Math.round(Number(provider.amount) * 100) !== Number(event.verification.amountMinor)) return Response.json({ error: 'provider_facts_mismatch' }, { status: 409 });
    const result = await finalizeVerifiedPaymentAtomically({ pending, txRef: event.ownership.txRef,
      providerTransactionId: event.verification.providerTransactionId, verified: provider, expectedSubaccountId }, env);
    const updated = await updatePendingCheckout(reference.checkoutReference, { status: 'completed', paymentMethod: 'flutterwave', orderNumber: result.orderNumber,
      notes: 'Provider-verified payment; fulfillment queued.' });
    if (!updated) return Response.json({ error: 'checkout_recovery_required' }, { status: 503 });
    return Response.json({ received: true, duplicate: result.duplicate, orderNumber: result.orderNumber });
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    if (/mismatch|invalid|belongs to another|cancelled|requires review|not the verified/i.test(message)) return Response.json({ error: 'payment_mismatch' }, { status: 409 });
    return Response.json({ error: 'delivery_retry_required' }, { status: 503 });
  }
}
