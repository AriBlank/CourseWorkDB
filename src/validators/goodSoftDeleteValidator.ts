import { ValidationError } from "../errors.js";

//тип вхідних даних
export type SoftDeleteGoodInput = {
    goodId: number;
};

//перевірка вхідних даних перед софт видаленням товару
export function validateSoftDeleteGood(
    input: SoftDeleteGoodInput
): SoftDeleteGoodInput {
    const errors: string[] = [];

    //перевірка айді товару
    if (!Number.isInteger(input.goodId) || input.goodId <= 0) {
        errors.push("GoodId must be a positive integer");
    }

    //перевірка наявності помилок
    if (errors.length > 0) {
        throw new ValidationError(errors);
    }
    return input;
}