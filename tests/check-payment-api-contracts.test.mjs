import assert from 'node:assert/strict';
import test from 'node:test';
import { api, ApiError } from '../src/api.js';

const requestId = '00000000-0000-4000-8000-000000000001';
function mockApi(t, reply) {
  const requests = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    requests.push({ url, ...options });
    return reply(requests.at(-1));
  });
  return requests;
}
const json = (value, status = 200) =>
  new Response(JSON.stringify(value), { status, headers: { 'Content-Type': 'application/json' } });

test('top-up sends a decimal JSON number, cookie credentials and the supplied request ID', async (t) => {
  const requests = mockApi(t, () =>
    json({ amount: 1250.5, balanceAfter: 1250.5, currency: 'KZT' }),
  );
  await api('/wallet/my/top-ups', 'POST', { amount: '1250.50', requestId });
  assert.equal(requests[0].url, '/api/v1/wallet/my/top-ups');
  assert.equal(requests[0].method, 'POST');
  assert.equal(requests[0].credentials, 'include');
  assert.equal(requests[0].headers['Content-Type'], 'application/json');
  assert.deepEqual(JSON.parse(requests[0].body), { amount: 1250.5, requestId });
});

test('withdrawal uses the dedicated endpoint and does not add a user ID', async (t) => {
  const requests = mockApi(t, () => json({ kind: 'WITHDRAWAL', amount: 600, balanceAfter: 1000 }));
  await api('/wallet/my/withdrawals', 'POST', { amount: '600.00', requestId });
  assert.equal(requests[0].url, '/api/v1/wallet/my/withdrawals');
  assert.deepEqual(JSON.parse(requests[0].body), { amount: 600, requestId });
});

test('membership purchase sends only the plan ID and operation key', async (t) => {
  const requests = mockApi(t, () => json({ id: 42, planId: 7, remainingSessions: 4 }));
  const result = await api('/subscriptions/purchase', 'POST', { planId: 7, requestId });
  assert.equal(requests[0].method, 'POST');
  assert.equal(requests[0].url, '/api/v1/subscriptions/purchase');
  assert.deepEqual(JSON.parse(requests[0].body), { planId: 7, requestId });
  assert.equal(result.remainingSessions, 4);
});

test('membership quote preserves the subscription choice and zero wallet payment', async (t) => {
  const requests = mockApi(t, () =>
    json({ useSubscription: true, subscriptionId: 42, total: 0, additionalWalletPayment: 0 }),
  );
  const result = await api('/trainings/9/bookings/quote', 'POST', { subscriptionId: 42 });
  assert.equal(requests[0].url, '/api/v1/trainings/9/bookings/quote');
  assert.deepEqual(JSON.parse(requests[0].body), { subscriptionId: 42 });
  assert.equal(result.useSubscription, true);
  assert.equal(result.total, '0');
  assert.equal(result.additionalWalletPayment, '0');
});

test('discount quote sends a discount instance ID without a membership ID', async (t) => {
  const requests = mockApi(t, () =>
    json({ originalPrice: 4000, discountPercent: 25, total: 3000 }),
  );
  const result = await api('/trainings/9/bookings/quote', 'POST', { discountPurchaseId: 5 });
  assert.deepEqual(JSON.parse(requests[0].body), { discountPurchaseId: 5 });
  assert.equal(result.total, '3000');
  assert.equal(result.discountPercent, 25);
});

test('booking keeps the selected language and reads the payment receipt', async (t) => {
  const requests = mockApi(t, () =>
    json(
      {
        id: 12,
        paymentMethod: 'WALLET',
        originalPrice: 4000,
        paidAmount: 3600,
        discountPercent: 10,
      },
      201,
    ),
  );
  const result = await api('/trainings/9/bookings?lang=kk', 'POST', { discountPurchaseId: 5 });
  assert.equal(requests[0].url, '/api/v1/trainings/9/bookings?lang=kk');
  assert.equal(result.paymentMethod, 'WALLET');
  assert.equal(result.originalPrice, '4000');
  assert.equal(result.paidAmount, '3600');
});

test('trainer-specific discount purchase cannot silently fall back to shared rewards', async (t) => {
  const requests = mockApi(t, () => json({ trainerId: 3, stars: 0, discounts: [] }));
  await api('/rewards/my/trainers/3/purchases', 'POST', { percent: 10, requestId });
  assert.equal(requests[0].url, '/api/v1/rewards/my/trainers/3/purchases');
  assert.deepEqual(JSON.parse(requests[0].body), { percent: 10, requestId });
});

test('amount validation errors preserve field details for the form', async (t) => {
  mockApi(t, () =>
    json(
      {
        code: 'VALIDATION_FAILED',
        message: 'Invalid amount',
        fields: { amount: 'Must be positive' },
      },
      400,
    ),
  );
  await assert.rejects(
    () => api('/wallet/my/top-ups', 'POST', { amount: '0', requestId }),
    (error) => {
      assert.ok(error instanceof ApiError);
      assert.equal(error.status, 400);
      assert.equal(error.code, 'VALIDATION_FAILED');
      assert.deepEqual(error.fields, { amount: 'Must be positive' });
      return true;
    },
  );
});

test('an idempotency conflict is returned without an automatic retry', async (t) => {
  const requests = mockApi(t, () =>
    json({ code: 'IDEMPOTENCY_CONFLICT', message: 'Different request', fields: {} }, 409),
  );
  await assert.rejects(
    () => api('/subscriptions/purchase', 'POST', { planId: 7, requestId }),
    (error) => error.status === 409 && error.code === 'IDEMPOTENCY_CONFLICT',
  );
  assert.equal(requests.length, 1);
});

test('manual retry after a network failure retains the exact original payload', async (t) => {
  let attempt = 0;
  const requests = mockApi(t, () => {
    attempt++;
    if (attempt === 1) throw new TypeError('Simulated network failure');
    return json({ requestId, kind: 'TOP_UP', amount: 500, balanceAfter: 500 });
  });
  const operation = { amount: '500.00', requestId };
  await assert.rejects(
    () => api('/wallet/my/top-ups', 'POST', operation),
    (error) => error.status === 0,
  );
  assert.equal(requests.length, 1);
  await api('/wallet/my/top-ups', 'POST', operation);
  assert.equal(requests.length, 2);
  assert.equal(requests[1].body, requests[0].body);
  assert.deepEqual(operation, { amount: '500.00', requestId });
});
