import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "../../src/db";
import { AppError, NotFoundError, OrderNotDeletableError, ValidationError } from "../../src/errors";
import { deleteCancelledOrder } from "../../src/services/orderService";
import { resetDb } from "../helpers";

// Перемикач для тесту відкату: коли true, «видалення замовлення» удає, що нічого не видалило
const control = vi.hoisted(() => ({ forceZero: false }));

vi.mock("../../src/repositories/orderRepository", async (importOriginal) => {
  const original = await importOriginal<typeof import("../../src/repositories/orderRepository")>();
  return {
    ...original,
    deleteOrderIfCancelled: (...args: Parameters<typeof original.deleteOrderIfCancelled>) =>
      (control.forceZero
        ? Promise.resolve({ count: 0 })
        : original.deleteOrderIfCancelled(...args)) as unknown as ReturnType<
        typeof original.deleteOrderIfCancelled
      >,
  };
});

beforeEach(async () => {
  control.forceZero = false;
  await resetDb();
});
afterAll(() => prisma.$disconnect());

let counter = 0;

// Створює клієнта, 2 товари та замовлення з 2 позиціями і платежами із заданими статусами
async function createOrder(status: string, paymentStatuses: string[]) {
  counter++;

  const customer = await prisma.customer.create({
    data: { firstName: "Анна", lastName: "Тест", email: `user${counter}@example.com`, passwordHash: "hash" },
  });

  const category = await prisma.category.create({ data: { categoryName: `Категорія ${counter}` } });
  const goods = await Promise.all(
    [1, 2].map((n) =>
      prisma.good.create({
        data: { categoryId: category.categoryId, goodName: `Товар ${counter}-${n}`, goodPrice: 100, goodQuantity: 10 },
      }),
    ),
  );

  const order = await prisma.order.create({
    data: {
      customerId: customer.customerId,
      orderStatus: status,
      orderDeliveryPlace: "Київ, вул. Тестова 1",
      orderItems: {
        create: goods.map((good) => ({ goodId: good.goodId, quantity: 2, priceAtPurchase: 100 })),
      },
      payments: {
        create: paymentStatuses.map((paymentStatus) => ({
          paymentAmount: 400,
          paymentMethod: "Card",
          paymentStatus,
        })),
      },
    },
  });

  return order;
}

describe("deleteCancelledOrder", () => {
  it("deletes a cancelled order with its items and payments and returns a report", async () => {
    const order = await createOrder("Cancelled", ["Refunded", "Failed"]);

    const report = await deleteCancelledOrder({ orderId: order.orderId });

    expect(report).toEqual({ orderId: order.orderId, deletedItems: 2, deletedPayments: 2 });

    expect(await prisma.order.count()).toBe(0);
    expect(await prisma.orderItem.count()).toBe(0);
    expect(await prisma.payment.count()).toBe(0);

    // клієнт і товари залишились
    expect(await prisma.customer.count()).toBe(1);
    expect(await prisma.good.count()).toBe(2);
  });

  it("throws NotFoundError if the order does not exist", async () => {
    await expect(deleteCancelledOrder({ orderId: 999999 })).rejects.toBeInstanceOf(NotFoundError);
  });

  it("throws ValidationError for an invalid id", async () => {
    await expect(deleteCancelledOrder({ orderId: -1 })).rejects.toBeInstanceOf(ValidationError);
  });

  it("refuses to delete an order that is not cancelled and changes nothing", async () => {
    const order = await createOrder("Pending", ["Pending"]);

    await expect(deleteCancelledOrder({ orderId: order.orderId })).rejects.toBeInstanceOf(
      OrderNotDeletableError,
    );

    expect(await prisma.order.count()).toBe(1);
    expect(await prisma.orderItem.count()).toBe(2);
    expect(await prisma.payment.count()).toBe(1);
  });

  it("refuses to delete a cancelled order that has a paid payment", async () => {
    const order = await createOrder("Cancelled", ["Paid", "Refunded"]);

    await expect(deleteCancelledOrder({ orderId: order.orderId })).rejects.toBeInstanceOf(
      OrderNotDeletableError,
    );

    expect(await prisma.order.count()).toBe(1);
    expect(await prisma.payment.count()).toBe(2);
  });

  it("rolls back the deleted payments if the order delete fails (status changed meanwhile)", async () => {
    const order = await createOrder("Cancelled", ["Refunded", "Failed"]);

    // Імітуємо ситуацію: поки ми працювали, хтось змінив статус, і видалення замовлення нічого не зачепило
    control.forceZero = true;

    await expect(deleteCancelledOrder({ orderId: order.orderId })).rejects.toBeInstanceOf(
      OrderNotDeletableError,
    );

    // Платежі, які сервіс уже видалив на попередньому кроці, мають повернутися
    expect(await prisma.payment.count()).toBe(2);
    expect(await prisma.order.count()).toBe(1);
    expect(await prisma.orderItem.count()).toBe(2);
  });

  it("lets only one of two simultaneous deletions succeed", async () => {
    const order = await createOrder("Cancelled", ["Refunded"]);

    const results = await Promise.allSettled([
      deleteCancelledOrder({ orderId: order.orderId }),
      deleteCancelledOrder({ orderId: order.orderId }),
    ]);

    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r): r is PromiseRejectedResult => r.status === "rejected");

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    // другий отримує або «не знайдено», або «не можна видалити», залежно від того, хто встиг раніше
    expect(rejected[0].reason).toBeInstanceOf(AppError);

    expect(await prisma.order.count()).toBe(0);
  });
});