# ИС «Интернет-магазин» (ИС-ИМ-2026) — TechZone

Курсовая работа. Стек: React + Redux Toolkit (лендинг), Node.js + Express (API), PostgreSQL (БД).

## Требования

- Node.js 18+ (проверка: `node -v`)
- PostgreSQL 13+ с созданной БД (например, `internet_shop`)

## 1. Настройка сервера

```bash
cd server
npm install
cp .env.example .env      # Windows: copy .env.example .env
```

Отредактируйте `.env`: параметры подключения к БД (`DB_NAME`, `DB_USER`, `DB_PASSWORD`) и `JWT_SECRET`.

Если нужных таблиц ещё нет либо нужны роли/демо-данные:

```bash
npm run db:init
```

Скрипт идемпотентный: существующие таблицы не изменяются.

## 2. Настройка клиента

```bash
cd ../client
npm install
```

## 3. Режим разработки (2 терминала)

```bash
cd server && npm run dev      # API   → http://localhost:5000
cd client && npm run dev      # Сайт  → http://localhost:5173
```

## 4. Режим эксплуатации (один порт, доступ со смартфона)

```bash
cd client && npm run build    # сборка в client/dist
cd ../server && npm start     # сайт + API → http://localhost:5000
```

## 5. Доступ со смартфона в локальной сети

1. ПК и смартфон подключены к одной Wi-Fi сети.
2. Узнайте IP ПК: Windows — `ipconfig` (IPv4), Linux/macOS — `ip a`.
3. Разрешите порт 5000 в брандмауэре:
   - Windows (PowerShell от администратора):
     `New-NetFirewallRule -DisplayName "IS-IM 5000" -Direction Inbound -LocalPort 5000 -Protocol TCP -Action Allow`
   - Linux: `sudo ufw allow 5000/tcp`
4. Откройте в браузере смартфона: `http://<IP-ПК>:5000` (например, http://192.168.1.50:5000).

## Учётные записи по умолчанию

| Роль  | Логин            | Пароль    |
| ----- | ---------------- | --------- |
| admin | admin@shop.local | Admin123! |
| user  | user@shop.local  | User123!  |

**Смените пароли перед сдачей/эксплуатацией.**

## Основные эндпоинты API

| Метод             | Путь                              | Доступ         | Назначение                  |
| ----------------- | --------------------------------- | -------------- | --------------------------- |
| POST              | /api/auth/register                | все            | регистрация клиента         |
| POST              | /api/auth/login                   | все            | авторизация                 |
| GET               | /api/auth/me                      | авториз.       | текущий пользователь        |
| GET               | /api/products                     | все            | каталог (поиск, сортировка) |
| POST/PATCH/DELETE | /api/products[/:id]               | admin          | CRUD товаров                |
| POST              | /api/orders                       | user           | оформление заказа           |
| GET               | /api/orders/my                    | авториз.       | свои заказы                 |
| GET               | /api/orders                       | admin          | все заказы                  |
| GET               | /api/orders/:id                   | владелец/admin | детализация заказа          |
| PATCH             | /api/orders/:id/status            | admin          | смена статуса               |
| GET               | /api/users                        | admin          | пользователи                |
| PATCH             | /api/users/:id/role               | admin          | смена роли                  |
| DELETE            | /api/users/:id                    | admin          | удаление пользователя       |
| GET               | /api/reports/products-stock[.csv] | admin          | отчёт об остатках           |
