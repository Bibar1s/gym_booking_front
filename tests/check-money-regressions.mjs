import assert from 'node:assert/strict';
import { parseMoneyJson, formatMoney } from '../src/payment-model.js';
const cases = [
  [
    'Большая цена',
    () =>
      assert.equal(parseMoneyJson('{"price":99999999999999999.99}').price, '99999999999999999.99'),
  ],
  [
    'Сумма котировки',
    () => assert.equal(parseMoneyJson('{"total":3000.25,"currency":"KZT"}').total, '3000.25'),
  ],
  ['Пагинация числовая', () => assert.equal(parseMoneyJson('{"items":[],"total":24}').total, 24)],
  [
    'Текст пользователя сохраняется',
    () =>
      assert.equal(
        parseMoneyJson(JSON.stringify({ text: '"price":99999999999999999.99' })).text,
        '"price":99999999999999999.99',
      ),
  ],
  [
    'Вложенная цена',
    () =>
      assert.equal(parseMoneyJson('{"items":[{"price":1.01}],"total":1}').items[0].price, '1.01'),
  ],
  ['Баланс ноль', () => assert.equal(parseMoneyJson('{"balance":0}').balance, '0')],
  ['Цена с двумя знаками', () => assert.equal(formatMoney('4000.50'), '4 000,50 ₸')],
  [
    'Большая цена без округления',
    () => assert.equal(formatMoney('99999999999999999.99'), '99 999 999 999 999 999,99 ₸'),
  ],
  ['Нулевой баланс', () => assert.equal(formatMoney(0), '0,00 ₸')],
  ['Неверный JSON отклоняется', () => assert.throws(() => parseMoneyJson('<html>'))],
];
for (const [name, run] of cases) {
  run();
  console.log('PASS ' + name);
}
