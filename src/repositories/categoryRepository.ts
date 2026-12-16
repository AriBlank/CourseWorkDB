import type { Prisma } from "../../generated/prisma/client";

export function findOrCreateCategory(
  tx: Prisma.TransactionClient,
  categoryName: string,
  categoryDescription: string | null,
) {
  return tx.category.upsert({
    where: { categoryName },
    update: {},
    create: { categoryName, description: categoryDescription },
  });
}

export function findCategory(
  tx: Prisma.TransactionClient,
  categoryId: number,
) {
  return tx.category.findUnique({
    where: { categoryId },
  });
}