export function moneyValue(value, allowZero = false) {
  const text = String(value)
    .trim()
    .replace(/[\s\u00a0\u202f]/g, '')
    .replace(',', '.')
    .replace(/^0+(?=\d)/, '');
  if (!/^\d{1,17}(\.\d{1,2})?$/.test(text))
    throw new Error('Введите сумму в тенге, не более двух знаков после точки.');
  if (!allowZero && BigInt(text.replace('.', '')) === 0n)
    throw new Error('Сумма должна быть больше нуля.');
  return text;
}
export function encodeBody(body) {
  return JSON.stringify(body).replace(
    /"(amount|price)":"(\d{1,17}(?:\.\d{1,2})?)"/g,
    (_, key, value) => '"' + key + '":' + value.replace(/^0+(?=\d)/, ''),
  );
}
export function bookingChoice(kind, value) {
  if (kind === 'subscription') return { subscriptionId: Number(value) };
  if (kind === 'discount') return { discountPurchaseId: Number(value) };
  return {};
}
export function eligibleSubscriptions(items, training) {
  return items.filter(
    (item) =>
      item.trainerId === training.trainerId &&
      item.status === 'ACTIVE' &&
      item.remainingSessions > 0 &&
      Date.parse(training.startTime) < Date.parse(item.expiresAt),
  );
}
export async function allPages(api, path) {
  const items = [];
  let page = 0,
    result;
  do {
    result = await api(path + (path.includes('?') ? '&' : '?') + 'page=' + page + '&size=100');
    items.push(...result.items);
    page++;
  } while (page * 100 < result.total);
  return items;
}

const monetaryFields = new Set([
  'price',
  'amount',
  'balance',
  'balanceAfter',
  'originalPrice',
  'paidAmount',
  'additionalWalletPayment',
  'total',
]);
export function parseMoneyJson(text) {
  // Consume complete JSON strings so numbers inside user-written text are untouched.
  const protectedText = text.replace(
    /"(?:\\.|[^"\\])*"(?:\s*:\s*-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)?/g,
    (token) => {
      const pair = /^("(?:\\.|[^"\\])*")\s*:\s*(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)$/.exec(token);
      if (!pair || !monetaryFields.has(JSON.parse(pair[1]))) return token;
      return pair[1] + ':' + JSON.stringify(pair[2]);
    },
  );
  const data = JSON.parse(protectedText);
  if (data && Array.isArray(data.items) && typeof data.total === 'string')
    data.total = Number(data.total);
  return data;
}
export function formatMoney(value) {
  const text = String(value ?? 0);
  const match = /^(-?)(\d+)(?:\.(\d{1,2}))?$/.exec(text);
  if (!match) return text + ' ₸';
  const integer = match[2].replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return match[1] + integer + ',' + (match[3] || '').padEnd(2, '0') + ' ₸';
}

export function subscriptionProgress(subscription) {
  const total = Number(subscription.totalSessions);
  if (!Number.isFinite(total) || total <= 0) return 0;
  const remaining = Number(subscription.remainingSessions);
  return Number.isFinite(remaining) ? Math.max(0, Math.min(100, (remaining / total) * 100)) : 0;
}
