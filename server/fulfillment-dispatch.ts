import { acknowledgeFulfillmentInstruction, processOnePendingFulfillmentInstruction } from './transactional-payment-finalization';

type DispatchAdapter = {
  // The downstream must make this key durable and idempotent before production use.
  send(input: { orderNumber: string; idempotencyKey: string }): Promise<'accepted' | 'uncertain'>;
  status(idempotencyKey: string): Promise<'delivered' | 'not_found' | 'unknown'>;
};

export async function dispatchOneFulfillmentInstruction(adapter: DispatchAdapter, env: NodeJS.ProcessEnv = process.env) {
  if (env.PEACEFUL_FULFILLMENT_DISPATCH_MODE !== 'enforce') throw new Error('Fulfillment dispatch is disabled');
  const claim = await processOnePendingFulfillmentInstruction(env);
  if (!claim) return { status: 'empty' as const };
  const idempotencyKey = `peaceful_taste:order:${claim.orderNumber}`;
  const recovered = async () => {
    const downstream = await adapter.status(idempotencyKey).catch(() => 'unknown' as const);
    if (downstream !== 'delivered') return downstream;
    await acknowledgeFulfillmentInstruction(claim, env);
    return 'delivered' as const;
  };
  if (claim.attemptCount > 1) {
    const status = await recovered();
    if (status === 'delivered') return { status: 'recovered' as const, idempotencyKey };
    if (status !== 'not_found') return { status: 'uncertain' as const, idempotencyKey };
  }
  let result: 'accepted' | 'uncertain';
  try { result = await adapter.send({ orderNumber: claim.orderNumber, idempotencyKey }); }
  catch { result = 'uncertain'; }
  if (result === 'accepted') {
    await acknowledgeFulfillmentInstruction(claim, env);
    return { status: 'delivered' as const, idempotencyKey };
  }
  return { status: await recovered() === 'delivered' ? 'recovered' as const : 'uncertain' as const, idempotencyKey };
}
