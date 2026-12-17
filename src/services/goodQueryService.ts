import { findGoodsSortedByPrice } from "../repositories/goodQueryRepository.js";

import {
    validateGoodsByPrice,
    type GoodsByPriceInput
} from "../validators/goodQueryValidator.js";

// отримання товарів, відсортованих за ціною за спаданням
export async function getGoodsSortedByPrice(
    input: GoodsByPriceInput
) {
    // перевірка параметрів
    const data = validateGoodsByPrice(input);

    // отримання товарів із бд
    return findGoodsSortedByPrice(
        data.page,
        data.pageSize
    );
}