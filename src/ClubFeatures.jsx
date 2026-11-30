import React, { useEffect, useState } from 'react';
import { Star } from 'lucide-react';
import { api } from './api';
import { withLanguage } from './i18n';
import { PasswordTools } from './PasswordTools';

export const profileFields = { firstName: 'Имя', lastName: 'Фамилия', nickName: 'Никнейм' };
const namePattern = /^[\p{L}\p{M} ’'\-]+$/u;
export function profileErrors(values) {
  return Object.fromEntries(
    Object.entries(values)
      .filter(
        ([key, value]) =>
          [...value].length > 100 ||
          (key === 'nickName'
            ? !/^[A-Za-z_]+$/.test(value)
            : !namePattern.test(value) || !/\p{L}/u.test(value)),
      )
      .map(([key]) => [
        key,
        key === 'nickName'
          ? 'Используйте латинские буквы и подчёркивание.'
          : 'Введите имя буквами, без цифр. Допустимы пробел, дефис и апостроф.',
      ]),
  );
}

function Errors({ error }) {
  if (!error) return null;
  return (
    <div className="error" role="alert">
      {error.message}
      {Object.entries(error.fields || {}).map(([key, value]) => (
        <small key={key}>
          {profileFields[key] ||
            {
              rating: 'Оценка',
              text: 'Отзыв',
              positiveText: 'Что понравилось',
              improvementText: 'Что улучшить',
            }[key] ||
            key}{' '}
          — {value}
        </small>
      ))}
    </div>
  );
}

function ProfileFormContent({ user, onSave, demo, onPendingChange, disabled = false }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(null);
  async function save(event) {
    event.preventDefault();
    const changed = Object.fromEntries(
      [...new FormData(event.currentTarget)]
        .filter(([key, value]) => value !== user[key])
        .map(([key, value]) => [key, value.trim()])
        .filter(([key, value]) => value !== user[key]),
    );
    const fields = profileErrors(changed);
    if (!Object.keys(changed).length) return setError({ message: 'Измените хотя бы одно поле.' });
    if (Object.keys(fields).length)
      return setError({ message: 'Проверьте данные профиля.', fields });
    setPending(true);
    onPendingChange?.(true);
    setError(null);
    try {
      onSave(demo ? { ...user, ...changed } : await api('/auth/me', 'PATCH', changed));
    } catch (failure) {
      setError(failure);
    } finally {
      setPending(false);
      onPendingChange?.(false);
    }
  }
  return (
    <>
      <p className="muted">{user.email || 'Учебный профиль'}</p>
      <Errors error={error} />
      <form onSubmit={save}>
        {Object.entries(profileFields).map(([key, label]) => (
          <label key={key}>
            {label}
            <input name={key} disabled={pending || disabled} defaultValue={user[key] || ''} />
          </label>
        ))}
        <button className="button dark full" disabled={pending || disabled}>
          {pending ? 'Сохраняем…' : 'Сохранить профиль'}
        </button>
      </form>
      {!demo && <PasswordTools disabled={pending || disabled} onPendingChange={onPendingChange} />}
    </>
  );
}

const pageSize = 6;
const noReview = (error) => {
  if (error.status === 404) return null;
  throw error;
};
const starValues = [1, 2, 3, 4, 5];

function RatingPickerContent({ initialRating, disabled }) {
  const [rating, setRating] = useState(initialRating);
  return (
    <fieldset className="rating-picker" disabled={disabled}>
      <legend>Оценка</legend>
      <div className="rating-options">
        {starValues.map((value) => (
          <label
            className={value <= rating ? 'rating-option selected' : 'rating-option'}
            key={value}
          >
            <input
              type="radio"
              name="rating"
              value={value}
              checked={rating === value}
              aria-label={`${value} из 5`}
              onChange={() => setRating(value)}
            />
            <Star size={23} aria-hidden="true" />
          </label>
        ))}
        <span className="rating-value" aria-hidden="true">
          {rating}/5
        </span>
      </div>
    </fieldset>
  );
}
function ReviewPanelContent({ kind, training, user, onChanged }) {
  const trainer = kind === 'reviews';
  const owner = kind === 'my-feedback';
  const editable = owner || (trainer && user.role === 'STUDENT');
  const endpoint = trainer
    ? `/trainers/${training.trainerId}/reviews`
    : `/trainings/${training.id}/feedbacks`;
  const [page, setPage] = useState(0);
  const [version, refresh] = useState(0);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [message, setMessage] = useState('');
  useEffect(() => {
    let active = true;
    setData(null);
    setError(null);
    Promise.all([
      owner ? null : api(`${endpoint}?page=${page}&size=${pageSize}`),
      trainer ? api(`/trainers/${training.trainerId}/rating`) : null,
      editable ? api(`${endpoint}/my`).catch(noReview) : null,
    ])
      .then(([list, rating, mine]) => {
        if (!active) return;
        if (list && page > 0 && !list.items.length && page * pageSize >= list.total) {
          setPage(Math.max(0, Math.ceil(list.total / pageSize) - 1));
          return;
        }
        setData({ list, rating, mine });
      })
      .catch((failure) => {
        if (active) setError(failure);
      });
    return () => {
      active = false;
    };
  }, [endpoint, page, version, trainer, owner, editable, training.trainerId]);

  async function mutate(method, body) {
    setBusy(true);
    setError(null);
    setMessage('');
    try {
      await api(method === 'POST' ? endpoint : `${endpoint}/my`, method, body);
      setConfirm(false);
      onChanged?.();
      setMessage(method === 'DELETE' ? 'Запись удалена.' : 'Изменения сохранены.');
      setPage(0);
      refresh((value) => value + 1);
    } catch (failure) {
      setError(failure);
    } finally {
      setBusy(false);
    }
  }
  function submit(event) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    if (trainer && !values.text.trim()) return setError({ message: 'Введите текст отзыва.' });
    const body = trainer
      ? { rating: Number(values.rating), text: values.text.trim() }
      : {
          rating: Number(values.rating),
          positiveText: values.positiveText.trim() || null,
          improvementText: values.improvementText.trim() || null,
        };
    mutate(data.mine ? 'PATCH' : 'POST', body);
  }
  return (
    <>
      <p className="muted">{trainer ? `Тренер №${training.trainerId}` : training.title}</p>
      {message && (
        <p className="feature-success" role="status">
          {message}
        </p>
      )}
      <Errors error={error} />
      {!data &&
        (error ? (
          <button className="button light" onClick={() => refresh((value) => value + 1)}>
            Повторить загрузку
          </button>
        ) : (
          <p role="status">Загрузка…</p>
        ))}
      {data?.rating && (
        <div className="rating-summary">
          <div className="rating-emblem">
            <Star size={25} aria-hidden="true" />
          </div>
          <div className="rating-copy">
            <span>Рейтинг тренера</span>
            <strong>
              {data.rating.averageRating == null
                ? 'Нет оценок'
                : Number(data.rating.averageRating).toLocaleString('ru-RU', {
                    maximumFractionDigits: 2,
                  })}
            </strong>
            {data.rating.averageRating != null && <span> из 5</span>}
          </div>
          <span className="rating-count">Отзывов: {data.rating.reviewCount}</span>
        </div>
      )}
      {data?.list && (
        <div className="review-list">
          {data.list.items.length === 0 && (
            <p className="muted">{trainer ? 'Отзывов пока нет.' : 'Фидбеков пока нет.'}</p>
          )}
          {data.list.items.map((item) => (
            <article key={item.id} className="review-entry">
              <div>
                <strong>
                  {item.author.firstName} {item.author.lastName}
                </strong>
                <span aria-label={`Оценка ${item.rating} из 5`}>★ {item.rating}/5</span>
              </div>
              {trainer ? (
                <p>{item.text}</p>
              ) : (
                <>
                  {item.positiveText && (
                    <p>
                      <b>Понравилось</b> {item.positiveText}
                    </p>
                  )}
                  {item.improvementText && (
                    <p>
                      <b>Можно улучшить</b> {item.improvementText}
                    </p>
                  )}
                </>
              )}
            </article>
          ))}
          {data.list.total > pageSize && (
            <div className="pagination">
              <button
                className="button light"
                disabled={!page || busy}
                onClick={() => setPage(page - 1)}
              >
                Назад
              </button>
              <span>
                {page + 1} / {Math.ceil(data.list.total / pageSize)}
              </span>
              <button
                className="button light"
                disabled={(page + 1) * pageSize >= data.list.total || busy}
                onClick={() => setPage(page + 1)}
              >
                Далее
              </button>
            </div>
          )}
        </div>
      )}
      {data && editable && (
        <section className="review-editor">
          <h3 className="review-form-title">
            {data.mine ? 'Редактировать оценку' : trainer ? 'Оставить отзыв' : 'Оценить тренировку'}
          </h3>
          {owner && (
            <p className="feedback-privacy">
              Фидбек увидят тренер этой тренировки и администратор.
            </p>
          )}
          <form onSubmit={submit}>
            <RatingPicker initialRating={data.mine?.rating ?? 5} disabled={busy || confirm} />
            {trainer ? (
              <label>
                Отзыв
                <textarea
                  name="text"
                  required
                  rows={3}
                  maxLength={2000}
                  defaultValue={data.mine?.text || ''}
                />
              </label>
            ) : (
              <>
                <label>
                  Что понравилось
                  <textarea
                    name="positiveText"
                    rows={2}
                    maxLength={2000}
                    defaultValue={data.mine?.positiveText || ''}
                  />
                </label>
                <label>
                  Что можно улучшить
                  <textarea
                    name="improvementText"
                    rows={2}
                    maxLength={2000}
                    defaultValue={data.mine?.improvementText || ''}
                  />
                </label>
              </>
            )}
            <button className="button dark" disabled={busy || confirm}>
              {busy ? 'Сохраняем…' : 'Сохранить'}
            </button>
          </form>
          {data.mine &&
            (confirm ? (
              <div className="welcome-actions">
                <button className="button light" disabled={busy} onClick={() => setConfirm(false)}>
                  Назад
                </button>
                <button className="button danger" disabled={busy} onClick={() => mutate('DELETE')}>
                  Подтвердить удаление
                </button>
              </div>
            ) : (
              <button
                className="button light review-delete"
                disabled={busy}
                onClick={() => setConfirm(true)}
              >
                Удалить свою запись
              </button>
            ))}
        </section>
      )}
    </>
  );
}

export const ProfileForm = withLanguage(ProfileFormContent);
export const ReviewPanel = withLanguage(ReviewPanelContent);

const RatingPicker = withLanguage(RatingPickerContent);
