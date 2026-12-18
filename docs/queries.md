# Аналітичний запит 1: Виявлення товарів з найменшою або нульовою кількістю замовлених одиниць

## **Бізнес-питання:**

Які товари взагалі не зустрічаються в позиціях замовлень та не приносять продажу, і які мають найменшу сумарну кількість замовлених одиниць?

## **SQL-запит**

```postgresql
WITH product_sales AS (
    SELECT
        g."goodId",
        g."goodName",
        COALESCE(SUM(oi.quantity), 0) AS total_quantity
    FROM "goods" g
    LEFT JOIN "order_items" oi
        ON g."goodId" = oi."goodId"
    WHERE g."isDeleted" = false
    GROUP BY g."goodId", g."goodName"
),
min_sales AS (
    SELECT MIN(total_quantity) AS min_quantity
    FROM product_sales
    WHERE total_quantity > 0
)
SELECT
    ps."goodId",
    ps."goodName",
    ps.total_quantity,
    CASE
        WHEN ps.total_quantity = 0 THEN 'Never purchased'
        ELSE 'Least purchased'
    END AS purchase_status
FROM product_sales ps
WHERE
    ps.total_quantity = 0
    OR ps.total_quantity = (SELECT min_quantity FROM min_sales)
ORDER BY ps.total_quantity;
```

## **Пояснення:**

- З'єднання таблиць *goods* та *order_items* за допомогою `LEFT JOIN` для отримання інформації про всі товари та відповідні позиції замовлень.
- Фільтрація видалених товарів за допомогою умови `isDeleted = false`
- Групування даних за товаром (goodId, goodName) для обчислення кількості проданих одиниць кожного товару окремо
- Обчислення загальної кількості замовлених одиниць за допомогою `SUM(oi.quantity)`
- Функція `COALESCE` змінює значення NULL на 0 для товарів, які не мають жодної позиції у замовленнях, тобто коли результат SUM дорівнює NULL
- Формування проміжного результату *product_sales*, який містить ID товару, його назву та загальну кількість проданих
- Визначення мінімальної кількості замовлених одиниць серед товарів, які хоча б один раз зустрічалися в замовленнях за допомогою `CTE min_sales` та функції `MIN()`. Товари з нульовим продажем не входять до цього розрахунку
- Визначення статусу товару за допомогою `CASE`. Якщо товар ні разу не купили - статус *Never purchased*, усі інші - *Least purchased*
- Фільтрація результатів для двох груп товарів, тих які ні разу не купили та тих які купили найменшу кількість разів
- Сортування результатів за кількістю продажів у порядку зростання за допомогою `ORDER BY total_quantity`

## **Поза обсягом**

Запит враховує усі записи з order_items незалежно від статусу самого замовлення. Замовлення зі статусом "Скасовано" також потрапляють під розрахунок

## Приклад виводу
| goodId | goodName | total_quantity | purchase_status |
|--------|----------|----------------|-----------------|
| 42 | Demo good 1797519969351 | 0 | Never purchased |
| 14 | Samsung Galaxy Buds2 | 4 | Least purchased |
| 20 | Електрочайник Philips | 4 | Least purchased |

# Аналітичний запит 2: Топ-3 товари в кожній категорії за виручкою

## **Бізнес-питання:**

Які товари приносять найбільше виручки в кожній категорії?

## **SQL-запит**

```postgresql
WITH revenue_per_good AS (
    SELECT
        c."categoryId",
        c."categoryName",
        g."goodId",
        g."goodName",
        SUM(oi.quantity * oi."priceAtPurchase") AS revenue
    FROM order_items oi
        JOIN orders o ON o."orderId" = oi."orderId"
        JOIN goods g ON g."goodId" = oi."goodId"
        JOIN categories c ON c."categoryId" = g."categoryId"
    WHERE o."orderStatus" = 'Completed'
      AND g."isDeleted" = false
    GROUP BY c."categoryId", c."categoryName", g."goodId", g."goodName"
    HAVING SUM(oi.quantity * oi."priceAtPurchase") > 0
),
ranked AS (
    SELECT
        r.*,
        ROW_NUMBER() OVER (
            PARTITION BY r."categoryId"
            ORDER BY r.revenue DESC, r."goodId"
        ) AS rank_in_category
    FROM revenue_per_good r
)
SELECT "categoryName", "goodName", revenue, rank_in_category
FROM ranked
WHERE rank_in_category <= 3
ORDER BY "categoryName", rank_in_category;
```

