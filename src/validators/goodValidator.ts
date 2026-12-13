import { ValidationError } from "../errors";

// приходить на вхід
export interface CreateGoodInput {
    goodName: string;
    goodPrice: number;
    goodDescription?: string | null;
    goodQuantity?: number;
    categoryName: string;
    categoryDescription?: string | null;
}

// повертаємо після очищення
export interface ValidCreateGoodInput {
    goodName: string;
    goodPrice: number;
    goodDescription: string | null;
    goodQuantity: number;
    categoryName: string;
    categoryDescription: string | null;
}

export function validateCreateGood(input: CreateGoodInput): ValidCreateGoodInput {
    const goodName = (input.goodName ?? "").trim();
    const categoryName = (input.categoryName ?? "").trim();
    const goodQuantity = input.goodQuantity ?? 0;
    const goodPrice = input.goodPrice;
    const rounded = Math.round(goodPrice * 100) / 100;

    if (goodName.length === 0) {
        throw new ValidationError(["Good name is required"]);
    }

    if (goodName.length > 150) {
        throw new ValidationError(["Good name is too long"]);
    }

    if (categoryName.length === 0) {
        throw new ValidationError(["Category name is required"]);
    }

    if (categoryName.length > 100) {
        throw new ValidationError(["Category name is too long"]);
    }

    if (!Number.isInteger(goodQuantity)) {
        throw new ValidationError(["Good quantity must be an integer"]);
    }

    if (goodQuantity < 0) {
        throw new ValidationError(["Good quantity cannot be negative"]);
    }

    if (!Number.isFinite(goodPrice)) {
        throw new ValidationError(["Good price must be a number"]);
    }

    if (goodPrice < 0) {
        throw new ValidationError(["Good price cannot be negative"]);
    }

    if (rounded !== goodPrice) {
        throw new ValidationError(["Good price must have at most 2 decimal places"]);
    }

    return { goodName, categoryName, goodQuantity, goodPrice, goodDescription: input.goodDescription?.trim() || null, categoryDescription: input.categoryDescription?.trim() || null };
}