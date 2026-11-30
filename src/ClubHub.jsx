import React, { useEffect, useState, useRef } from 'react';
import { api } from './api';
import { withLanguage } from './i18n';
import { Plans, useOrder } from './Commerce';
import { allPages } from './payment-model';

const labels = {
  ru: {
    title: 'Клуб PULSE',
    trainers: 'Тренеры',
    rewards: 'Мои звёзды',
    search: 'Имя или никнейм',
    rating: 'Любой рейтинг',
    refresh: 'Обновить',
    empty: 'Пока ничего нет',
    buy: 'Получить скидку',
    stars: 'звёзд',
    attendance: 'Посещаемость',
  },
  kk: {
    title: 'PULSE клубы',
    trainers: 'Жаттықтырушылар',
    rewards: 'Менің жұлдыздарым',
    search: 'Аты немесе лақап аты',
    rating: 'Барлық рейтингтер',
    refresh: 'Жаңарту',
    empty: 'Әзірге бос',
    buy: 'Жеңілдік алу',
    stars: 'жұлдыз',
    attendance: 'Қатысу',
  },
  en: {
    title: 'PULSE club',
    trainers: 'Trainers',
    rewards: 'My stars',
    search: 'Name or nickname',
    rating: 'Any rating',
    refresh: 'Refresh',
    empty: 'Nothing here yet',
    buy: 'Get discount',
    stars: 'stars',
    attendance: 'Attendance',
  },
};
function ClubHubContent({
  user,
  lang,
  onLanguage,
  open,
  initialTab = 'trainers',
  revision: externalRevision,
}) {
  const [tab, setTab] = useState(initialTab);
  const [trainers, setTrainers] = useState([]);
  const [rewardsTrainer, setRewardsTrainer] = useState(() => {
    try {
      const order = JSON.parse(sessionStorage.getItem('pulse-purchase-' + user.id));
      return order ? String(order.trainerId || 'legacy') : '';
    } catch {
      return '';
    }
  });
  useEffect(() => {
    let active = true;
    allPages(api, '/trainers')
      .then((items) => {
        if (active) setTrainers(items);
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [user.id]);
  const [search, setSearch] = useState('');
  const [minimum, setMinimum] = useState('');
  const [page, setPage] = useState(0);
  const [data, setData] = useState(null);
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);
  const purchaseKey = 'pulse-purchase-' + user.id;
  const [purchase, setPurchase] = useOrder(purchaseKey);
  const purchaseLock = useRef(false);
  const profileRequest = useRef(0);
  const t = labels[lang];
  function switchTab(next) {
    profileRequest.current++;
    if (next === tab) setRevision((value) => value + 1);
    setTab(next);
    setData(null);
    setProfile(null);
    setError('');
  }
  function clearProfile() {
    profileRequest.current++;
    setProfile(null);
  }
  useEffect(() => {
    let active = true;
    setData(null);
    setError('');
    if (tab === 'rewards' && !rewardsTrainer)
      return () => {
        active = false;
      };
    const path =
      tab === 'rewards'
        ? rewardsTrainer === 'legacy'
          ? '/rewards/my'
          : '/rewards/my/trainers/' + rewardsTrainer
        : '/trainers?' +
          new URLSearchParams({
            page,
            size: 6,
            search,
            ...(minimum ? { minRating: minimum } : {}),
          });
    api(path)
      .then((value) => {
        if (active) setData(value);
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [tab, search, minimum, page, revision, externalRevision, rewardsTrainer]);
  useEffect(() => {
    clearProfile();
  }, [lang, externalRevision]);
  useEffect(() => {
    function refreshOnFocus() {
      setRevision((value) => value + 1);
      clearProfile();
    }
    window.addEventListener('focus', refreshOnFocus);
    return () => window.removeEventListener('focus', refreshOnFocus);
  }, []);
  async function showTrainer(id) {
    const request = ++profileRequest.current;
    setBusy(true);
    setError('');
    try {
      const result = await api('/trainers/' + id + '?lang=' + lang);
      if (request === profileRequest.current) setProfile(result);
    } catch (e) {
      if (request === profileRequest.current) setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  async function buy(percent) {
    if (purchaseLock.current) return;
    purchaseLock.current = true;
    const order = purchase || {
      percent,
      trainerId: rewardsTrainer === 'legacy' ? null : Number(rewardsTrainer),
      requestId: crypto.randomUUID(),
    };
    setPurchase(order);
    setBusy(true);
    setError('');
    try {
      setData(
        await api(
          order.trainerId
            ? '/rewards/my/trainers/' + order.trainerId + '/purchases'
            : '/rewards/my/purchases',
          'POST',
          { percent: order.percent, requestId: order.requestId },
        ),
      );
      setPurchase(null);
    } catch (e) {
      setError(e.message);
      if (e.status > 0 && e.status < 500) setPurchase(null);
    } finally {
      purchaseLock.current = false;
      setBusy(false);
    }
  }
  return (
    <section className="club-hub">
      <div className="hub-heading">
        <h2>{t.title}</h2>
        <label>
          Language / Язык
          <select
            value={lang}
            onChange={(e) => {
              onLanguage(e.target.value);
              setProfile(null);
            }}
          >
            <option value="ru">Русский</option>
            <option value="kk">Қазақша</option>
            <option value="en">English</option>
          </select>
        </label>
      </div>
      <div className="hub-tabs">
        <button
          className="button light"
          disabled={busy}
          onClick={() => {
            switchTab('trainers');
          }}
        >
          {t.trainers}
        </button>
        {user.role === 'STUDENT' && (
          <button
            className="button light"
            disabled={busy}
            onClick={() => {
              switchTab('rewards');
            }}
          >
            {t.rewards}
          </button>
        )}
        <button
          className="text-button"
          disabled={busy}
          onClick={() => {
            clearProfile();
            setRevision((v) => v + 1);
          }}
        >
          {t.refresh}
        </button>
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {tab === 'trainers' && (
        <>
          <div className="hub-filters">
            <input
              aria-label={t.search}
              placeholder={t.search}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
                clearProfile();
              }}
            />
            <select
              aria-label={t.rating}
              value={minimum}
              onChange={(e) => {
                setMinimum(e.target.value);
                setPage(0);
                clearProfile();
              }}
            >
              <option value="">{t.rating}</option>
              {[3, 4, 4.5, 5].map((n) => (
                <option key={n} value={n}>
                  ★ {n}+
                </option>
              ))}
            </select>
          </div>
          {profile ? (
            <article className="trainer-profile">
              <button className="button light" onClick={clearProfile}>
                Назад
              </button>
              <h3>
                {profile.firstName} {profile.lastName}
              </h3>
              <p>
                ★ {profile.averageRating ?? '—'} · {profile.reviewCount} отзывов
              </p>
              <p>@{profile.nickName}</p>
              <h4>Ближайшие занятия / Upcoming</h4>
              {profile.upcomingTrainings.map((item) => (
                <button className="hub-training" key={item.id} onClick={() => open('detail', item)}>
                  <strong>{item.title}</strong>
                  <span>
                    {item.location} · {item.maxCapacity - item.bookedCount} / {item.maxCapacity}
                  </span>
                  <span>
                    {new Date(item.startTime).toLocaleString(lang === 'kk' ? 'kk-KZ' : lang)} →
                  </span>
                </button>
              ))}
              {!profile.upcomingTrainings.length && <p>{t.empty}</p>}
              <h4>Отзывы / Reviews</h4>
              {profile.publicReviews.length === 0 && <p>{t.empty}</p>}
              {profile.publicReviews.map((review) => (
                <article className="review-entry" key={review.id}>
                  <div>
                    <strong>
                      {review.author.firstName} {review.author.lastName}
                    </strong>
                    <span>★ {review.rating}/5</span>
                  </div>
                  <p data-original>{review.text}</p>
                </article>
              ))}
              <Plans user={user} trainerId={profile.id} />
              <button
                className="button light"
                onClick={() => open('reviews', { trainerId: profile.id })}
              >
                Отзывы / Reviews
              </button>
            </article>
          ) : (
            <div className="hub-grid">
              {data?.items?.map((item) => (
                <button
                  className="trainer-tile"
                  key={item.id}
                  disabled={busy}
                  onClick={() => showTrainer(item.id)}
                >
                  <span className="trainer-avatar">
                    {item.firstName[0]}
                    {item.lastName[0]}
                  </span>
                  <strong>
                    {item.firstName} {item.lastName}
                  </strong>
                  <small>@{item.nickName}</small>
                  <span>
                    ★ {item.averageRating ?? '—'} · {item.reviewCount}
                  </span>
                </button>
              ))}
            </div>
          )}
          {data?.items?.length === 0 && <p>{t.empty}</p>}
          {data?.total > 6 && !profile && (
            <div className="pagination">
              <button disabled={!page} onClick={() => setPage(page - 1)}>
                ←
              </button>
              <span>
                {page + 1} / {Math.ceil(data.total / 6)}
              </span>
              <button disabled={(page + 1) * 6 >= data.total} onClick={() => setPage(page + 1)}>
                →
              </button>
            </div>
          )}
        </>
      )}
      {tab === 'rewards' && (
        <label>
          Награды тренера
          <select
            value={rewardsTrainer}
            disabled={busy || !!purchase}
            onChange={(e) => {
              setData(null);
              setRewardsTrainer(e.target.value);
            }}
          >
            <option value="">Выберите тренера</option>
            {trainers.map((person) => (
              <option key={person.id} value={person.id}>
                {person.firstName} {person.lastName}
              </option>
            ))}
            <option value="legacy">Прежний общий баланс</option>
          </select>
        </label>
      )}
      {tab === 'rewards' && data?.discounts && (
        <>
          <div className="star-wallet">
            <span>★</span>
            <strong>{data.stars}</strong>
            <p>{t.stars}</p>
          </div>
          <p>
            За посещение участвующего занятия начисляется звезда этого тренера. Полученные скидки
            выбираются при оплате его занятий. Скидки прежнего общего баланса к оплате не
            применяются.
          </p>
          <div className="hub-grid">
            {data.discounts.map((item) => (
              <article className="discount-tile" key={item.percent}>
                <strong>−{item.percent}%</strong>
                <p>
                  {item.priceStars} ★ · Получено: {item.availableCount}
                </p>
                <button
                  className="button dark"
                  disabled={
                    busy ||
                    (!purchase && data.stars < item.priceStars) ||
                    (purchase && purchase.percent !== item.percent)
                  }
                  onClick={() => buy(item.percent)}
                >
                  {purchase?.percent === item.percent ? 'Повторить покупку' : t.buy}
                </button>
              </article>
            ))}
          </div>
        </>
      )}
      {tab === 'rewards' && (
        <aside className="referral-note">
          <h3>Приглашение друга</h3>
          <p>Бонус за приглашение друга появится после подключения реферальной программы клуба.</p>
        </aside>
      )}
      {!data && !error && (tab !== 'rewards' || rewardsTrainer) && <p role="status">Загрузка…</p>}
    </section>
  );
}

export const ClubHub = withLanguage(ClubHubContent);
