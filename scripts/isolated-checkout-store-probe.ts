import assert from 'node:assert/strict';
import { mkdtemp, unlink, rmdir } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

if (process.env.VERCEL || process.env.CLOUDINARY_URL || process.env.CLOUDINARY_API_KEY || process.env.CLOUDINARY_API_SECRET || process.env.CLOUDINARY_CLOUD_NAME) throw new Error('Refusing a remote Peaceful Taste store');
const originalCwd = process.cwd();
const root = await mkdtemp(path.join(os.tmpdir(), 'peaceful-synthetic-checkouts-'));
if (!path.resolve(root).startsWith(path.resolve(os.tmpdir()) + path.sep)) throw new Error('Disposable path escaped the system temp directory');
let checkoutReference: string | null = null;
let probeUnsafe = false;
try {
  process.chdir(root);
  const { createPendingCheckout, getPendingCheckout, updatePendingCheckout } = await import('../server/pending-checkouts');
  const checkout = await createPendingCheckout({ customerName: 'Synthetic Buyer', customerEmail: 'buyer@example.test', deliveryLocation: 'Synthetic', deliveryAddress: 'Synthetic', items: [{ productId: 'synthetic', name: 'Synthetic Item', quantity: 1, price: 100 }], subtotal: 100, tax: 0, shippingCost: 0, totalAmount: 100 });
  checkoutReference = checkout.checkoutReference;
  const [workerA, workerB] = await Promise.all([getPendingCheckout(checkoutReference), getPendingCheckout(checkoutReference)]);
  assert.ok(workerA && workerB);
  const [a, b] = await Promise.all([
    updatePendingCheckout(checkoutReference, { status: 'completed', orderNumber: 'ORD-SYNTHETIC-A' }),
    updatePendingCheckout(checkoutReference, { status: 'completed', orderNumber: 'ORD-SYNTHETIC-B' }),
  ]);
  const final = await getPendingCheckout(checkoutReference);
  const bothFinalized = Boolean(a?.orderNumber && b?.orderNumber && a.orderNumber !== b.orderNumber);
  if (bothFinalized) probeUnsafe = true;
  console.log(JSON.stringify({ result: bothFinalized ? 'FAIL' : 'PASS', check: 'single_checkout_claim', bothWorkersReturnedCompletion: bothFinalized, finalStoredOrder: final?.orderNumber ? 'one_of_two' : 'none', target: 'isolated_local_json_only' }));
} finally {
  process.chdir(originalCwd);
  if (checkoutReference) await unlink(path.join(root, 'data', 'pending-checkouts', `${checkoutReference}.json`));
  await rmdir(path.join(root, 'data', 'pending-checkouts'));
  await rmdir(path.join(root, 'data'));
  await rmdir(root);
  console.log(JSON.stringify({ result: 'CLEANED', target: 'isolated_local_json_only' }));
  if (probeUnsafe) process.exitCode = 1;
}
