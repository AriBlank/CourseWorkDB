import {
    findLeastPurchasedGoods,
    type LeastPurchasedGood
} from "../repositories/goodPopularityRepository.js";

export async function getLeastPurchasedGoods(): Promise<LeastPurchasedGood[]> {
    return findLeastPurchasedGoods();
}