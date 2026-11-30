# API интеграции

База запросов по умолчанию /api/v1. В разработке Vite проксирует /api на backend. Запросы используют credentials include; backend устанавливает HttpOnly-cookie. Значение JWT frontend не читает и не сохраняет в localStorage.

| Возможность               | Метод и путь                                                                                                                    | Роль                                                                        |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Регистрация и вход        | POST /auth/register, POST /auth/login                                                                                           | Публично                                                                    |
| Подтверждение email       | GET /auth/verify-email                                                                                                          | Ссылка backend из письма                                                    |
| Повторное письмо          | POST /auth/resend-verification                                                                                                  | Публично                                                                    |
| Восстановление пароля     | POST /auth/forgot-password                                                                                                      | Публично; письмо для подтверждённых ученика и тренера                       |
| Профиль                   | GET /auth/me, PATCH /auth/me                                                                                                    | Текущий пользователь                                                        |
| Смена пароля              | PATCH /auth/me/password                                                                                                         | Подтверждённый пользователь                                                 |
| Выход                     | POST /auth/logout                                                                                                               | Текущий пользователь                                                        |
| Каталог занятий           | GET /trainings, GET /trainings/{id}                                                                                             | Подтверждённые роли                                                         |
| Публикация и свои занятия | POST /trainings, GET /trainings/my-published                                                                                    | Тренер                                                                      |
| Участники                 | GET /trainings/{id}/attendees                                                                                                   | Владелец-тренер или администратор                                           |
| Посещаемость              | PATCH /trainings/{id}/attendees/{bookingId}/attendance                                                                          | Владелец-тренер                                                             |
| Отмена и завершение       | PATCH /trainings/{id}/cancel, PATCH /trainings/{id}/complete                                                                    | Владелец-тренер или администратор                                           |
| Quote и запись            | POST /trainings/{id}/bookings/quote, POST /trainings/{id}/bookings                                                              | Ученик                                                                      |
| История и отмена брони    | GET /bookings/my, DELETE /bookings/{id}                                                                                         | Ученик-владелец                                                             |
| Тренеры                   | GET /trainers, GET /trainers/{id}                                                                                               | Подтверждённые роли                                                         |
| Отзывы и рейтинг          | /trainers/{id}/reviews, /reviews/my, /rating                                                                                    | Чтение ролями, создание и изменение своего отзыва учеником                  |
| Фидбек                    | /trainings/{id}/feedbacks, /feedbacks/my                                                                                        | Ученик управляет своим; общий список для владельца-тренера и администратора |
| Кошелёк                   | GET /wallet/my                                                                                                                  | Ученик или тренер                                                           |
| Пополнение                | POST /wallet/my/top-ups                                                                                                         | Ученик                                                                      |
| Вывод                     | POST /wallet/my/withdrawals                                                                                                     | Тренер                                                                      |
| Каталог тарифов           | GET /subscription-plans, GET /subscription-plans/{id}                                                                           | Подтверждённые роли                                                         |
| Тарифы владельца          | GET /subscription-plans/my, POST /subscription-plans, PATCH /subscription-plans/{id}, PATCH /subscription-plans/{id}/deactivate | Тренер                                                                      |
| Покупки абонементов       | POST /subscriptions/purchase, GET /subscriptions/my, GET /subscriptions/{id}                                                    | Ученик-владелец                                                             |
| Награды тренера           | GET /rewards/my/trainers/{id}, POST /rewards/my/trainers/{id}/purchases                                                         | Ученик                                                                      |
| Прежние общие награды     | GET /rewards/my, POST /rewards/my/purchases                                                                                     | Ученик                                                                      |
| Пользователи              | GET /admin/users                                                                                                                | Администратор                                                               |
| Удаление занятия          | DELETE /admin/trainings/{id}                                                                                                    | Администратор                                                               |

## Существенные правила frontend

- Для занятий выбирается lang ru, kk или en.
- Публикация содержит переводы title, description и location, даты с offset, вместимость, price и rewardsEnabled.
- При оплате передаётся один subscriptionId либо один discountPurchaseId. Итог вычисляет сервер.
- Quote ничего не списывает и не резервирует место.
- Пополнение, вывод, покупка скидки и абонемента используют UUID requestId. При неопределённом сетевом результате сохраняется прежний ключ.
- Для абонемента проверяются тренер, статус, остаток и начало занятия до истечения.
- При восстановлении пароля backend сразу заменяет пароль и отправляет новый письмом. Интерфейс предупреждает об этом. Ответ не раскрывает существование аккаунта.
- Финансовые суммы передаются с сохранением десятичной точности. Проверки допустимости и атомарность остаются на backend.
- У администратора нет неявного наследования прав ученика или тренера.

Требуется совместимая версия backend с V7–V9. Старый сервер с одними V1–V6 не предоставляет оплату и абонементы.
