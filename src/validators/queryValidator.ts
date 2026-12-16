import { ValidationError } from "../errors";

// приходить на вхід
export interface ListGoodsInput {
    categoryId: number;
    page?: number;
    pageSize?: number;
}

// повертаємо після очищення
export interface ValidListGoodsInput {
    categoryId: number;
    page: number;
    pageSize: number;
}

export function validateListGoodsInput(input: ListGoodsInput): ValidListGoodsInput {
    const categoryId = input.categoryId;
    const page = input.page ?? 1;
    const pageSize = input.pageSize ?? 20;

    if (!Number.isInteger(categoryId) || categoryId <= 0) {
        throw new ValidationError(["Category id must be a positive integer"]);
    }

    if (!Number.isInteger(page) || page < 1 ) {
        throw new ValidationError(["Page must be an integer, 1 or more"]);
    }

     if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100 ) {
        throw new ValidationError(["Page size must be an integer from 1 to 100"]);
    }

    return { categoryId: input.categoryId, page, pageSize };
}

export interface ListCustomerOrdersInput {
    customerId: number;
    page?: number;
    pageSize?: number;
}

export interface ValidListCustomerOrdersInput {
    customerId: number;
    page: number;
    pageSize: number;
}

export function validateListCustomerOrdersInput(
    input: ListCustomerOrdersInput,
): ValidListCustomerOrdersInput {
    const customerId = input.customerId;
    const page = input.page ?? 1;
    const pageSize = input.pageSize ?? 20;

    if (!Number.isInteger(customerId) || customerId <= 0) {
        throw new ValidationError(["Customer id must be a positive integer"]);
    }

    if (!Number.isInteger(page) || page < 1) {
        throw new ValidationError(["Page must be an integer, 1 or more"]);
    }

    if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100) {
        throw new ValidationError(["Page size must be an integer from 1 to 100"]);
    }

    return { customerId, page, pageSize };
}

export interface TopGoodsInput {
  topN?: number;
}

export interface ValidTopGoodsInput {
  topN: number;
}

export function validateTopGoodsInput(input: TopGoodsInput): ValidTopGoodsInput {
  const topN = input.topN ?? 3;

  if (!Number.isInteger(topN) || topN < 1 || topN > 10) {
    throw new ValidationError(["topN must be an integer from 1 to 10"]);
  }

  return { topN };
}