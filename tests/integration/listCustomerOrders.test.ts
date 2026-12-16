import { beforeEach, describe, expect, it } from "vitest";
import { prisma } from "../../src/db";
import { NotFoundError, ValidationError } from "../../src/errors";
import { listCustomerOrders } from "../../src/services/orderService";
import { resetDb } from "../helpers";

let emailCounter = 0;

async function createCustomer() {
  emailCounter += 1;
  return prisma.customer.create({
    data: {
      firstName: "Test",
      lastName: "User",
      email: `user${emailCounter}@example.com`,
      passwordHash: "hash",
    },
  });
}

async function createOrder(customerId: number, orderDate: Date) {
  return prisma.order.create({
    data: {
      customerId,
      orderDate,
      orderStatus: "Pending",
      orderDeliveryPlace: "Kyiv",
    },
  });
}

describe("listCustomerOrders", () => {
  beforeEach(async () => {
    await resetDb();
  });

  it("returns the newest orders first with correct total and totalPages", async () => {
    const customer = await createCustomer();
    const dates = [
      new Date("2026-01-01T10:00:00Z"),
      new Date("2026-01-02T10:00:00Z"),
      new Date("2026-01-03T10:00:00Z"),
      new Date("2026-01-04T10:00:00Z"),
      new Date("2026-01-05T10:00:00Z"),
    ];
    for (const d of dates) {
      await createOrder(customer.customerId, d);
    }

    const result = await listCustomerOrders({
      customerId: customer.customerId,
      page: 1,
      pageSize: 2,
    });

    expect(result.items.map((o) => o.orderDate.toISOString())).toEqual([
      dates[4].toISOString(),
      dates[3].toISOString(),
    ]);
    expect(result.total).toBe(5);
    expect(result.totalPages).toBe(3);
  });

  it("returns the remaining orders on the last page", async () => {
    const customer = await createCustomer();
    for (let i = 1; i <= 3; i++) {
      await createOrder(
        customer.customerId,
        new Date(`2026-02-0${i}T10:00:00Z`),
      );
    }

    const result = await listCustomerOrders({
      customerId: customer.customerId,
      page: 2,
      pageSize: 2,
    });

    expect(result.items).toHaveLength(1);
    expect(result.items[0].orderDate.toISOString()).toBe(
      new Date("2026-02-01T10:00:00Z").toISOString(),
    );
  });

  it("orders by orderId descending when the date is the same", async () => {
    const customer = await createCustomer();
    const sameDate = new Date("2026-03-01T10:00:00Z");
    const first = await createOrder(customer.customerId, sameDate);
    const second = await createOrder(customer.customerId, sameDate);

    const result = await listCustomerOrders({ customerId: customer.customerId });

    expect(result.items.map((o) => o.orderId)).toEqual([
      second.orderId,
      first.orderId,
    ]);
  });

  it("includes payments of each order sorted by payment date", async () => {
    const customer = await createCustomer();
    const order = await createOrder(
      customer.customerId,
      new Date("2026-04-01T10:00:00Z"),
    );
    await prisma.payment.create({
      data: {
        orderId: order.orderId,
        paymentAmount: 50,
        paymentMethod: "Card",
        paymentStatus: "Paid",
        paymentDate: new Date("2026-04-02T10:00:00Z"),
      },
    });
    await prisma.payment.create({
      data: {
        orderId: order.orderId,
        paymentAmount: 20,
        paymentMethod: "Card",
        paymentStatus: "Paid",
        paymentDate: new Date("2026-04-01T12:00:00Z"),
      },
    });

    const result = await listCustomerOrders({ customerId: customer.customerId });

    expect(result.items).toHaveLength(1);
    expect(result.items[0].payments.map((p) => Number(p.paymentAmount))).toEqual([
      20, 50,
    ]);
  });

  it("does not return orders of another customer", async () => {
    const alice = await createCustomer();
    const bob = await createCustomer();
    await createOrder(alice.customerId, new Date("2026-05-01T10:00:00Z"));
    await createOrder(bob.customerId, new Date("2026-05-02T10:00:00Z"));

    const result = await listCustomerOrders({ customerId: alice.customerId });

    expect(result.total).toBe(1);
    expect(result.items[0].customerId).toBe(alice.customerId);
  });

  it("returns empty items, total 0 and totalPages 0 for a customer without orders", async () => {
    const customer = await createCustomer();

    const result = await listCustomerOrders({ customerId: customer.customerId });

    expect(result.items).toEqual([]);
    expect(result.total).toBe(0);
    expect(result.totalPages).toBe(0);
  });

  it("throws NotFoundError for a non-existent customer", async () => {
    await expect(
      listCustomerOrders({ customerId: 999999 }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it("throws ValidationError for invalid parameters", async () => {
    await expect(
      listCustomerOrders({ customerId: 1, pageSize: 0 }),
    ).rejects.toBeInstanceOf(ValidationError);
  });
});