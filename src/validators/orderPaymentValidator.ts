import { ValidationError } from "../errors.js";

//власний тип даних для даних які повинні бути в замовленні
export type CreateOrderInput = {
    customerId: number;
    orderDeliveryPlace: string;
    paymentMethod: "Card" | "Cash" | "Bank Transfer";

    items: {
        goodId: number;
        quantity: number;
    }[];
};

export function validateCreateOrder(input: CreateOrderInput): CreateOrderInput {
    const errors: string[] = [];

    //перевірка айді користувача
    if (!Number.isInteger(input.customerId) || input.customerId <= 0) {
        errors.push("CustomerId must be a positive integer");
    }

    //перевірка адреси доставки
    if (!input.orderDeliveryPlace || input.orderDeliveryPlace.trim().length === 0) {
        errors.push("Delivery place cannot be empty");
    }

    //перевірка способу оплати
    if (!["Card", "Cash", "Bank Transfer"].includes(input.paymentMethod)) {
        errors.push("Incorrect payment method");
    }

    //перевірка наявності товарів
    if (!Array.isArray(input.items) || input.items.length === 0) {
        errors.push("Order must contain at least one good");
    } else {

        const uniqueGoodIds = new Set<number>();

        //перевірка айді та кількості кожного товару
        for (const item of input.items) {

            if (!Number.isInteger(item.goodId) || item.goodId <= 0) {
                errors.push(`GoodId "${item.goodId}" must be a positive integer`);
            }

            if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
                errors.push(`Quantity for good "${item.goodId}" must be a positive integer`);
            }

            //перевірка повторів товарів
            if (uniqueGoodIds.has(item.goodId)) {
                errors.push(`Good "${item.goodId}" appears more than once`);
            }

            uniqueGoodIds.add(item.goodId);
        }
    }

    if (errors.length > 0) {
        throw new ValidationError(errors);
    }

    //повертає перевірені дані та адресу без пробілів
    return {
        ...input,
        orderDeliveryPlace: input.orderDeliveryPlace.trim()
    };
}
