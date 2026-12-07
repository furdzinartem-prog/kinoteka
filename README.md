# 🎬 Kinoteka — Каталог фильмов и персональный трекер просмотра

Полноценное Full-Stack веб-приложение для поиска фильмов и сериалов, ведения личной коллекции и аналитики просмотренного контента.

* **Фронтенд:** React 18, TypeScript, Vite, Redux Toolkit, React Router, клиентское кеширование в `sessionStorage` с TTL и инвалидацией.
* **Бэкенд:** NestJS, TypeScript, TypeORM, SQLite (`database.sqlite`), строгая DTO-валидация (`class-validator`).
* **Тестирование:** Unit-тесты фронтенда и бэкенда на **Jest**, сквозное E2E-тестирование пользовательских сценариев в браузере на **Playwright**.

---

## ✨ Основной функционал

* **Каталог и поиск фильмов:** загрузка популярных подборок и поиск по ключевым словам с проксированием постеров и резервной SVG-заглушкой.
* **Трекер просмотра (CRUD + статусы):** сохранение фильмов в локальную БД SQLite с оценкой (`1–10`), отзывом, длительностью (в минутах) и статусом просмотра:
  * `planned` — *Буду смотреть*
  * `watching` — *Смотрю*
  * `watched` — *Просмотрено* (с автоматической фиксацией даты просмотра `watchedAt`)
* **Аналитика и статистика киномана:** расчёт общего числа фильмов по статусам, суммарного времени просмотра в часах и минутах, а также среднего рейтинга просмотренных картин (`GET /movies/stats`).
* **Кеширование на клиенте:** кеширование агрегированной статистики в `sessionStorage` (TTL 60 секунд) с автоматическим сбросом кеша после любого создания, изменения или удаления записи.

---

## 🗂 Структура проекта

```text
kinoteka/
├── src/                          # Фронтенд (React + TypeScript)
│   ├── components/
│   │   ├── DatabaseMovies.tsx    # Панель статистики, фильтрация по статусам и CRUD по БД SQLite
│   │   ├── MovieCard.tsx         # Карточка фильма с формой добавления, статусом и длительностью
│   │   ├── MovieSection.tsx      # Секция вывода карточек
│   │   ├── Header.tsx            # Навигация приложения
│   │   └── Modal.tsx             # Модальное окно с деталями фильма и актёрским составом
│   ├── pages/
│   │   ├── HomePage.tsx          # Главная страница каталога и поиска
│   │   ├── FavoritesPage.tsx     # Страница «Избранное» и трекер просмотра
│   │   └── NotFoundPage.tsx      # Страница 404
│   ├── store/
│   │   ├── movieSlice.ts         # Redux-хранилище с синхронизацией в localStorage
│   │   └── movieSlice.test.ts    # Unit-тесты редьюсеров
│   ├── utils/
│   │   ├── watchTracker.ts       # Фильтрация, форматирование времени и кеш статистики (sessionStorage)
│   │   └── watchTracker.test.ts  # Unit-тесты утилит и кеширования
│   ├── api.ts                    # HTTP-клиент внешнего API каталога фильмов
│   └── api.test.ts               # Unit-тесты сетевых запросов
├── e2e/
│   └── watch-tracker.spec.ts     # E2E-тест Playwright (смена статуса и живой пересчёт статистики)
├── server/                       # Бэкенд (NestJS + TypeORM + SQLite)
│   ├── src/
│   │   ├── movies/
│   │   │   ├── dto/
│   │   │   │   ├── create-movie.dto.ts   # Валидация POST и PUT запросов
│   │   │   │   └── update-movie.dto.ts   # Валидация PATCH и смены статуса просмотра
│   │   │   ├── movie.entity.ts           # Сущность таблицы movies
│   │   │   ├── movies.controller.ts      # REST-контроллер (/movies)
│   │   │   ├── movies.service.ts         # Бизнес-логика, расчёт статистики и обработка ошибок БД
│   │   │   └── movies.service.spec.ts    # Unit-тесты сервиса NestJS
│   │   ├── app.module.ts                 # Корневой модуль и подключение SQLite
│   │   └── main.ts                       # Точка входа (CORS, ValidationPipe, порт 3000)
│   ├── jest.config.js
│   └── package.json
├── jest.config.cjs
├── playwright.config.ts
├── package.json
└── README.md
```

