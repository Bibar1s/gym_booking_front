import React, { useContext } from 'react';
import { CircleHelp } from 'lucide-react';
import { LanguageContext } from './i18n';
import './help-center.css';

const content = {
  ru: {
    title: 'Нужна помощь?',
    description: 'Коротко о главных возможностях клуба.',
    questions: [
      [
        'Как записаться на тренировку?',
        'Войдите в подтверждённый аккаунт ученика. В расписании выберите занятие со свободными местами и нажмите «Записаться». Проверьте расчёт перед подтверждением.',
      ],
      [
        'Как использовать абонемент?',
        'Откройте «Абонементы», выберите тренера и подходящий тариф. Купленные абонементы отображаются в «Мои абонементы». При записи выберите доступный абонемент и проверьте расчёт.',
      ],
      [
        'Что делать, если при оплате пропал интернет?',
        'После восстановления связи проверьте баланс, историю операций и «Мои записи». Если результат неясен, обратитесь к администратору перед новой оплатой. В учебном проекте используется виртуальный баланс в тенге.',
      ],
      [
        'Где найти информацию о тренере?',
        'После подтверждения аккаунта откройте раздел «Тренеры». Выберите тренера, чтобы посмотреть его профиль и доступную информацию.',
      ],
    ],
  },
  kk: {
    title: 'Көмек керек пе?',
    description: 'Клубтың негізгі мүмкіндіктері туралы қысқаша.',
    questions: [
      [
        'Жаттығуға қалай жазыламын?',
        'Расталған оқушы аккаунтына кіріңіз. Кестеден бос орны бар сабақты таңдап, «Жазылу» батырмасын басыңыз. Растаудан бұрын есепті тексеріңіз.',
      ],
      [
        'Абонементті қалай қолданамын?',
        '«Абонементтер» бөлімінен жаттықтырушы мен тарифті таңдаңыз. Сатып алынған абонементтер «Менің абонементтерім» бөлімінде көрсетіледі. Жазылу кезінде қолжетімді абонементті таңдап, есепті тексеріңіз.',
      ],
      [
        'Төлем кезінде интернет үзілсе не істеймін?',
        'Байланыс қалпына келгенде балансты, операциялар тарихын және жазбаларыңызды тексеріңіз. Нәтиже түсініксіз болса, қайта төлем жасамас бұрын әкімшіге хабарласыңыз. Оқу жобасында теңгедегі виртуалды баланс қолданылады.',
      ],
      [
        'Жаттықтырушы туралы ақпаратты қайдан табамын?',
        'Аккаунт расталғаннан кейін «Жаттықтырушылар» бөлімін ашыңыз. Профилі мен қолжетімді ақпаратты көру үшін жаттықтырушыны таңдаңыз.',
      ],
    ],
  },
  en: {
    title: 'Need a hand?',
    description: 'Quick answers about your club.',
    questions: [
      [
        'How do I book a class?',
        'Sign in with a verified student account. Choose a class with available places in the schedule and select Book class. Review the quote before confirming.',
      ],
      [
        'How do I use a membership?',
        'Open Memberships and choose a trainer and plan. Purchased memberships appear in My memberships. When booking, select an eligible membership and review the quote.',
      ],
      [
        'What if my connection drops during payment?',
        'When you reconnect, check your balance, transaction history and My bookings. If the outcome is unclear, contact an administrator before making a new payment. This educational project uses a virtual balance in KZT.',
      ],
      [
        'Where can I learn about a trainer?',
        'After verifying your account, open Trainers. Select a trainer to view their profile and available information.',
      ],
    ],
  },
};

export function HelpCenter() {
  const lang = useContext(LanguageContext);
  const text = content[lang] || content.ru;
  return (
    <section className="help-center" aria-labelledby="help-center-title">
      <div className="help-center-heading">
        <CircleHelp size={24} aria-hidden="true" />
        <div>
          <h2 id="help-center-title">{text.title}</h2>
          <p>{text.description}</p>
        </div>
      </div>
      <div className="help-center-list">
        {text.questions.map(([question, answer]) => (
          <details key={question}>
            <summary>{question}</summary>
            <p>{answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
