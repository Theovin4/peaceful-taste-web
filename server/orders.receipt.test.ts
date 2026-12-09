import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const originalCwd = process.cwd();
let tempDir = '';

describe('order receipt flow', () => {
  beforeAll(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'peaceful-taste-order-test-'));
    process.chdir(tempDir);
  });

  afterAll(() => {
    process.chdir(originalCwd);
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('uses server prices, creates an order receipt, and stores uploaded proof', async () => {
    const { appRouter } = await import('./routers');

    const caller = appRouter.createCaller({
      req: {} as any,
      res: {} as any,
      user: null,
      isAdminSession: false,
    });

    const pending = await caller.orders.createPendingCheckout({
      customerEmail: 'customer@example.com',
      customerName: 'Receipt Test Customer',
      customerPhone: '+2348012345678',
      deliveryLocation: 'Magboro',
      deliveryAddress: '12 Example Street, Magboro, Ogun State, near the expressway bridge',
      items: [
        {
          productId: 'parfait-1',
          name: 'Tampered product name',
          quantity: 2,
          price: 1,
        },
      ],
      subtotal: 2,
      tax: 0,
      shippingCost: 0,
    });

    expect(pending.success).toBe(true);
    expect(pending.items[0].name).toBe('Fruit Parfait 330ml');
    expect(pending.items[0].price).toBe(3000);
    expect(pending.subtotal).toBe(6000);
    expect(pending.tax).toBe(150);
    expect(pending.shippingCost).toBe(2500);
    expect(pending.totalAmount).toBe(8650);

    const uploaded = await caller.orders.uploadReceipt({
      checkoutReference: pending.checkoutReference,
      receiptName: 'bank-transfer-proof.png',
      receiptDataUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a6n0AAAAASUVORK5CYII=',
    });

    expect(uploaded.success).toBe(true);
    expect(uploaded.orderNumber).toMatch(/^ORD-\d+-[A-F0-9]{8}$/);
    expect(uploaded.receipt.fileName).toContain(uploaded.orderNumber);
    expect(Buffer.from(uploaded.receipt.pdfBase64, 'base64').subarray(0, 4).toString()).toBe('%PDF');
    expect(uploaded.receipt.businessWhatsAppUrl).toContain('wa.me');
    expect(uploaded.receipt.businessEmailUrl).toContain('mailto:');
    expect(fs.existsSync(uploaded.savedReceiptPath)).toBe(true);
    expect(path.basename(uploaded.savedReceiptPath)).toContain(pending.checkoutReference);
    expect(fs.existsSync(path.join(tempDir, 'data', 'orders.xlsx'))).toBe(true);
  }, 30000);
});
