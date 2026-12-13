import { prisma } from "../db";
import { DuplicateGoodError } from "../errors";
import { findOrCreateCategory } from "../repositories/categoryRepository";
import { createGood, findGood } from "../repositories/goodRepository";
import { type CreateGoodInput, validateCreateGood } from "../validators/goodValidator";

export async function createGoodWithCategory(input: CreateGoodInput) {
  // 1. Перевірка й очищення даних. Це ДО транзакції
  const data = validateCreateGood(input);

  return prisma.$transaction(async (tx) => {
    // 2. Знайти категорію або створити нову
    const category = await findOrCreateCategory(tx, data.categoryName, data.categoryDescription);

    // 3. Чи є вже такий товар у цій категорії?
    const duplicate = await findGood(tx, category.categoryId, data.goodName);
    if (duplicate) {
      throw new DuplicateGoodError(data.goodName, category.categoryName);
    }

    // 4. Статус виводимо з кількості
    const goodStatus = data.goodQuantity === 0 ? "Out of Stock" : "In Stock";

    // 5. Створити товар і повернути його разом із категорією
    return createGood(tx, {
      categoryId: category.categoryId,
      goodName: data.goodName,
      goodPrice: data.goodPrice,
      goodDescription: data.goodDescription,
      goodQuantity: data.goodQuantity,
      goodStatus,
    });
  });
}