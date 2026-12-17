import {
    afterAll, afterEach, beforeEach,
    describe, expect, it
} from "vitest";

import { randomUUID } from "node:crypto";

import { prisma } from "../../src/db.js";
import { getGoodsSortedByPrice } from "../../src/services/goodQueryService.js";

// змінні для тестових даних
let categoryId: number;
let goodIds: number[] = [];

// підготовка даних перед кожним тестом
beforeEach(async () => {
    const suffix = randomUUID();

    // створення категорії
    const category = await prisma.category.create({
        data: {
            categoryName: `Test category ${suffix}`
        }
    });

    categoryId = category.categoryId;

    // створення товарів з різними цінами
    const goods = await prisma.good.createManyAndReturn({
        data: [
            {
                categoryId,
                goodName: `Cheap good ${suffix}`,
                goodPrice: "10.00",
                goodQuantity: 5
            },
            {
                categoryId,
                goodName: `Expensive good ${suffix}`,
                goodPrice: "100.00",
                goodQuantity: 5
            },
            {
                categoryId,
                goodName: `Medium good ${suffix}`,
                goodPrice: "50.00",
                goodQuantity: 5
            }
        ]
    });

    goodIds = goods.map(good => good.goodId);
});

// очищення даних після кожного тесту
afterEach(async () => {
    await prisma.review.deleteMany({
        where: { goodId: { in: goodIds } }
    });

    await prisma.orderItem.deleteMany({
        where: { goodId: { in: goodIds } }
    });

    await prisma.good.deleteMany({
        where: { goodId: { in: goodIds } }
    });

    await prisma.category.deleteMany({
        where: { categoryId }
    });
});

// від'єднання Prisma від БД
afterAll(async () => {
    await prisma.$disconnect();
});

// група тестів для getGoodsSortedByPrice
describe("getGoodsSortedByPrice", () => {

    // перевірка сортування товарів за спаданням ціни
    it("returns goods sorted by price descending", async () => {
        const result = await getGoodsSortedByPrice({
            page: 1,
            pageSize: 10
        });

        const testGoods = result.filter(good =>
            goodIds.includes(good.goodId)
        );

        expect(testGoods).toHaveLength(3);

        expect(
            testGoods.map(good => good.goodPrice.toNumber())
        ).toEqual([100, 50, 10]);
    });

    // перевірка пагінації
    it("returns only goods from requested page", async () => {
        const firstPage = await getGoodsSortedByPrice({
            page: 1,
            pageSize: 2
        });

        const testGoods = firstPage.filter(good =>
            goodIds.includes(good.goodId)
        );

        expect(testGoods).toHaveLength(2);

        expect(
            testGoods.map(good => good.goodPrice.toNumber())
        ).toEqual([100, 50]);
    });

    // видалені товари не повинні відображатися
    it("does not return soft-deleted goods", async () => {
        await prisma.good.update({
            where: { goodId: goodIds[1] },
            data: { isDeleted: true }
        });

        const result = await getGoodsSortedByPrice({
            page: 1,
            pageSize: 10
        });

        expect(
            result.some(good => good.goodId === goodIds[1])
        ).toBe(false);
    });
});