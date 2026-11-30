const errors = {
  INSUFFICIENT_FUNDS: [
    'Недостаточно средств. Пополните учебный кошелёк.',
    'Қаражат жеткіліксіз. Оқу әмиянын толтырыңыз.',
    'Insufficient funds. Top up your practice wallet.',
  ],
  INSUFFICIENT_STARS: [
    'Недостаточно звёзд этого тренера.',
    'Осы жаттықтырушының жұлдыздары жеткіліксіз.',
    'Not enough stars for this trainer.',
  ],
  DISCOUNT_UNAVAILABLE: [
    'Скидка уже использована или не подходит этому тренеру. Обновите способы оплаты.',
    'Жеңілдік пайдаланылған немесе бұл жаттықтырушыға сәйкес емес. Төлем тәсілдерін жаңартыңыз.',
    'This discount is used or belongs to another trainer. Refresh payment options.',
  ],
  REWARDS_DISABLED: [
    'Это занятие не принимает скидки. Выберите другой способ оплаты.',
    'Бұл сабаққа жеңілдік қолданылмайды. Басқа төлем тәсілін таңдаңыз.',
    'This class does not accept discounts. Choose another payment method.',
  ],
  SUBSCRIPTION_EXPIRED: [
    'Срок абонемента закончился. Выберите другой способ оплаты.',
    'Абонемент мерзімі аяқталды. Басқа төлем тәсілін таңдаңыз.',
    'This membership has expired. Choose another payment method.',
  ],
  SUBSCRIPTION_EXHAUSTED: [
    'Занятия в абонементе закончились.',
    'Абонементтегі сабақтар таусылды.',
    'No sessions remain on this membership.',
  ],
  SUBSCRIPTION_TRAINER_MISMATCH: [
    'Абонемент относится к другому тренеру.',
    'Абонемент басқа жаттықтырушыға тиесілі.',
    'This membership belongs to another trainer.',
  ],
  SUBSCRIPTION_NOT_ELIGIBLE: [
    'Абонемент не подходит для этой даты занятия.',
    'Абонемент осы сабақ күніне сәйкес емес.',
    'This membership is not valid for this class date.',
  ],
  SUBSCRIPTION_PLAN_NOT_ACTIVE: [
    'Тариф больше недоступен для покупки. Обновите каталог.',
    'Тариф енді сатылмайды. Каталогты жаңартыңыз.',
    'This plan is no longer available. Refresh the catalog.',
  ],
  ALREADY_BOOKED: [
    'Вы уже записаны на это занятие. Обновите «Мои записи».',
    'Сіз бұл сабаққа жазылғансыз. Жазбаларыңызды жаңартыңыз.',
    'You already booked this class. Refresh My bookings.',
  ],
  TRAINING_FULL: [
    'Свободные места закончились. Выберите другое занятие.',
    'Бос орын қалмады. Басқа сабақты таңдаңыз.',
    'This class is full. Choose another class.',
  ],
  TRAINING_NOT_BOOKABLE: [
    'Запись на занятие закрыта.',
    'Бұл сабаққа жазылу жабық.',
    'This class is no longer available for booking.',
  ],
  IDEMPOTENCY_CONFLICT: [
    'Сохранённая операция отличается от новой. Обновите данные перед повтором.',
    'Сақталған операция жаңа сұраудан өзгеше. Қайта жібермес бұрын деректерді жаңартыңыз.',
    'The saved operation differs from this request. Refresh the data before retrying.',
  ],
};
export function errorMessage(code, language = 'ru') {
  const index = { ru: 0, kk: 1, en: 2 }[language] ?? 0;
  return errors[code]?.[index];
}
export function connectionMessage(kind, language = 'ru') {
  const rows = {
    timeout: [
      'Сервер не ответил вовремя. Обновите данные перед повтором.',
      'Сервер уақытында жауап бермеді. Қайталау алдында деректерді жаңартыңыз.',
      'The server did not respond in time. Refresh the data before retrying.',
    ],
    network: [
      'Не удалось связаться с сервером. Проверьте подключение.',
      'Сервермен байланыс орнатылмады. Қосылымды тексеріңіз.',
      'Could not reach the server. Check your connection.',
    ],
    invalid: [
      'Сервер вернул некорректный ответ. Обновите данные.',
      'Сервер қате жауап берді. Деректерді жаңартыңыз.',
      'The server returned an invalid response. Refresh the data.',
    ],
  };
  return rows[kind][{ ru: 0, kk: 1, en: 2 }[language] ?? 0];
}
