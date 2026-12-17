import { prisma } from "../db";
import { ConcurrentUpdateError, DuplicateGoodError, NotFoundError } from "../errors";
import { findCategory, findOrCreateCategory } from "../repositories/categoryRepository";
import {
  countGoodsInCategory,
  createGood,
  findGood,
  findGoodById,
  findGoodsPage,
  updateGoodIfUnchanged,
} from "../repositories/goodRepository";
import { type ListGoodsInput, validateListGoodsInput } from "../validators/queryValidator";
import {
  type CreateGoodInput,
  type UpdateGoodInput,
  validateCreateGood,
  validateUpdateGood,
} from "../validators/goodValidator";

export async function createGoodWithCategory(input: CreateGoodInput) {
  // валідація
  const data = validateCreateGood(input);

  return prisma.$transaction(async (tx) => {
    // чи існує категорія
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

export async function updateGood(input: UpdateGoodInput) {
  // валідація
  const data = validateUpdateGood(input);

  return prisma.$transaction(async (tx) => {
    // чи існує товар
    const current = await findGoodById(tx, data.goodId);
    if (!current || current.isDeleted) {
      throw new NotFoundError(`Good ${data.goodId} not found`);
    }

    // 3. Оновлюємо, лише якщо товар не змінювали з моменту, коли його прочитав користувач
    const result = await updateGoodIfUnchanged(tx, data.goodId, data.expectedUpdatedAt, {
      goodPrice: data.newPrice,
      goodQuantity: data.newQuantity,
    });

    // 4. Жодного рядка не змінилось: хтось був швидший
    if (result.count === 0) {
      throw new ConcurrentUpdateError(data.goodId);
    }

    // 5. Повертаємо свіжий стан (з новим статусом від тригера й новим updatedAt)
    return findGoodById(tx, data.goodId);
  });
}

export async function listGoodsByCategory(input: ListGoodsInput) {
  // 1. Валідація до транзакції
  const data = validateListGoodsInput(input);

  return prisma.$transaction(async (tx) => {
    // 2. Чи існує категорія?
    const category = await findCategory(tx, data.categoryId);
    if (!category) {
      throw new NotFoundError(`Category ${data.categoryId} not found`);
    }

    // 3. Скільки товарів пропустити
    const skip = (data.page - 1) * data.pageSize;

    // 4. Сторінка товарів і загальна кількість
    const items = await findGoodsPage(tx, data.categoryId, skip, data.pageSize);
    const total = await countGoodsInCategory(tx, data.categoryId);

    // 5. Результат
    return {
      items,
      total,
      page: data.page,
      pageSize: data.pageSize,
      totalPages: Math.ceil(total / data.pageSize),
    };
  });
}