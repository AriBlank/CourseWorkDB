import {
    afterAll, afterEach, beforeEach,
    describe, expect, it
} from "vitest";
import { randomUUID } from "node:crypto";
import { Prisma } from "../../generated/prisma/client";

import { prisma } from "../../src/db.js";
import { createOrderWithPayment } from "../../src/services/orderPaymentService.js";
import { createOrderRecord, 
        decreaseGoodQuantity
} from "../../src/repositories/orderPaymentRepository.js";
import { CustomerInactiveError, ValidationError } from "../../src/errors.js";
import type { CreateOrderInput } from "../../src/validators/orderPaymentValidator.js";

//змінні для тест даних
let customerId: number;
let categoryId: number;
let goodId: number;
let orderInput: CreateOrderInput;

//підготовка даних. виконується перед кожним тестом
beforeEach(async () => {
    //створює унікальний ідентифікатор для кожного тесту
    const suffix = randomUUID();

    //створення категорії та запис у бд
    const category = await prisma.category.create({
        data: { categoryName: `Test category ${suffix}` }
    });
    categoryId = category.categoryId;

    //створення користувача
    const customer = await prisma.customer.create({
        data: {
            firstName: "Test",
            lastName: "Customer",
            email: `test-${suffix}@example.com`,
            passwordHash: "test-password-hash"
        }
    });
    customerId = customer.customerId;

    //створення товару
    const good = await prisma.good.create({
        data: {
            categoryId,
            goodName: `Test good ${suffix}`,
            goodPrice: "25.50",
            goodQuantity: 10
        }
    });
    goodId = good.goodId;

    //створення об'єкта який вміщає в себе інформацію про створені дані для тесту
    orderInput = {
        customerId,
        orderDeliveryPlace: "Kyiv",
        paymentMethod: "Card",
        items: [{ goodId, quantity: 2 }]
    };
});

//очищення даних після кожного тесту
afterEach(async () => {
    const orders = await prisma.order.findMany({
        where: { customerId },
        select: { orderId: true }
    });

    const orderIds = orders.map(order => order.orderId);

    await prisma.payment.deleteMany({
        where: { orderId: { in: orderIds } }
    });
    await prisma.order.deleteMany({ where: { customerId } });
    await prisma.review.deleteMany({ where: { customerId } });
    await prisma.review.deleteMany({ where: { goodId } });
    await prisma.good.deleteMany({ where: { goodId } });
    await prisma.customer.deleteMany({ where: { customerId } });
    await prisma.category.deleteMany({ where: { categoryId } });
});

//від'єднання прізми від бд. виконується після всіх тестів
afterAll(async () => {
    await prisma.$disconnect();
});

//група тестів для createOrderWithPayment
describe("createOrderWithPayment", () => {
    //успішне створення замовлення
    it("creates order with items and payment", async () => {
        const result = await createOrderWithPayment(orderInput);

        expect(result.customer.customerId).toBe(customerId);
        expect(result.orderItems).toHaveLength(1);
        expect(result.orderItems[0].good.goodId).toBe(goodId);
        expect(result.orderItems[0].quantity).toBe(2);
        expect(result.payments).toHaveLength(1);
        expect(result.payments[0].paymentAmount.toNumber()).toBe(51);
        expect(result.payments[0].paymentStatus).toBe("Pending");

        //перевірка зменшення кількості товару
        const updatedGood = await prisma.good.findUnique({
            where: { goodId }
        });

        expect(updatedGood?.goodQuantity).toBe(8);
    });
    
    //повернення помилки при неактивному користувачі. зміна статуса користувача на неактивний
    it("rejects inactive customer", async () => {
        await prisma.customer.update({
            where: { customerId },
            data: { isActive: false }
        });

        await expect(createOrderWithPayment(orderInput))
            .rejects.toBeInstanceOf(CustomerInactiveError);
    });

    //створення масиву з функціями для помилок
    const invalidCases: [string, () => Promise<void>][] = [
        ["out of stock good", async () => {
            await prisma.good.update({
                where: { goodId }, data: { goodQuantity: 0 }
            });
        }],
        ["insufficient quantity", async () => {
            await prisma.good.update({
                where: { goodId }, data: { goodQuantity: 1 }
            });
        }],
        ["empty items", async () => {
            orderInput.items = [];
        }]
    ];

    //запуск шаблону для кожної функції з масиву
    it.each(invalidCases)("rejects %s", async (_, prepare) => {
        await prepare();

        await expect(createOrderWithPayment(orderInput))
            .rejects.toBeInstanceOf(ValidationError);
    });

    //відкат транзакції через помилку під час запису даних до бд
    it("rolls back order and stock changes if payment creation fails", async () => {
        await expect(
            prisma.$transaction(async tx => {

                //зменшення кількості товару
                await decreaseGoodQuantity(tx, goodId, 1);

                //спроба створення замовлення з помилковою сумою оплати
                return createOrderRecord(tx, {
                    customerId,
                    orderDeliveryPlace: "Kyiv",
                    paymentMethod: "Card",
                    totalAmount: new Prisma.Decimal("-1"),
                    items: [{
                        goodId,
                        quantity: 1,
                        priceAtPurchase: new Prisma.Decimal("25.50")
                    }]
                });
            })
        ).rejects.toThrow();

        //очікування відсутності замовлень
        expect(await prisma.order.count({
            where: { customerId }
        })).toBe(0);

        //очікування відсутності позицій замовлення
        expect(await prisma.orderItem.count({
            where: {
                order: {
                    is: { customerId }
                }
            }
        })).toBe(0);

        //очікування відсутності записів про оплату
        expect(await prisma.payment.count({
            where: {
                order: {
                    is: { customerId }
                }
            }
        })).toBe(0);

        //перевірка відкату зменшення кількості товару
        const good = await prisma.good.findUnique({
            where: { goodId }
        });

        expect(good?.goodQuantity).toBe(10);
    });
});
