import { prisma } from "../db.js";

//отримання товарів, відсортованих за ціною за спаданням
export function findGoodsSortedByPrice(
    page: number,
    pageSize: number
) {
    return prisma.good.findMany({
        where: {
            isDeleted: false
        },
        orderBy: {
            goodPrice: "desc"
        },
        skip: (page - 1) * pageSize,
        take: pageSize
    });
}