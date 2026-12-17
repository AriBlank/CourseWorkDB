import { prisma } from "../db";
import { findTopGoodsByCategory } from "../repositories/analyticsRepository";
import {
  validateTopGoodsInput,
  type TopGoodsInput,
} from "../validators/queryValidator";

export async function getTopGoodsByCategory(input: TopGoodsInput) {
  const { topN } = validateTopGoodsInput(input);

  return prisma.$transaction(async (tx) => {
    return findTopGoodsByCategory(tx, topN);
  });
}