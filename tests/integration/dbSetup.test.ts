import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "../../src/db";
import { resetDb } from "../helpers";

beforeEach(resetDb);
afterAll(() => prisma.$disconnect());

describe("test database setup", () => {
  it("is connected to the shop_test database", async () => {
    const rows = await prisma.$queryRaw<{ db: string }[]>`SELECT current_database() AS db`;
    expect(rows[0].db).toBe("shop_test");
  });

  it("resetDb leaves the tables empty", async () => {
    await prisma.category.create({ data: { categoryName: "Тест" } });
    await resetDb();
    expect(await prisma.category.count()).toBe(0);
  });

  it("CHECK constraint rejects a negative stock quantity", async () => {
    const category = await prisma.category.create({ data: { categoryName: "Тест" } });
    await expect(
      prisma.good.create({
        data: { categoryId: category.categoryId, goodName: "Товар", goodPrice: 10, goodQuantity: -5 },
      }),
    ).rejects.toThrow();
  });
});