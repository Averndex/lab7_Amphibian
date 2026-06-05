````md
# 🐸 Amphibians API

Современный REST API на **NestJS** с JWT-аутентификацией, OAuth через Яндекс, безопасными HttpOnly cookies и CRUD системой для управления амфибиями.

---

# ✨ Возможности

## 🔐 Аутентификация и безопасность

- Регистрация и вход по email/password
- Авторизация через **Яндекс ID (OAuth 2.0)**
- JWT Access + Refresh токены
- Хранение токенов в **HttpOnly Cookies**
- Access Token — **15 минут**
- Refresh Token — **7 дней**
- Logout текущей сессии
- Logout со всех устройств
- Хеширование паролей через **bcrypt**
- Хеширование Refresh токенов в БД

---

## 🐸 CRUD амфибий

- Создание амфибий
- Получение списка с пагинацией
- Получение по ID
- Частичное обновление (`PATCH`)
- Полное обновление (`PUT`)
- Soft Delete
- Проверка владельца ресурса

---

# 🛠️ Технологии

| Технология | Назначение |
|------------|------------|
| NestJS | Backend Framework |
| TypeORM | ORM для PostgreSQL |
| PostgreSQL | База данных |
| JWT | Access/Refresh токены |
| bcrypt | Хеширование |
| OAuth 2.0 | Авторизация через Яндекс |
| Docker | Контейнеризация |
| Adminer | Управление БД |

---

# 🚀 Запуск проекта

## 1️⃣ Клонирование репозитория

