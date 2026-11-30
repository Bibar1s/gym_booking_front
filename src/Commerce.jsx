import React, { useEffect, useRef, useState } from 'react';
import { api } from './api';
import {
  formatMoney,
  subscriptionProgress,
  moneyValue,
  allPages,
  eligibleSubscriptions,
  bookingChoice,
} from './payment-model';
import { withLanguage } from './i18n';

export const money = formatMoney;
const subscriptionLabels = {
  ACTIVE: 'Действует',
  EXHAUSTED: 'Занятия закончились',
  EXPIRED: 'Истёк',
};
function dateLabel(value, dateOnly = false) {
  const language = globalThis.document?.documentElement.lang;
  const locale = language === 'en' ? 'en-GB' : language === 'kk' ? 'kk-KZ' : 'ru-RU';
  return dateOnly
    ? new Date(value).toLocaleDateString(locale)
    : new Date(value).toLocaleString(locale);
}
function useTrainerCatalog() {
  const [trainers, setTrainers] = useState([]);
  useEffect(() => {
    let active = true;
    allPages(api, '/trainers')
      .then((items) => {
        if (active) setTrainers(items);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);
  return trainers;
}
function trainerName(trainers, id) {
  const person = trainers.find((t) => t.id === id);
  return person ? person.firstName + ' ' + person.lastName : 'Тренер №' + id;
}
function Failure({ error }) {
  return error ? (
    <div className="error" role="alert">
      {error.message}
      {Object.entries(error.fields || {}).map(([key, text]) => (
        <small key={key}>
          {key}: {text}
        </small>
      ))}
    </div>
  ) : null;
}
export function useOrder(key) {
  const [order, setOrder] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem(key)) || null;
    } catch {
      return null;
    }
  });
  function save(value) {
    setOrder(value);
    try {
      if (value) sessionStorage.setItem(key, JSON.stringify(value));
      else sessionStorage.removeItem(key);
    } catch {
      /* Retain the request ID in memory when storage is unavailable. */
    }
  }
  return [order, save];
}
function WalletContent({ user }) {
  const [wallet, setWallet] = useState(null),
    [error, setError] = useState(null),
    [receipt, setReceipt] = useState(null),
    [busy, setBusy] = useState(false);
  const [order, setOrder] = useOrder('pulse-wallet-' + user.id);
  const balanceRequest = useRef(0);
  const lock = useRef(false);
  async function load() {
    const id = ++balanceRequest.current;
    try {
      const result = await api('/wallet/my');
      if (id === balanceRequest.current) {
        setWallet(result);
        setError(null);
      }
    } catch (e) {
      if (id === balanceRequest.current) setError(e);
    }
  }
  useEffect(() => {
    load();
    window.addEventListener('focus', load);
    return () => {
      balanceRequest.current++;
      window.removeEventListener('focus', load);
    };
  }, []);
  async function submit(event) {
    event.preventDefault();
    if (lock.current) return;
    setError(null);
    let body;
    try {
      body = order || {
        amount: moneyValue(new FormData(event.currentTarget).get('amount')),
        requestId: crypto.randomUUID(),
      };
    } catch (e) {
      setError(e);
      return;
    }
    lock.current = true;
    balanceRequest.current++;
    setBusy(true);
    setOrder(body);
    setReceipt(null);
    try {
      const result = await api(
        '/wallet/my/' + (user.role === 'STUDENT' ? 'top-ups' : 'withdrawals'),
        'POST',
        body,
      );
      setReceipt(result);
      setOrder(null);
      await load();
    } catch (e) {
      setError(e);
      if (e.status > 0 && e.status < 500) setOrder(null);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <section className="commerce">
      <h2>Кошелёк</h2>
      <p>Учебный баланс в KZT. Банковские карты и реальные переводы не используются.</p>
      <Failure error={error} />
      <div className="wallet-balance">
        <small>Доступный баланс</small>
        <strong>{wallet ? money(wallet.balance) : '…'}</strong>
        <button className="button light" disabled={busy} onClick={load}>
          Обновить
        </button>
      </div>
      <form onSubmit={submit}>
        <label>
          {user.role === 'STUDENT' ? 'Пополнить баланс' : 'Вывести доступный баланс'}
          <input
            name="amount"
            inputMode="decimal"
            placeholder="10 000,00"
            required
            disabled={busy || !!order}
            defaultValue={order?.amount || ''}
          />
        </label>
        <button className="button dark" disabled={busy}>
          {busy
            ? 'Подождите…'
            : order
              ? 'Повторить операцию'
              : user.role === 'STUDENT'
                ? 'Пополнить'
                : 'Вывести'}
        </button>
      </form>
      {receipt && (
        <div className="feature-success" role="status">
          Операция выполнена · {money(receipt.amount)}
          <small>
            {' '}
            ID {receipt.requestId} · {dateLabel(receipt.createdAt)}
          </small>
        </div>
      )}
    </section>
  );
}
function PlansContent({ user, my = false, trainerId, onChanged }) {
  const trainers = useTrainerCatalog();
  const [page, setPage] = useState(0),
    [data, setData] = useState(null),
    [error, setError] = useState(null),
    [busy, setBusy] = useState(false),
    [revision, setRevision] = useState(0);
  const [editing, setEditing] = useState(null),
    [detail, setDetail] = useState(null),
    [confirm, setConfirm] = useState(null);
  const [filter, setFilter] = useState(trainerId ? String(trainerId) : '');
  const [order, setOrder] = useOrder('pulse-subscription-purchase-' + user.id);
  const lock = useRef(false);
  useEffect(() => {
    let active = true;
    setData(null);
    setError(null);
    const path = my ? '/subscription-plans/my' : '/subscription-plans';
    api(
      path +
        '?' +
        new URLSearchParams({ page, size: 9, ...(!my && filter ? { trainerId: filter } : {}) }),
    )
      .then((value) => {
        if (active) setData(value);
      })
      .catch((e) => {
        if (active) setError(e);
      });
    return () => {
      active = false;
    };
  }, [my, page, filter, revision]);
  async function operate(run) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError(null);
    try {
      await run();
      setRevision((v) => v + 1);
      onChanged?.();
    } catch (e) {
      setError(e);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  async function save(event) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    let body;
    try {
      body = {
        name: values.name.trim(),
        description: values.description.trim() || null,
        price: moneyValue(values.price),
        sessionCount: Number(values.sessionCount),
        validityDays: Number(values.validityDays),
      };
    } catch (e) {
      setError(e);
      return;
    }
    await operate(async () => {
      await api(
        editing.id ? '/subscription-plans/' + editing.id : '/subscription-plans',
        editing.id ? 'PATCH' : 'POST',
        body,
      );
      setEditing(null);
    });
  }
  async function purchase() {
    const body = order || { planId: confirm.id, requestId: crypto.randomUUID() };
    await operate(async () => {
      setOrder(body);
      try {
        const purchased = await api('/subscriptions/purchase', 'POST', body);
        setOrder(null);
        setConfirm(null);
        setDetail(purchased);
      } catch (e) {
        if (e.status > 0 && e.status < 500) setOrder(null);
        throw e;
      }
    });
  }
  return (
    <section className="commerce">
      <h2>{my ? 'Мои тарифы' : 'Абонементы'}</h2>
      <Failure error={error} />
      <div className="hub-filters">
        {!my && !trainerId && (
          <label>
            Тренер
            <select
              value={filter}
              disabled={busy}
              onChange={(e) => {
                setFilter(e.target.value);
                setPage(0);
                setDetail(null);
              }}
            >
              <option value="">Все тренеры</option>
              {trainers.map((person) => (
                <option value={person.id} key={person.id}>
                  {person.firstName} {person.lastName}
                </option>
              ))}
            </select>
          </label>
        )}
        <button className="button light" disabled={busy} onClick={() => setRevision((v) => v + 1)}>
          Обновить
        </button>
        {my && (
          <button className="button dark" disabled={busy} onClick={() => setEditing({})}>
            Создать тариф
          </button>
        )}
      </div>
      {editing && (
        <form className="plan-editor" key={editing.id || 'new'} onSubmit={save}>
          <label>
            Название
            <input name="name" required maxLength={100} defaultValue={editing.name || ''} />
          </label>
          <label>
            Описание
            <textarea
              name="description"
              maxLength={2000}
              defaultValue={editing.description || ''}
            />
          </label>
          <div className="form-row">
            <label>
              Цена ₸
              <input name="price" required inputMode="decimal" defaultValue={editing.price || ''} />
            </label>
            <label>
              Занятий
              <input
                name="sessionCount"
                type="number"
                min="1"
                max="2147483647"
                required
                defaultValue={editing.sessionCount || 1}
              />
            </label>
            <label>
              Дней действия
              <input
                name="validityDays"
                type="number"
                min="1"
                max="2147483647"
                required
                defaultValue={editing.validityDays || 30}
              />
            </label>
          </div>
          <button className="button dark" disabled={busy}>
            Сохранить
          </button>
          <button
            type="button"
            className="button light"
            disabled={busy}
            onClick={() => setEditing(null)}
          >
            Закрыть
          </button>
        </form>
      )}
      {confirm && (
        <div className="purchase-confirm">
          <h3>{confirm.name}</h3>
          <p>
            {money(confirm.price)} · {confirm.sessionCount} занятий · {confirm.validityDays} дней
          </p>
          <p>Стоимость будет списана с учебного кошелька.</p>
          <button className="button dark" disabled={busy} onClick={purchase}>
            Подтвердить покупку
          </button>
          <button
            className="button light"
            disabled={busy || !!order}
            onClick={() => setConfirm(null)}
          >
            Назад
          </button>
        </div>
      )}
      {order && !confirm && (
        <button className="button dark" disabled={busy} onClick={purchase}>
          Повторить покупку
        </button>
      )}
      {detail && (
        <article className="review-entry">
          <button className="text-button" onClick={() => setDetail(null)}>
            Закрыть
          </button>
          <h3>{detail.name}</h3>
          <p>
            {trainerName(trainers, detail.trainerId)} · {money(detail.price)}
          </p>
          <p>
            {detail.remainingSessions !== undefined ? (
              <>
                <span>Осталось занятий</span> {detail.remainingSessions}
              </>
            ) : (
              detail.description
            )}
          </p>
          {detail.expiresAt && (
            <p>
              {dateLabel(detail.expiresAt)} · {subscriptionLabels[detail.status] || detail.status}
            </p>
          )}
        </article>
      )}
      {!data && !error && <p role="status">Загрузка…</p>}
      {data?.items.length === 0 && <p>Абонементов пока нет.</p>}
      <div className="hub-grid">
        {data?.items.map((plan) => (
          <article className="plan-card" key={plan.id}>
            <small>
              {trainerName(trainers, plan.trainerId)} · {plan.active ? 'Активен' : 'Неактивен'}
            </small>
            <h3>{plan.name}</h3>
            <p>{plan.description}</p>
            <strong>{money(plan.price)}</strong>
            <p>
              {plan.sessionCount} занятий · {plan.validityDays} дней
            </p>
            <button
              className="button light"
              disabled={busy}
              onClick={() =>
                operate(async () => setDetail(await api('/subscription-plans/' + plan.id)))
              }
            >
              Подробнее
            </button>
            {my ? (
              <>
                <button className="button light" disabled={busy} onClick={() => setEditing(plan)}>
                  Редактировать
                </button>
                {plan.active && (
                  <button
                    className="button light"
                    disabled={busy}
                    onClick={() =>
                      operate(() => api('/subscription-plans/' + plan.id + '/deactivate', 'PATCH'))
                    }
                  >
                    Деактивировать
                  </button>
                )}
              </>
            ) : (
              user.role === 'STUDENT' && (
                <button
                  className="button dark"
                  disabled={busy || !!order}
                  onClick={() => setConfirm(plan)}
                >
                  Купить абонемент
                </button>
              )
            )}
          </article>
        ))}
      </div>
      {data && data.total > 9 && (
        <div className="pagination">
          <button disabled={!page || busy} onClick={() => setPage(page - 1)}>
            Назад
          </button>
          <span>
            {page + 1} / {Math.ceil(data.total / 9)}
          </span>
          <button disabled={busy || (page + 1) * 9 >= data.total} onClick={() => setPage(page + 1)}>
            Далее
          </button>
        </div>
      )}
    </section>
  );
}
function SubscriptionsContent() {
  const trainers = useTrainerCatalog();
  const [page, setPage] = useState(0),
    [data, setData] = useState(null),
    [error, setError] = useState(null),
    [detail, setDetail] = useState(null),
    [revision, setRevision] = useState(0);
  useEffect(() => {
    let active = true;
    setData(null);
    setError(null);
    setDetail(null);
    api('/subscriptions/my?page=' + page + '&size=9')
      .then((value) => {
        if (active) setData(value);
      })
      .catch((e) => {
        if (active) setError(e);
      });
    return () => {
      active = false;
    };
  }, [page, revision]);
  return (
    <section className="commerce">
      <h2>Мои абонементы</h2>
      <Failure error={error} />
      <button
        className="button light"
        onClick={() => {
          setError(null);
          setRevision((v) => v + 1);
        }}
      >
        Обновить
      </button>
      {detail && (
        <p role="status">
          {detail.name} · {detail.remainingSessions}/{detail.totalSessions} ·{' '}
          {subscriptionLabels[detail.status] || detail.status} · {dateLabel(detail.expiresAt)}
        </p>
      )}
      {!data && !error && <p>Загрузка…</p>}
      {data?.items.length === 0 && <p>Купленных абонементов пока нет.</p>}
      <div className="hub-grid">
        {data?.items.map((item) => (
          <article className="plan-card" key={item.id}>
            <small>{trainerName(trainers, item.trainerId)}</small>
            <span className={'subscription-status ' + item.status.toLowerCase()}>
              {subscriptionLabels[item.status] || item.status}
            </span>
            <h3>{item.name}</h3>
            <strong>
              {item.remainingSessions} / {item.totalSessions}
            </strong>
            <div
              className="subscription-meter"
              role="progressbar"
              aria-label="Остаток занятий"
              aria-valuenow={item.remainingSessions}
              aria-valuemin={0}
              aria-valuemax={item.totalSessions}
            >
              <span style={{ width: subscriptionProgress(item) + '%' }} />
            </div>
            <p>Куплен {dateLabel(item.purchasedAt, true)}</p>
            <p>Действует до {dateLabel(item.expiresAt, true)}</p>
            <p>{money(item.price)}</p>
            <button
              className="button light"
              onClick={async () => {
                try {
                  setDetail(await api('/subscriptions/' + item.id));
                } catch (e) {
                  setError(e);
                }
              }}
            >
              Подробнее
            </button>
          </article>
        ))}
      </div>
      {data && data.total > 9 && (
        <div className="pagination">
          <button disabled={!page} onClick={() => setPage(page - 1)}>
            Назад
          </button>
          <span>{page + 1}</span>
          <button disabled={(page + 1) * 9 >= data.total} onClick={() => setPage(page + 1)}>
            Далее
          </button>
        </div>
      )}
    </section>
  );
}
function CheckoutContent({ training, user, lang, onBooked, onPendingChange, onRefresh }) {
  const [resources, setResources] = useState(null),
    [error, setError] = useState(null),
    [choice, setChoice] = useState('wallet'),
    [quote, setQuote] = useState(null),
    [busy, setBusy] = useState(false),
    [receipt, setReceipt] = useState(null),
    [revision, setRevision] = useState(0);
  const lock = useRef(false),
    request = useRef(0);
  useEffect(() => {
    let active = true;
    setResources(null);
    setQuote(null);
    Promise.all([
      api('/wallet/my'),
      allPages(api, '/subscriptions/my'),
      training.rewardsEnabled !== false ? api('/rewards/my/trainers/' + training.trainerId) : null,
    ])
      .then(([wallet, subscriptions, rewards]) => {
        if (active) {
          const eligible = eligibleSubscriptions(subscriptions, training),
            discounts = rewards?.availableDiscounts || [];
          setResources({ wallet, subscriptions: eligible, discounts });
          setChoice((current) => {
            const [kind, id] = current.split(':');
            return (kind === 'subscription' && !eligible.some((s) => s.id === Number(id))) ||
              (kind === 'discount' && !discounts.some((d) => d.id === Number(id)))
              ? 'wallet'
              : current;
          });
        }
      })
      .catch((e) => {
        if (active) setError(e);
      });
    return () => {
      active = false;
    };
  }, [training.id, revision]);
  const selection = () => {
    const [kind, id] = choice.split(':');
    return bookingChoice(kind, id);
  };
  async function calculate() {
    const id = ++request.current;
    setBusy(true);
    setQuote(null);
    setError(null);
    try {
      const result = await api(
        '/trainings/' + training.id + '/bookings/quote',
        'POST',
        selection(),
      );
      if (id === request.current) setQuote(result);
    } catch (e) {
      if (id === request.current) setError(e);
    } finally {
      if (id === request.current) setBusy(false);
    }
  }
  async function confirm() {
    if (lock.current || !quote) return;
    lock.current = true;
    setBusy(true);
    onPendingChange?.(true);
    setError(null);
    try {
      const result = await api(
        '/trainings/' + training.id + '/bookings?lang=' + lang,
        'POST',
        selection(),
      );
      setReceipt(result);
      setQuote(null);
      onBooked(result);
    } catch (e) {
      setError(e);
      setQuote(null);
      setRevision((v) => v + 1);
      onRefresh?.();
    } finally {
      lock.current = false;
      setBusy(false);
      onPendingChange?.(false);
    }
  }
  return (
    <div className="checkout">
      <h3>Оплата и запись</h3>
      <Failure error={error} />
      {!resources && !error && !receipt && <p role="status">Загрузка способов оплаты…</p>}
      {!resources && error && (
        <button
          className="button light"
          disabled={busy}
          onClick={() => {
            setError(null);
            setRevision((v) => v + 1);
          }}
        >
          Повторить загрузку
        </button>
      )}
      {receipt ? (
        <p className="feature-success" role="status">
          <span>Вы записаны</span> ·{' '}
          {receipt.paymentMethod === 'SUBSCRIPTION' ? (
            <>
              <span>Абонемент</span> №{receipt.subscriptionId}
            </>
          ) : (
            money(receipt.paidAmount)
          )}
        </p>
      ) : (
        <>
          {resources && (
            <>
              <p>Кошелёк: {money(resources.wallet.balance)}</p>
              <label>
                Способ оплаты
                <select
                  value={choice}
                  disabled={busy}
                  onChange={(e) => {
                    request.current++;
                    setChoice(e.target.value);
                    setQuote(null);
                  }}
                >
                  <option value="wallet">Кошелёк</option>
                  {resources.discounts.map((d) => (
                    <option value={'discount:' + d.id} key={'d' + d.id}>
                      Скидка {d.percent}% · №{d.id}
                    </option>
                  ))}
                  {resources.subscriptions.map((s) => (
                    <option value={'subscription:' + s.id} key={'s' + s.id}>
                      {s.name} · осталось {s.remainingSessions}
                    </option>
                  ))}
                </select>
              </label>
              <button className="button light" disabled={busy} onClick={calculate}>
                Рассчитать стоимость
              </button>
            </>
          )}
          {quote && (
            <div className="purchase-confirm">
              <p>
                <span>Цена</span> {money(quote.originalPrice)} · <span>Скидка</span>{' '}
                {quote.discountPercent || 0}%
              </p>
              <strong>
                <span>К оплате</span> {money(quote.total)}
              </strong>
              {quote.useSubscription && (
                <p>Спишется одно занятие абонемента №{quote.subscriptionId}</p>
              )}
              <p>Место и итоговая стоимость подтверждаются сервером при записи.</p>
              <button className="button dark" disabled={busy} onClick={confirm}>
                Подтвердить запись
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
export const Wallet = withLanguage(WalletContent);
export const Plans = withLanguage(PlansContent);
export const Subscriptions = withLanguage(SubscriptionsContent);
export const Checkout = withLanguage(CheckoutContent);
