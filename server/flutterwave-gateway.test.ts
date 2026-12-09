import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { registerPeacefulGatewayIntent, verifyPeacefulGatewayDelivery } from './flutterwave-gateway';

const secret = 'peaceful-gateway-test-secret-long-enough';
const nowMs = 1_800_000_000_000;
describe('disabled Peaceful Taste gateway integration', () => {
  it('does not register by default', async () => expect((await registerPeacefulGatewayIntent({ checkoutReference: 'CHK-1', txRef: 'ptflw.ref.sig', amount: 3000 }, { env: {} as NodeJS.ProcessEnv })).skipped).toBe(true));
  it('registers only the approved Peaceful Taste subaccount', async () => {
    const id = `RS_${'C'.repeat(32)}`;
    let body: { expectedSubaccountId?: string } | null = null;
    const result = await registerPeacefulGatewayIntent({ checkoutReference: 'CHK-1', txRef: 'ptflw.ref.sig', amount: 3000 }, { env: { NODE_ENV: 'test', FLUTTERWAVE_GATEWAY_MODE: 'enforce', FLUTTERWAVE_GATEWAY_URL: 'https://gateway.example.test', FLUTTERWAVE_GATEWAY_REGISTRATION_SECRET: secret, FLUTTERWAVE_SUBACCOUNT_ROUTING_MODE: 'enforce', FLUTTERWAVE_PEACEFUL_TASTE_SUBACCOUNT_ID: id, FLUTTERWAVE_PEACEFUL_TASTE_SUBACCOUNT_APPROVED_ID: id } as NodeJS.ProcessEnv, fetchImpl: (async (_url, init) => { body = JSON.parse(String(init?.body)); return new Response(null, { status: 201 }); }) as typeof fetch });
    expect(result.registered).toBe(true);
    expect(body?.expectedSubaccountId).toBe(id);
  });
  it('requires the exact signed delivery and application', () => {
    const envelope = { schemaVersion: 1, deliveryId: 'delivery-1', eventId: 'event-1', applicationId: 'peaceful_taste', eventType: 'charge.completed', internalEntityId: 'CHK-1', ownership: { source: 'intent', txRef: 'ptflw.ref.sig', providerSubscriptionId: null }, verification: { kind: 'provider_transaction', apiVersion: 'v3', providerTransactionId: '172703', status: 'successful', amountMinor: '300000', currency: 'NGN', financialUpdateAllowed: true } };
    const rawBody = JSON.stringify(envelope), timestamp = Math.floor(nowMs / 1000);
    const signature = createHmac('sha256', secret).update(`${timestamp}.delivery-1.${rawBody}`).digest('base64');
    const headers = new Headers({ 'x-gateway-app-id': 'peaceful_taste', 'x-gateway-timestamp': String(timestamp), 'x-gateway-delivery-id': 'delivery-1', 'x-gateway-signature': signature });
    expect(verifyPeacefulGatewayDelivery({ rawBody, headers, secret, nowMs }).ok).toBe(true);
    expect(verifyPeacefulGatewayDelivery({ rawBody: `${rawBody} `, headers, secret, nowMs }).ok).toBe(false);
    expect(verifyPeacefulGatewayDelivery({ rawBody, headers, secret, nowMs: nowMs + 301000 }).ok).toBe(false);
    expect(verifyPeacefulGatewayDelivery({ rawBody, headers, nowMs }).ok).toBe(false);
  });
});
