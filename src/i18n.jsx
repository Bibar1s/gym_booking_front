import React, { createContext, useContext, useState, useEffect } from 'react';
export const LanguageContext = createContext('ru');
const entries = [
  ['Расписание', 'Кесте', 'Schedule'],
  ['Мои записи', 'Менің жазбаларым', 'My bookings'],
  ['Мои тренировки', 'Менің жаттығуларым', 'My sessions'],
  ['Пользователи', 'Пайдаланушылар', 'Users'],
  ['Войти в аккаунт', 'Аккаунтқа кіру', 'Sign in'],
  ['Выйти', 'Шығу', 'Sign out'],
  ['Твоё место силы', 'Сенің күш мекенің', 'Your place to grow'],
  ['ТВОЙ КЛУБ', 'СЕНІҢ КЛУБЫҢ', 'YOUR CLUB'],
  ['Найди свой ритм.', 'Өз ырғағыңды тап.', 'Find your rhythm.'],
  [
    'Выбирай тренировку. Бронируй место. Становись сильнее.',
    'Жаттығуды таңда. Орынға жазыл. Күшті бол.',
    'Choose a class. Book your place. Grow stronger.',
  ],
  ['Присоединиться', 'Қосылу', 'Join us'],
  ['Посмотреть демо', 'Демоны көру', 'Try demo'],
  ['Расписание тренировок', 'Жаттығулар кестесі', 'Class schedule'],
  ['Обновить', 'Жаңарту', 'Refresh'],
  ['Поиск по загруженной странице', 'Жүктелген беттен іздеу', 'Search this page'],
  ['Найти на этой странице', 'Осы беттен іздеу', 'Search this page'],
  ['Все дни', 'Барлық күндер', 'All days'],
  ['Все', 'Барлығы', 'All'],
  ['дни', 'күндер', 'days'],
  ['С даты', 'Бастап', 'From date'],
  ['Открыта запись', 'Жазылу ашық', 'Open'],
  ['Завершено', 'Аяқталды', 'Completed'],
  ['Отменено', 'Бас тартылды', 'Cancelled'],
  ['Пока здесь свободно', 'Әзірге бос', 'No classes yet'],
  [
    'Занятия появятся здесь после публикации. Твои новые цели ещё впереди.',
    'Жарияланған сабақтар осы жерде көрсетіледі.',
    'Published classes will appear here.',
  ],
  ['Записаться', 'Жазылу', 'Book class'],
  ['Вы записаны', 'Сіз жазылдыңыз', 'Booked'],
  ['Группа заполнена', 'Топ толы', 'Class full'],
  ['Запись закрыта', 'Жазылу жабық', 'Booking closed'],
  ['Участники', 'Қатысушылар', 'Attendees'],
  ['Отменить', 'Бас тарту', 'Cancel'],
  ['Удалить', 'Жою', 'Delete'],
  ['Завершить', 'Аяқтау', 'Complete'],
  ['Подробнее', 'Толығырақ', 'View details'],
  ['Назад', 'Артқа', 'Back'],
  ['Далее', 'Келесі', 'Next'],
  ['Закрыть', 'Жабу', 'Close'],
  ['Имя', 'Аты', 'First name'],
  ['Фамилия', 'Тегі', 'Last name'],
  ['Никнейм', 'Лақап аты', 'Nickname'],
  ['Пароль', 'Құпиясөз', 'Password'],
  ['Электронная почта', 'Электрондық пошта', 'Email'],
  ['С возвращением.', 'Қайта келдіңіз.', 'Welcome back.'],
  ['Войди, чтобы продолжить свой прогресс.', 'Жалғастыру үшін кіріңіз.', 'Sign in to continue.'],
  ['Войти', 'Кіру', 'Sign in'],
  ['Регистрация', 'Тіркелу', 'Register'],
  ['Создать аккаунт', 'Аккаунт ашу', 'Create account'],
  ['Начни свой путь.', 'Өз жолыңды баста.', 'Start your journey.'],
  ['Ещё нет аккаунта?', 'Аккаунтыңыз жоқ па?', 'New here?'],
  ['Уже есть аккаунт?', 'Аккаунтыңыз бар ма?', 'Already registered?'],
  ['Забыли пароль?', 'Құпиясөзді ұмыттыңыз ба?', 'Forgot password?'],
  [
    'Для восстановления доступа обратитесь к администратору клуба. Восстановление через письмо пока недоступно.',
    'Кіруді қалпына келтіру үшін клуб әкімшісіне хабарласыңыз. Электрондық пошта арқылы қалпына келтіру әзірге қолжетімсіз.',
    'Contact the club administrator to recover access. Email password recovery is not available yet.',
  ],
  ['Я хочу', 'Мен қалаймын', 'I want to'],
  ['Тренироваться', 'Жаттығу', 'Attend classes'],
  ['Проводить тренировки', 'Жаттығу өткізу', 'Teach classes'],
  ['Мой профиль', 'Менің профилім', 'My profile'],
  ['Сохранить профиль', 'Профильді сақтау', 'Save profile'],
  ['Оценка', 'Баға', 'Rating'],
  ['Отзыв', 'Пікір', 'Review'],
  ['Отзывы о тренере', 'Жаттықтырушы туралы пікірлер', 'Trainer reviews'],
  ['Мой фидбек', 'Менің пікірім', 'My feedback'],
  ['Фидбеки', 'Кері байланыс', 'Feedback'],
  ['Фидбеки о тренировке', 'Жаттығу туралы пікірлер', 'Class feedback'],
  ['Что понравилось', 'Не ұнады', 'What went well'],
  ['Что можно улучшить', 'Нені жақсартуға болады', 'What could improve'],
  ['Сохранить', 'Сақтау', 'Save'],
  ['Редактировать оценку', 'Бағаны өзгерту', 'Edit rating'],
  ['Оставить отзыв', 'Пікір қалдыру', 'Write review'],
  ['Оценить тренировку', 'Жаттығуды бағалау', 'Rate class'],
  ['Удалить свою запись', 'Өз пікірімді жою', 'Delete my review'],
  ['Подтвердить удаление', 'Жоюды растау', 'Confirm deletion'],
  ['Отзывов пока нет.', 'Әзірге пікір жоқ.', 'No reviews yet.'],
  ['Фидбеков пока нет.', 'Әзірге пікір жоқ.', 'No feedback yet.'],
  ['Рейтинг тренера', 'Жаттықтырушы рейтингі', 'Trainer rating'],
  ['Нет оценок', 'Баға жоқ', 'No ratings'],
  [
    'Фидбек увидят тренер этой тренировки и администратор.',
    'Пікірді осы жаттығудың жаттықтырушысы мен әкімші көреді.',
    'The class trainer and administrator can read this feedback.',
  ],
  ['Загрузка…', 'Жүктелуде…', 'Loading…'],
  ['Сохраняем…', 'Сақталуда…', 'Saving…'],
  ['Подождите…', 'Күтіңіз…', 'Please wait…'],
  ['Повторить загрузку', 'Қайта жүктеу', 'Retry'],
  ['Новое движение.', 'Жаңа жаттығу.', 'New class.'],
  ['Название', 'Атауы', 'Title'],
  ['Описание', 'Сипаттама', 'Description'],
  ['Зал / адрес', 'Зал / мекенжай', 'Room / address'],
  ['Начало (местное время)', 'Басталуы (жергілікті уақыт)', 'Starts (local time)'],
  ['Окончание', 'Аяқталуы', 'Ends'],
  ['Количество мест', 'Орын саны', 'Capacity'],
  ['Опубликовать тренировку', 'Жаттығуды жариялау', 'Publish class'],
  ['Присутствовал', 'Қатысты', 'Present'],
  ['Отсутствовал', 'Қатыспады', 'Absent'],
  ['Снять отметку', 'Белгіні алып тастау', 'Clear attendance'],
  ['Ожидает отметки', 'Белгі күтілуде', 'Not marked'],
  ['Статус на текущей странице', 'Осы беттегі күй', 'Status on this page'],
  ['Все статусы', 'Барлық күйлер', 'All statuses'],
  ['Порядок на текущей странице', 'Осы беттегі рет', 'Order on this page'],
  ['Сначала ближайшие', 'Алдымен жақындары', 'Earliest first'],
  ['Сначала поздние', 'Алдымен кештері', 'Latest first'],
  ['Тренировка по ID', 'ID бойынша жаттығу', 'Find class by ID'],
  ['Открыть', 'Ашу', 'Open'],
  ['Участники тренировки', 'Жаттығу қатысушылары', 'Class attendees'],
  ['Подтвердите действие', 'Әрекетті растаңыз', 'Confirm action'],
  ['Подтвердить', 'Растау', 'Confirm'],
  ['Ученик', 'Оқушы', 'Student'],
  ['Тренер', 'Жаттықтырушы', 'Trainer'],
  ['Администратор', 'Әкімші', 'Administrator'],
  ['Почта подтверждена', 'Пошта расталды', 'Email verified'],
  ['Профиль', 'Профиль', 'Profile'],
  ['Отменить запись', 'Жазылудан бас тарту', 'Cancel booking'],
  ['Отправить письмо подтверждения', 'Растау хатын жіберу', 'Send verification email'],
  ['Сначала посмотреть демоверсию', 'Алдымен демоны көру', 'Try demo first'],
  ['Ближайшие занятия / Upcoming', 'Алдағы жаттығулар', 'Upcoming classes'],
  ['Отзывы / Reviews', 'Пікірлер', 'Reviews'],
  ['Повторить покупку', 'Сатып алуды қайталау', 'Retry purchase'],
  [
    'За подтверждённое посещение завершённого занятия — 1 звезда. Скидки накапливаются в вашем аккаунте. Их применение к оплате появится позже.',
    'Аяқталған жаттығуға қатысқаныңыз үшін 1 жұлдыз беріледі. Жеңілдіктер аккаунтта сақталады. Төлемге қолдану кейін қосылады.',
    'Earn 1 star for confirmed attendance at a completed class. Discounts are saved to your account. Applying them at checkout is coming later.',
  ],
];
entries.push(['Твоя лучшая версия', 'Сенің ең жақсы нұсқаң', 'Your best self']);
entries.push(['начинается с движения.', 'қозғалыстан басталады.', 'starts with movement.']);
entries.push(['ДОБРО ПОЖАЛОВАТЬ В PULSE', 'PULSE КЛУБЫНА ҚОШ КЕЛДІҢІЗ', 'WELCOME TO PULSE']);
entries.push([
  'Записывайся на тренировки и находи время для того, что делает тебя сильнее.',
  'Жаттығуға жазылып, өзіңді дамытуға уақыт бөл.',
  'Book a class and make time to grow stronger.',
]);
entries.push(['Расписание под рукой', 'Кесте әрқашан қолда', 'Your schedule at hand']);
entries.push([
  'Все занятия клуба в одном удобном месте.',
  'Клуб сабақтары бір жерде.',
  'All club classes in one place.',
]);
entries.push(['Твоё место ждёт', 'Сенің орның дайын', 'Your place is waiting']);
entries.push([
  'Записывайся и управляй своими тренировками.',
  'Жазылып, жаттығуларыңды басқар.',
  'Book and manage your classes.',
]);
entries.push(['Движение — привычка', 'Қозғалыс — әдет', 'Make movement a habit']);
entries.push([
  'Найди свой ритм и двигайся к новым целям.',
  'Өз ырғағыңды тауып, жаңа мақсаттарға ұмтыл.',
  'Find your rhythm and reach new goals.',
]);
entries.push([
  'Не останавливайся. Ты уже ближе.',
  'Тоқтама. Мақсатыңа жақындадың.',
  'Keep going. You are getting closer.',
]);
entries.push(['Маленький шаг сегодня.', 'Бүгінгі шағын қадам.', 'A small step today.']);
entries.push(['Большая перемена завтра.', 'Ертеңгі үлкен өзгеріс.', 'A bigger change tomorrow.']);
entries.push([
  'ТВОЙ ПРОГРЕСС НАЧИНАЕТСЯ ЗДЕСЬ',
  'СЕНІҢ ДАМУЫҢ ОСЫНДА БАСТАЛАДЫ',
  'YOUR PROGRESS STARTS HERE',
]);
entries.push(['Сильнее, чем', 'Кешегіден', 'Stronger than']);
entries.push(['вчера', 'күштірек', 'yesterday']);
entries.push([
  'Твой следующий шаг — уже в расписании.',
  'Келесі қадамың кестеде.',
  'Your next step is on the schedule.',
]);
entries.push([
  'Найди занятие, которое заряжает.',
  'Қуат беретін сабақты тап.',
  'Find a class that energizes you.',
]);
entries.push(['Выбрать тренировку', 'Жаттығуды таңдау', 'Find a class']);
entries.push(['ТВОЁ ТЕЛО. ТВОЙ ТЕМП.', 'СЕНІҢ ДЕНЕҢ. СЕНІҢ ЫРҒАҒЫҢ.', 'YOUR BODY. YOUR PACE.']);
entries.push([
  'БОЛЬШЕ ДВИЖЕНИЯ. БОЛЬШЕ ТЕБЯ.',
  'КӨБІРЕК ҚОЗҒАЛЫС. КӨБІРЕК МҮМКІНДІК.',
  'MORE MOVEMENT. MORE YOU.',
]);
entries.push(['Сила в разнообразии', 'Күш — әртүрлілікте', 'Strength in variety']);
entries.push(['Выбирай свой формат движения', 'Өз жаттығуыңды таңда', 'Find your way to move']);
entries.push(['Вместе к результату', 'Нәтижеге бірге', 'Progress together']);
entries.push([
  'Малые группы, больше внимания',
  'Шағын топтар, көбірек көңіл',
  'Small groups, more attention',
]);
entries.push(['В твоём ритме', 'Өз ырғағыңмен', 'At your own pace']);
entries.push(['Находи время для себя', 'Өзіңе уақыт бөл', 'Make time for yourself']);
entries.push(['Здесь твой прогресс.', 'Сенің жетістіктерің осында.', 'Your progress lives here.']);
entries.push(['Команда PULSE.', 'PULSE командасы.', 'The PULSE team.']);
entries.push([
  'Пользователи и роли вашего клуба.',
  'Клуб пайдаланушылары мен рөлдері.',
  'Your club users and roles.',
]);
entries.push(['Примеры слабых паролей', 'Әлсіз құпиясөз мысалдары', 'Weak password examples']);
entries.push(['Пример', 'Мысал', 'Example']);
entries.push(['Причина отказа', 'Қабылдамау себебі', 'Why rejected']);
entries.push(['Слишком короткий', 'Тым қысқа', 'Too short']);
entries.push(['Распространённое слово', 'Кең таралған сөз', 'Common word']);
entries.push(['Последовательность символов', 'Таңбалар тізбегі', 'Character sequence']);
entries.push(['Без заглавной буквы', 'Бас әріп жоқ', 'No uppercase letter']);
entries.push(['Повтор символа', 'Таңба қайталануы', 'Repeated character']);
entries.push(['Приглашение друга', 'Дос шақыру', 'Invite a friend']);
entries.push([
  'Бонус за приглашение друга появится после подключения реферальной программы клуба.',
  'Дос шақыру бонусы клубтың рефералдық бағдарламасы қосылғанда қолжетімді болады.',
  'Friend referral rewards will be available when the club enables its referral program.',
]);
entries.push([
  'Пароль от 9 символов с заглавной и строчной латинскими буквами, цифрой и спецсимволом.',
  'Құпиясөз кемінде 9 таңбадан тұрып, бас және кіші латын әріптерін, сан мен арнайы таңбаны қамтуы керек.',
  'Use at least 9 characters with uppercase and lowercase Latin letters, a number and a special character.',
]);
entries.push(['Кошелёк', 'Әмиян', 'Wallet']);
entries.push(['Абонементы', 'Абонементтер', 'Memberships']);
entries.push(['Мои абонементы', 'Менің абонементтерім', 'My memberships']);
entries.push(['Мои тарифы', 'Менің тарифтерім', 'My plans']);
entries.push([
  'Учебный баланс в KZT. Банковские карты и реальные переводы не используются.',
  'KZT оқу балансы. Банк карталары мен нақты аударымдар қолданылмайды.',
  'Practice balance in KZT. No bank cards or real transfers.',
]);
entries.push(['Доступный баланс', 'Қолжетімді баланс', 'Available balance']);
entries.push(['Пополнить баланс', 'Балансты толтыру', 'Top up balance']);
entries.push([
  'Вывести доступный баланс',
  'Қолжетімді балансты шығару',
  'Withdraw available balance',
]);
entries.push(['Пополнить', 'Толтыру', 'Top up']);
entries.push(['Вывести', 'Шығару', 'Withdraw']);
entries.push(['Повторить операцию', 'Операцияны қайталау', 'Retry operation']);
entries.push(['Создать тариф', 'Тариф құру', 'Create plan']);
entries.push(['Тренер по ID', 'ID бойынша жаттықтырушы', 'Trainer ID']);
entries.push(['Название', 'Атауы', 'Name']);
entries.push(['Цена ₸', 'Бағасы ₸', 'Price ₸']);
entries.push(['Занятий', 'Сабақ саны', 'Sessions']);
entries.push(['Дней действия', 'Жарамдылық күндері', 'Validity days']);
entries.push(['Редактировать', 'Өзгерту', 'Edit']);
entries.push(['Деактивировать', 'Өшіру', 'Deactivate']);
entries.push(['Купить абонемент', 'Абонемент сатып алу', 'Buy membership']);
entries.push(['Подтвердить покупку', 'Сатып алуды растау', 'Confirm purchase']);
entries.push([
  'Стоимость будет списана с учебного кошелька.',
  'Құны оқу әмиянынан алынады.',
  'The cost will be deducted from your practice wallet.',
]);
entries.push(['Абонементов пока нет.', 'Әзірге абонемент жоқ.', 'No plans available yet.']);
entries.push([
  'Купленных абонементов пока нет.',
  'Сатып алынған абонемент жоқ.',
  'No memberships purchased yet.',
]);
entries.push(['Оплата и запись', 'Төлем және жазылу', 'Payment and booking']);
entries.push(['Способ оплаты', 'Төлем тәсілі', 'Payment method']);
entries.push(['Рассчитать стоимость', 'Құнын есептеу', 'Get quote']);
entries.push(['Подтвердить запись', 'Жазылуды растау', 'Confirm booking']);
entries.push([
  'Место и итоговая стоимость подтверждаются сервером при записи.',
  'Орын мен соңғы баға жазылу кезінде серверде расталады.',
  'Your place and final price are confirmed by the server when booking.',
]);
entries.push(['Награды тренера', 'Жаттықтырушы марапаттары', 'Trainer rewards']);
entries.push(['Выберите тренера', 'Жаттықтырушыны таңдаңыз', 'Select a trainer']);
entries.push(['Прежний общий баланс', 'Бұрынғы жалпы баланс', 'Legacy shared rewards']);
entries.push([
  'За посещение участвующего занятия начисляется звезда этого тренера. Полученные скидки выбираются при оплате его занятий. Скидки прежнего общего баланса к оплате не применяются.',
  'Қатысушы сабаққа келгеніңіз үшін осы жаттықтырушының жұлдызы беріледі. Жеңілдіктер оның сабақтарына төлеу кезінде таңдалады. Бұрынғы жалпы жеңілдіктер төлемге қолданылмайды.',
  'Earn a trainer star for attending an eligible class. Select that trainer’s discounts at checkout. Legacy shared discounts cannot be used for payment.',
]);
entries.push([
  'Участвует в программе звёзд и скидок',
  'Жұлдыздар мен жеңілдіктер бағдарламасына қатысады',
  'Participates in stars and discounts',
]);
entries.push(['Все тренеры', 'Барлық жаттықтырушылар', 'All trainers']);
entries.push([
  'Загрузка способов оплаты…',
  'Төлем тәсілдері жүктелуде…',
  'Loading payment options…',
]);
entries.push([
  'Управляйте балансом и абонементами клуба.',
  'Клуб балансы мен абонементтерін басқарыңыз.',
  'Manage your balance and memberships.',
]);
entries.push(['ACTIVE', 'Белсенді', 'Active']);
entries.push(['EXHAUSTED', 'Сабақтар таусылды', 'No sessions remaining']);
entries.push(['EXPIRED', 'Мерзімі аяқталды', 'Expired']);
entries.push(['Активен', 'Белсенді', 'Active']);
entries.push(['Неактивен', 'Белсенді емес', 'Inactive']);
entries.push(['Действует', 'Белсенді', 'Active']);
entries.push(['Занятия закончились', 'Сабақтар таусылды', 'No sessions remaining']);
entries.push(['Истёк', 'Мерзімі аяқталды', 'Expired']);
entries.push(['Остаток занятий', 'Қалған сабақтар', 'Remaining sessions']);
entries.push(['Осталось занятий', 'Қалған сабақтар', 'Remaining sessions']);
entries.push(['Куплен', 'Сатып алынды', 'Purchased']);
entries.push(['Действует до', 'Жарамды мерзімі', 'Valid until']);
entries.push(['К оплате', 'Төлем сомасы', 'Total due']);
entries.push(['Цена', 'Баға', 'Price']);
entries.push(['Скидка', 'Жеңілдік', 'Discount']);
entries.push(['Абонемент', 'Абонемент', 'Membership']);
entries.push(['занятий ·', 'сабақ ·', 'sessions ·']);
entries.push(['дней', 'күн', 'days']);
entries.push([
  'Спишется одно занятие абонемента №',
  'Абонементтен бір сабақ алынады №',
  'One membership session will be used №',
]);
entries.push(['Операция выполнена ·', 'Операция орындалды ·', 'Operation completed ·']);
entries.push(['Найди время для движения.', 'Қозғалысқа уақыт тап.', 'Make time to move.']);
entries.push([
  'Выбери занятие по своему расписанию и уровню подготовки.',
  'Кестеңізге және дайындық деңгейіңізге сай сабақты таңдаңыз.',
  'Choose a class that fits your schedule and experience.',
]);
entries.push(['К расписанию', 'Кестеге өту', 'View schedule']);
entries.push(['К содержимому', 'Мазмұнға өту', 'Skip to content']);
export const translations = Object.fromEntries(entries.map(([ru, kk, en]) => [ru, { ru, kk, en }]));
export function translate(value, lang) {
  if (typeof value !== 'string' || lang === 'ru') return value;
  const match = value.trim();
  return translations[match] ? value.replace(match, translations[match][lang]) : value;
}
export function localizeTree(node, lang) {
  if (Array.isArray(node))
    return node.map((child, index) => {
      const translated = localizeTree(child, lang);
      return React.isValidElement(translated) && translated.key == null
        ? React.cloneElement(translated, { key: index })
        : translated;
    });
  if (typeof node === 'string') return translate(node, lang);
  if (!React.isValidElement(node)) return node;
  // User content and API messages retain their original text.
  if (node.props['data-original']) return node;
  const props = {};
  for (const key of ['title', 'placeholder', 'aria-label', 'label'])
    if (typeof node.props[key] === 'string') props[key] = translate(node.props[key], lang);
  if (node.props.children !== undefined) props.children = localizeTree(node.props.children, lang);
  return React.cloneElement(node, props);
}
export function withLanguage(Component) {
  return function LanguageAware(props) {
    const lang = useContext(LanguageContext);
    return localizeTree(Component(props), lang);
  };
}
export function LanguageRoot({ children }) {
  const [lang, setLang] = useState(() => {
    try {
      const saved = localStorage.getItem('pulse-language');
      return ['ru', 'kk', 'en'].includes(saved) ? saved : 'ru';
    } catch {
      return 'ru';
    }
  });
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  function change(value) {
    setLang(value);
    try {
      localStorage.setItem('pulse-language', value);
    } catch {
      /* Keep the selected language in memory. */
    }
    document.documentElement.lang = value;
  }
  return <LanguageContext.Provider value={lang}>{children(lang, change)}</LanguageContext.Provider>;
}
