import express, { type Express } from 'express';
import { receivePeacefulGatewayDelivery } from './gateway-delivery';

export function mountPeacefulGatewayReceiver(app: Express) {
  app.post('/api/internal/flutterwave-gateway', express.text({ type: 'application/json', limit: '16kb' }), async (req, res) => {
    const rawBody = typeof req.body === 'string' ? req.body : '';
    const headers = new Headers();
    for (const name of ['x-gateway-app-id', 'x-gateway-timestamp', 'x-gateway-delivery-id', 'x-gateway-signature']) {
      const value = req.headers[name];
      if (typeof value === 'string') headers.set(name, value);
    }
    const request = new Request('http://localhost/api/internal/flutterwave-gateway', { method: 'POST', headers, body: rawBody });
    const response = await receivePeacefulGatewayDelivery(request);
    res.status(response.status).set('Cache-Control', 'no-store').json(await response.json());
  });
}
