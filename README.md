# База даних інтернет-магазину

## Опис предметної області та призначення

Це проєкт бази даних для інтернет-магазину електроніки та іншого, призначений для зберігання, організації та обробки інформації про товари, категорії, покупців та замовлення.

База даних забезпечує зберігання інформації про асортимент товарів, їхні ціни та кількість товарів, облікові записи покупців, оформлені замовлення, позиції замовлень та платежі.

Метою проєкту є розробка структурованої реляційної бази даних, яка забезпечує цілісність, узгодженість та безпеку даних. Він підтримує основні операції інтернет-магазину та дозволяє виконувати запити для отримання й аналітичної обробки певної вибірки даних та інформації.

## Члени команди

- Студентка групи ІМ-53 Гуменюк Аріна
- Студентка групи ІМ-53 Гриценко Марина


## Технологічний стек

**Середовище виконання:** Node.js 22

**Мова програмування:** TypeScript (version 7.0.2)

**ORM (Object-Relational Mapping):** Prisma ORM 7.10.1

**Фреймворк тестування:** Vitest 5.1.2

**Система управління базами даних:** PostgreSQL 16

**Контейнеризація:** Docker та Docker Compose

## Інструкція з налаштування

Потрібні: Node.js 22, Docker та Docker Compose.

1. Клонуйте репозиторій та перейдіть до папки проєкту:  
`git clone <repository-url>`  
`cd <repository name>`
2. Встановіть залежності:  
`npm install`
3. Налаштуйте змінні середовища. Скопіюйте шаблон і за потреби змініть значення:  
`cp .env.example .env`  
(у Windows PowerShell: `Copy-Item .env.example .env`)  
У `.env` задаються `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` (використовує docker-compose) та `DATABASE_URL` (використовує застосунок і Prisma), наприклад:  
`DATABASE_URL="postgresql://postgres:postgres@localhost:5433/shop?schema=public"`  
Файл `.env` не потрапляє до репозиторію.
4. Створіть файл `.env.test` для інтеграційних тестів (окрема база `shop_test`, щоб тести не чіпали основні дані):  
`DATABASE_URL="postgresql://postgres:postgres@localhost:5433/shop_test?schema=public"`
5. Запустіть контейнер PostgreSQL за допомогою Docker Compose:  
`docker compose up -d db`  
Перевірте стан контейнера (має бути `healthy`):  
`docker compose ps`  
При першому запуску створюються бази `shop` та `shop_test` (скрипт у `docker/initdb`).
6. Застосуйте міграції до основної бази:  
`npx prisma migrate deploy`
7. Додайте початкові дані (категорії, товари, покупці, замовлення, відгуки):  
`npm run seed`
8. Застосуйте міграції до тестової бази (потрібно один раз перед запуском тестів):  
`npm run test:db:migrate`  
(у Windows PowerShell команду з `package.json` потрібно виконати так:  
`$env:DATABASE_URL="postgresql://postgres:postgres@localhost:5433/shop_test?schema=public"; npx prisma migrate deploy`)

## Запуск застосунку

- Локально, демонстраційний скрипт:  
`npm start`
- У Docker (збирає образ застосунку, чекає готовності бази, застосовує міграції та запускає демонстраційний скрипт):  
`docker compose up --build`  
Перегляд журналу застосунку: `docker compose logs app`. Після виконання демонстраційного скрипту контейнер `app` завершується, це нормально.

## Запуск тестів

- Усі тести:  
`npm test`
- Лише unit-тести:  
`npm run test:unit`
- Лише інтеграційні тести:  
`npm run test:integration`
- Конкретний файл:  
`npx vitest run tests/integration/listGoodsByCategory.test.ts`
- Покриття коду тестами:  
`npm run test:coverage`
- Перевірка типів TypeScript:  
`npm run typecheck`

## Огляд структури проєкту

