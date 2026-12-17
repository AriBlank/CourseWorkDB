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