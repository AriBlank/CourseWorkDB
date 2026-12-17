import { ValidationError } from "../errors.js";

//вхідні дані для отримання товарів за ціною
export type GoodsByPriceInput = {
    page: number;
    pageSize: number;
};

// перевірка параметрів запиту
export function validateGoodsByPrice(
    input: GoodsByPriceInput
): GoodsByPriceInput {
    const errors: string[] = [];

    // перевірка номера сторінки
    if (!Number.isInteger(input.page) || input.page <= 0) {
        errors.push("Page must be a positive integer");
    }

    // перевірка кількості товарів на сторінці
    if (!Number.isInteger(input.pageSize) || input.pageSize <= 0) {
        errors.push("PageSize must be a positive integer");
    }

    if (errors.length > 0) {
        throw new ValidationError(errors);
    }

    return input;
}