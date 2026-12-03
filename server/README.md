# SmartPlate API — Backend

API-сервер для платформы «Умная тарелка» (plate.voronova.online; app.voronova.online перенаправляет на него).

## Стек

- **Runtime:** Node.js (v18+)
- **Framework:** Fastify 5
- **БД:** PostgreSQL
- **Процесс-менеджер (прод):** PM2

## Установка

```bash
cd server
npm install
```

## Переменные окружения

Создайте `.env` в папке `server/`:

```env
# Обязательные
PORT=3000
DATABASE_URL=postgresql://user:password@localhost:5432/smartplate_db
JWT_SECRET=<random secret of at least 32 bytes>
ADMIN_TOTP_SECRET=base32-secret-from-your-authenticator
NODE_ENV=development

# SMTP (отправка кодов и уведомлений)
SMTP_HOST=smtp.example.com
SMTP_PORT=465
SMTP_USER=your-smtp-user
SMTP_PASS=your-smtp-password
SMTP_FROM="Юлия Воронова <noreply@voronova.online>"

# IMAP — сохранение ручных писем из админки в «Отправленные» выбранного ящика
# Укажите отдельные пароли почтовых ящиков; они хранятся только на сервере.
IMAP_HOST=mail.hosting.reg.ru
IMAP_PORT=993
IMAP_YULIA_USER=yulia@voronova.online
IMAP_YULIA_PASS=app-password-for-yulia
IMAP_YULIA_SENT_MAILBOX=Sent
IMAP_HELLO_USER=hello@voronova.online
IMAP_HELLO_PASS=app-password-for-hello
IMAP_HELLO_SENT_MAILBOX=Sent

# Опциональные — уведомление админу о новых регистрациях
NEW_USER_NOTIFY_ENABLED=true                 # false отключает (по умолчанию включено)
NEW_USER_NOTIFY_TO=hello@voronova.online     # получатель уведомления

# Тарифы SmartPlate
SUBSCRIPTION_LEGACY_EMAIL=                    # подтверждённый адрес единственного аккаунта с прежней ценой продления
SUBSCRIPTION_STANDARD_PRICES_ENABLED=false   # true включает новые цены после 31 декабря 2026 по Москве

# Опциональные — Telegram-алерты и команды статуса
TG_BOT_TOKEN=                                # токен от @BotFather, хранить только в env
TG_CHAT_ID=                                  # личный chat_id владельца
TG_BOT_POLLING=true                          # false отключает ответы на /status, алерты останутся
TG_ALERT_MIN_INTERVAL_MS=300000              # антиспам для одинаковых алертов, 5 минут по умолчанию

# Опциональные — OAuth (пока не активны)
VK_APP_ID=
VK_APP_SECRET=
VK_REDIRECT=https://api.voronova.online/auth/oauth/vk/callback
YANDEX_CLIENT_ID=
YANDEX_CLIENT_SECRET=
YANDEX_REDIRECT=https://api.voronova.online/auth/oauth/yandex/callback
METRIKA_MEASUREMENT_PROTOCOL_TOKEN= # server-side delivery of critical Metrika goals

# Опциональные — внешние сервисы
ANTHROPIC_API_KEY=             # AI-генерация (если используется)
UNISENDER_API_KEY=             # Unisender (альтернативный email)
USDA_API_KEY=                  # USDA FoodData Central
PLATFORM_URL=https://plate.voronova.online
```

## Запуск (dev)

```bash
# Убедитесь, что PostgreSQL запущен и база создана:
createdb smartplate_db

# Применить миграции (в порядке нумерации):
cat migrate-*.sql | psql smartplate_db

# Запуск:
node index.js
```

Сервер стартует на `http://localhost:3000`. Проверка: `curl http://localhost:3000/health`.

## Запуск (прод)

```bash
pm2 start index.js --name smartplate-api
pm2 save
```

`ADMIN_TOTP_SECRET` обязателен для входа пользователей с ролью `admin` и должен
совпадать с секретом, добавленным в приложение-аутентификатор. Если переменная
не задана, сервер намеренно запрещает административный вход. Храните секрет
только в переменных окружения production-сервера, не в Git.

Telegram-бот отвечает только чату из `TG_CHAT_ID`. Доступные команды:

```text
/status  — полный статус API, DB, пользователей, платежей, обращений и cron
/health  — короткая проверка API + DB
/ping    — проверка, что polling жив
/help    — список команд
```

Для системного мониторинга через `server/monitor.sh` задайте те же `TG_BOT_TOKEN` и `TG_CHAT_ID` в окружении cron/скрипта. Это покрывает случаи, когда сам API-процесс недоступен и не может ответить боту.

