import type { Prisma } from "../../generated/prisma/client";

//пошук товару за айді
export function findGoodById(
    tx: Prisma.TransactionClient,
    goodId: number
) {
    return tx.good.findUnique({
        where: {
            goodId
        }
    });
}

//софт деліт товару
export function softDeleteGood(
    tx: Prisma.TransactionClient,
    goodId: number
) {
    return tx.good.updateMany({
        where: {
            goodId,
            isDeleted: false
        },
        data: {
            isDeleted: true
        }
    });
}