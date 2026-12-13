import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "../../src/db";
import { ConcurrentUpdateError, NotFoundError, ValidationError } from "../../src/errors";
import { createGoodWithCategory, updateGood } from "../../src/services/goodService";
import { resetDb } from "../helpers";

beforeEach(resetDb);
afterAll(() => prisma.$disconnect());

// Створює товар, з яким працюють тести (кількість 5, ціна 100)
const createTestGood = (override = {}) =>
  createGoodWithCategory({
    categoryName: "Книги",
    goodName: "Кобзар",
    goodPrice: 100,
    goodQuantity: 5,
    ...override,
  });

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe("updateGood", () => {
  it("updates the price and refreshes updatedAt", async () => {
    const good = await createTestGood();
    await pause(10); // щоб новий updatedAt точно відрізнявся

    const updated = await updateGood({
      goodId: good.goodId,
      expectedUpdatedAt: good.updatedAt,
      newPrice: 200,
    });

    expect(updated?.goodPrice.toFixed(2)).toBe("200.00");
    expect(updated?.goodQuantity).toBe(5); // кількість не чіпали
    expect(updated?.updatedAt.getTime()).toBeGreaterThan(good.updatedAt.getTime());
    expect(updated?.category.categoryName).toBe("Книги"); // повертається з категорією
  });

  it("sets status 'Out of Stock' when quantity becomes 0 (trigger)", async () => {
    const good = await createTestGood();

    const updated = await updateGood({
      goodId: good.goodId,
      expectedUpdatedAt: good.updatedAt,
      newQuantity: 0,
    });

    expect(updated?.goodQuantity).toBe(0);
    expect(updated?.goodStatus).toBe("Out of Stock");
    expect(updated?.goodPrice.toFixed(2)).toBe("100.00"); // ціну не чіпали
  });

  it("sets status 'In Stock' when quantity grows from 0", async () => {
    const good = await createTestGood({ goodQuantity: 0 });
    expect(good.goodStatus).toBe("Out of Stock");

    const updated = await updateGood({
      goodId: good.goodId,
      expectedUpdatedAt: good.updatedAt,
      newQuantity: 7,
    });

    expect(updated?.goodQuantity).toBe(7);
    expect(updated?.goodStatus).toBe("In Stock");
  });

  it("throws NotFoundError if the good does not exist", async () => {
    await expect(
      updateGood({ goodId: 999999, expectedUpdatedAt: new Date(), newPrice: 10 }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it("throws ValidationError and changes nothing if no new values are given", async () => {
    const good = await createTestGood();

    await expect(
      updateGood({ goodId: good.goodId, expectedUpdatedAt: good.updatedAt }),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it("throws ConcurrentUpdateError for an outdated updatedAt and changes nothing", async () => {
    const good = await createTestGood();
    const outdated = new Date(good.updatedAt.getTime() - 60_000); // «стара» версія

    await expect(
      updateGood({ goodId: good.goodId, expectedUpdatedAt: outdated, newPrice: 999 }),
    ).rejects.toBeInstanceOf(ConcurrentUpdateError);

    const stored = await prisma.good.findUnique({ where: { goodId: good.goodId } });
    expect(stored?.goodPrice.toFixed(2)).toBe("100.00"); // ціна не змінилась
  });

  it("does not let the second user overwrite the first one (lost update)", async () => {
    const good = await createTestGood();
    const seenByBoth = good.updatedAt; // обидва користувачі відкрили товар у цей момент

    // Перший зберігає змін
    await updateGood({ goodId: good.goodId, expectedUpdatedAt: seenByBoth, newPrice: 150 });

    // Другий зберігає зі старою версією: має отримати конфлікт
    await expect(
      updateGood({ goodId: good.goodId, expectedUpdatedAt: seenByBoth, newPrice: 250 }),
    ).rejects.toBeInstanceOf(ConcurrentUpdateError);

    // У базі лишилась зміна першого, а не другого
    const stored = await prisma.good.findUnique({ where: { goodId: good.goodId } });
    expect(stored?.goodPrice.toFixed(2)).toBe("150.00");
  });

  it("lets only one of two simultaneous updates win (race condition)", async () => {
    const good = await createTestGood();

    // Обидва запити стартують одночасно зі ТІЄЮ САМОЮ версією товару
    const results = await Promise.allSettled([
      updateGood({ goodId: good.goodId, expectedUpdatedAt: good.updatedAt, newPrice: 111 }),
      updateGood({ goodId: good.goodId, expectedUpdatedAt: good.updatedAt, newPrice: 222 }),
    ]);

    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r): r is PromiseRejectedResult => r.status === "rejected");

    expect(fulfilled).toHaveLength(1); // рівно один виграв
    expect(rejected).toHaveLength(1); // рівно один програв
    expect(rejected[0].reason).toBeInstanceOf(ConcurrentUpdateError);

    // У базі ціна переможця, а не якась проміжна
    const stored = await prisma.good.findUnique({ where: { goodId: good.goodId } });
    expect([111, 222]).toContain(Number(stored?.goodPrice));
  });
});