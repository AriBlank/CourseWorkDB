import { prisma } from "../db.js";

import { NotFoundError } from "../errors.js";

import {
    findGoodById,
    softDeleteGood
} from "../repositories/goodSoftDeleteRepository.js";

import {
    validateSoftDeleteGood,
    type SoftDeleteGoodInput
} from "../validators/goodSoftDeleteValidator.js";


export async function softDeleteGoodById(
    input: SoftDeleteGoodInput
) {
    const data = validateSoftDeleteGood(input);

    return await prisma.$transaction(async (tx) => {

        //пошук товару
        const good = await findGoodById(tx, data.goodId);

        if (!good) {
            throw new NotFoundError("Good not found");
        }

        //перевірка чи товар ще не видалений
        if (good.isDeleted) {
            throw new NotFoundError("Good is already deleted");
        }

        //софт деліт товару
        const result = await softDeleteGood(tx, data.goodId);

        if (result.count !== 1) {
            throw new NotFoundError("Good could not be deleted");
        }

        //повернення оновленого товару
        return await findGoodById(tx, data.goodId);
    });
}