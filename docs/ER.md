# ER диаграмма

Схема отражает PostgreSQL backend команды после миграций V1–V9. Frontend обращается к этой модели через REST API.

```mermaid
erDiagram
    users {
        bigint id PK
        varchar email UK
        varchar nick_name UK
        varchar role
        boolean is_verified
    }
    trainings {
        bigint id PK
        bigint trainer_id FK
        varchar title
        varchar title_kk
        varchar title_en
        timestamptz start_time
        timestamptz end_time
        numeric price
        boolean rewards_enabled
        varchar status
        int max_capacity
        int booked_count
    }
    bookings {
        bigint id PK
        bigint training_id FK
        bigint student_id FK
        bigint subscription_id FK
        bigint discount_purchase_id FK
        varchar attendance
        varchar status
        numeric paid_amount
    }
    wallets {
        bigint user_id PK,FK
        numeric balance
    }
    wallet_operations {
        bigint id PK
        bigint user_id FK
        uuid request_id
        varchar kind
        numeric amount
        numeric balance_after
    }
    trainer_reward_balances {
        bigint id PK
        bigint student_id FK
        bigint trainer_id FK
        bigint stars
    }
    trainer_discounts {
        bigint id PK
        bigint student_id FK
        bigint trainer_id FK
        uuid request_id
        int percent
        boolean consumed
    }
    subscription_plans {
        bigint id PK
        bigint trainer_id FK
        varchar name
        numeric price
        int session_count
        int validity_days
        boolean active
    }
    student_subscriptions {
        bigint id PK
        bigint plan_id
        bigint student_id FK
        bigint trainer_id FK
        varchar plan_name
        numeric purchased_price
        int total_sessions
        int remaining_sessions
        uuid request_id
        timestamptz expires_at
    }
    subscription_usages {
        bigint id PK
        bigint subscription_id FK
        bigint booking_id FK
        bigint booking_id_snapshot
        int allocation_slot
        varchar status
    }
    subscription_payments {
        bigint id PK
        bigint subscription_id FK
        bigint usage_id FK
        bigint student_id FK
        bigint trainer_id FK
        numeric amount
        varchar payment_type
        varchar status
    }
    booking_payments {
        bigint id PK
        bigint booking_id FK
        bigint training_id
        bigint trainer_id FK
        bigint student_id FK
        numeric paid_amount
        varchar status
    }
    trainer_reviews {
        bigint id PK
        bigint trainer_id FK
        bigint student_id FK
        smallint rating
        text text
    }
    training_feedbacks {
        bigint id PK
        bigint training_id FK
        bigint student_id FK
        smallint rating
        text positive_text
        text improvement_text
    }
    email_verifications {
        bigint id PK
        bigint user_id FK
        timestamptz expires_at
    }
    users ||--o{ trainings : publishes
    users ||--o{ bookings : books
    trainings ||--o{ bookings : contains
    users ||--o| wallets : owns
    users ||--o{ wallet_operations : performs
    users ||--o{ trainer_reward_balances : student
    users ||--o{ trainer_reward_balances : trainer
    users ||--o{ trainer_discounts : student
    users ||--o{ trainer_discounts : trainer
    trainer_discounts o|--o{ bookings : discount
    users ||--o{ subscription_plans : offers
    users ||--o{ student_subscriptions : student
    users ||--o{ student_subscriptions : trainer
    student_subscriptions o|--o{ bookings : pays
    student_subscriptions ||--o{ subscription_usages : tracks
    bookings o|--o| subscription_usages : reserves
    student_subscriptions ||--o{ subscription_payments : records
    subscription_usages o|--o| subscription_payments : session
    bookings o|--o| booking_payments : payment
    users ||--o{ trainer_reviews : author
    users ||--o{ trainer_reviews : trainer
    users ||--o{ training_feedbacks : author
    trainings ||--o{ training_feedbacks : receives
    users ||--o| email_verifications : verifies
```

## Существенные ограничения

- В users одна роль на аккаунт. trainer_id и student_id указывают на users; роль проверяется приложением.
- Для пары ученик–тренировка допустима одна активная подтверждённая бронь.
- Для пары ученик–тренер одна запись баланса наград и один публичный отзыв.
- request_id уникален в пределах пользователя для соответствующего вида операций.
- student_subscriptions хранит снимок тарифа. plan_id в V8 не является внешним ключом; деактивация тарифа не удаляет покупку.
- booking_payments.training_id и subscription_usages.booking_id_snapshot являются историческими значениями. Их наличие не означает FK на удаляемую запись.
- Связь оплаты с бронью и связь использования абонемента с бронью допускают NULL после удаления брони. История расчётов сохраняется.
- V9 сохраняет слоты распределения стоимости абонемента и разделяет записи PURCHASE и SESSION.
- Здесь не показаны служебная таблица Flyway, поля хеширования паролей, одноразовые токены и прежние таблицы общих наград. Полная схема определяется миграциями backend.
