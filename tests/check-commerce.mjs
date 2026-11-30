import assert from 'node:assert/strict';
import {
  moneyValue,
  encodeBody,
  bookingChoice,
  eligibleSubscriptions,
  allPages,
} from '../src/payment-model.js';
const results = [];
async function test(name, run) {
  await run();
  results.push({ name, status: 'PASS' });
}
await test('Положительная сумма', () => assert.equal(moneyValue('4000.25'), '4000.25'));
await test('Нулевая цена занятия', () => assert.equal(moneyValue('0', true), '0'));
await test('Ноль пополнения запрещён', () => assert.throws(() => moneyValue('0.00')));
await test('Точность и отрицательные суммы', () => {
  for (const value of ['-1', '1.123', '1e3', 'NaN']) assert.throws(() => moneyValue(value));
});
await test('Большая цена передаётся без округления', () =>
  assert.equal(
    encodeBody({ price: moneyValue('99999999999999999.99'), name: 'Plan' }),
    '{"price":99999999999999999.99,"name":"Plan"}',
  ));
await test('Абонемент не смешивается со скидкой', () =>
  assert.deepEqual(bookingChoice('subscription', '42'), { subscriptionId: 42 }));
await test('Выбор экземпляра скидки', () =>
  assert.deepEqual(bookingChoice('discount', '5'), { discountPurchaseId: 5 }));
await test('Обычная оплата совместима со старой записью', () =>
  assert.deepEqual(bookingChoice('wallet'), {}));
await test('Абонемент должен подходить тренеру и времени занятия', () => {
  const t = { trainerId: 3, startTime: '2027-01-02T00:00:00Z' };
  const good = {
    id: 1,
    trainerId: 3,
    status: 'ACTIVE',
    remainingSessions: 1,
    expiresAt: '2027-01-03T00:00:00Z',
  };
  assert.deepEqual(
    eligibleSubscriptions(
      [
        good,
        { ...good, trainerId: 4 },
        { ...good, remainingSessions: 0 },
        { ...good, status: 'EXPIRED' },
        { ...good, expiresAt: t.startTime },
      ],
      t,
    ),
    [good],
  );
});
await test('Все страницы абонементов загружаются', async () => {
  const calls = [];
  const result = await allPages(async (path) => {
    calls.push(path);
    return {
      items: calls.length === 1 ? Array.from({ length: 100 }, (_, i) => i) : [100],
      total: 101,
    };
  }, '/subscriptions/my');
  assert.equal(result.length, 101);
  assert.ok(calls[1].includes('page=1'));
});
console.log('10/10 payment and membership unit tests PASS');
