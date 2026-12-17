import { prisma } from "../db.js";

export type LeastPurchasedGood = {
    goodId: number;
    goodName: string;
    total_quantity: number;
    purchase_status: "Never purchased" | "Least purchased";
};

export async function findLeastPurchasedGoods(): Promise<LeastPurchasedGood[]> {
    return prisma.$queryRaw<LeastPurchasedGood[]>`
        WITH product_sales AS (
            SELECT
                g."goodId",
                g."goodName",
                COALESCE(SUM(oi.quantity), 0)::int AS total_quantity
            FROM "goods" g
            LEFT JOIN "order_items" oi
                ON g."goodId" = oi."goodId"
            WHERE g."isDeleted" = false
            GROUP BY g."goodId", g."goodName"
        ),
        min_sales AS (
            SELECT MIN(total_quantity) AS min_quantity
            FROM product_sales
            WHERE total_quantity > 0
        )
        SELECT
            ps."goodId",
            ps."goodName",
            ps.total_quantity,
            CASE
                WHEN ps.total_quantity = 0 THEN 'Never purchased'
                ELSE 'Least purchased'
            END AS purchase_status
        FROM product_sales ps
        WHERE
            ps.total_quantity = 0
            OR ps.total_quantity = (SELECT min_quantity FROM min_sales)
        ORDER BY ps.total_quantity;
    `;
}