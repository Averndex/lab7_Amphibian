# Amphibian Store API

REST API для магазина амфибий, реализованное на NestJS с использованием TypeORM и PostgreSQL.  
Проект поддерживает полный CRUD, пагинацию, миграции и мягкое удаление записей (Soft Delete).

## Стек
- NestJS
- TypeScript
- TypeORM
- PostgreSQL
- Docker / Docker Compose

## Сущность
`AmphibianItem`

Поля:
- `id` (UUID)
- `name`
- `species`
- `price`
- `description`
- `createdAt`
- `updatedAt`
- `deletedAt`

## Запуск проекта

### 1. Создать `.env`
На основе `.env.example` создать файл `.env`.

Пример:
```env
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=your_password
DB_NAME=amphibians_db
PORT=4201

2. Запуск через Docker Compose

Bash

docker compose up --build

Миграции

Если база данных чистая, нужно применить миграции:

Bash

npm run migration:run

Генерация новой миграции:

Bash

npm run migration:generate

Откат последней миграции:

Bash

npm run migration:revert

Запуск локально

Установка зависимостей:

Bash

npm install

Запуск в режиме разработки:

Bash
npm run start:dev


API эндпоинты
Получить список амфибий с пагинацией

http

GET /amphibian?page=1&limit=10

Пример ответа:

JSON

{
  "data": [
    {
      "id": "87a2fe6d-7213-4232-adf8-2040bac3a977",
      "name": "Аксолотль розовый",
      "species": "Axolotl",
      "description": "Милый аксолотль",
      "price": "1200.00",
      "createdAt": "2026-03-28T06:32:33.398Z",
      "updatedAt": "2026-03-28T06:32:33.398Z",
      "deletedAt": null
    }
  ],
  "meta": {
    "total": 1,
    "page": 1,
    "limit": 10,
    "totalPages": 1
  }
}

Получить амфибию по id

http

GET /amphibian/:id

Создать амфибию

http

POST /amphibian

Пример body:

JSON

{
  "name": "Аксолотль розовый",
  "species": "Axolotl",
  "price": 1200,
  "description": "Милый аксолотль"
}

Полностью обновить амфибию

http

PUT /amphibian/:id

Частично обновить амфибию

http

PATCH /amphibian/:id

Мягко удалить амфибию

http

DELETE /amphibian/:id

Успешный ответ:

http

204 No Content

Soft Delete

Удаление реализовано через поле deletedAt.
При удалении запись не удаляется физически из базы данных, а помечается как удалённая.
Такие записи не возвращаются в обычных GET-запросах.
Проверка базы данных

Для просмотра базы данных можно использовать:

    Adminer
    pgAdmin

Если используется Adminer через Docker Compose:

txt

http://localhost:8080

Структура проекта

txt

src/
  amphibian/
    dto/
    entities/
    amphibian.controller.ts
    amphibian.service.ts
    amphibian.module.ts
  app.module.ts
  data-source.ts
  main.ts

Статусы ответов

    200 OK — успешный GET / PUT / PATCH
    201 Created — успешный POST
    204 No Content — успешный DELETE
    400 Bad Request — ошибка валидации
    404 Not Found — ресурс не найден
