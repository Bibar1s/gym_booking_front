import { readFileSync } from 'node:fs';
export const fixtures = JSON.parse(
  readFileSync(new URL('./fixtures.json', import.meta.url), 'utf8'),
);
export const base = (process.env.SEED_API_URL || 'http://localhost:8080/api/v1').replace(/\/$/, '');
export function seedPassword() {
  const value = process.env.SEED_PASSWORD;
  if (!value)
    throw new Error('Задайте SEED_PASSWORD в локальном .env. Значение в репозитории не хранится.');
  return value;
}
export async function request(path, { cookie, method = 'GET', body, allowConflict = false } = {}) {
  const response = await fetch(base + path, {
    method,
    headers: {
      ...(cookie ? { Cookie: cookie } : {}),
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(20000),
  });
  const data = await response.json().catch(() => null);
  if (allowConflict && response.status === 409) return { conflict: true };
  if (!response.ok)
    throw new Error(
      path +
        ' HTTP ' +
        response.status +
        ' ' +
        (data?.code || '') +
        '. Проверьте новый backend и подтверждение email.',
    );
  return { data, cookie: response.headers.get('set-cookie')?.split(';')[0] };
}
export const login = (email) =>
  request('/auth/login', { method: 'POST', body: { email, password: seedPassword() } });
export async function allPages(path, cookie) {
  let page = 0,
    result,
    items = [];
  do {
    result = (await request(path + '?page=' + page + '&size=100', { cookie })).data;
    items.push(...result.items);
    page++;
  } while (page * 100 < result.total);
  return items;
}