## **Пояснення:**

- Блок `revenue_per_good` (CTE) рахує виручку кожного товару: для кожної позиції замовлення береться добуток `quantity * priceAtPurchase`, а `SUM` складає їх по товару. Використовується `priceAtPurchase` (ціна на момент покупки), а не поточна ціна товару, бо ціна могла змінитись після продажу.
- Таблиці *order_items*, *orders*, *goods* та *categories* з'єднуються за допомогою трьох `JOIN`. З *orders* береться статус замовлення, з *goods* назва товару та ознака видалення, з *categories* назва категорії.
- Умова `WHERE` залишає лише позиції із завершених замовлень (`orderStatus = 'Completed'`) та лише не видалені товари (`isDeleted = false`).
- `GROUP BY` об'єднує всі позиції одного товару в один рядок, щоб `SUM` рахувалась для кожного товару окремо.
- `HAVING SUM(...) > 0` відсіює групи з нульовою виручкою.
- Блок `ranked` (CTE) нумерує товари всередині кожної категорії віконною функцією `ROW_NUMBER() OVER (PARTITION BY categoryId ORDER BY revenue DESC, goodId)`. `PARTITION BY` розбиває рядки на категорії та нумерує кожну окремо, `ORDER BY revenue DESC` ставить на перше місце товар з найбільшою виручкою, а другий ключ `goodId` робить порядок однозначним при однаковій виручці.
- Фінальний `SELECT` залишає товари з `rank_in_category <= 3`, тобто топ-3 у кожній категорії. Фільтр винесено у зовнішній запит, оскільки `WHERE` виконується раніше за віконні функції. `LIMIT 3` не підходить, бо обмежив би загальну кількість рядків, а не кількість у кожній категорії.
- Результат сортується за назвою категорії та місцем у категорії.
- У коді число `3` передається параметром `topN` (за замовчуванням 3, дозволено від 1 до 10) через `$queryRaw`, що виключає SQL-ін'єкції.

## **Поза обсягом**

Запит враховує лише замовлення зі статусом `Completed`. Категорії, у яких жоден товар не продавався, у результат не потрапляють. Якщо в категорії менше трьох проданих товарів, повертається стільки, скільки є.

## Приклад виводу
| categoryName | goodName | revenue | rank_in_category |
|--------------|----------|---------|------------------|
| Ігри та консолі | Xbox Series X | 372958.90 | 1 |
| Ігри та консолі | Nintendo Switch OLED | 257840.86 | 2 |
| Ігри та консолі | PlayStation 5 | 95515.06 | 3 |
| Книги | Дизайн даних у highload-системах | 12534.57 | 1 |
| Книги | Чистий код | 10425.33 | 2 |
| Книги | SQL для початківців | 5888.73 | 3 |

# Прості SELECT-запити

Прості запити не є аналітичними, тому тут наведено лише їхню суть. Реалізація знаходиться у `src/repositories/` і `src/services/`, перевірка в `tests/integration/`.

| Функція | Що повертає | Основні конструкції |
|---|---|---|
| `listGoodsByCategory` | сторінка не видалених товарів категорії та загальна кількість | `WHERE` (категорія, `isDeleted = false`), `ORDER BY goodPrice DESC, goodId`, `LIMIT/OFFSET`, окремий `COUNT` |
| `listCustomerOrders` | сторінка замовлень клієнта з його платежами та загальна кількість | `WHERE customerId`, `JOIN` з `payments`, `ORDER BY orderDate DESC, orderId DESC`, `LIMIT/OFFSET`, `COUNT` |
| `getGoodsSortedByPrice` | сторінка не видалених товарів, відсортованих за ціною за спаданням | `WHERE isDeleted = false`, `ORDER BY goodPrice DESC`, `LIMIT/OFFSET` |
| `getActiveCustomers` | сторінка активних покупців з їхніми замовленнями | `WHERE isActive = true`, `JOIN` з `orders`, `ORDER BY createdAt DESC`, `LIMIT/OFFSET` |

Пагінація в усіх запитах: `OFFSET = (page - 1) * pageSize`, `LIMIT = pageSize`, кількість сторінок `ceil(total / pageSize)`. У запитах із двома ключами сортування другий ключ (ідентифікатор) забезпечує стабільний порядок, коли значення першого однакові.
