import { describe, expect, it } from "vitest";
import { ValidationError } from "../../src/errors";
import { type ListGoodsInput, validateListGoodsInput, validateListCustomerOrdersInput } from "../../src/validators/queryValidator";

// Правильні дані: лише обов'язкове поле
const valid = { categoryId: 5 };

// Бере правильні дані, міняє лише вказані поля й викликає валідатор
const run = (override: Partial<ListGoodsInput> = {}) => validateListGoodsInput({ ...valid, ...override });

describe("validateListGoodsInput", () => {
  it("applies defaults: page 1 and page size 20", () => {
    expect(run()).toEqual({ categoryId: 5, page: 1, pageSize: 20 });
  });

  it("keeps the values that were provided", () => {
    expect(run({ page: 3, pageSize: 50 })).toEqual({ categoryId: 5, page: 3, pageSize: 50 });
  });

  it.each([0, -1, 1.5, Number.NaN])("throws if the category id is %s", (categoryId) => {
    expect(() => run({ categoryId })).toThrow(ValidationError);
  });

  it.each([0, -1, 1.5])("throws if the page is %s", (page) => {
    expect(() => run({ page })).toThrow(ValidationError);
  });

  it.each([0, -1, 1.5])("throws if the page size is %s", (pageSize) => {
    expect(() => run({ pageSize })).toThrow(ValidationError);
  });

  it("accepts page 1", () => {
    expect(() => run({ page: 1 })).not.toThrow();
  });

  it("accepts page size 1", () => {
    expect(() => run({ pageSize: 1 })).not.toThrow();
  });

  it("accepts page size 100 (the upper limit)", () => {
    expect(() => run({ pageSize: 100 })).not.toThrow();
  });

  it("throws if the page size is 101 (above the limit)", () => {
    expect(() => run({ pageSize: 101 })).toThrow(ValidationError);
  });
});

describe("validateListCustomerOrdersInput", () => {
  it("applies default page and pageSize", () => {
    const result = validateListCustomerOrdersInput({ customerId: 1 });
    expect(result).toEqual({ customerId: 1, page: 1, pageSize: 20 });
  });

  it("keeps provided values", () => {
    const result = validateListCustomerOrdersInput({
      customerId: 3,
      page: 2,
      pageSize: 50,
    });
    expect(result).toEqual({ customerId: 3, page: 2, pageSize: 50 });
  });

  it.each([0, -1, 1.5, NaN])("rejects customerId = %s", (customerId) => {
    expect(() => validateListCustomerOrdersInput({ customerId })).toThrow(
      ValidationError,
    );
  });

  it.each([0, -1, 1.5])("rejects page = %s", (page) => {
    expect(() =>
      validateListCustomerOrdersInput({ customerId: 1, page }),
    ).toThrow(ValidationError);
  });

  it.each([0, -5, 101, 2.5])("rejects pageSize = %s", (pageSize) => {
    expect(() =>
      validateListCustomerOrdersInput({ customerId: 1, pageSize }),
    ).toThrow(ValidationError);
  });
});