import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";

import { prisma } from "../../src/db.js";
import { getLeastPurchasedGoods } from "../../src/services/goodPopularityService.js";
//створення змінних для тесту
let categoryId: number;
let customerId: number;

let goodIds: number[] = [];
let orderIds: number[] = [];

let neverPurchasedId: number;
let leastPurchasedId1: number;
let leastPurchasedId2: number;
let popularId: number;
let deletedId: number;

//створення товару
async function createGood(name: string, price: number, isDeleted = false) {
    const good = await prisma.good.create({
        data: {
            categoryId,
            goodName: name,
            goodPrice: price,
            isDeleted
        }
    });

    goodIds.push(good.goodId);
    return good.goodId;
}

//створення замовлення
async function createOrder(date: string) {
    const order = await prisma.order.create({
        data: {
            customerId,
            orderDate: new Date(date),
            orderStatus: "Pending",
            orderDeliveryPlace: "Test address"
        }
    });

    orderIds.push(order.orderId);
    return order.orderId;
}

//група тестів для функції getLeastPurchasedGoods
describe("getLeastPurchasedGoods", () => {
    //підготовка тестових даних
    beforeEach(async () => {
        goodIds = [];
        orderIds = [];
        //створення категорії
        const category = await prisma.category.create({
            data: {
                categoryName: `Test category ${randomUUID()}`
            }
        });

        categoryId = category.categoryId;
        //створення покупця
        const customer = await prisma.customer.create({
            data: {
                firstName: "Test",
                lastName: "Customer",
                email: `customer-${randomUUID()}@test.com`,
                passwordHash: "test-hash"
            }
        });

        customerId = customer.customerId;

        //створення товарів
        neverPurchasedId = await createGood("Never purchased", 10);
        leastPurchasedId1 = await createGood("Least purchased 1", 20);
        leastPurchasedId2 = await createGood("Least purchased 2", 30);
        popularId = await createGood("Popular", 40);
        deletedId = await createGood("Deleted", 50, true);

        //створення замовлень
        const order1 = await createOrder("2025-01-01");
        const order2 = await createOrder("2025-01-02");

        //додавання товарів до замовлень
        await prisma.orderItem.createMany({
            data: [
                { orderId: order1, goodId: leastPurchasedId1, quantity: 1, priceAtPurchase: 20 },
                { orderId: order2, goodId: leastPurchasedId1, quantity: 1, priceAtPurchase: 20 },
                { orderId: order1, goodId: leastPurchasedId2, quantity: 2, priceAtPurchase: 30 },
                { orderId: order1, goodId: popularId, quantity: 3, priceAtPurchase: 40 },
                { orderId: order2, goodId: popularId, quantity: 3, priceAtPurchase: 40 }
            ]
        });
    });
    
    //очищення бд після тестів
    afterEach(async () => {
        await prisma.orderItem.deleteMany({
            where: { orderId: { in: orderIds } }
        });

        await prisma.order.deleteMany({
            where: { orderId: { in: orderIds } }
        });

        await prisma.good.deleteMany({
            where: { goodId: { in: goodIds } }
        });

        await prisma.customer.delete({
            where: { customerId }
        });

        await prisma.category.delete({
            where: { categoryId }
        });
    });

    //товари які не купували
    it("returns goods that were never purchased", async () => {
        const result = await getLeastPurchasedGoods();

        const good = result.find(item => item.goodId === neverPurchasedId);

        expect(good?.total_quantity).toBe(0);
        expect(good?.purchase_status).toBe("Never purchased");
    });
    //товари з найменшими продажами
    it("returns all goods with the lowest positive sales quantity", async () => {
        const result = await getLeastPurchasedGoods();

        const leastGoods = result.filter(
            item => item.purchase_status === "Least purchased"
        );

        expect(leastGoods).toHaveLength(2);
        expect(leastGoods.map(item => item.total_quantity)).toEqual([2, 2]);
        expect(leastGoods.map(item => item.goodId)).toEqual(
            expect.arrayContaining([leastPurchasedId1, leastPurchasedId2])
        );
    });
    //виключення популярних і видалених товарів
    it("does not return popular or deleted goods", async () => {
        const result = await getLeastPurchasedGoods();

        const resultIds = result.map(item => item.goodId);

        expect(resultIds).not.toContain(popularId);
        expect(resultIds).not.toContain(deletedId);
    });
});