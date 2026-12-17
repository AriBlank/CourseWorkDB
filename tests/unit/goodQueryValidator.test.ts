import { describe, expect, it } from "vitest";
import { ValidationError } from "../../src/errors.js";
import { validateGoodsByPrice } from "../../src/validators/goodQueryValidator.js";

describe("validateGoodsByPrice", () => {
    it("accepts valid pagination data", () => {
        expect(validateGoodsByPrice({
            page: 1,
            pageSize: 10
        })).toEqual({
            page: 1,
            pageSize: 10
        });
    });
    //масив з неправильними даними
    it.each([
        { page: 0, pageSize: 10 },
        { page: -1, pageSize: 10 },
        { page: 1.5, pageSize: 10 },
        { page: 1, pageSize: 0 },
        { page: 1, pageSize: -5 },
        { page: 1, pageSize: 2.5 }
    ])("rejects invalid pagination data", (input) => {
        expect(() => validateGoodsByPrice(input))
            .toThrow(ValidationError);
    });
});