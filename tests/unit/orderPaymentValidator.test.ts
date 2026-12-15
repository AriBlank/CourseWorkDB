import { describe, it, expect } from "vitest";
import {
    validateCreateOrder,
    type CreateOrderInput
} from "../../src/validators/orderPaymentValidator.js";
import { ValidationError } from "../../src/errors.js";

//створення коректних тестових даних
const validInput = (): CreateOrderInput => ({
    customerId: 1,
    orderDeliveryPlace: "Kyiv",
    paymentMethod: "Card",
    items: [{ goodId: 1, quantity: 2 }]
});

//група тестів для функції validateCreateOrder
describe("validateCreateOrder", () => {
    //перевірка чи повертається коректний айді користувача
    it("accepts valid input", () => {
        expect(validateCreateOrder(validInput()).customerId).toBe(1);
    });
    //перевірка на коригування делівері плейс з пробілами
    it("trims delivery place", () => {
        const input = validInput();
        input.orderDeliveryPlace = "  Kyiv  ";
        expect(validateCreateOrder(input).orderDeliveryPlace).toBe("Kyiv");
    });

    //створення масиву випадків з некоректними значеннями
    it.each([
        ["invalid customer ID", () => ({
            ...validInput(), customerId: 0
        })],
        ["empty delivery place", () => ({
            ...validInput(), orderDeliveryPlace: "   "
        })],
        ["invalid payment method", () => ({
            ...validInput(), paymentMethod: "Bitcoin"
        } as unknown as CreateOrderInput)],
        ["empty items", () => ({
            ...validInput(), items: []
        })],
        ["invalid good ID", () => ({
            ...validInput(), items: [{ goodId: 0, quantity: 2 }]
        })],
        ["invalid quantity", () => ({
            ...validInput(), items: [{ goodId: 1, quantity: 0 }]
        })],
        ["duplicate goods", () => ({
            ...validInput(),
            items: [
                { goodId: 1, quantity: 2 },
                { goodId: 1, quantity: 3 }
            ]
        })]
    ])
    //очікування що неправильні данні викличуть validationError
    ("rejects %s", (_, createInput) => {
        expect(() => validateCreateOrder(createInput()))
            .toThrow(ValidationError);
    });
});