```
.
├── prisma/            схема бази, міграції, seed.ts
├── src/
│   ├── validators/    перевірка вхідних даних
│   ├── services/      бізнес-логіка та транзакції
│   ├── repositories/  запити до бази
│   ├── db.ts          підключення до PostgreSQL
│   ├── errors.ts      класи помилок
│   └── main.ts        демонстраційний скрипт
├── tests/
│   ├── unit/          тести валідаторів
│   └── integration/   тести сценаріїв на реальній базі
├── docs/              schema.md, queries.md
├── docker/initdb/     створення тестової бази
├── Dockerfile
├── docker-compose.yml
└── CONTRIBUTIONS.md   внесок кожного учасника
```

Застосунок має три шари. **Валідатор** перевіряє вхідні дані без звернення до бази й кидає `ValidationError`. **Сервіс** відкриває транзакцію (`prisma.$transaction`), перевіряє бізнес-правила й викликає репозиторії. **Репозиторій** містить по одному запиту до бази на функцію. Якщо всередині транзакції виникає помилка, всі зміни скасовуються (ROLLBACK).

## Призначення основних каталогів і файлів

- **prisma/** містить схему бази даних та міграції для створення й оновлення її структури.
- **src/repositories/** містить функції безпосередньої взаємодії з базою даних. Наприклад отримання, створення, оновлення та видалення записів. 
- **src/services/** містить бізнес-логіку сценаріїв, перевірки умов виконання операцій та роботу з транзакціями.
- **src/validators/** містить функції перевірки вхідних даних перед виконанням операцій.
- **src/db.ts** налаштовує підключення до PostgreSQL та створює екземпляр Prisma Client.
- **src/errors.ts** містить класи помилок, які використовуються в різних сценаріях.
- **src/main.ts** точка входу демонстраційного скрипту, який запускає реалізовані сценарії та виводить результати їх виконання.
- **tests/unit/** містить модульні тести валідаторів вхідних даних (без бази даних).
- **tests/integration/** містить інтеграційні тести сценаріїв і запитів на окремій тестовій базі `shop_test`, зокрема перевірку відкату транзакцій.
- **docs/** містить опис схеми бази даних (`schema.md`) та аналітичних запитів (`queries.md`).
- **docker/** містить файли початкової ініціалізації бази даних.
- **generated/prisma/** містить згенерований Prisma Client.

## Приклади використання

Для демонстрації реалізованих сценаріїв використовується файл `src/main.ts`.

Для запуску демонстраційного скрипту:  
`npm start`

```
=== 1. Create a good with its category
{
  "goodId": 30,
  "categoryId": 12,
  "goodName": "Demo good 1797583535981",
  "goodPrice": "199.99",
  "goodDescription": null,
  "goodQuantity": 5,
  "goodStatus": "In Stock",
  "isDeleted": false,
  "createdAt": "2026-12-18T08:45:36.055Z",
  "updatedAt": "2026-12-18T08:45:36.055Z",
  "category": {
    "categoryId": 12,
    "categoryName": "Demo category",
    "description": "Created by the demo script",
    "createdAt": "2026-12-18T08:45:36.019Z"
  }
}
```

```
=== 9. Least purchased goods
[
  {
    "goodId": 30,
    "goodName": "Demo good 1797583535981",
    "total_quantity": 0,
    "purchase_status": "Never purchased"
  }
]
```
```
=== 12. Soft delete good 30
{
  "goodId": 30,
  "categoryId": 12,
  "goodName": "Demo good 1797583535981",
  "goodPrice": "249.99",
  "goodDescription": null,
  "goodQuantity": 5,
  "goodStatus": "In Stock",
  "isDeleted": true,
  "createdAt": "2026-12-18T08:45:36.055Z",
  "updatedAt": "2026-12-18T08:45:36.232Z"
}
```

## Документація

- [docs/schema.md](docs/schema.md): схема бази даних, ER-діаграма, проєктні рішення.
- [docs/queries.md](docs/queries.md): опис запитів, особливо аналітичних.
- [CONTRIBUTIONS.md](CONTRIBUTIONS.md): внесок кожного учасника.