---

## 🚀 Клонирование и запуск проекта с нуля

### 1. Клонирование репозитория с GitHub

```bash
git clone https://git.csc.sibsutis.ru/iv523s20/kinoteka.git
cd kinoteka
```

### 2. Установка зависимостей

Установите пакеты для фронтенда и бэкенда:

```bash
# Зависимости фронтенда (из корня проекта)
npm install

# Зависимости бэкенда
cd server
npm install --legacy-peer-deps
cd ..
```

### 3. Запуск приложения (в двух терминалах)

Для полноценной работы необходимо одновременно запустить **бэкенд** и **фронтенд**.

**Терминал 1 — запуск бэкенда (NestJS + SQLite, порт `3000`):**
```bash
cd server
npm run start:dev
```
> Сервер запустится по адресу `http://localhost:3000/movies`. При первом запуске автоматически создастся файл `server/database.sqlite` и заполнится начальными записями.

**Терминал 2 — запуск фронтенда (React + Vite, порт `5173`):**
```bash
npm run dev
```
> Откройте в браузере **`http://localhost:5173`**. Трекер просмотра и статистика находятся во вкладке **«Избранное»** (`http://localhost:5173/favorites`).

---

## 🧪 Проверка типов и запуск тестов

В проекте реализованы проверка типов TypeScript, модульные тесты (Jest) для обеих частей и E2E-тест в браузере Chromium (Playwright):

```bash
# 1. Проверка типов TypeScript (фронтенд и бэкенд)
npm run typecheck
(cd server && npx tsc --noEmit)

# 2. Unit-тесты фронтенда (Jest: редьюсеры, API, утилиты и кеш статистики)
npm test

# 3. Unit-тесты бэкенда (Jest: сервис MoviesService и расчёт статистики)
(cd server && npx jest)

# 4. E2E-тест в браузере (Playwright)
npx playwright test
```

*(При первом запуске Playwright на новой машине может потребоваться установка браузера: `npx playwright install chromium`.)*

---

## 📡 Спецификация REST API (`http://localhost:3000/movies`)

| Метод | Маршрут | Назначение | Коды ответа |
| :--- | :--- | :--- | :--- |
| `GET` | `/movies` | Получить список всех сохранённых фильмов из SQLite | `200`, `500` |
| `GET` | `/movies/stats` | Получить сводную статистику просмотра (часы, рейтинг, счётчики) | `200`, `500` |
| `GET` | `/movies/:id` | Получить конкретную запись по `id` | `200`, `400`, `404`, `500` |
| `POST` | `/movies` | Создать новую запись (`title`, `rating`, `comment`, `status`, `durationMinutes`) | `201`, `400`, `500` |
| `PUT` | `/movies/:id` | Полностью обновить все редактируемые поля записи | `200`, `400`, `404`, `500` |
| `PATCH` | `/movies/:id` | Частично обновить только переданные поля записи | `200`, `400`, `404`, `500` |
| `PATCH` | `/movies/:id/status` | Изменить статус просмотра (`planned`, `watching`, `watched`) и `watchedAt` | `200`, `400`, `404`, `500` |
| `DELETE` | `/movies/:id` | Удалить запись из базы данных по `id` | `200`, `400`, `404`, `500` |
| `POST` | `/movies/simulate-error/:state` | Включить (`on`) или выключить (`off`) имитацию сбоя БД | `201` |

---

## 🛠 Примеры запросов к API (`curl`)

```bash
# Добавление фильма в трекер
curl -X POST http://localhost:3000/movies \
  -H "Content-Type: application/json" \
  -d '{"title":"Дюна","rating":9,"comment":"Отличный визуал","status":"planned","durationMinutes":155}'

# Перевод фильма в статус «Просмотрено»
curl -X PATCH http://localhost:3000/movies/3/status \
  -H "Content-Type: application/json" \
  -d '{"status":"watched"}'

# Получение сводной статистики киномана
curl http://localhost:3000/movies/stats
```
