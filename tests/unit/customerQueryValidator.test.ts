import { describe, it, expect } from "vitest";

import {
    validateActiveCustomers,
    type ActiveCustomersInput
} from "../../src/validators/customerQueryValidator.js";

import { ValidationError } from "../../src/errors.js";

//коректні тестові дані
const validInput = (): ActiveCustomersInput => ({
    page: 1,
    pageSize: 10
});
//група тестів для функції validateActiveCustomers
describe("validateActiveCustomers", () => {
    //перевірка коректних даних
    it("accepts valid pagination data", () => {
        expect(validateActiveCustomers({
            page: 1,
            pageSize: 10
        })).toEqual({
            page: 1,
            pageSize: 10
        });
    });

    // масив з неправильними даними
    it.each([
        { page: 0, pageSize: 10 },
        { page: -1, pageSize: 10 },
        { page: 1.5, pageSize: 10 },
        { page: 1, pageSize: 0 },
        { page: 1, pageSize: -5 },
        { page: 1, pageSize: 2.5 }
    ])("rejects invalid pagination data", (input) => {
        expect(() => validateActiveCustomers(input))
            .toThrow(ValidationError);
    });
});