import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Wallet, Plans, Subscriptions, Checkout } from '../src/Commerce.jsx';
import { LanguageContext } from '../src/i18n.jsx';
import { api } from '../src/api.js';
const render = (component) =>
  renderToStaticMarkup(<LanguageContext.Provider value="ru">{component}</LanguageContext.Provider>);
const cases = [
  [
    'Кошелёк ученика показывает пополнение',
    () => assert.match(render(<Wallet user={{ id: 1, role: 'STUDENT' }} />), /Пополнить баланс/),
  ],
  [
    'Кошелёк тренера показывает вывод',
    () => {
      const html = render(<Wallet user={{ id: 2, role: 'TRAINER' }} />);
      assert.match(html, /Вывести доступный баланс/);
      assert.doesNotMatch(html, /Пополнить баланс/);
    },
  ],
  [
    'Каталог предлагает тренера по имени',
    () => {
      const html = render(<Plans user={{ id: 1, role: 'STUDENT' }} />);
      assert.match(html, /Все тренеры/);
      assert.doesNotMatch(html, /Тренер по ID/);
    },
  ],
  [
    'Владелец может открыть создание тарифа',
    () => assert.match(render(<Plans user={{ id: 2, role: 'TRAINER' }} my />), /Создать тариф/),
  ],
  [
    'Список купленных абонементов имеет свой заголовок',
    () => assert.match(render(<Subscriptions />), /Мои абонементы/),
  ],
  [
    'Запись не подтверждается до расчёта',
    () => {
      const html = render(
        <Checkout user={{ id: 1 }} training={{ id: 1, trainerId: 2 }} lang="ru" />,
      );
      assert.match(html, /Загрузка способов оплаты/);
      assert.doesNotMatch(html, /Подтвердить запись/);
    },
  ],
  [
    'API сохраняет точность сумм',
    async () => {
      globalThis.fetch = async () => new Response('{"balance":99999999999999999.99}');
      assert.equal((await api('/wallet/my')).balance, '99999999999999999.99');
    },
  ],
  [
    'API сообщает об ошибке вместо повреждённых данных',
    async () => {
      globalThis.fetch = async () => new Response('<html>error</html>');
      await assert.rejects(
        () => api('/wallet/my'),
        (error) => error.status === 502,
      );
    },
  ],
  [
    'API обрабатывает 204',
    async () => {
      globalThis.fetch = async () => new Response(null, { status: 204 });
      assert.equal(await api('/bookings/1', 'DELETE'), null);
    },
  ],
  [
    'API сохраняет код отказа оплаты',
    async () => {
      globalThis.fetch = async () =>
        new Response('{"code":"INSUFFICIENT_FUNDS","message":"Not enough funds","fields":{}}', {
          status: 409,
        });
      await assert.rejects(
        () => api('/trainings/1/bookings', 'POST', {}),
        (error) => error.status === 409 && error.code === 'INSUFFICIENT_FUNDS',
      );
    },
  ],
];
for (const [name, run] of cases) {
  await run();
  console.log('PASS ' + name);
}
