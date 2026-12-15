import { describe, expect, it } from "vitest";
import { ValidationError } from "../../src/errors";
import { validateDeleteOrderInput } from "../../src/validators/orderValidator";

describe("validateDeleteOrderInput", () => {
  it("returns the order id for a valid input", () => {
    expect(validateDeleteOrderInput({ orderId: 5 })).toEqual({ orderId: 5 });
  });

  it.each([0, -1, 1.5, Number.NaN])("throws if the order id is %s", (orderId) => {
    expect(() => validateDeleteOrderInput({ orderId })).toThrow(ValidationError);
  });
});