### Уведомления магазина в Белграде

Примените миграции `048_belgrade_orders.sql`, `049_belgrade_order_management.sql` и
`050_belgrade_order_notifications.sql` до запуска API с заказами. Приём заказов
и отправка уведомлений включаются отдельно. Для проверки используйте отдельную
базу и тестовые контакты.

```env
BELGRADE_ORDERS_ENABLED=false
BELGRADE_NOTIFICATIONS_ENABLED=false
BELGRADE_TELEGRAM_BOT_TOKEN=
BELGRADE_TELEGRAM_BOT_USERNAME=
BELGRADE_TELEGRAM_WEBHOOK_SECRET=
BELGRADE_TELEGRAM_ADMIN_CHAT_ID=
```

- Для страницы «Мой заказ» примените миграцию `063_belgrade_order_tracking.sql`
  перед обновлением API, затем выложите витрину и админку. Ссылка ведёт к заказу
  без входа в аккаунт. Отправляйте её только покупателю. Предложение времени
  доступно по ссылке. Письмо с предложением использует существующую очередь, а
  подключённый Telegram также получает предложение.
- WhatsApp и Viber открывают обычные чаты на действующем номере кухни.
  Для смены контактов задайте `BELGRADE_WHATSAPP_PHONE` с кодом страны и
  `BELGRADE_VIBER_CHAT_URL` в формате `https://viber.me/<номер>`.

- Email использует текущую конфигурацию `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`
  и адрес отправителя `SMTP_FROM`. Для проверки отправьте один тестовый заказ на
  согласованный адрес и подтвердите получение письма в ящике.
- Для магазина используйте отдельного Telegram-бота. Имя бота указывайте без
  `@`. Добавьте его в закрытый чат администраторов и задайте ID этого чата.
- Для уведомлений покупателю зарегистрируйте webhook
  `https://api.voronova.online/shop/belgrade/telegram/webhook` с
  `allowed_updates: ["message", "callback_query", "edited_message"]`. Параметр `secret_token` должен совпадать с
  `BELGRADE_TELEGRAM_WEBHOOK_SECRET`. Используйте случайную строку от 32 символов
  из букв A–Z, a–z, цифр, `_` и `-`.
- Токен и секрет храните в защищённом окружении сервера. С тестового заказа
  проверьте подключение покупателя через **Start**, сообщение в закрытом чате и
  уведомление после изменения статуса. Приём заказов на рабочей витрине
  открывайте отдельным согласованным релизом.

Для действий курьера примените миграции `061_belgrade_courier_tracking.sql` и
`062_belgrade_courier_handover.sql` и обновите список событий в webhook. При обновлении используйте действующий URL
и секрет, сохраните ожидающие события (`drop_pending_updates: false`).
Без `edited_message` покупатель получит первую точку, но карта не будет
обновляться при движении.

В админке в карточке подтверждённого заказа на доставку нажмите **Ссылка для
курьера**. Покупатель подключает Telegram по ссылке из заказа, чтобы получать
сообщение о прибытии и видеть карту.
Отправьте ссылку курьеру в личном сообщении. Она действует 24 часа и привязывает
к заказу первый открывший её Telegram-аккаунт. На отдельном тестовом заказе и
двух тестовых аккаунтах проверьте кнопку **Буду через 15 минут**, передачу живой
геопозиции, движение точки и остановку после выдачи или отмены. Курьер также
может остановить трансляцию кнопкой в чате. Карта доступна до часа, один курьер
может вести трансляцию для одного заказа одновременно.

После вручения курьер нажимает **Заказ вручён**. Бот завершает передачу
геопозиции и отправляет уведомление в настроенный чат администраторов.
В карточке заказа видно время отметки. Администратор закрывает заказ кнопкой
**Выдан**. Отметка о вручении доступна и для заказов без Telegram покупателя.

### Расчёт доставки по дорогам Белграда

