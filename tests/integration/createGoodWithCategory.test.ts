import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "../../src/db";
import { DuplicateGoodError, ValidationError } from "../../src/errors";
import { createGoodWithCategory } from "../../src/services/goodService";
import { resetDb } from "../helpers";

beforeEach(resetDb);
afterAll(() => prisma.$disconnect());

describe("createGoodWithCategory", () => {
  it("creates a new category and a good together", async () => {
    const good = await createGoodWithCategory({
      categoryName: "Книги",
      categoryDescription: "Паперові книги",
      goodName: "SQL для початківців",
      goodPrice: 450,
      goodQuantity: 10,
    });

    // результат
    expect(good.goodId).toBeDefined();
    expect(good.goodStatus).toBe("In Stock");
    expect(good.goodPrice.toFixed(2)).toBe("450.00");
    expect(good.category.categoryName).toBe("Книги");
    expect(good.category.description).toBe("Паперові книги");
    expect(good.categoryId).toBe(good.category.categoryId);

    // стан бази
    expect(await prisma.category.count()).toBe(1);
    expect(await prisma.good.count()).toBe(1);
  });

  it("reuses an existing category instead of creating a duplicate", async () => {
    const first = await createGoodWithCategory({
      categoryName: "Книги",
      goodName: "Кобзар",
      goodPrice: 320,
      goodQuantity: 5,
    });
    const second = await createGoodWithCategory({
      categoryName: "Книги",
      goodName: "Чистий код",
      goodPrice: 690,
      goodQuantity: 5,
    });

    expect(second.categoryId).toBe(first.categoryId);
    expect(await prisma.category.count()).toBe(1);
    expect(await prisma.good.count()).toBe(2);
  });

  it("sets status 'Out of Stock' when quantity is not given", async () => {
    const good = await createGoodWithCategory({
      categoryName: "Одяг",
      goodName: "Куртка",
      goodPrice: 4999,
    });

    expect(good.goodQuantity).toBe(0);
    expect(good.goodStatus).toBe("Out of Stock");
  });

  it("rejects invalid input and writes nothing", async () => {
    await expect(
      createGoodWithCategory({
        categoryName: "Нова категорія",
        goodName: "Товар",
        goodPrice: -10,
      }),
    ).rejects.toBeInstanceOf(ValidationError);

    expect(await prisma.category.count()).toBe(0);
    expect(await prisma.good.count()).toBe(0);
  });

  it("rejects a duplicate good name in the same category (case-insensitive)", async () => {
    await createGoodWithCategory({
      categoryName: "Книги",
      goodName: "Кобзар",
      goodPrice: 320,
    });

    await expect(
      createGoodWithCategory({
        categoryName: "Книги",
        goodName: "кобзар",
        goodPrice: 400,
      }),
    ).rejects.toBeInstanceOf(DuplicateGoodError);

    expect(await prisma.good.count()).toBe(1);
  });

  it("allows the same good name in a different category", async () => {
    await createGoodWithCategory({
      categoryName: "Книги",
      goodName: "Подарунок",
      goodPrice: 100,
    });
    await createGoodWithCategory({
      categoryName: "Іграшки",
      goodName: "Подарунок",
      goodPrice: 100,
    });

    expect(await prisma.good.count()).toBe(2);
    expect(await prisma.category.count()).toBe(2);
  });

  it("rolls back the new category if the good insert fails in the database", async () => {
    // Ціна проходить наш валідатор, але не вміщається в DECIMAL(12,2):
    // помилку кидає сама база вже ПІСЛЯ створення категорії.
    await expect(
      createGoodWithCategory({
        categoryName: "Відкат",
        goodName: "Дорогий товар",
        goodPrice: 99_999_999_999,
      }),
    ).rejects.toThrow();

    // Категорії бути не має: транзакція відкотилась повністю
    expect(await prisma.category.count()).toBe(0);
    expect(await prisma.good.count()).toBe(0);
  });
});