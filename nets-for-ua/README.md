# 🪖 Nets for UA — Облік маскувальних сіток

Веб-додаток для волонтерської організації з виробництва маскувальних сіток.

## Функціонал
- Створення замовлень з даними замовника (ім'я, телефон, адреса, соцмережі)
- Відстеження статусу кожної сітки окремо
- Кастомна палітра кольорів для колірного міксу
- Повністю адаптований для мобільного телефону

## Статуси сіток
- ⏳ В черзі
- 🔧 В процесі
- ✅ Готова до відправки
- 📦 Відправлена

---

## 🚀 Розгортання на Railway (безкоштовно)

### Крок 1 — Завантажити код на GitHub
1. Створіть акаунт на [github.com](https://github.com) якщо немає
2. Створіть новий репозиторій (New repository), назвіть `nets-for-ua`
3. Завантажте всі файли цього проекту в репозиторій

### Крок 2 — Зареєструватись на Railway
1. Зайдіть на [railway.app](https://railway.app)
2. Натисніть **Login with GitHub**

### Крок 3 — Створити проект
1. Натисніть **New Project**
2. Оберіть **Deploy from GitHub repo**
3. Виберіть ваш репозиторій `nets-for-ua`

### Крок 4 — Додати базу даних PostgreSQL
1. В проекті натисніть **+ New** → **Database** → **PostgreSQL**
2. Railway автоматично додасть змінну `DATABASE_URL`

### Крок 5 — Налаштувати змінні середовища
В розділі **Variables** вашого сервісу додайте:
```
NODE_ENV=production
```
`DATABASE_URL` додається автоматично.

### Крок 6 — Отримати посилання
1. Зайдіть в **Settings** → **Domains**
2. Натисніть **Generate Domain**
3. Ваш додаток буде доступний за посиланням типу `https://nets-for-ua-xxx.railway.app`

---

## 💻 Локальний запуск (для розробки)

### Вимоги
- Node.js 18+
- PostgreSQL (локально або хмарний)

### Встановлення
```bash
npm run install-all
```

### Налаштування
Скопіюйте `.env.example` в `.env` в папці `server/`:
```bash
cp server/.env.example server/.env
```
Відредагуйте `server/.env` — вставте ваш `DATABASE_URL`.

### Запуск
Термінал 1 (бекенд):
```bash
npm run dev-server
```

Термінал 2 (фронтенд):
```bash
npm run dev-client
```

Відкрийте [http://localhost:3000](http://localhost:3000)

---

## Структура проекту
```
nets-for-ua/
├── server/
│   ├── index.js        # Express API + PostgreSQL
│   ├── package.json
│   └── .env.example
├── client/
│   ├── src/
│   │   ├── App.js      # Головний React компонент
│   │   └── index.js
│   ├── public/
│   │   └── index.html
│   └── package.json
├── package.json        # Скрипти розгортання
├── railway.toml        # Конфіг Railway
└── .gitignore
```