Используйте импорт RGZ в `BELGRADE_ADDRESS_IMPORT_ID` и локальный OSRM с
автомобильным профилем для Сербии. Источник дороги — OpenStreetMap. Публикуйте
порт OSRM только на loopback, например `127.0.0.1:5000`. Порядок подготовки
данных описан в [OSRM Quick Start](https://github.com/Project-OSRM/osrm-backend#quick-start).
Стоимость рассчитывает наш API по расстоянию от Sarajevska 36. В OSRM
передаются только координаты двух точек.

```env
BELGRADE_OSRM_PORT=5000
BELGRADE_ROAD_LIMITS_METRES=3000,7000,12000
BELGRADE_ZONED_DELIVERY_ENABLED=false
```

Три порога соответствуют существующим зонам 1, 2, 3 по порядку. Цены,
выключатель доставки и порог бесплатной доставки редактируются в админке.
Явные правила адреса и геометрии имеют приоритет. Адреса за последним порогом,
без точного совпадения или без маршрута идут на ручное согласование.
Проверьте в предпросмотре несколько адресов для каждого тарифа, адрес на другом
берегу и дальний адрес с суммой от 5000 RSD. Для активации проверьте и переведите
три зоны из черновика в активное состояние, затем включите
`BELGRADE_ZONED_DELIVERY_ENABLED=true` и проверьте итог в корзине.

### Акция на доставку в Белграде

Примените миграцию `057_belgrade_delivery_promotion.sql` до обновления API и
обновите корзину и админку в том же релизе. Миграция сохраняет настройки акции
до 31 декабря 2026 года включительно и оставляет её выключенной. Откройте
«Кухня → Доставка → Акция на доставку», проверьте адреса старых бесплатных
доставок и включите акцию после проверки рабочих зон. В локальном предпросмотре
можно проверять черновики зон. Старые текстовые адреса связываются с реестром из
карточки заказа, в разделе «История доставок по адресу».

Для заказов от 5 000 RSD в стандартной зоне действует бесплатная доставка.
Порог считается по сумме товаров до скидки. При четырёх упаковках и более
скидка 5% округляется до целого динара и применяется только к товарам.
Админское уведомление с адресом отправляется в настроенный чат заказов.

### Черновик куриных котлет

Примените `058_belgrade_chicken_product.sql` до обновления API. Миграция
добавляет куриные котлеты по 590 RSD в существующую таблицу товаров. По
умолчанию карточка скрыта от покупателей, заказы и доставка отключены.
Повторный запуск миграции сохраняет настройки, внесённые администратором.

В панели «Кухня → Заказы → Настройки товаров» можно отредактировать карточку,
отдельно разрешить публикацию, приём заказов, самовывоз и доставку. Публикуйте
и принимайте заказы после подтверждения условий продажи. Доставку включайте
после подтверждения безопасной перевозки. Сервер проверяет способ получения
при оформлении, подтверждении и выдаче заказа.

## Тесты

```bash
npm test
```

Запускает набор unit/integration тестов через Vitest. Тесты используют моки БД и внешних сервисов, PostgreSQL не требуется.

## Структура

```
server/
├── index.js              — точка входа Fastify
├── package.json
├── .env                   — переменные окружения (не в git!)
├── src/
│   ├── auth.js            — JWT: генерация/верификация токенов
│   ├── db.js              — подключение к PostgreSQL
│   ├── email.js           — отправка писем (SMTP)
│   ├── middleware.js       — authenticate middleware (JWT)
│   ├── cron.js            — крон (проверка подписок, каждый час)
│   ├── audit.js           — аудит-лог действий
│   ├── trial-guard.js     — защита триала от абьюза
│   └── routes/
│       ├── auth.js        — email-авторизация (код на почту)
│       ├── oauth.js       — VK/Yandex OAuth
│       ├── subscriptions.js — подписки, платежи
│       ├── admin.js       — админские эндпоинты
│       ├── content.js     — рецепты, категории, новости
│       ├── favorites.js   — избранные рецепты
│       ├── notes.js       — заметки к рецептам
│       ├── plate.js       — синхронизация тарелки
│       ├── ai.js          — AI-эндпоинты
│       └── nutrition.js   — нутриенты
├── __tests__/             — тесты (Vitest)
├── migrate-*.sql          — SQL-миграции (ручные)
├── smoke-test.sh          — smoke-тесты прода (bash)
└── backup.sh              — скрипт бэкапов
```

## Troubleshooting

**Сервер не стартует — `Cannot find module './src/auth'`**
Убедитесь, что `src/auth.js` существует. Этот файл содержит JWT-хелперы.

**`ECONNREFUSED` при подключении к БД**
Проверьте `DATABASE_URL` в `.env` и что PostgreSQL запущен: `pg_isready`.

**CORS-ошибки в браузере**
Разрешённые origins: `voronova.online`, `www.voronova.online`, `plate.voronova.online`; `app.voronova.online` временно сохранён для совместимости и отката.
В dev: `127.0.0.1:5500`, `localhost:5500`. Проверьте, что фронтенд работает на одном из них.

**Rate-limit блокирует запросы**
Лимит: 100 req/min на IP. За nginx убедитесь, что `trustProxy: true` в index.js и nginx передаёт `X-Forwarded-For`.

**PM2: сервер перезапускается в цикле**
```bash
pm2 logs smartplate-api --lines 50 --nostream
```
Частая причина — отсутствие `.env` или ошибка в миграциях.
