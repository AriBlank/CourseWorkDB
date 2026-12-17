import { beforeEach, describe, expect, it } from "vitest";
import { prisma } from "../../src/db";
import { ValidationError } from "../../src/errors";
import { getTopGoodsByCategory } from "../../src/services/analyticsService";
import { resetDb } from "../helpers";

async function addItem(
  orderId: number,
  goodId: number,
  quantity: number,
  priceAtPurchase: number,
) {
  await prisma.orderItem.create({
    data: { orderId, goodId, quantity, priceAtPurchase },
  });
}

async function seedAnalyticsData() {
  const books = await prisma.category.create({ data: { categoryName: "Books" } });
  const toys = await prisma.category.create({ data: { categoryName: "Toys" } });

  const makeGood = (categoryId: number, goodName: string, isDeleted = false) =>
    prisma.good.create({
      data: { categoryId, goodName, goodPrice: 100, goodQuantity: 10, isDeleted },
    });

  const b1 = await makeGood(books.categoryId, "B1");
  const b2 = await makeGood(books.categoryId, "B2");
  const b3 = await makeGood(books.categoryId, "B3");
  const b4 = await makeGood(books.categoryId, "B4");
  const b5 = await makeGood(books.categoryId, "B5", true);
  const t1 = await makeGood(toys.categoryId, "T1");

  const customer = await prisma.customer.create({
    data: {
      firstName: "Test",
      lastName: "User",
      email: "analytics@example.com",
      passwordHash: "hash",
    },
  });

  const makeOrder = (orderStatus: string) =>
    prisma.order.create({
      data: {
        customerId: customer.customerId,
        orderDate: new Date("2026-06-01T10:00:00Z"),
        orderStatus,
        orderDeliveryPlace: "Kyiv",
      },
    });

  const o1 = await makeOrder("Completed");
  const o2 = await makeOrder("Completed");
  const o3 = await makeOrder("Pending");

  await addItem(o1.orderId, b1.goodId, 2, 100);
  await addItem(o1.orderId, b2.goodId, 1, 300);
  await addItem(o1.orderId, t1.goodId, 3, 50);
  await addItem(o1.orderId, b5.goodId, 1, 9999);
  await addItem(o2.orderId, b1.goodId, 1, 100);
  await addItem(o2.orderId, b3.goodId, 1, 250);
  await addItem(o2.orderId, b4.goodId, 1, 10);
  await addItem(o3.orderId, b4.goodId, 100, 1000);
}

describe("getTopGoodsByCategory", () => {
  beforeEach(async () => {
    await resetDb();
  });

  it("returns the top 3 goods per category with correct revenue and ranks", async () => {
    await seedAnalyticsData();

    const rows = await getTopGoodsByCategory({});

    const books = rows.filter((r) => r.categoryName === "Books");
    const toys = rows.filter((r) => r.categoryName === "Toys");

    expect(books.map((r) => r.goodName)).toEqual(["B1", "B2", "B3"]);
    expect(books.map((r) => r.revenue)).toEqual([300, 300, 250]);
    expect(books.map((r) => r.rankInCategory)).toEqual([1, 2, 3]);
    expect(toys.map((r) => r.goodName)).toEqual(["T1"]);
    expect(toys[0].revenue).toBe(150);
    expect(rows).toHaveLength(4);
  });

  it("limits the result to topN goods per category", async () => {
    await seedAnalyticsData();

    const rows = await getTopGoodsByCategory({ topN: 2 });

    const books = rows.filter((r) => r.categoryName === "Books");
    expect(books.map((r) => r.goodName)).toEqual(["B1", "B2"]);
  });

  it("breaks revenue ties by goodId", async () => {
    await seedAnalyticsData();

    const rows = await getTopGoodsByCategory({ topN: 1 });

    const books = rows.filter((r) => r.categoryName === "Books");
    expect(books.map((r) => r.goodName)).toEqual(["B1"]);
  });

  it("ignores orders that are not Completed", async () => {
    await seedAnalyticsData();

    const rows = await getTopGoodsByCategory({ topN: 10 });

    const b4 = rows.find((r) => r.goodName === "B4");
    expect(b4?.revenue).toBe(10);
  });

  it("ignores soft-deleted goods", async () => {
    await seedAnalyticsData();

    const rows = await getTopGoodsByCategory({ topN: 10 });

    expect(rows.some((r) => r.goodName === "B5")).toBe(false);
  });

  it("returns an empty array when there are no completed orders", async () => {
    const rows = await getTopGoodsByCategory({});

    expect(rows).toEqual([]);
  });

  it.each([0, 11, 1.5, -1])("throws ValidationError for topN = %s", async (topN) => {
    await expect(getTopGoodsByCategory({ topN })).rejects.toBeInstanceOf(
      ValidationError,
    );
  });
});