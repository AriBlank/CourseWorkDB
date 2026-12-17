import { ValidationError } from "../errors.js";

export type ActiveCustomersInput = {
    page: number;
    pageSize: number;
};

export function validateActiveCustomers(
    input: ActiveCustomersInput
): ActiveCustomersInput {

    if (!Number.isInteger(input.page) || input.page < 1) {
        throw new ValidationError(["Page must be a positive integer"]);
    }

    if (!Number.isInteger(input.pageSize) || input.pageSize < 1) {
        throw new ValidationError(["Page size must be a positive integer"]);
    }

    return input;
}