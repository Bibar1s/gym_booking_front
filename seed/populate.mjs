import { fixtures, login, request, allPages } from './common.mjs';
import { createHash } from 'node:crypto';
function requestId(action, actor, target = '') {
  const hex = createHash('sha256')
    .update('PULSE demo seed v1|' + action + '|' + actor + '|' + target)
    .digest('hex');
  return (
    hex.slice(0, 8) +
    '-' +
    hex.slice(8, 12) +
    '-4' +
    hex.slice(13, 16) +
    '-a' +
    hex.slice(17, 20) +
    '-' +
    hex.slice(20, 32)
  );
}
const created = [];
for (const trainer of fixtures.trainers) {
  const session = await login(trainer.email),
    cookie = session.cookie;
  const existing = await allPages('/trainings/my-published', cookie),
    trainings = [];
  for (const offset of fixtures.classDays) {
    const start = new Date();
    start.setUTCDate(start.getUTCDate() + offset);
    start.setUTCHours(10, 0, 0, 0);
    const date = start.toISOString().slice(0, 10);
    const title = Object.fromEntries(
      Object.entries(trainer.title).map(([lang, text]) => [lang, text + ' · ' + date]),
    );
    let item = existing.find((x) => x.title === title.ru && x.status === 'OPEN');
    if (!item)
      item = (
        await request('/trainings', {
          cookie,
          method: 'POST',
          body: {
            title,
            description: fixtures.description,
            location: fixtures.location,
            startTime: start.toISOString(),
            endTime: new Date(+start + 3600000).toISOString(),
            maxCapacity: fixtures.capacity,
            price: trainer.price,
            rewardsEnabled: true,
          },
        })
      ).data;
    trainings.push(item);
  }
  const name = trainer.title.ru + ' · 4 занятия';
  const existingPlans = await allPages('/subscription-plans/my', cookie);
  let plan = existingPlans.find((x) => x.name === name && x.active);
  if (!plan)
    plan = (
      await request('/subscription-plans', {
        cookie,
        method: 'POST',
        body: {
          name,
          description: 'Четыре занятия в течение 30 дней',
          price: trainer.price * 3,
          ...fixtures.plan,
        },
      })
    ).data;
  created.push({ trainerId: session.data.id, trainings, plan });
  console.log(trainer.email + ' — занятия и тариф готовы');
}
for (let index = 0; index < fixtures.students.length; index++) {
  const student = fixtures.students[index],
    session = await login(student.email),
    cookie = session.cookie;
  const group = created[index % created.length];
  await request('/wallet/my/top-ups', {
    cookie,
    method: 'POST',
    body: { amount: fixtures.studentTopUp, requestId: requestId('topup', student.email) },
  });
  const subscription = (
    await request('/subscriptions/purchase', {
      cookie,
      method: 'POST',
      body: {
        planId: group.plan.id,
        requestId: requestId('subscription', student.email, String(group.plan.id)),
      },
    })
  ).data;
  const bookings = await allPages('/bookings/my', cookie);
  const training = group.trainings[0];
  if (!bookings.some((b) => b.trainingId === training.id && b.status === 'CONFIRMED'))
    await request('/trainings/' + training.id + '/bookings', {
      cookie,
      method: 'POST',
      body: { subscriptionId: subscription.id },
    });
  console.log(student.email + ' — баланс, абонемент и запись готовы');
}
console.log(
  'Готово. Все деньги виртуальные. Повтор запуска не повторяет те же пополнения и покупки.',
);