```bash
git clone <repo_url>
cd <project_name>
````

---

## 2️⃣ Запуск через Docker Compose

```bash
docker-compose up --build
```
docker-compose restart app


---
docker exec -it amphibian_redis_container redis-cli -a redis_secure_password_123

KEYS 'auth:access:*'
KEYS '*'
TTL "amphibian:auth:access:fd0cbe40-a696-40a0-a74f-53f9acff41d0"
docker logs amphibian_app_container --tail 50 | findstr "Cache"
db.amphibians.find({ _id: ObjectId("6a114f3aee31f8b5eba71763") })
docker exec -it amphibian_mongo_container mongosh -u student -p student_secure_password --authenticationDatabase admin
# ✅ Проверка работоспособности

Открой в браузере:

```text
http://localhost:4201/info
```

Ожидаемый ответ:

```json
{
  "days_before_new_year": 239
}
```

---

# 🌐 Базовый URL

```text
http://localhost:4201
```

---

# 🔑 API Endpoints

# Auth

| Метод | Endpoint                      | Описание                | Доступ  |
| ----- | ----------------------------- | ----------------------- | ------- |
| POST  | `/auth/register`              | Регистрация             | Public  |
| POST  | `/auth/login`                 | Вход                    | Public  |
| POST  | `/auth/refresh`               | Обновление токенов      | Public  |
| GET   | `/auth/whoami`                | Текущий пользователь    | Private |
| POST  | `/auth/logout`                | Выход из текущей сессии | Private |
| POST  | `/auth/logout-all`            | Выход со всех устройств | Private |
| GET   | `/auth/oauth/yandex`          | Вход через Яндекс       | Public  |
| GET   | `/auth/oauth/yandex/callback` | Callback Яндекса        | Public  |

---

# 🐸 Amphibian

| Метод  | Endpoint         | Описание             | Доступ          |
| ------ | ---------------- | -------------------- | --------------- |
| POST   | `/amphibian`     | Создать амфибию      | Private         |
| GET    | `/amphibian`     | Получить всех        | Private         |
| GET    | `/amphibian/:id` | Получить по ID       | Private         |
| PATCH  | `/amphibian/:id` | Частичное обновление | Private + Owner |
| PUT    | `/amphibian/:id` | Полное обновление    | Private + Owner |
| DELETE | `/amphibian/:id` | Soft Delete          | Private + Owner |

---

# 📌 Прочее

| Метод | Endpoint | Описание            |
| ----- | -------- | ------------------- |
| GET   | `/`      | Hello World         |
| GET   | `/info`  | Дней до Нового года |

---

# 📖 Примеры запросов

# 1️⃣ Регистрация

## Request

```http
POST /auth/register
Content-Type: application/json
```

```json
{
  "email": "user@test.com",
  "password": "1234567890"
}
```

## Response — `201 Created`

```json
{
  "id": "uuid",
  "email": "user@test.com",
  "createdAt": "2026-01-01T00:00:00.000Z"
}
```

---

# 2️⃣ Логин

## Request

```http
POST /auth/login
Content-Type: application/json
```

```json
{
  "email": "user@test.com",
  "password": "1234567890"
}
```

## Response — `200 OK`

```json
{
  "id": "uuid",
  "email": "user@test.com"
}
```

---

# 3️⃣ WhoAmI

## Request

```http
GET /auth/whoami
```

## Response — `200 OK`

```json
{
  "id": "uuid",
  "email": "user@test.com"
}
```

## Если не авторизован

```json
{
  "statusCode": 401,
  "message": "Unauthorized"
}
```

---

# 4️⃣ Создание амфибии

## Request

```http
POST /amphibian
Content-Type: application/json
```

```json
{
  "name": "Лягушка",
  "species": "Озерная",
  "price": 100,
  "description": "Зеленая"
}
```

## Response — `201 Created`

```json
{
  "id": "uuid",
  "name": "Лягушка",
  "species": "Озерная",
  "price": 100,
  "description": "Зеленая",
  "createdAt": "...",
  "updatedAt": "...",
  "owner": {
    "id": "uuid"
  }
}
```

---

# 5️⃣ Получение списка амфибий

## Request

```http
GET /amphibian?page=1&limit=10
```

## Response — `200 OK`

```json
{
  "data": [],
  "meta": {
    "total": 5,
    "page": 1,
    "limit": 10,
    "totalPages": 1
  }
}
```

---

# 6️⃣ Получение амфибии по ID

## Request

```http
GET /amphibian/{id}
```

---

# 7️⃣ Частичное обновление

## Request

```http
PATCH /amphibian/{id}
```

```json
{
  "price": 150
}
```

---

# 8️⃣ Полное обновление

## Request

```http
PUT /amphibian/{id}
```

```json
{
  "name": "Жаба",
  "species": "Серая",
  "price": 200,
  "description": "Большая"
}
```

---

# 9️⃣ Soft Delete

## Request

```http
DELETE /amphibian/{id}
```

## Response — `204 No Content`

---

# 🔄 Refresh Token

## Request

```http
POST /auth/refresh
```

Refresh token автоматически берётся из cookies.

---

# 🚪 Logout

## Request

```http
POST /auth/logout
```

## Response

```json
{
  "message": "Logged out successfully"
}
```

---

# 🌍 Logout All Devices

## Request

```http
POST /auth/logout-all
```

## Response

```json
{
  "message": "All sessions have been terminated"
}
```

---

# 🟡 OAuth 2.0 — Яндекс

## Проверка входа через Яндекс

### 1. Открой браузер

> ⚠️ Не Postman — нужен редирект.

---

### 2. Перейди по ссылке

```text
http://localhost:4201/auth/oauth/yandex
```

---

### 3. Разреши доступ Яндексу

После авторизации тебя автоматически вернёт обратно.

---

### 4. Проверка пользователя

Открой:

```text
http://localhost:4201/auth/whoami
```

---

# 🗄️ Работа с БД

## Adminer

| Поле     | Значение                |
| -------- | ----------------------- |
| URL      | `http://localhost:8080` |
| System   | PostgreSQL              |
| Login    | postgres                |
| Password | your_password           |
| Database | amphibians_db           |

---

# 🔒 Безопасность

## Реализовано

* HttpOnly Cookies
* JWT Rotation
* Access + Refresh стратегия
* Хеширование Refresh токенов
* Ownership Validation
* Soft Delete
* Защита приватных роутов через Guards

---

# 📂 Структура проекта

```text
src/
├── auth/
├── amphibian/
├── users/
├── common/
├── database/
└── main.ts
```

---

# 🐳 Docker Services

| Service    | Port |
| ---------- | ---- |
| Backend    | 4201 |
| PostgreSQL | 5432 |
| Adminer    | 8080 |

---

# 👨‍💻 Автор

Backend API проект на NestJS для демонстрации:

* JWT Authentication
* OAuth 2.0
* Secure Cookies
* Session Management
* CRUD Architecture
* Docker Infrastructure

---

Подключитесь к контейнеру Redis:

docker exec -it wp_labs_redis redis-cli --pass ${REDIS_PASSWORD}


    Просмотр ключей по паттерну:

    KEYS 'wp:*'

    Получение значения ключа:

    GET wp:items:list:page:1:limit:10

    Проверка времени жизни ключа (TTL):

    TTL wp:items:list:page:1:limit:10

    Удаление ключа (ручная инвалидация):

    DEL wp:items:list:page:1:limit:10
```
```
