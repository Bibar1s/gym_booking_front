import { fixtures, seedPassword, request } from './common.mjs';
const password = seedPassword();
for (const account of [...fixtures.trainers, ...fixtures.students]) {
  const { email, firstName, lastName, nickName, role } = account;
  const result = await request('/auth/register', {
    method: 'POST',
    body: { email, firstName, lastName, nickName, role, password },
    allowConflict: true,
  });
  console.log(
    email +
      ' — ' +
      (result.conflict ? 'конфликт, проверьте существующий аккаунт' : 'создан, подтвердите email'),
  );
}
console.log('Подтвердите адреса ссылками из писем, затем выполните npm run seed:data.');
