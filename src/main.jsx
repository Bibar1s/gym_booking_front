import React, { useEffect, useState, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Activity,
  CalendarDays,
  Bookmark,
  Users,
  ArrowUpRight,
  ArrowRight,
  Search,
  MapPin,
  Clock,
  ChevronLeft,
  ChevronRight,
  X,
  Plus,
  LogOut,
  SlidersHorizontal,
  Check,
  Flame,
  Dumbbell,
  Leaf,
  Menu,
  RefreshCw,
  Mail,
} from 'lucide-react';
import { api } from './api';
import './style.css';
import { ProfileForm, ReviewPanel, profileErrors } from './ClubFeatures';
import './features.css';
import { ClubHub } from './ClubHub';
import { LanguageRoot, withLanguage } from './i18n';
import { passwordIssue } from './password-policy';
import { PasswordTools } from './PasswordTools';
import { Wallet, Plans, Subscriptions, Checkout, money } from './Commerce';
import { moneyValue } from './payment-model';

const dateKey = (d) => new Date(d).toLocaleDateString('en-CA');
const fmt = (d, options) =>
  new Date(d).toLocaleString(
    globalThis.document?.documentElement.lang === 'kk'
      ? 'kk-KZ'
      : globalThis.document?.documentElement.lang === 'en'
        ? 'en-GB'
        : 'ru-RU',
    options,
  );
const time = (d) => fmt(d, { hour: '2-digit', minute: '2-digit' });
const roleName = { STUDENT: 'Ученик', TRAINER: 'Тренер', ADMIN: 'Администратор' };
const statusName = {
  OPEN: 'Открыта запись',
  CANCELLED: 'Отменено',
  COMPLETED: 'Завершено',
  CONFIRMED: 'Подтверждено',
};
const photos = [
  'photo-1517836357463-d25dfeac3438',
  'photo-1544367567-0f2fcb009e0b',
  'photo-1534438327276-14e5300c3a48',
  'photo-1518611012118-696072aa579a',
  'photo-1571019613454-1cb2f99b2d8b',
  'photo-1517963879433-6ad2b056d712',
];
const image = (i, w = 800) =>
  `https://images.unsplash.com/${photos[i % photos.length]}?auto=format&fit=crop&w=${w}&q=85`;
