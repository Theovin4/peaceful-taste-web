import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import { peacefulTasteCheckoutSubaccount } from './flutterwave-subaccount';

const envelopeSchema = z.object({
  schemaVersion: z.literal(1), deliveryId: z.string().min(1).max(200), eventId: z.string().min(1).max(200),
  applicationId: z.literal('peaceful_taste'), eventType: z.string().min(1).max(200), internalEntityId: z.string().min(1).max(200),
  ownership: z.object({ source: z.literal('intent'), txRef: z.string().min(1).max(300), providerSubscriptionId: z.null() }).strict(),
  verification: z.object({ kind: z.literal('provider_transaction'), apiVersion: z.enum(['v3', 'v4']), providerTransactionId: z.string().regex(/^[1-9]\d*$/), status: z.string().min(1).max(80), amountMinor: z.string().regex(/^\d+$/), currency: z.string().regex(/^[A-Z]{3}$/), financialUpdateAllowed: z.boolean() }).strict(),
}).strict();

function mode(env: NodeJS.ProcessEnv) {
  const value = String(env.FLUTTERWAVE_GATEWAY_MODE || '').trim().toLowerCase();
  return value === 'shadow' || value === 'enforce' ? value : 'off';
}
function secureEqual(left: string, right: string) { const a = Buffer.from(left); const b = Buffer.from(right); return a.length === b.length && timingSafeEqual(a, b); }
function intentUrl(base: string, env: NodeJS.ProcessEnv) {
  const url = new URL('/api/intents', base); const local = url.hostname === 'localhost' || url.hostname === '127.0.0.1';
  if (url.protocol !== 'https:' && !(env.NODE_ENV !== 'production' && local)) throw new Error('gateway_url_invalid');
  if (url.username || url.password || url.hash) throw new Error('gateway_url_invalid'); return url.toString();
}

export async function registerPeacefulGatewayIntent(input: { checkoutReference: string; txRef: string; amount: number }, options: { env?: NodeJS.ProcessEnv; fetchImpl?: typeof fetch; nowMs?: number; nonce?: string } = {}) {
  const env = options.env ?? process.env; const registrationMode = mode(env);
  if (registrationMode === 'off') return { mode: registrationMode, registered: false as const, skipped: true as const };
  try {
    const secret = String(env.FLUTTERWAVE_GATEWAY_REGISTRATION_SECRET || '').trim(); const base = String(env.FLUTTERWAVE_GATEWAY_URL || '').trim();
    const amountMinor = input.amount * 100; if (secret.length < 32 || !base) throw new Error('gateway_registration_not_configured');
    const subaccountId = peacefulTasteCheckoutSubaccount(env); if (!subaccountId) throw new Error('gateway_subaccount_not_configured');
    if (!Number.isSafeInteger(amountMinor) || amountMinor <= 0) throw new Error('gateway_amount_invalid');
    const nowMs = options.nowMs ?? Date.now(); const timestamp = Math.floor(nowMs / 1000); const nonce = options.nonce ?? randomBytes(24).toString('base64url');
    const rawBody = JSON.stringify({ internalEntityId: input.checkoutReference, txRef: input.txRef, amount: (amountMinor / 100).toFixed(2), currency: 'NGN', providerApiVersion: 'v3', expectedSubaccountId: subaccountId, expiresAt: new Date(nowMs + 86400000).toISOString() });
    const signature = createHmac('sha256', secret).update(`${timestamp}.${nonce}.${rawBody}`).digest('base64');
    const response = await (options.fetchImpl ?? fetch)(intentUrl(base, env), { method: 'POST', headers: { 'content-type': 'application/json', 'x-gateway-app-id': 'peaceful_taste', 'x-gateway-timestamp': String(timestamp), 'x-gateway-nonce': nonce, 'x-gateway-signature': signature }, body: rawBody, cache: 'no-store', signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error(`gateway_registration_http_${response.status}`); return { mode: registrationMode, registered: true as const, skipped: false as const };
  } catch (error) { if (registrationMode === 'enforce') throw error; return { mode: registrationMode, registered: false as const, skipped: false as const }; }
}

export function verifyPeacefulGatewayDelivery(input: { rawBody: string; headers: { get(name: string): string | null }; secret?: string; nowMs?: number }) {
  if (!input.secret || input.secret.length < 32) return { ok: false as const, reason: 'secret_missing' };
  const appId = input.headers.get('x-gateway-app-id'); const timestampText = input.headers.get('x-gateway-timestamp'); const deliveryId = input.headers.get('x-gateway-delivery-id'); const signature = input.headers.get('x-gateway-signature');
  if (appId !== 'peaceful_taste' || !timestampText || !deliveryId || !signature || !/^\d{10}$/.test(timestampText)) return { ok: false as const, reason: 'headers_invalid' };
  const timestamp = Number(timestampText); if (Math.abs(Math.floor((input.nowMs ?? Date.now()) / 1000) - timestamp) > 300) return { ok: false as const, reason: 'timestamp_expired' };
  const expected = createHmac('sha256', input.secret).update(`${timestamp}.${deliveryId}.${input.rawBody}`).digest('base64'); if (!secureEqual(expected, signature)) return { ok: false as const, reason: 'signature_invalid' };
  let parsed: unknown; try { parsed = JSON.parse(input.rawBody); } catch { return { ok: false as const, reason: 'payload_invalid' }; }
  const envelope = envelopeSchema.safeParse(parsed); if (!envelope.success || envelope.data.deliveryId !== deliveryId) return { ok: false as const, reason: 'payload_invalid' };
  return { ok: true as const, envelope: envelope.data };
}
