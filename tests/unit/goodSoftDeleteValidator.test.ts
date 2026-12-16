import { describe, expect, it } from "vitest";
import { ValidationError } from "../../src/errors.js";
import { validateSoftDeleteGood } from "../../src/validators/goodSoftDeleteValidator.js";

//група тестів для функції validateSoftDeleteGood
describe("validateSoftDeleteGood", () => {
    //перевірка повернення правильного айді
    it("returns the good id for a valid input", () => {
        expect(validateSoftDeleteGood({ goodId: 5 }))
            .toEqual({ goodId: 5 });
    });

    //перевірка неправильних айді та повернення помилки
    it.each([0, -1, 1.5, Number.NaN])(
        "throws if the good id is %s",
        (goodId) => {
            expect(() => validateSoftDeleteGood({ goodId }))
                .toThrow(ValidationError);
        }
    );
});