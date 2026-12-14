import { describe, expect, it } from "vitest";
import { ValidationError } from "../../src/errors";
import { type CreateGoodInput, type UpdateGoodInput, validateCreateGood, validateUpdateGood } from "../../src/validators/goodValidator";

const valid = { goodName: "Кобзар", goodPrice: 320, categoryName: "Книги" };

const run = (override: Partial<CreateGoodInput> = {}) => validateCreateGood({ ...valid, ...override });

describe("validateCreateGood", () => {
  describe("good name", () => {
    it("trims spaces around the name", () => {
      expect(run({ goodName: "  Кобзар  " }).goodName).toBe("Кобзар");
    });

    it("throws if the name is empty or only spaces", () => {
      expect(() => run({ goodName: "   " })).toThrow(ValidationError);
    });

    it("accepts a name of exactly 150 characters", () => {
      expect(() => run({ goodName: "x".repeat(150) })).not.toThrow();
    });

    it("throws if the name is 151 characters", () => {
      expect(() => run({ goodName: "x".repeat(151) })).toThrow(ValidationError);
    });
  });

  describe("category name", () => {
    it("trims spaces around the name", () => {
      expect(run({ categoryName: "  Книги  " }).categoryName).toBe("Книги");
    });

    it("throws if the name is empty", () => {
      expect(() => run({ categoryName: "" })).toThrow(ValidationError);
    });

    it("accepts a name of exactly 100 characters", () => {
      expect(() => run({ categoryName: "x".repeat(100) })).not.toThrow();
    });

    it("throws if the name is 101 characters", () => {
      expect(() => run({ categoryName: "x".repeat(101) })).toThrow(ValidationError);
    });
  });

  describe("price", () => {
    it("accepts 0", () => {
      expect(() => run({ goodPrice: 0 })).not.toThrow();
    });

    it("accepts 19.99", () => {
      expect(() => run({ goodPrice: 19.99 })).not.toThrow();
    });

    it("accepts 10.5", () => {
      expect(() => run({ goodPrice: 10.5 })).not.toThrow();
    });

    it("throws if the price is negative", () => {
      expect(() => run({ goodPrice: -1 })).toThrow(ValidationError);
    });

    it("throws if the price is slightly below zero", () => {
      expect(() => run({ goodPrice: -0.01 })).toThrow(ValidationError);
    });

    it("throws if the price has more than 2 decimal places", () => {
      expect(() => run({ goodPrice: 10.123 })).toThrow(ValidationError);
    });

    it("throws if the price is NaN", () => {
      expect(() => run({ goodPrice: Number.NaN })).toThrow(ValidationError);
    });

    it("throws if the price is Infinity", () => {
      expect(() => run({ goodPrice: Number.POSITIVE_INFINITY })).toThrow(ValidationError);
    });
  });

  describe("quantity", () => {
    it("defaults to 0 when not provided", () => {
      expect(run().goodQuantity).toBe(0);
    });

    it("accepts 0", () => {
      expect(run({ goodQuantity: 0 }).goodQuantity).toBe(0);
    });

    it("keeps the given quantity", () => {
      expect(run({ goodQuantity: 5 }).goodQuantity).toBe(5);
    });

    it("throws if the quantity is negative", () => {
      expect(() => run({ goodQuantity: -5 })).toThrow(ValidationError);
    });

    it("throws if the quantity is not an integer", () => {
      expect(() => run({ goodQuantity: 1.5 })).toThrow(ValidationError);
    });
  });

  describe("descriptions", () => {
    it("turns empty or space-only descriptions into null", () => {
      const result = run({ goodDescription: "   ", categoryDescription: "" });
      expect(result.goodDescription).toBeNull();
      expect(result.categoryDescription).toBeNull();
    });

    it("trims spaces around descriptions", () => {
      const result = run({ goodDescription: "  Опис товару  ", categoryDescription: "  Опис категорії  " });
      expect(result.goodDescription).toBe("Опис товару");
      expect(result.categoryDescription).toBe("Опис категорії");
    });

    it("keeps null as null", () => {
      const result = run({ goodDescription: null, categoryDescription: null });
      expect(result.goodDescription).toBeNull();
      expect(result.categoryDescription).toBeNull();
    });
  });

  describe("overall result", () => {
    it("returns all fields cleaned when everything is provided", () => {
      const result = run({
        goodName: "  SQL для початківців  ",
        goodPrice: 450,
        goodDescription: "Підручник",
        goodQuantity: 10,
        categoryName: "  Книги ",
        categoryDescription: "Паперові книги",
      });

      expect(result).toEqual({
        goodName: "SQL для початківців",
        goodPrice: 450,
        goodDescription: "Підручник",
        goodQuantity: 10,
        categoryName: "Книги",
        categoryDescription: "Паперові книги",
      });
    });

    it("puts a clear message in the error", () => {
      expect(() => run({ goodPrice: -1 })).toThrow("Good price cannot be negative");
    });
  });
});

const validUpdate = { goodId: 1, expectedUpdatedAt: new Date("2026-12-13T10:00:00Z"), newPrice: 100 };

const runUpdate = (override: Partial<UpdateGoodInput> = {}) =>
  validateUpdateGood({ ...validUpdate, ...override });

describe("validateUpdateGood", () => {
  it("accepts a request with only a new price", () => {
    const result = runUpdate();
    expect(result.newPrice).toBe(100);
    expect(result.newQuantity).toBeUndefined();
  });

  it("accepts a request with only a new quantity", () => {
    const result = runUpdate({ newPrice: undefined, newQuantity: 5 });
    expect(result.newPrice).toBeUndefined();
    expect(result.newQuantity).toBe(5);
  });

  it("accepts quantity 0 (zero is not 'not provided')", () => {
    expect(runUpdate({ newPrice: undefined, newQuantity: 0 }).newQuantity).toBe(0);
  });

  it("accepts price 0", () => {
    expect(() => runUpdate({ newPrice: 0 })).not.toThrow();
  });

  it("accepts price 19.99", () => {
    expect(() => runUpdate({ newPrice: 19.99 })).not.toThrow();
  });

  it("throws if neither price nor quantity is provided", () => {
    expect(() => runUpdate({ newPrice: undefined })).toThrow(ValidationError);
  });

  it.each([0, -1, 1.5])("throws if the good id is %s", (goodId) => {
    expect(() => runUpdate({ goodId })).toThrow(ValidationError);
  });

  it("throws if the expected date is invalid", () => {
    expect(() => runUpdate({ expectedUpdatedAt: new Date("abc") })).toThrow(ValidationError);
  });

  it("throws if the price is negative", () => {
    expect(() => runUpdate({ newPrice: -1 })).toThrow(ValidationError);
  });

  it("throws if the price has more than 2 decimal places", () => {
    expect(() => runUpdate({ newPrice: 10.123 })).toThrow(ValidationError);
  });

  it("throws if the price is NaN", () => {
    expect(() => runUpdate({ newPrice: Number.NaN })).toThrow(ValidationError);
  });

  it("throws if the quantity is negative", () => {
    expect(() => runUpdate({ newPrice: undefined, newQuantity: -5 })).toThrow(ValidationError);
  });

  it("throws if the quantity is not an integer", () => {
    expect(() => runUpdate({ newPrice: undefined, newQuantity: 1.5 })).toThrow(ValidationError);
  });
});