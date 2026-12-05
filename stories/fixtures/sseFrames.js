export const sseFrames = [
  {
    id: 'evt_01JH_CHECKOUT_001',
    event: 'checkout.started',
    timestamp: '2026-01-15T11:58:00.125Z',
    data: JSON.stringify({ checkout_id: 'chk_8f31', status: 'started', region: 'eu-west' })
  },
  {
    id: 'evt_01JH_CHECKOUT_002',
    event: 'checkout.item_added',
    timestamp: '2026-01-15T11:58:02.810Z',
    data: JSON.stringify({ checkout_id: 'chk_8f31', sku: 'linen-shirt', quantity: 2 })
  },
  {
    id: 'evt_01JH_CHECKOUT_003',
    event: 'checkout.payment_pending',
    timestamp: '2026-01-15T11:58:04.092Z',
    data: JSON.stringify({ checkout_id: 'chk_8f31', payment_id: 'pay_24cd', amount: 8490 })
  },
  {
    id: 'evt_01JH_CHECKOUT_004',
    event: 'checkout.completed',
    timestamp: '2026-01-15T11:58:05.744Z',
    data: JSON.stringify({ checkout_id: 'chk_8f31', status: 'complete', response_code: 201 })
  }
];
