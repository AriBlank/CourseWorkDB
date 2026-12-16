import {
    afterAll, afterEach, beforeEach,
    describe, expect, it
} from "vitest";

import { randomUUID } from "node:crypto";

import { prisma } from "../../src/db.js";
import { softDeleteGoodById } from "../../src/services/goodSoftDeleteService.js";
import {
    NotFoundError,
    ValidationError
} from "../../src/errors.js";

//змінні для тестових даних
let goodId: number;
let categoryId: number;


//підготовка даних перед кожним тестом
beforeEach(async () => {
    const suffix = randomUUID();

    //створення категорії
    const category = await prisma.category.create({
        data: {
            categoryName: `Test category ${suffix}`
        }
    });

    categoryId = category.categoryId;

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
});


//очищення даних після кожного тесту
afterEach(async () => {
    await prisma.review.deleteMany({
        where: { goodId }
    });

    await prisma.orderItem.deleteMany({
        where: { goodId }
    });

    await prisma.good.deleteMany({
        where: { goodId }
    });

    await prisma.category.deleteMany({
        where: { categoryId }
    });
});


//від'єднання прізми від бд
afterAll(async () => {
    await prisma.$disconnect();
});


//група тестів для softDeleteGoodById
describe("softDeleteGoodById", () => {

    //успішний софт деліт товару
    it("soft deletes a good", async () => {
        const result = await softDeleteGoodById({ goodId });

        expect(result?.isDeleted).toBe(true);

        //перевірка що товар залишився в бд
        const savedGood = await prisma.good.findUnique({
            where: { goodId }
        });

        expect(savedGood).not.toBeNull();
        expect(savedGood?.isDeleted).toBe(true);
    });


    //товар не існує
    it("rejects if good does not exist", async () => {
        await prisma.good.delete({
            where: { goodId }
        });

        await expect(softDeleteGoodById({ goodId }))
            .rejects.toBeInstanceOf(NotFoundError);
    });


    //товар вже видалений
    it("rejects if good is already deleted", async () => {
        await softDeleteGoodById({ goodId });

        await expect(softDeleteGoodById({ goodId }))
            .rejects.toBeInstanceOf(NotFoundError);
    });


    //неправильний ID
    it("rejects invalid good ID", async () => {
        await expect(softDeleteGoodById({ goodId: 0 }))
            .rejects.toBeInstanceOf(ValidationError);
    });
});