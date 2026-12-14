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

// приходить на вхід
export interface UpdateGoodInput {
    goodId: number;
    expectedUpdatedAt: Date;
    newPrice?: number;
    newQuantity?: number;
}

// повертаємо після очищення
export interface ValidUpdateGoodInput {
    goodId: number;
    expectedUpdatedAt: Date;
    newPrice?: number;
    newQuantity?: number;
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

export function validateUpdateGood(input: UpdateGoodInput): ValidUpdateGoodInput {
    const { goodId, expectedUpdatedAt, newPrice, newQuantity } = input;

    if (!Number.isInteger(goodId) || goodId <= 0) {
        throw new ValidationError(["Good id must be a positive integer"]);
    }

    if (!(expectedUpdatedAt instanceof Date) || Number.isNaN(expectedUpdatedAt.getTime())) {
        throw new ValidationError(["Expected update date must be a valid date"]);
    }

    if (newPrice === undefined && newQuantity === undefined) {
        throw new ValidationError(["Nothing to update: provide a new price or a new quantity"]);
    }

    if (newPrice !== undefined) {
        if (!Number.isFinite(newPrice)) {
            throw new ValidationError(["Good price must be a number"]);
        }

        if (newPrice < 0) {
            throw new ValidationError(["Good price cannot be negative"]);
        }

        if (Math.round(newPrice * 100) / 100 !== newPrice) {
            throw new ValidationError(["Good price must have at most 2 decimal places"]);
        }
    }

    if (newQuantity !== undefined) {
        if (!Number.isInteger(newQuantity)) {
            throw new ValidationError(["Good quantity must be an integer"]);
        }

        if (newQuantity < 0) {
            throw new ValidationError(["Good quantity cannot be negative"]);
        }
    }

    return { goodId, expectedUpdatedAt, newPrice, newQuantity };
}