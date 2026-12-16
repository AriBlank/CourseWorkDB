import type { Prisma } from "../../generated/prisma/client";

export function findGood(
  tx: Prisma.TransactionClient,
  categoryId: number,
  goodName: string,
) {
  return tx.good.findFirst({
    where: { 
        categoryId,
        goodName: {equals: goodName, mode: "insensitive"},
        isDeleted: false,
    },
  });
}

export function createGood(
  tx: Prisma.TransactionClient,
  data: {
    categoryId: number;
    goodName: string;
    goodPrice: number;
    goodDescription: string | null;
    goodQuantity: number;
    goodStatus: string;
  },
) {
  return tx.good.create({
    data,
    include: { category: true },
  });
}

export function findGoodById(tx: Prisma.TransactionClient, goodId: number) {
  return tx.good.findUnique({
    where: { 
      goodId,
      isDeleted: false
     },
    include: { category: true },
  });
}

export function updateGoodIfUnchanged(
  tx: Prisma.TransactionClient,
  goodId: number,
  expectedUpdatedAt: Date,
  data: { goodPrice?: number; goodQuantity?: number },
) {
  return tx.good.updateMany({
    where: { 
      goodId, 
      updatedAt: expectedUpdatedAt,
      isDeleted: false },
    data,
  });
}

export function findGoodsPage(
  tx: Prisma.TransactionClient,
  categoryId: number,
  skip: number,
  take: number,
) {
  return tx.good.findMany({
    where: { 
      categoryId,
      isDeleted: false,
    },
    orderBy: [{ goodPrice: "desc" }, { goodId: "asc" }],
    skip,
    take,
  });
}

export function countGoodsInCategory(
  tx: Prisma.TransactionClient, 
  categoryId: number,
) {
  return tx.good.count({ 
    where: { 
      categoryId,
      isDeleted: false,
    } 
  });
}