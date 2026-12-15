import { ValidationError } from "../errors";

// приходить на вхід
export interface DeleteOrderInput {
    orderId: number;
}

// повертаємо після очищення
export interface ValidDeleteOrderInput {
    orderId: number;
}

export function validateDeleteOrderInput(input: DeleteOrderInput): ValidDeleteOrderInput {
    const orderId = input.orderId;

    if (!Number.isInteger(orderId) || orderId <= 0) {
        throw new ValidationError(["Order id must be a positive integer"]);
    }

    return { orderId };
}