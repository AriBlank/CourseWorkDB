import { describe, it, expect } from "vitest";

import {
    validateUpdateCustomerEmail,
    type UpdateCustomerEmailInput
} from "../../src/validators/customerEmailValidator.js";

import { ValidationError } from "../../src/errors.js";

//створення коректних тестових даних
const validInput = (): UpdateCustomerEmailInput => ({
    customerId: 1,
    newEmail: "new@gmail.com"
});

//група тестів для функції validateUpdateCustomerEmail
describe("validateUpdateCustomerEmail", () => {
    //перевірка правильних даних
    it("accepts valid input", () => {
        expect(validateUpdateCustomerEmail(validInput()))
            .toEqual(validInput());
    });
    //видалення зайвих пробілів
    it("trims email", () => {
        const input = validInput();
        input.newEmail = "  new@gmail.com  ";

        expect(validateUpdateCustomerEmail(input).newEmail)
            .toBe("new@gmail.com");
    });
    //створення масиву з некоректними значеннями
    const invalidCases: [string, () => UpdateCustomerEmailInput][] = [
        ["invalid customer ID", () => ({
            ...validInput(), customerId: 0
        })],
        ["empty email", () => ({
            ...validInput(), newEmail: "   "
        })],
        ["invalid email format", () => ({
            ...validInput(), newEmail: "newgmail.com"
        })],
        ["email longer than 150 characters", () => ({
            ...validInput(), newEmail: "a".repeat(141) + "@gmail.com"
        })],
        ["non-string email", () => ({
            ...validInput(), newEmail: 123
        } as unknown as UpdateCustomerEmailInput)]
    ];
        //очікування що неправильні данні викличуть validationError
    it.each(invalidCases)("rejects %s", (_, createInput) => {
        expect(() => validateUpdateCustomerEmail(createInput()))
            .toThrow(ValidationError);
    });
});
