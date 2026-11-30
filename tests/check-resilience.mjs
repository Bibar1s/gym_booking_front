import assert from 'node:assert/strict';
import { api } from '../src/api.js';
import { errorMessage } from '../src/api-errors.js';
import { encodeBody, moneyValue } from '../src/payment-model.js';
const results = [];
async function test(name, run) {
  await run();
  results.push(name);
  console.log('PASS ' + name);
}
const originalFetch = globalThis.fetch;
await test('Сумма с ведущими нулями становится корректным JSON', () =>
  assert.equal(JSON.parse(encodeBody({ amount: moneyValue('00004,50') })).amount, 4.5));
await test('Серверные ошибки оплаты объясняются на трёх языках', () => {
  for (const lang of ['ru', 'kk', 'en']) assert.ok(errorMessage('INSUFFICIENT_FUNDS', lang));
});
await test('Неизвестный код сохраняет серверное сообщение', async () => {
  globalThis.fetch = async () =>
    new Response('{"code":"UNKNOWN","message":"Custom refusal","fields":{}}', { status: 409 });
  await assert.rejects(
    () => api('/wallet/my'),
    (e) => e.message === 'Custom refusal' && e.code === 'UNKNOWN',
  );
});
await test('Сетевая ошибка остаётся неопределённой операцией', async () => {
  globalThis.fetch = async () => {
    throw new TypeError('Network');
  };
  await assert.rejects(
    () => api('/wallet/my/top-ups', 'POST', { amount: 100, requestId: 'test' }),
    (e) => e.status === 0,
  );
});
await test('Публичный профиль не вызывает повторное окно входа', async () => {
  let events = 0;
  globalThis.window = { dispatchEvent: () => events++ };
  globalThis.fetch = async () =>
    new Response('{"code":"AUTHENTICATION_REQUIRED"}', { status: 401 });
  await assert.rejects(() => api('/auth/me?lang=ru'));
  assert.equal(events, 0);
});
await test('Истечение сессии кошелька обрабатывается', async () => {
  let events = 0;
  globalThis.window = { dispatchEvent: () => events++ };
  globalThis.fetch = async () =>
    new Response('{"code":"AUTHENTICATION_REQUIRED"}', { status: 401 });
  await assert.rejects(() => api('/wallet/my'));
  assert.equal(events, 1);
});
await test('Ошибка оплаты выводится по-английски', async () => {
  globalThis.document = { documentElement: { lang: 'en' } };
  globalThis.fetch = async () =>
    new Response('{"code":"INSUFFICIENT_FUNDS","message":"Backend text"}', { status: 409 });
  await assert.rejects(
    () => api('/wallet/my'),
    (e) => e.message.startsWith('Insufficient funds.'),
  );
});
await test('Ошибка оплаты выводится по-казахски', async () => {
  globalThis.document = { documentElement: { lang: 'kk' } };
  globalThis.fetch = async () =>
    new Response('{"code":"SUBSCRIPTION_EXPIRED","message":"Backend text"}', { status: 409 });
  await assert.rejects(
    () => api('/wallet/my'),
    (e) => e.message.includes('мерзімі'),
  );
});
await test('Таймаут прерывает зависший запрос', async () => {
  const setTimer = globalThis.setTimeout;
  globalThis.setTimeout = (run) => setTimer(run, 5);
  globalThis.fetch = (_, options) =>
    new Promise((resolve, reject) =>
      options.signal.addEventListener('abort', () => reject(new Error('Aborted'))),
    );
  try {
    await assert.rejects(
      () => api('/wallet/my'),
      (e) => e.status === 0,
    );
  } finally {
    globalThis.setTimeout = setTimer;
  }
});
await test('Ответ без объекта не ломает интерфейс', async () => {
  globalThis.fetch = async () => new Response('null');
  await assert.rejects(
    () => api('/wallet/my'),
    (e) => e.status === 502,
  );
});
globalThis.fetch = originalFetch;
delete globalThis.document;
delete globalThis.window;
console.log(results.length + '/10 resilience checks PASS');
