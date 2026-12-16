import {
    afterAll, afterEach, beforeEach,
    describe, expect, it
} from "vitest";

import { randomUUID } from "node:crypto";

import { prisma } from "../../src/db.js";
import { updateCustomerEmail } from "../../src/services/customerEmailService.js";
import {
    updateCustomerEmail as updateCustomerEmailRecord
} from "../../src/repositories/customerEmailRepository.js";
import {
    NotFoundError,
    CustomerInactiveError,
    DuplicateCustomerEmailError,
    ValidationError
} from "../../src/errors.js";

import type { UpdateCustomerEmailInput } from "../../src/validators/customerEmailValidator.js";

// змінні для тестових даних
let customerId: number;
let originalEmail: string;
let updateInput: UpdateCustomerEmailInput;
let duplicateCustomerId: number | undefined;

// підготовка даних перед кожним тестом
beforeEach(async () => {
    const suffix = randomUUID();

    originalEmail = `test-${suffix}@example.com`;

    // створення покупця
    const customer = await prisma.customer.create({
        data: {
            firstName: "Test",
            lastName: "Customer",
            email: originalEmail,
            passwordHash: "test-password-hash"
        }
    });

    customerId = customer.customerId;

    // дані для зміни email
    updateInput = {
        customerId,
        newEmail: `updated-${suffix}@example.com`
    };

    duplicateCustomerId = undefined;
});

// очищення даних після кожного тесту
afterEach(async () => {
    await prisma.review.deleteMany({
        where: { customerId }
    });

    await prisma.customer.deleteMany({
        where: { customerId }
    });

    // видалення додаткового покупця, якщо він створювався
    if (duplicateCustomerId !== undefined) {
        await prisma.review.deleteMany({
            where: { customerId: duplicateCustomerId }
        });

        await prisma.customer.deleteMany({
            where: { customerId: duplicateCustomerId }
        });
    }
});

//від'єднання прізми від бд
afterAll(async () => {
    await prisma.$disconnect();
});

//група тестів для updateCustomerEmail
describe("updateCustomerEmail", () => {

    //успішна зміна email
    it("updates email of an active customer", async () => {
        const result = await updateCustomerEmail(updateInput);

        expect(result.customerId).toBe(customerId);
        expect(result.email).toBe(updateInput.newEmail);
        expect(result).not.toHaveProperty("passwordHash");
        //перевірка, що зміни збереглися в бд
        const savedCustomer = await prisma.customer.findUnique({
            where: { customerId }
        });

        expect(savedCustomer?.email).toBe(updateInput.newEmail);
    });

    //покупця не знайдено
    it("rejects if customer does not exist", async () => {
        await prisma.customer.delete({
            where: { customerId }
        });

        await expect(updateCustomerEmail(updateInput))
            .rejects.toBeInstanceOf(NotFoundError);
    });

    //покупець неактивний
    it("rejects inactive customer", async () => {
        await prisma.customer.update({
            where: { customerId },
            data: { isActive: false }
        });

        await expect(updateCustomerEmail(updateInput))
            .rejects.toBeInstanceOf(CustomerInactiveError);
    });

    //email вже використовується іншим покупцем
    it("rejects if email is already used", async () => {
        const otherCustomer = await prisma.customer.create({
            data: {
                firstName: "Another",
                lastName: "Customer",
                email: updateInput.newEmail,
                passwordHash: "test-password-hash"
            }
        });

        duplicateCustomerId = otherCustomer.customerId;

        await expect(updateCustomerEmail(updateInput))
            .rejects.toBeInstanceOf(DuplicateCustomerEmailError);
    });

    //некоректний email
    it("rejects invalid email", async () => {
        const invalidInput = {
            ...updateInput,
            newEmail: "invalid-email"
        };

        await expect(updateCustomerEmail(invalidInput))
            .rejects.toBeInstanceOf(ValidationError);
    });


    //якщо email не змінюється
    it("returns customer if email is the same", async () => {
        updateInput.newEmail = originalEmail;

        const result = await updateCustomerEmail(updateInput);

        expect(result.customerId).toBe(customerId);
        expect(result.email).toBe(originalEmail);
        expect(result).not.toHaveProperty("passwordHash");
    });

    it("does not update email if customer was modified", async () => {
        const customerBeforeChange = await prisma.customer.findUniqueOrThrow({
            where: { customerId }
        });

        // імітація паралельної зміни покупця
        await prisma.customer.update({
            where: { customerId },
            data: {
                firstName: "Changed",
                updatedAt: new Date(
                    customerBeforeChange.updatedAt.getTime() + 1000
                )
            }
        });

        // спроба оновлення зі старими даними
        const result = await prisma.$transaction(tx =>
            updateCustomerEmailRecord(tx, {
                customerId,
                currentEmail: customerBeforeChange.email,
                currentUpdatedAt: customerBeforeChange.updatedAt,
                newEmail: updateInput.newEmail
            })
        );
        //повинно обновитися 0 записів
        expect(result.count).toBe(0);

        //перевірка старих даних, чи нічого не змінилось
        const savedCustomer = await prisma.customer.findUniqueOrThrow({
            where: { customerId }
        });

        expect(savedCustomer.email).toBe(originalEmail);
    });
});