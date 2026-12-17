import { beforeEach, describe, expect, it } from "vitest";
import { prisma } from "../../src/db";
import { NotFoundError, ValidationError } from "../../src/errors";
import { listGoodsByCategory } from "../../src/services/goodService";
import { resetDb } from "../helpers";

async function createCategory(name: string) {
  return prisma.category.create({ data: { categoryName: name } });
}

async function createGoodInDb(
  categoryId: number,
  goodName: string,
  goodPrice: number,
) {
  return prisma.good.create({
    data: { categoryId, goodName, goodPrice, goodQuantity: 10 },
  });
}

describe("listGoodsByCategory", () => {
  beforeEach(async () => {
    await resetDb();
  });

  it("returns the most expensive goods on the first page with correct total and totalPages", async () => {
    const cat = await createCategory("Books");
    for (const [name, price] of [
      ["A", 10],
      ["B", 20],
      ["C", 30],
      ["D", 40],
      ["E", 50],
    ] as const) {
      await createGoodInDb(cat.categoryId, name, price);
    }

    const result = await listGoodsByCategory({
      categoryId: cat.categoryId,
      page: 1,
      pageSize: 2,
    });

    expect(result.items.map((g) => Number(g.goodPrice))).toEqual([50, 40]);
    expect(result.total).toBe(5);
    expect(result.totalPages).toBe(3);
    expect(result.page).toBe(1);
    expect(result.pageSize).toBe(2);
  });

  it("returns the remaining goods on the last page", async () => {
    const cat = await createCategory("Books");
    for (let i = 1; i <= 5; i++) {
      await createGoodInDb(cat.categoryId, `Good ${i}`, i * 10);
    }

    const result = await listGoodsByCategory({
      categoryId: cat.categoryId,
      page: 3,
      pageSize: 2,
    });

    expect(result.items).toHaveLength(1);
    expect(Number(result.items[0].goodPrice)).toBe(10);
  });

  it("returns an empty list for a page beyond the range, but total stays correct", async () => {
    const cat = await createCategory("Books");
    await createGoodInDb(cat.categoryId, "A", 10);
    await createGoodInDb(cat.categoryId, "B", 20);

    const result = await listGoodsByCategory({
      categoryId: cat.categoryId,
      page: 10,
      pageSize: 2,
    });

    expect(result.items).toEqual([]);
    expect(result.total).toBe(2);
  });

  it("orders goods with equal price by goodId so the order is stable", async () => {
    const cat = await createCategory("Books");
    const first = await createGoodInDb(cat.categoryId, "First", 100);
    const second = await createGoodInDb(cat.categoryId, "Second", 100);
    const third = await createGoodInDb(cat.categoryId, "Third", 100);

    const result = await listGoodsByCategory({
      categoryId: cat.categoryId,
      page: 1,
      pageSize: 10,
    });

    expect(result.items.map((g) => g.goodId)).toEqual([
      first.goodId,
      second.goodId,
      third.goodId,
    ]);
  });

  it("does not return goods from another category", async () => {
    const books = await createCategory("Books");
    const toys = await createCategory("Toys");
    await createGoodInDb(books.categoryId, "Book", 10);
    await createGoodInDb(toys.categoryId, "Toy", 99);

    const result = await listGoodsByCategory({ categoryId: books.categoryId });

    expect(result.total).toBe(1);
    expect(result.items.map((g) => g.goodName)).toEqual(["Book"]);
  });

  it("returns empty items, total 0 and totalPages 0 for an empty category", async () => {
    const cat = await createCategory("Empty");

    const result = await listGoodsByCategory({ categoryId: cat.categoryId });

    expect(result.items).toEqual([]);
    expect(result.total).toBe(0);
    expect(result.totalPages).toBe(0);
  });

  it("throws NotFoundError for a non-existent category", async () => {
    await expect(
      listGoodsByCategory({ categoryId: 999999 }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it("throws ValidationError for invalid parameters", async () => {
    await expect(
      listGoodsByCategory({ categoryId: 1, page: 0 }),
    ).rejects.toBeInstanceOf(ValidationError);
  });
});