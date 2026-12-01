# Kinoteka

Веб-приложение каталога фильмов и сериалов, разработанное на **React + TypeScript + Redux Toolkit** с собственным REST API бэкендом на **NestJS + TypeORM + SQLite** и покрытием бизнес-логики юнит-тестами на **Jest**.

## Стек технологий

**Фронтенд (`/`)**
- React 18, TypeScript, Vite
- Redux Toolkit, React Router
- Jest, ts-jest (юнит- и асинхронное тестирование)
- LocalStorage (сохранение состояния избранного между перезагрузками)

**Бэкенд (`/server`)**
- NestJS, TypeScript
- TypeORM + SQLite (`database.sqlite`)
- `class-validator` + `class-transformer` (DTO и глобальный `ValidationPipe`)

---

## Структура проекта

```text
kinoteka/
├── src/                          # Исходный код фронтенда
│   ├── api/                      # Работа с внешним API каталога фильмов
│   ├── components/
│   │   ├── DatabaseMovies.tsx    # Панель управления фильмами в БД SQLite (GET, PUT, PATCH, DELETE)
│   │   ├── MovieCard.tsx         # Карточка фильма с формой оценки и отзыва при добавлении в избранное
│   │   └── MovieSection.tsx      # Секция вывода карточек
│   ├── pages/
│   │   └── FavoritesPage.tsx     # Страница «Избранное» и раздел базы данных
│   ├── store/
│   │   ├── movieSlice.ts         # Redux-состояние с синхронизацией в localStorage
│   │   └── movieSlice.test.ts    # Юнит-тесты редьюсеров
│   └── api.test.ts               # Тесты асинхронных запросов
├── server/                       # Бэкенд-приложение NestJS
│   ├── src/
│   │   ├── movies/
│   │   │   ├── dto/
│   │   │   │   ├── create-movie.dto.ts   # Валидация тела запросов POST и PUT
│   │   │   │   └── update-movie.dto.ts   # Валидация частичного обновления PATCH
│   │   │   ├── movie.entity.ts           # Сущность таблицы movies для TypeORM
│   │   │   ├── movies.controller.ts      # Маршруты HTTP (GET, POST, PUT, PATCH, DELETE)
│   │   │   ├── movies.module.ts          # Модуль фильмов
│   │   │   └── movies.service.ts         # Бизнес-логика, симуляция и перехват сбоев БД
│   │   ├── app.module.ts         # Корневой модуль и подключение SQLite
│   │   └── main.ts               # Точка входа (CORS, ValidationPipe, порт 3000)
│   └── package.json
├── package.json
└── README.md
```

---

## Установка и запуск

Для работы приложения необходимо запустить **два сервера** в отдельных терминалах.

### 1. Запуск бэкенда (NestJS + SQLite, порт `3000`)

```bash
cd server
npm install --legacy-peer-deps
npm run start:dev
```

- Сервер поднимается по адресу `http://localhost:3000/movies`.
- При первом старте автоматически создаётся файл `server/database.sqlite` и заполняется двумя стартовыми фильмами (*«Интерстеллар»* и *«Начало»*).

### 2. Запуск фронтенда (React + Vite, порт `5173`)

Во втором терминале из корневой директории `kinoteka`:

```bash
npm install
npm run dev
```

- Приложение доступно по адресу `http://localhost:5173`.
- При нажатии **«☆ В избранное»** на карточке любого фильма открывается форма для выставления оценки (1–10) и комментария — запись сохраняется в SQLite (`POST /movies`) и в `localStorage`.
- Просмотр и редактирование записей из базы данных доступны во вкладке **«Избранное»** (`/favorites`).

---

## Проверка типов и запуск тестов

Из корневой директории проекта:

```bash
npm run typecheck
npm test
```

---

## Спецификация REST API (`http://localhost:3000/movies`)

| Метод | Маршрут | Описание | Коды ответа |
| :--- | :--- | :--- | :--- |
| `GET` | `/movies` | Получить список всех записей из SQLite | `200`, `500` |
| `GET` | `/movies/:id` | Получить конкретную запись по `id` | `200`, `400`, `404`, `500` |
| `POST` | `/movies` | Создать новую запись (`title`, `rating`, `comment`) | `201`, `400`, `500` |
| `PUT` | `/movies/:id` | Полностью заменить все редактируемые поля записи | `200`, `400`, `404`, `500` |
| `PATCH` | `/movies/:id` | Частично обновить только переданные поля записи | `200`, `400`, `404`, `500` |
| `DELETE` | `/movies/:id` | Удалить запись из базы данных по `id` | `200`, `400`, `404`, `500` |
| `POST` | `/movies/simulate-error/:state` | Включить (`on`) или выключить (`off`) имитацию сбоя БД | `201` |

---

## Примеры проверки через `curl`

### 1. CRUD-операции (`POST`, `PUT`, `PATCH`, `DELETE`)

```bash
# Создание записи (POST)
curl -X POST http://localhost:3000/movies \
  -H "Content-Type: application/json" \
  -d '{"title":"Дюна","rating":9,"comment":"Отличный визуал"}'

# Полная замена записи (PUT)
curl -X PUT http://localhost:3000/movies/3 \
  -H "Content-Type: application/json" \
  -d '{"title":"Дюна: Часть вторая","rating":10,"comment":"Шедевр Дени Вильнёва"}'

# Частичное обновление только оценки (PATCH)
curl -X PATCH http://localhost:3000/movies/3 \
  -H "Content-Type: application/json" \
  -d '{"rating":8}'

# Удаление записи (DELETE)
curl -X DELETE http://localhost:3000/movies/3
```

### 2. Проверка обработки ошибок (`HTTP 400` и `HTTP 500`)

```bash
# HTTP 400 Bad Request — сервер подсказывает, какие поля исправить
curl -i -X POST http://localhost:3000/movies \
  -H "Content-Type: application/json" \
  -d '{"title":"","rating":-5,"comment":""}'

# HTTP 500 Internal Server Error — воспроизведение сбоя БД без раскрытия технических деталей
curl -s -X POST http://localhost:3000/movies/simulate-error/on
curl -i http://localhost:3000/movies
curl -s -X POST http://localhost:3000/movies/simulate-error/off
```