function demoData() {
  return [
    'Functional training',
    'Йога · баланс и энергия',
    'Силовая тренировка',
    'Pilates flow',
    'HIIT · полный заряд',
    'Здоровая спина',
  ].map((title, i) => {
    let start = new Date();
    start.setDate(start.getDate() + 1 + Math.floor(i / 3));
    start.setHours(9 + (i % 3) * 4, 0, 0, 0);
    return {
      id: i + 1,
      trainerId: 2,
      title,
      description: [
        'Стань сильнее с каждым движением. Работаем над выносливостью, координацией и силой в поддерживающей атмосфере. Подходит для любого уровня подготовки.',
        'Мягкая практика, чтобы замедлиться, восстановить дыхание и почувствовать своё тело. Коврики есть в студии.',
      ][i % 2],
      location: i % 2 ? 'Студия B · 2 этаж' : 'Зал A · 1 этаж',
      startTime: start.toISOString(),
      endTime: new Date(+start + 3600000).toISOString(),
      maxCapacity: 12,
      bookedCount: [8, 5, 10, 4, 12, 7][i],
      status: 'OPEN',
    };
  });
}
function AppContent({ lang, setLang }) {
  const [user, setUser] = useState(null),
    [demo, setDemo] = useState(false),
    [view, setView] = useState('catalog'),
    [items, setItems] = useState([]),
    [bookings, setBookings] = useState([]),
    [total, setTotal] = useState(0),
    [page, setPage] = useState(0),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(''),
    [toast, setToast] = useState(''),
    [modal, setModal] = useState(null),
    [busy, setBusy] = useState(false),
    [search, setSearch] = useState(''),
    [day, setDay] = useState(''),
    [week, setWeek] = useState(0),
    [status, setStatus] = useState('OPEN'),
    [mobile, setMobile] = useState(false),
    [cooldown, setCooldown] = useState(0),
    [fieldErrors, setFieldErrors] = useState({});
  const [samples, setSamples] = useState(demoData),
    [demoBookings, setDemoBookings] = useState([]);
  const role = user?.role,
    allowed = user?.verified;
  const loadId = useRef(0);
  const [from, setFrom] = useState('');

  const [trainingId, setTrainingId] = useState('');
  const [trainerStatus, setTrainerStatus] = useState('ALL');
  const [sortOrder, setSortOrder] = useState('ASC');
  const [revision, setRevision] = useState(0);
  const sessionId = useRef(0);
  useEffect(() => {
    if (!modal) return;
    const previous = document.activeElement;
    const dialog = document.querySelector('[role="dialog"]');
    dialog
      ?.querySelector(
        'input:not(:disabled),button:not(:disabled),select:not(:disabled),textarea:not(:disabled)',
      )
      ?.focus();
    return () => {
      if (previous?.isConnected) previous.focus();
    };
  }, [modal?.type]);
  useEffect(() => {
    function expired() {
      resetSession();
      setError('Сессия закончилась. Войдите снова.');
      setModal({ type: 'login' });
    }
    window.addEventListener('pulse:session-expired', expired);
    return () => window.removeEventListener('pulse:session-expired', expired);
  }, []);
  function resetSession(nextUser = null) {
    sessionId.current++;
    loadId.current++;
    setUser(nextUser);
    setDemo(false);
    setItems([]);
    setBookings([]);
    setTotal(0);
    setView('catalog');
    setPage(0);
    setSearch('');
    setDay('');
    setWeek(0);
    setStatus('OPEN');
    setFrom('');
    setTrainingId('');
    setLoading(false);
  }
  useEffect(() => {
    api('/auth/me')
      .then(setUser)
      .catch((e) => {
        if (e.status !== 401) setError(e.message);
      })
      .finally(() => setLoading(false));
  }, []);
  useEffect(() => {
    const f = () => {
      if (!user || demo) return;
      const id = sessionId.current;
      api('/auth/me')
        .then((current) => {
          if (id === sessionId.current) setUser(current);
        })
        .catch((e) => {
          if (id === sessionId.current && e.status === 401) {
            resetSession();
            setModal({ type: 'login' });
          }
        });
    };
    window.addEventListener('focus', f);
    return () => window.removeEventListener('focus', f);
  }, [user?.id, demo]);
  useEffect(() => {
    if (toast) {
      let id = setTimeout(() => setToast(''), 4500);
      return () => clearTimeout(id);
    }
  }, [toast]);
  useEffect(() => {
    if (cooldown) {
      let id = setTimeout(() => setCooldown(cooldown - 1), 1000);
      return () => clearTimeout(id);
    }
  }, [cooldown]);
  async function load() {
    if (!allowed && !demo) return;
    const id = ++loadId.current;
    setLoading(true);
    setError('');
    try {
      if (demo) {
        let list =
          view === 'bookings'
            ? demoBookings.map((b) => ({
                ...b,
                training: samples.find((t) => t.id === b.trainingId) || b.training,
              }))
            : view === 'users'
              ? [{ ...user, id: 1, email: 'demo@pulse.local', nickName: 'athlete' }]
              : samples.filter((t) => view === 'published' || t.status === status);
        setItems(list);
        setTotal(list.length);
        setBookings(demoBookings);
      } else {
        const path =
          view === 'bookings'
            ? '/bookings/my'
            : view === 'published'
              ? '/trainings/my-published'
              : view === 'users'
                ? '/admin/users'
                : '/trainings';
        const result = ['catalog', 'bookings', 'published', 'users'].includes(view)
          ? await api(
              `${path}?lang=${lang}&page=${page}&size=12${view === 'catalog' ? `&${new URLSearchParams({ status, ...(from ? { from: new Date(from + 'T00:00').toISOString() } : {}) })}` : ''}`,
            )
          : { items: [], total: 0 };
        if (id !== loadId.current) return;
        setItems(result.items);
        setTotal(result.total);
        if (role === 'STUDENT') {
          let all = [],
            p = 0,
            r;
          do {
            r = await api(`/bookings/my?lang=${lang}&page=${p++}&size=100`);
            if (id !== loadId.current) return;
            all.push(...r.items);
          } while (p * 100 < r.total);
          setBookings(all);
        }
      }
    } catch (e) {
      if (id !== loadId.current) return;
      setError(e.message);
      if (e.status === 401) {
        setUser(null);
        setModal({ type: 'login' });
      }
    } finally {
      if (id === loadId.current) setLoading(false);
    }
  }
  useEffect(() => {
    load();
  }, [
    user?.id,
    user?.verified,
    demo,
    view,
    page,
    status,
    from,
    revision,
    samples,
    demoBookings,
    lang,
  ]);
  function navigate(v) {
    if (v !== view) {
      loadId.current++;
      setItems([]);
      setTotal(0);
      setLoading(Boolean(allowed || demo));
    }
    setView(v);
    setPage(0);
    setSearch('');
    setDay('');
    setMobile(false);
  }
  function startDemo() {
    resetSession();
    setDemo(true);
    setUser({ id: 1, firstName: 'Александр', lastName: 'Иванов', role: 'STUDENT', verified: true });
    setError('');
    setModal(null);
  }
  async function action(fn, success, refresh = true) {
    setBusy(true);
    setFieldErrors({});
    try {
      await fn();
      setToast(success);
      setModal(null);
      if (refresh) setRevision((value) => value + 1);
    } catch (e) {
      setError(e.message);
      setFieldErrors(e.fields || {});
    } finally {
      setBusy(false);
    }
  }
  async function resendFromLogin(event) {
    const email = event.currentTarget.closest('.modal').querySelector('input[name=email]');
    if (!email.reportValidity()) return;
    setBusy(true);
    setError('');
    setFieldErrors({});
    try {
      await api('/auth/resend-verification', 'POST', { email: email.value });
      setCooldown(60);
      setToast('Если требуется подтверждение, письмо будет отправлено.');
    } catch (failure) {
      setError(failure.message);
      setFieldErrors(failure.fields || {});
    } finally {
      setBusy(false);
    }
  }
  async function authenticate(e) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    if (modal.type === 'register') {
      for (const key of ['firstName', 'lastName', 'nickName']) data[key] = data[key].trim();
      const fields = profileErrors({
        firstName: data.firstName,
        lastName: data.lastName,
        nickName: data.nickName,
      });
      const password = data.password;
      const issue = passwordIssue(password);
      if (issue) fields.password = issue;
      if (
        !/^[A-Za-z0-9!@#$%^&*()\-_=+\[\]{};:,.?/~]{9,72}$/.test(password) ||
        !/[a-z]/.test(password) ||
        !/[A-Z]/.test(password) ||
        !/[0-9]/.test(password) ||
        !/[^A-Za-z0-9]/.test(password)
      )
        fields.password =
          'От 9 до 72 символов: заглавная и строчная латинские буквы, цифра и спецсимвол.';
      if (Object.keys(fields).length) {
        setError('Проверьте форму регистрации.');
        setFieldErrors(fields);
        return;
      }
    }
    if (new TextEncoder().encode(data.password).length > 72) {
      setError('Пароль должен занимать не более 72 байт.');
      return;
    }
    await action(
      async () => {
        resetSession(
          await api(`/auth/${modal.type === 'register' ? 'register' : 'login'}`, 'POST', data),
        );
      },
      modal.type === 'register' ? 'Аккаунт создан. Подтвердите почту.' : 'Рады видеть вас в PULSE',
      false,
    );
  }
  async function book(t) {
    if (!demo) {
      openFeature('detail', t);
      return;
    }
    if (!user) {
      setModal({ type: 'login' });
      return;
    }
    await action(async () => {
      if (demo) {
        if (demoBookings.some((b) => b.trainingId === t.id && b.status === 'CONFIRMED'))
          throw Error('Вы уже записаны');
        setDemoBookings([
          ...demoBookings,
          { id: Date.now(), trainingId: t.id, status: 'CONFIRMED', training: t },
        ]);
        setSamples(
          samples.map((s) => (s.id === t.id ? { ...s, bookedCount: s.bookedCount + 1 } : s)),
        );
      } else await api(`/trainings/${t.id}/bookings`, 'POST');
    }, 'Вы записаны! До встречи на тренировке.');
  }
  async function findTraining(event) {
    event.preventDefault();
    const id = sessionId.current;
    setBusy(true);
    setError('');
    try {
      const item = await api(`/trainings/${trainingId}?lang=${lang}`);
      if (id === sessionId.current) openFeature('detail', item);
    } catch (failure) {
      if (id === sessionId.current)
        setError(failure.status === 404 ? 'Тренировка с таким ID не найдена.' : failure.message);
    } finally {
      setBusy(false);
    }
  }
  function openFeature(type, item) {
    setError('');
    setFieldErrors({});
    setModal({ type, item });
  }
  function confirm(kind, t) {
    setModal({ type: 'confirm', kind, item: t });
  }
  async function execute() {
    let { kind, item: t } = modal;
    await action(async () => {
      if (demo) {
        if (kind === 'booking') {
          setDemoBookings(
            demoBookings.map((b) => (b.id === t.id ? { ...b, status: 'CANCELLED' } : b)),
          );
          setSamples(
            samples.map((s) =>
              s.id === t.trainingId ? { ...s, bookedCount: Math.max(0, s.bookedCount - 1) } : s,
            ),
          );
        } else if (kind === 'delete') setSamples(samples.filter((s) => s.id !== t.id));
        else
          setSamples(
            samples.map((s) =>
              s.id === t.id ? { ...s, status: kind === 'complete' ? 'COMPLETED' : 'CANCELLED' } : s,
            ),
          );
      } else
        await api(
          kind === 'booking'
            ? `/bookings/${t.id}`
            : kind === 'delete'
              ? `/admin/trainings/${t.id}`
              : `/trainings/${t.id}/${kind}`,
          kind === 'cancel' || kind === 'complete' ? 'PATCH' : 'DELETE',
        );
    }, 'Изменения сохранены');
  }
  async function create(e) {
    e.preventDefault();
    let d = Object.fromEntries(new FormData(e.currentTarget));
    d.maxCapacity = Number(d.maxCapacity);
    try {
      d.price = moneyValue(d.price || '0', true);
    } catch (e) {
      setError(e.message);
      return;
    }
    d.rewardsEnabled = d.rewardsEnabled === 'on';
    d.startTime = new Date(d.startTime).toISOString();
    d.endTime = new Date(d.endTime).toISOString();
    if (d.startTime <= new Date().toISOString() || d.endTime <= d.startTime) {
      setError('Начало должно быть в будущем, а окончание — позже начала.');
      return;
    }
    await action(async () => {
      if (demo)
        setSamples([
          ...samples,
          {
            ...d,
            title: d.title_ru,
            location: d.location_ru,
            description: d.description_ru,
            id: Date.now(),
            trainerId: 1,
            bookedCount: 0,
            status: 'OPEN',
          },
        ]);
      else {
        for (const key of ['title', 'location', 'description']) {
          const values = {};
          for (const code of ['ru', 'kk', 'en']) {
            values[code] = d[key + '_' + code];
            delete d[key + '_' + code];
          }
          d[key] = key === 'description' && Object.values(values).every((v) => !v) ? null : values;
        }
        await api('/trainings?lang=' + lang, 'POST', d);
      }
    }, 'Тренировка опубликована');
  }
  async function attendees(t, p = 0) {
    setBusy(true);
    try {
      let r = demo
        ? { items: [], total: 0, page: 0 }
        : await api(`/trainings/${t.id}/attendees?page=${p}&size=20`);
      setModal({ type: 'attendees', item: t, ...r });
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  let days = Array.from({ length: 7 }, (_, i) => {
    let d = new Date();
    d.setDate(d.getDate() + i + week * 7);
    return d;
  });
  let filtered = items.filter((x) => {
    let t = x.training || x;
    return (
      `${t.title || ''} ${t.location || ''} ${x.firstName || ''} ${x.email || ''} ${x.lastName || ''}`
        .toLowerCase()
        .includes(search.toLowerCase()) &&
      (!day || dateKey(t.startTime) === day)
    );
  });
  if (view === 'published') {
    filtered = filtered
      .filter((t) => trainerStatus === 'ALL' || t.status === trainerStatus)
      .sort(
        (a, b) =>
          (Date.parse(a.startTime) - Date.parse(b.startTime)) * (sortOrder === 'ASC' ? 1 : -1),
      );
  }
  const actual = allowed || demo;
  return (
    <div className="app">
      <a className="skip-link" href="#main-content">
        К содержимому
      </a>
      <aside className={mobile ? 'sidebar expanded' : 'sidebar'}>
        <a
          className="brand"
          href="#"
          onClick={(e) => {
            e.preventDefault();
            navigate('catalog');
          }}
        >
          <Activity /> PULSE<span>®</span>
        </a>
        <div className="club">
          <span className="club-icon">
            <Dumbbell size={20} />
          </span>
          <div>
            PULSE fitness club<small>Твоё место силы</small>
          </div>
          <span className="online" />
        </div>
        <p className="nav-label">ТВОЙ КЛУБ</p>
        <nav>
          {[
            [CalendarDays, 'Расписание', 'catalog'],
            ...(allowed && !demo
              ? [
                  [Bookmark, 'Абонементы', 'plans'],
                  ...(role === 'STUDENT' ? [[Bookmark, 'Мои абонементы', 'subscriptions']] : []),
                  ...(role !== 'ADMIN' ? [[Activity, 'Кошелёк', 'wallet']] : []),
                  ...(role === 'TRAINER' ? [[Bookmark, 'Мои тарифы', 'my-plans']] : []),
                ]
              : []),
            ...(allowed && !demo ? [[Users, 'Тренеры', 'trainers']] : []),
            ...(role === 'STUDENT'
              ? [
                  [Bookmark, 'Мои записи', 'bookings'],
                  ...(!demo ? [[Flame, 'Мои звёзды', 'rewards']] : []),
                ]
              : []),
            ...(role === 'TRAINER' ? [[Dumbbell, 'Мои тренировки', 'published']] : []),
            ...(role === 'ADMIN' ? [[Users, 'Пользователи', 'users']] : []),
          ].map(([Icon, label, v]) => (
            <button
              className={view === v ? 'nav-item active' : 'nav-item'}
              aria-current={view === v ? 'page' : undefined}
              onClick={() => navigate(v)}
              key={v}
            >
              <Icon size={20} />
              {label}
              {view === v && <span className="nav-dot" />}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="side-note">
            <span>MAKE YOUR</span>
            <strong>MOVE.</strong>
            <p>
              Маленький шаг сегодня.
              <br />
              Большая перемена завтра.
            </p>
            <ArrowUpRight size={28} />
          </div>
          {user ? (
            <div className="profile">
              <div className="avatar">
                {user.firstName[0]}
                {user.lastName?.[0]}
              </div>
              <button
                className="profile-link"
                disabled={!allowed}
                onClick={() => openFeature('profile')}
              >
                {user.firstName}
                <small>{roleName[role]} · Профиль</small>
              </button>
              <button
                title="Выйти"
                disabled={busy}
                onClick={() =>
                  action(
                    async () => {
                      if (!demo) await api('/auth/logout', 'POST');
                      resetSession();
                    },
                    'Вы вышли из аккаунта',
                    false,
                  )
                }
              >
                <LogOut size={18} />
              </button>
            </div>
          ) : (
            <button
              className="button lime full"
              onClick={() => {
                setError('');
                setModal({ type: 'login' });
              }}
            >
              Войти в аккаунт <ArrowRight size={17} />
            </button>
          )}
        </div>
      </aside>
      <main id="main-content" tabIndex={-1}>
        <header>
          <select
            aria-label="Language / Тіл / Язык"
            value={lang}
            onChange={(e) => setLang(e.target.value)}
          >
            <option value="ru">Русский</option>
            <option value="kk">Қазақша</option>
            <option value="en">English</option>
          </select>
          <div className="breadcrumb">
            <button
              className="mobile-menu"
              aria-expanded={mobile}
              aria-label="Открыть меню"
              onClick={() => setMobile(!mobile)}
            >
              <Menu />
            </button>
            PULSE CLUB <span>/</span>{' '}
            {['wallet', 'plans', 'my-plans', 'subscriptions'].includes(view)
              ? {
                  wallet: 'Кошелёк',
                  plans: 'Абонементы',
                  'my-plans': 'Мои тарифы',
                  subscriptions: 'Мои абонементы',
                }[view]
              : view === 'rewards'
                ? 'Мои звёзды'
                : view === 'trainers'
                  ? 'Тренеры'
                  : view === 'catalog'
                    ? 'Расписание'
                    : view === 'bookings'
                      ? 'Мои записи'
                      : view === 'users'
                        ? 'Пользователи'
                        : 'Мои тренировки'}
          </div>
          <div className="header-right">
            <span className="today">{fmt(new Date(), { day: 'numeric', month: 'long' })}</span>
            <span className="header-pill">
              <span className="online" /> {demo ? 'Деморежим' : 'Двигайся в своём ритме'}
            </span>
          </div>
        </header>
        <div className="content">
          <div className="page-heading">
            <div>
              <p className="eyebrow">ТВОЙ ПРОГРЕСС НАЧИНАЕТСЯ ЗДЕСЬ</p>
              <h1>
                {{
                  wallet: 'Кошелёк',
                  plans: 'Абонементы',
                  'my-plans': 'Мои тарифы',
                  subscriptions: 'Мои абонементы',
                  rewards: 'Мои звёзды',
                }[view] ||
                  (view === 'trainers'
                    ? 'Тренеры'
                    : view === 'catalog'
                      ? 'Найди свой ритм.'
                      : view === 'bookings'
                        ? 'Время для себя.'
                        : view === 'users'
                          ? 'Команда PULSE.'
                          : 'Вдохновляй движением.')}
              </h1>
              <p className="muted">
                {['wallet', 'plans', 'my-plans', 'subscriptions'].includes(view)
                  ? 'Управляйте балансом и абонементами клуба.'
                  : view === 'rewards'
                    ? 'Звёзды за посещение и скидки на занятия.'
                    : view === 'trainers'
                      ? 'Выберите тренера и ближайшее занятие.'
                      : view === 'catalog'
                        ? 'Выбирай тренировку. Бронируй место. Становись сильнее.'
                        : view === 'bookings'
                          ? 'Все твои тренировки — в одном месте.'
                          : view === 'users'
                            ? 'Пользователи и роли вашего клуба.'
                            : 'Твои занятия, участники и новые достижения.'}
              </p>
            </div>
            {allowed && role === 'TRAINER' && (
              <button
                className="button dark"
                onClick={() => {
                  setError('');
                  setModal({ type: 'create' });
                }}
              >
                <Plus size={18} />
                Создать тренировку
              </button>
            )}
          </div>
          {demo && (
            <div className="demo-bar">
              <span>Вы смотрите демоверсию · данные учебные</span>
              <div>
                <select
                  aria-label="Демонстрационная роль"
                  value={role}
                  onChange={(e) => {
                    setUser({ ...user, role: e.target.value });
                    navigate('catalog');
                  }}
                >
                  {Object.entries(roleName).map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </select>
                <button
                  onClick={() => {
                    setDemo(false);
                    setUser(null);
                    setItems([]);
                  }}
                >
                  Подключить аккаунт <ArrowRight size={14} />
                </button>
              </div>
            </div>
          )}
          {error && (
            <div className="error" role="alert">
              {error}
              <button aria-label="Закрыть ошибку" onClick={() => setError('')}>
                <X size={16} />
              </button>
            </div>
          )}
          {!actual && !loading && (
            <section className="welcome">
              <div>
                <span className="tag">ДОБРО ПОЖАЛОВАТЬ В PULSE</span>
                <h2>
                  Твоя лучшая версия
                  <br />
                  начинается с движения.
                </h2>
                <p>Записывайся на тренировки и находи время для того, что делает тебя сильнее.</p>
                <div className="welcome-actions">
                  <button
                    className="button lime"
                    onClick={() => {
                      setError('');
                      setModal({ type: 'register' });
                    }}
                  >
                    Присоединиться <ArrowUpRight size={18} />
                  </button>
                  <button className="button translucent" onClick={startDemo}>
                    Посмотреть демо
                  </button>
                </div>
              </div>
              <img src={image(0)} alt="Спортсмен тренируется в зале" />
              <div className="hero-shade" />
            </section>
          )}
          {user && !user.verified && (
            <div className="verify">
              <Mail size={34} />
              <h2>Осталось подтвердить почту</h2>
              <p>Откройте ссылку в письме на {user.email}. Затем обновите статус.</p>
              <div className="welcome-actions">
                <button
                  className="button dark"
                  disabled={busy}
                  onClick={() =>
                    action(async () => setUser(await api('/auth/me')), 'Статус обновлён')
                  }
                >
                  Проверить подтверждение
                </button>
                <button
                  className="button light"
                  disabled={busy || cooldown > 0}
                  onClick={() =>
                    action(async () => {
                      await api('/auth/resend-verification', 'POST', { email: user.email });
                      setCooldown(60);
                    }, 'Если требуется подтверждение, письмо будет отправлено.')
                  }
                >
                  {cooldown ? `Повтор через ${cooldown} с` : 'Отправить письмо ещё раз'}
                </button>
              </div>
            </div>
          )}
          {actual && (
            <>
              {!demo && view === 'wallet' && <Wallet key={user.id} user={user} />}{' '}
              {!demo && ['plans', 'my-plans'].includes(view) && (
                <Plans
                  key={user.id + ':' + view}
                  user={user}
                  my={view === 'my-plans'}
                  onChanged={() => setRevision((v) => v + 1)}
                />
              )}{' '}
              {!demo && view === 'subscriptions' && <Subscriptions key={user.id} />}
              {!demo && (view === 'trainers' || view === 'rewards') && (
                <ClubHub
                  key={user.id + ':' + view}
                  initialTab={view === 'rewards' ? 'rewards' : 'trainers'}
                  revision={revision}
                  user={user}
                  lang={lang}
                  onLanguage={setLang}
                  open={openFeature}
                />
              )}{' '}
              {view === 'catalog' && (
                <section className="hero compact-hero">
                  <img src={image(0, 1400)} alt="" />
                  <div className="hero-shade" />
                  <div className="hero-copy">
                    <h2>Найди время для движения.</h2>
                    <p>Выбери занятие по своему расписанию и уровню подготовки.</p>
                    <button
                      className="button lime"
                      onClick={() =>
                        document.getElementById('schedule')?.scrollIntoView({ behavior: 'smooth' })
                      }
                    >
                      К расписанию <ArrowUpRight size={18} />
                    </button>
                  </div>
                </section>
              )}
              {view === 'published' && (
                <div className="hub-filters">
                  <label>
                    Статус на текущей странице
                    <select
                      value={trainerStatus}
                      onChange={(e) => setTrainerStatus(e.target.value)}
                    >
                      {['ALL', 'OPEN', 'COMPLETED', 'CANCELLED'].map((value) => (
                        <option key={value} value={value}>
                          {value === 'ALL' ? 'Все статусы' : statusName[value]}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Порядок на текущей странице
                    <select value={sortOrder} onChange={(e) => setSortOrder(e.target.value)}>
                      <option value="ASC">Сначала ближайшие</option>
                      <option value="DESC">Сначала поздние</option>
                    </select>
                  </label>
                </div>
              )}
              {actual && view === 'catalog' && !demo && role === 'ADMIN' && (
                <form className="training-lookup" onSubmit={findTraining}>
                  <label>
                    Тренировка по ID
                    <input
                      required
                      name="trainingId"
                      inputMode="numeric"
                      pattern="[1-9][0-9]*"
                      maxLength={19}
                      value={trainingId}
                      onChange={(e) => setTrainingId(e.target.value)}
                    />
                  </label>
                  <button className="button light" disabled={busy}>
                    Открыть
                  </button>
                </form>
              )}
              {!['trainers', 'rewards', 'wallet', 'plans', 'my-plans', 'subscriptions'].includes(
                view,
              ) && (
                <section id="schedule">
                  <div className="section-title">
                    <h2>
                      {view === 'catalog'
                        ? 'Расписание тренировок'
                        : view === 'bookings'
                          ? 'Мои записи'
                          : view === 'users'
                            ? 'Пользователи'
                            : 'Мои тренировки'}{' '}
                      <span>{total}</span>
                    </h2>
                    <button className="text-button" onClick={load} disabled={loading}>
                      <RefreshCw size={15} /> Обновить
                    </button>
                  </div>
                  <div className="filters">
                    <div className="search">
                      <Search size={18} />
                      <input
                        aria-label="Поиск по загруженной странице"
                        placeholder={
                          view === 'users' ? 'Поиск по имени или email' : 'Найти на этой странице'
                        }
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                      />
                    </div>
                    {view === 'catalog' && !demo && (
                      <label className="status-filter from-filter">
                        С даты
                        <input
                          type="date"
                          aria-label="Тренировки начиная с даты"
                          value={from}
                          onChange={(e) => {
                            setFrom(e.target.value);
                            setPage(0);
                            setDay('');
                          }}
                        />
                      </label>
                    )}
                    {view === 'catalog' && (
                      <label className="status-filter">
                        <SlidersHorizontal size={16} />
                        <select
                          aria-label="Статус тренировок"
                          value={status}
                          onChange={(e) => {
                            setStatus(e.target.value);
                            setPage(0);
                            setDay('');
                          }}
                        >
                          {['OPEN', 'COMPLETED', 'CANCELLED'].map((s) => (
                            <option value={s} key={s}>
                              {statusName[s]}
                            </option>
                          ))}
                        </select>
                      </label>
                    )}
                  </div>
                  {view !== 'users' && (
                    <div className="date-strip">
                      <button
                        className={!day ? 'all-days selected' : 'all-days'}
                        onClick={() => setDay('')}
                      >
                        Все
                        <br />
                        <strong>дни</strong>
                      </button>
                      <button
                        className="week-arrow"
                        aria-label="Предыдущая неделя"
                        disabled={week <= 0}
                        onClick={() => setWeek(week - 1)}
                      >
                        <ChevronLeft size={18} />
                      </button>
                      {days.map((d) => (
                        <button
                          className={day === dateKey(d) ? 'date selected' : 'date'}
                          key={dateKey(d)}
                          onClick={() => setDay(dateKey(d))}
                        >
                          <span>{fmt(d, { weekday: 'short' })}</span>
                          <strong>{d.getDate()}</strong>
                          <small>{fmt(d, { month: 'short' })}</small>
                        </button>
                      ))}
                      <button
                        className="week-arrow"
                        aria-label="Следующая неделя"
                        onClick={() => setWeek(week + 1)}
                      >
                        <ChevronRight size={18} />
                      </button>
                    </div>
                  )}
                  {loading ? (
                    <div className="skeleton-grid">
                      {[1, 2, 3].map((i) => (
                        <div className="skeleton" key={i} />
                      ))}
                    </div>
                  ) : filtered.length === 0 ? (
                    <div className="empty">
                      <CalendarDays size={36} />
                      <h3>{error ? 'Не удалось загрузить данные' : 'Пока здесь свободно'}</h3>
                      <p>
                        {search || day
                          ? 'Попробуй другой день или сбрось поиск.'
                          : 'Занятия появятся здесь после публикации. Твои новые цели ещё впереди.'}
                      </p>
                      {(search || day) && (
                        <button
                          className="button light"
                          onClick={() => {
                            setSearch('');
                            setDay('');
                          }}
                        >
                          Сбросить фильтры
                        </button>
                      )}
                    </div>
                  ) : view === 'users' ? (
                    <div className="user-list">
                      {filtered.map((u) => (
                        <div key={u.id}>
                          <span className="avatar">{u.firstName[0]}</span>
                          <div>
                            <strong>
                              {u.firstName} {u.lastName}
                            </strong>
                            <small>
                              {u.email} · @{u.nickName}
                            </small>
                          </div>
                          <span className="badge">{roleName[u.role]}</span>
                          <span>{u.verified ? 'Почта подтверждена' : 'Ожидает подтверждения'}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="cards">
                      {filtered.map((x) => {
                        let t = x.training || x,
                          b = x.training
                            ? x
                            : bookings.find(
                                (b) => b.trainingId === t.id && b.status === 'CONFIRMED',
                              ),
                          full = t.bookedCount >= t.maxCapacity,
                          past = +new Date(t.startTime) <= Date.now(),
                          canManage =
                            role === 'ADMIN' ||
                            (role === 'TRAINER' && (demo || t.trainerId === user.id));
                        return (
                          <article className="card" key={x.id}>
                            <button
                              className="card-image"
                              onClick={() => setModal({ type: 'detail', item: t })}
                              aria-label={`Подробнее: ${t.title}`}
                            >
                              <img src={image(t.id - 1)} alt={t.title} />
                              <span className="image-tag">
                                {t.status !== 'OPEN'
                                  ? statusName[t.status]
                                  : full
                                    ? 'Мест нет'
                                    : `${t.maxCapacity - t.bookedCount} мест свободно`}
                              </span>
                              <span className="image-arrow">
                                <ArrowUpRight size={19} />
                              </span>
                            </button>
                            <div className="card-body">
                              <div className="card-date">
                                <span>{fmt(t.startTime, { day: 'numeric', month: 'short' })}</span>
                                <span>
                                  <Clock size={13} />
                                  {time(t.startTime)} — {time(t.endTime)}
                                </span>
                              </div>
                              <h3>
                                <button onClick={() => setModal({ type: 'detail', item: t })}>
                                  {t.title}
                                </button>
                              </h3>
                              <p className="card-description">
                                {t.description ||
                                  'Тренировка в твоём ритме. Присоединяйся к команде PULSE.'}
                              </p>
                              <div className="location">
                                <MapPin size={14} />
                                {t.location}
                              </div>
                              <p className="training-price">
                                {money(t.price)} ·{' '}
                                {t.rewardsEnabled === false
                                  ? 'Без звёзд и скидок'
                                  : 'Звёзды и скидки'}
                              </p>
                              <div className="capacity">
                                <span>
                                  <Users size={14} />
                                  {t.bookedCount} / {t.maxCapacity} участников
                                </span>
                                <span>
                                  {Math.round(
                                    (new Date(t.endTime) - new Date(t.startTime)) / 60000,
                                  )}{' '}
                                  мин
                                </span>
                              </div>
                              <div className="meter">
                                <i style={{ width: `${(t.bookedCount / t.maxCapacity) * 100}%` }} />
                              </div>
                              {view === 'bookings' && (
                                <p className="muted">
                                  Оплата:{' '}
                                  {x.paymentMethod === 'SUBSCRIPTION'
                                    ? 'Абонемент №' + x.subscriptionId
                                    : money(x.paidAmount)}{' '}
                                  · Скидка {x.discountPercent || 0}%
                                </p>
                              )}
                              {view === 'bookings' && (
                                <p className="muted">
                                  Посещение:{' '}
                                  {{
                                    PRESENT: 'Присутствовал',
                                    ABSENT: 'Отсутствовал',
                                    NOT_MARKED: 'Ожидает отметки',
                                  }[x.attendance] || 'Ожидает отметки'}
                                </p>
                              )}
                              <TrainingFeatures
                                t={t}
                                user={user}
                                bookings={bookings}
                                open={openFeature}
                                confirm={confirm}
                                demo={demo}
                              />
                              {view === 'bookings' ? (
                                <button
                                  className="button light full"
                                  disabled={
                                    busy || x.status !== 'CONFIRMED' || past || t.status !== 'OPEN'
                                  }
                                  onClick={() => confirm('booking', x)}
                                >
                                  {x.status === 'CANCELLED'
                                    ? 'Запись отменена'
                                    : past
                                      ? statusName[t.status] || 'Занятие началось'
                                      : 'Отменить запись'}
                                </button>
                              ) : role === 'STUDENT' ? (
                                <button
                                  className={b ? 'button booked full' : 'button dark full'}
                                  disabled={busy || !!b || full || past || t.status !== 'OPEN'}
                                  onClick={() => book(t)}
                                >
                                  {b ? (
                                    <>
                                      <Check size={16} />
                                      Вы записаны
                                    </>
                                  ) : full ? (
                                    'Группа заполнена'
                                  ) : past ? (
                                    'Запись закрыта'
                                  ) : t.status !== 'OPEN' ? (
                                    statusName[t.status]
                                  ) : (
                                    <>
                                      Записаться <ArrowUpRight size={16} />
                                    </>
                                  )}
                                </button>
                              ) : canManage ? (
                                <div className="manage-buttons">
                                  <button
                                    className="button light"
                                    disabled={busy}
                                    onClick={() => attendees(t)}
                                  >
                                    Участники
                                  </button>
                                  {t.status === 'OPEN' && !past && (
                                    <button
                                      className="button light"
                                      disabled={busy}
                                      onClick={() => confirm('cancel', t)}
                                    >
                                      Отменить
                                    </button>
                                  )}
                                  {role === 'ADMIN' && (
                                    <button
                                      className="delete-button"
                                      onClick={() => confirm('delete', t)}
                                    >
                                      Удалить
                                    </button>
                                  )}
                                </div>
                              ) : (
                                <button
                                  className="button light full"
                                  onClick={() => setModal({ type: 'detail', item: t })}
                                >
                                  Подробнее <ArrowUpRight size={16} />
                                </button>
                              )}
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}
                  {!demo && total > 12 && (
                    <div className="pagination">
                      <button
                        className="button light"
                        disabled={page === 0 || loading}
                        onClick={() => setPage(page - 1)}
                      >
                        <ChevronLeft size={16} />
                        Назад
                      </button>
                      <span>
                        Страница {page + 1} из {Math.ceil(total / 12)}
                      </span>
                      <button
                        className="button light"
                        disabled={(page + 1) * 12 >= total || loading}
                        onClick={() => setPage(page + 1)}
                      >
                        Далее
                        <ChevronRight size={16} />
                      </button>
                    </div>
                  )}
                </section>
              )}
            </>
          )}
          {!actual && !user && (
            <div className="intro-grid">
              <div>
                <CalendarDays />
                <h3>Расписание под рукой</h3>
                <p>Все занятия клуба в одном удобном месте.</p>
              </div>
              <div>
                <Bookmark />
                <h3>Твоё место ждёт</h3>
                <p>Записывайся и управляй своими тренировками.</p>
              </div>
              <div>
                <Activity />
                <h3>Движение — привычка</h3>
                <p>Найди свой ритм и двигайся к новым целям.</p>
              </div>
            </div>
          )}
          <footer>
            <a className="footer-logo" href="#">
              PULSE<span>®</span>
            </a>
            <p>Не останавливайся. Ты уже ближе.</p>
            <span>© {new Date().getFullYear()} PULSE fitness club</span>
          </footer>
        </div>
      </main>
      {toast && (
        <div className="toast" role="status">
          <Check size={18} />
          {toast}
        </div>
      )}
      {modal && (
        <div
          className="overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget && !busy) setModal(null);
          }}
        >
          <section
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
            onKeyDown={(e) => {
              if (e.key === 'Escape' && !busy) setModal(null);
              if (e.key === 'Tab') {
                let nodes = [
                  ...e.currentTarget.querySelectorAll(
                    'button:not(:disabled),input,select,textarea',
                  ),
                ];
                let a = nodes[0],
                  z = nodes.at(-1);
                if (e.shiftKey && document.activeElement === a) {
                  e.preventDefault();
                  z.focus();
                } else if (!e.shiftKey && document.activeElement === z) {
                  e.preventDefault();
                  a.focus();
                }
              }
            }}
          >
            <button
              className="close"
              aria-label="Закрыть"
              disabled={busy}
              onClick={() => setModal(null)}
            >
              <X />
            </button>
            <p className="eyebrow">PULSE FITNESS CLUB</p>
            <h2 id="modal-title">
              {
                {
                  login: 'С возвращением.',
                  register: 'Начни свой путь.',
                  create: 'Новое движение.',
                  profile: 'Мой профиль',
                  reviews: 'Отзывы о тренере',
                  'my-feedback': 'Мой фидбек',
                  feedbacks: 'Фидбеки о тренировке',
                  detail: modal.item?.title,
                  confirm: 'Подтвердите действие',
                  attendees: 'Участники тренировки',
                }[modal.type]
              }
            </h2>
            {error && (
              <div className="error" role="alert">
                {error}
                {Object.entries(fieldErrors).map(([k, v]) => (
                  <small key={k}>
                    {k}: {v}
                  </small>
                ))}
              </div>
            )}
            {['login', 'register'].includes(modal.type) && (
              <>
                <p className="muted">
                  {modal.type === 'login'
                    ? 'Войди, чтобы продолжить свой прогресс.'
                    : 'Пароль от 9 символов с заглавной и строчной латинскими буквами, цифрой и спецсимволом.'}
                </p>
                <form onSubmit={authenticate}>
                  {modal.type === 'register' && (
                    <>
                      <div className="form-row">
                        <Field name="firstName" label="Имя" maxLength={100} />
                        <Field name="lastName" label="Фамилия" maxLength={100} />
                      </div>
                      <Field name="nickName" label="Никнейм" maxLength={100} />
                      <label>
                        Я хочу
                        <select name="role">
                          <option value="STUDENT">Тренироваться</option>
                          <option value="TRAINER">Проводить тренировки</option>
                        </select>
                      </label>
                    </>
                  )}
                  <Field
                    name="email"
                    label="Электронная почта"
                    type="email"
                    maxLength={255}
                    autoComplete="email"
                  />
                  <Field
                    name="password"
                    label="Пароль"
                    type="password"
                    minLength={modal.type === 'register' ? 9 : 1}
                    maxLength={72}
                    autoComplete={modal.type === 'register' ? 'new-password' : 'current-password'}
                  />
                  <button className="button dark full" disabled={busy}>
                    {busy ? 'Подождите…' : modal.type === 'login' ? 'Войти' : 'Создать аккаунт'}
                    <ArrowRight size={18} />
                  </button>
                </form>
                {modal.type === 'login' && <PasswordTools recovery onPendingChange={setBusy} />}
                <details className="password-examples">
                  <summary>Примеры слабых паролей</summary>
                  <table>
                    <thead>
                      <tr>
                        <th>Пример</th>
                        <th>Причина отказа</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[
                        ['Ab1!', 'Слишком короткий'],
                        ['Password1!', 'Распространённое слово'],
                        ['Abcd9!xYz', 'Последовательность символов'],
                        ['r8!mk2$vn', 'Без заглавной буквы'],
                        ['R8!aaa$vN', 'Повтор символа'],
                      ].map(([value, reason]) => (
                        <tr key={value}>
                          <td data-original>{value}</td>
                          <td>{reason}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </details>
                <p className="switch-auth">
                  {modal.type === 'login' ? 'Ещё нет аккаунта?' : 'Уже есть аккаунт?'}{' '}
                  <button
                    disabled={busy}
                    onClick={() => {
                      setError('');
                      setModal({ type: modal.type === 'login' ? 'register' : 'login' });
                    }}
                  >
                    {modal.type === 'login' ? 'Регистрация' : 'Войти'}
                  </button>
                </p>
                {modal.type === 'login' && (
                  <button
                    className="text-button"
                    disabled={busy || cooldown > 0}
                    onClick={resendFromLogin}
                  >
                    {cooldown ? `Повтор через ${cooldown} с` : 'Отправить письмо подтверждения'}
                  </button>
                )}
                <button className="text-button" disabled={busy} onClick={startDemo}>
                  Сначала посмотреть демоверсию <ArrowRight size={15} />
                </button>
              </>
            )}
            {modal.type === 'profile' && (
              <ProfileForm
                user={user}
                demo={demo}
                disabled={busy}
                onPendingChange={setBusy}
                onSave={(updated) => {
                  setUser(updated);
                  setModal(null);
                  setToast('Профиль обновлён');
                }}
              />
            )}
            {['reviews', 'my-feedback', 'feedbacks'].includes(modal.type) && (
              <ReviewPanel
                key={modal.type + ':' + modal.item.id + ':' + modal.item.trainerId}
                kind={modal.type}
                training={modal.item}
                user={user}
                onChanged={() => setRevision((value) => value + 1)}
              />
            )}
            {modal.type === 'create' && (
              <form onSubmit={create}>
                {['ru', 'kk', 'en'].map((code) => (
                  <fieldset key={code}>
                    <legend>{code.toUpperCase()}</legend>
                    <Field name={'title_' + code} label={'Название · ' + code} maxLength={150} />
                    <label>
                      Описание · {code}
                      <textarea name={'description_' + code} maxLength={10000} rows={2} />
                    </label>
                    <Field
                      name={'location_' + code}
                      label={'Зал / адрес · ' + code}
                      maxLength={255}
                    />
                  </fieldset>
                ))}
                <div className="form-row">
                  <Field name="startTime" label="Начало (местное время)" type="datetime-local" />
                  <Field name="endTime" label="Окончание" type="datetime-local" />
                </div>
                <Field name="price" label="Цена ₸" inputMode="decimal" defaultValue="0" />
                <label className="reward-toggle">
                  <input type="checkbox" name="rewardsEnabled" defaultChecked />
                  Участвует в программе звёзд и скидок
                </label>
                <Field
                  name="maxCapacity"
                  label="Количество мест"
                  type="number"
                  min={1}
                  max={2147483647}
                  step={1}
                />
                <button className="button dark full" disabled={busy}>
                  {busy ? 'Публикуем…' : 'Опубликовать тренировку'}
                  <Plus size={16} />
                </button>
              </form>
            )}
            {modal.type === 'confirm' && (
              <>
                <p className="muted">
                  {modal.kind === 'complete'
                    ? 'Занятие будет завершено. Участники с отметкой присутствия смогут оставить фидбек и получат звезду, если занятие участвует в программе наград.'
                    : modal.kind === 'delete'
                      ? 'Тренировка и связанные записи будут удалены без возможности восстановления.'
                      : modal.kind === 'booking'
                        ? modal.item.paymentMethod === 'SUBSCRIPTION'
                          ? 'Одно занятие вернётся в ваш абонемент.'
                          : 'На учебный кошелёк вернётся ' +
                            money(modal.item.paidAmount) +
                            '. Место будет освобождено.'
                        : 'Записи участников отменятся. Удержанные оплаты, скидки и занятия абонементов вернутся по правилам сервера.'}
                </p>
                <h3>{modal.item.title || modal.item.training?.title}</h3>
                <div className="welcome-actions">
                  <button className="button light" disabled={busy} onClick={() => setModal(null)}>
                    Назад
                  </button>
                  <button className="button danger" disabled={busy} onClick={execute}>
                    {busy ? 'Подождите…' : 'Подтвердить'}
                  </button>
                </div>
              </>
            )}
            {modal.type === 'detail' && (
              <>
                {(role === 'ADMIN' || (role === 'TRAINER' && modal.item.trainerId === user.id)) && (
                  <div className="manage-buttons">
                    <button
                      className="button light"
                      disabled={busy}
                      onClick={() => attendees(modal.item)}
                    >
                      Участники
                    </button>
                    {modal.item.status === 'OPEN' &&
                      Date.parse(modal.item.startTime) > Date.now() && (
                        <button
                          className="button light"
                          disabled={busy}
                          onClick={() => confirm('cancel', modal.item)}
                        >
                          Отменить
                        </button>
                      )}
                    {role === 'ADMIN' && (
                      <button
                        className="button danger"
                        disabled={busy}
                        onClick={() => confirm('delete', modal.item)}
                      >
                        Удалить
                      </button>
                    )}
                  </div>
                )}
                {!demo && (
                  <TrainingFeatures
                    t={modal.item}
                    user={user}
                    bookings={bookings}
                    open={openFeature}
                    confirm={confirm}
                  />
                )}
                <img
                  className="detail-photo"
                  src={image(modal.item.id - 1)}
                  alt={modal.item.title}
                />
                <p>{modal.item.description || 'Описание не добавлено'}</p>
                <p className="location">
                  <MapPin size={16} />
                  {modal.item.location}
                </p>
                <p>
                  {fmt(modal.item.startTime, { day: 'numeric', month: 'long', year: 'numeric' })} ·{' '}
                  {time(modal.item.startTime)} — {time(modal.item.endTime)}
                </p>
                <p>
                  {statusName[modal.item.status]} ·{' '}
                  {modal.item.maxCapacity - modal.item.bookedCount} свободных мест · ID{' '}
                  {modal.item.id}
                </p>
                <p className="training-price">{money(modal.item.price)}</p>
                {role === 'STUDENT' &&
                  !demo &&
                  modal.item.status === 'OPEN' &&
                  Date.parse(modal.item.startTime) > Date.now() &&
                  modal.item.bookedCount < modal.item.maxCapacity &&
                  !bookings.some(
                    (b) => b.trainingId === modal.item.id && b.status === 'CONFIRMED',
                  ) && (
                    <Checkout
                      key={modal.item.id}
                      training={modal.item}
                      user={user}
                      lang={lang}
                      onPendingChange={setBusy}
                      onRefresh={() => setRevision((v) => v + 1)}
                      onBooked={() => {
                        setRevision((v) => v + 1);
                        setToast('Вы записаны!');
                      }}
                    />
                  )}
              </>
            )}
            {modal.type === 'attendees' && (
              <>
                <p className="muted">
                  {modal.item.title} · {modal.total} участников
                </p>
                {modal.items.length ? (
                  modal.items.map((a) => (
                    <div className="attendee" key={a.bookingId}>
                      <span className="avatar">{a.firstName[0]}</span>
                      <div>
                        {a.firstName} {a.lastName}
                        <small>
                          @{a.nickName} · {a.attendance || 'NOT_MARKED'}
                        </small>
                        {role === 'TRAINER' &&
                          modal.item.status === 'OPEN' &&
                          Date.parse(modal.item.startTime) <= Date.now() && (
                            <div className="attendance-actions">
                              {['PRESENT', 'ABSENT'].map((value) => (
                                <button
                                  key={value}
                                  disabled={busy}
                                  onClick={async () => {
                                    setBusy(true);
                                    try {
                                      await api(
                                        '/trainings/' +
                                          modal.item.id +
                                          '/attendees/' +
                                          a.bookingId +
                                          '/attendance',
                                        'PATCH',
                                        { attendance: value },
                                      );
                                      await attendees(modal.item, modal.page);
                                    } catch (e) {
                                      setError(e.message);
                                    } finally {
                                      setBusy(false);
                                    }
                                  }}
                                >
                                  {
                                    {
                                      PRESENT: 'Присутствовал',
                                      ABSENT: 'Отсутствовал',
                                      NOT_MARKED: 'Снять отметку',
                                    }[value]
                                  }
                                </button>
                              ))}
                            </div>
                          )}
                      </div>
                    </div>
                  ))
                ) : (
                  <p>Записей пока нет.</p>
                )}
                <div className="pagination">
                  <button
                    disabled={busy || modal.page === 0}
                    onClick={() => attendees(modal.item, modal.page - 1)}
                  >
                    Назад
                  </button>
                  <span>{modal.page + 1}</span>
                  <button
                    disabled={busy || (modal.page + 1) * 20 >= modal.total}
                    onClick={() => attendees(modal.item, modal.page + 1)}
                  >
                    Далее
                  </button>
                </div>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
function TrainingFeaturesContent({ t, user, bookings, open, confirm, demo }) {
  const manager = user.role === 'ADMIN' || (user.role === 'TRAINER' && t.trainerId === user.id);
  const eligible =
    user.role === 'STUDENT' &&
    t.status === 'COMPLETED' &&
    bookings.some(
      (b) => b.trainingId === t.id && b.status === 'CONFIRMED' && b.attendance === 'PRESENT',
    );
  return (
    <div className="training-features">
      {!demo && (
        <button className="text-button" onClick={() => open('reviews', t)}>
          Отзывы о тренере
        </button>
      )}
      {!demo && manager && (
        <button className="text-button" onClick={() => open('feedbacks', t)}>
          Фидбеки
        </button>
      )}
      {!demo && eligible && (
        <button className="text-button" onClick={() => open('my-feedback', t)}>
          Мой фидбек
        </button>
      )}
      {manager && t.status === 'OPEN' && Date.parse(t.endTime) <= Date.now() && (
        <button className="button light" onClick={() => confirm('complete', t)}>
          Завершить
        </button>
      )}
    </div>
  );
}
function FieldContent({ label, ...props }) {
  return (
    <label>
      {label}
      <input required {...props} />
    </label>
  );
}
const App = withLanguage(AppContent);
const Field = withLanguage(FieldContent);
const TrainingFeatures = withLanguage(TrainingFeaturesContent);
createRoot(document.getElementById('root')).render(
  <LanguageRoot>{(lang, setLang) => <App lang={lang} setLang={setLang} />}</LanguageRoot>,
);
