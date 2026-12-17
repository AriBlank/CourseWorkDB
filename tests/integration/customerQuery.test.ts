import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";

import { prisma } from "../../src/db.js";
import { getActiveCustomers } from "../../src/services/customerQueryService.js";

let customerIds: number[] = [];

let activeCustomerId: number;
let activeOrderId: number;

// створення тестового покупця
async function createCustomer(isActive: boolean, createdAt: Date) {
    const customer = await prisma.customer.create({
        data: {
            firstName: "Test",
            lastName: "Customer",
            email: `customer-${randomUUID()}@test.com`,
            passwordHash: "test-hash",
            isActive,
            createdAt
        }
    });

    customerIds.push(customer.customerId);

    return customer;
}

describe("getActiveCustomers", () => {
    // підготовка даних перед кожним тестом
    beforeEach(async () => {
        customerIds = [];

        //створення активного покупця
        const activeCustomer = await createCustomer(
            true,
            new Date("2025-01-01")
        );

        activeCustomerId = activeCustomer.customerId;

        //створення неактивного покупця
        const inactiveCustomer = await createCustomer(
            false,
            new Date("2025-01-02")
        );

        //створення замовлення активного покупця
        const order = await prisma.order.create({
            data: {
                customerId: activeCustomer.customerId,
                orderDate: new Date("2025-01-03"),
                orderStatus: "Pending",
                orderDeliveryPlace: "Test address"
            }
        });

        activeOrderId = order.orderId;

        //створення замовлення неактивного покупця
        await prisma.order.create({
            data: {
                customerId: inactiveCustomer.customerId,
                orderDate: new Date("2025-01-04"),
                orderStatus: "Pending",
                orderDeliveryPlace: "Test address"
            }
        });
    });

    afterEach(async () => {
        //видалення тестових замовленнь
        await prisma.order.deleteMany({
            where: {
                customerId: { in: customerIds }
            }
        });

        //видалення тестових покупців
        await prisma.customer.deleteMany({
            where: {
                customerId: { in: customerIds }
            }
        });
    });

    it("returns only active customers with their orders", async () => {
        const result = await getActiveCustomers({
            page: 1,
            pageSize: 10
        });

        expect(result).toHaveLength(1);
        expect(result[0].customerId).toBe(activeCustomerId);

        expect(result[0].orders).toHaveLength(1);
        expect(result[0].orders[0].orderId).toBe(activeOrderId);

        expect(result[0]).not.toHaveProperty("passwordHash");
    });
    //перевірка пагінації
    it("supports pagination", async () => {
        //створення ще двох активних покупців
        const secondCustomer = await createCustomer(
            true,
            new Date("2025-01-05")
        );

        const thirdCustomer = await createCustomer(
            true,
            new Date("2025-01-06")
        );

        const firstPage = await getActiveCustomers({
            page: 1,
            pageSize: 1
        });

        const secondPage = await getActiveCustomers({
            page: 2,
            pageSize: 1
        });

        expect(firstPage).toHaveLength(1);
        expect(firstPage[0].customerId).toBe(thirdCustomer.customerId);

        expect(secondPage).toHaveLength(1);
        expect(secondPage[0].customerId).toBe(secondCustomer.customerId);
    });
});