import React, { useContext, useRef, useState } from 'react';
import { api } from './api';
import { passwordIssue } from './password-policy';
import { LanguageContext } from './i18n';

const copy = {
  ru: {
    change: 'Сменить пароль',
    newPassword: 'Новый пароль',
    repeat: 'Повторите новый пароль',
    save: 'Сохранить пароль',
    saved: 'Пароль изменён. Используйте его при следующем входе.',
    forgot: 'Забыли пароль?',
    email: 'Электронная почта',
    send: 'Получить новый пароль',
    sent: 'Если восстановление доступно, новый пароль отправлен на указанный email. Для входа используйте последнее полученное письмо.',
    warning:
      'Для подтверждённых учеников и тренеров запрос сразу заменяет пароль и отправляет новый письмом. Для администратора восстановление по email недоступно.',
    rules:
      '9–72 символа: заглавная и строчная латинские буквы, цифра и спецсимвол. Без слабых слов, повторов и последовательностей.',
    mismatch: 'Пароли не совпадают.',
    invalid: 'Пароль не соответствует правилам.',
    pending: 'Подождите…',
  },
  kk: {
    change: 'Құпиясөзді өзгерту',
    newPassword: 'Жаңа құпиясөз',
    repeat: 'Жаңа құпиясөзді қайталаңыз',
    save: 'Құпиясөзді сақтау',
    saved: 'Құпиясөз өзгертілді. Келесі кіруде оны пайдаланыңыз.',
    forgot: 'Құпиясөзді ұмыттыңыз ба?',
    email: 'Электрондық пошта',
    send: 'Жаңа құпиясөз алу',
    sent: 'Қалпына келтіру қолжетімді болса, жаңа құпиясөз поштаңызға жіберілді. Соңғы хаттағы құпиясөзді пайдаланыңыз.',
    warning:
      'Расталған оқушы мен жаттықтырушы үшін сұрау құпиясөзді бірден ауыстырып, жаңасын поштаға жібереді. Әкімшіге пошта арқылы қалпына келтіру қолжетімсіз.',
    rules:
      '9–72 таңба: бас және кіші латын әріптері, сан және арнайы таңба. Әлсіз сөздер, қайталаулар және тізбектер болмауы керек.',
    mismatch: 'Құпиясөздер сәйкес келмейді.',
    invalid: 'Құпиясөз ережелерге сәйкес келмейді.',
    pending: 'Күтіңіз…',
  },
  en: {
    change: 'Change password',
    newPassword: 'New password',
    repeat: 'Repeat new password',
    save: 'Save password',
    saved: 'Password changed. Use it the next time you sign in.',
    forgot: 'Forgot password?',
    email: 'Email',
    send: 'Get a new password',
    sent: 'If recovery is available, a new password has been sent to this email. Use the most recent email to sign in.',
    warning:
      'For verified students and trainers, this request immediately replaces the password and emails a new one. Email recovery is unavailable for administrators.',
    rules:
      '9–72 characters with uppercase and lowercase Latin letters, a digit and a special character. Avoid weak words, repetition and sequences.',
    mismatch: 'Passwords do not match.',
    invalid: 'The password does not meet the requirements.',
    pending: 'Please wait…',
  },
};
export function PasswordTools({ recovery = false, onPendingChange, disabled = false }) {
  const lang = useContext(LanguageContext);
  const t = copy[lang];
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState(null);
  const lock = useRef(false);
  async function submit(event) {
    event.preventDefault();
    if (lock.current || disabled) return;
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    setMessage('');
    setError(null);
    if (!recovery) {
      if (passwordIssue(values.newPassword)) {
        setError({ message: t.invalid });
        return;
      }
      if (values.newPassword !== values.repeatPassword) {
        setError({ message: t.mismatch });
        return;
      }
    }
    lock.current = true;
    setPending(true);
    onPendingChange?.(true);
    try {
      if (recovery) await requestPasswordRecovery(values.email);
      else await changePassword(values.newPassword);
      form.reset();
      setMessage(recovery ? t.sent : t.saved);
    } catch (failure) {
      setError(failure);
    } finally {
      lock.current = false;
      setPending(false);
      onPendingChange?.(false);
    }
  }
  return (
    <details className="password-tools">
      <summary>{recovery ? t.forgot : t.change}</summary>
      <p className="muted">{recovery ? t.warning : t.rules}</p>
      {message && (
        <p className="feature-success" role="status">
          {message}
        </p>
      )}
      {error && (
        <div className="error" role="alert">
          {error.message}
          {Object.values(error.fields || {}).map((value, index) => (
            <small key={index}>{value}</small>
          ))}
        </div>
      )}
      <form onSubmit={submit}>
        {recovery ? (
          <label>
            {t.email}
            <input
              name="email"
              type="email"
              autoComplete="email"
              maxLength={255}
              required
              disabled={pending || disabled}
            />
          </label>
        ) : (
          <>
            <label>
              {t.newPassword}
              <input
                name="newPassword"
                type="password"
                autoComplete="new-password"
                minLength={9}
                maxLength={72}
                required
                disabled={pending || disabled}
              />
            </label>
            <label>
              {t.repeat}
              <input
                name="repeatPassword"
                type="password"
                autoComplete="new-password"
                minLength={9}
                maxLength={72}
                required
                disabled={pending || disabled}
              />
            </label>
          </>
        )}
        <button className="button dark full" disabled={pending || disabled}>
          {pending ? t.pending : recovery ? t.send : t.save}
        </button>
      </form>
    </details>
  );
}

export const requestPasswordRecovery = (email) =>
  api('/auth/forgot-password', 'POST', { email: email.trim() });
export const changePassword = (newPassword) => api('/auth/me/password', 'PATCH', { newPassword });
