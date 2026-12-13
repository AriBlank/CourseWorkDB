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