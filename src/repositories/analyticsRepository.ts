import type { Prisma } from "../../generated/prisma/client";

export interface TopGoodRow {
  categoryId: number;
  categoryName: string;
  goodId: number;
  goodName: string;
  revenue: number;
  rankInCategory: number;
}

export function findTopGoodsByCategory(
  tx: Prisma.TransactionClient,
  topN: number,
) {
  return tx.$queryRaw<TopGoodRow[]>`
    WITH revenue_per_good AS (
        SELECT
            c."categoryId",
            c."categoryName",
            g."goodId",
            g."goodName",
            SUM(oi.quantity * oi."priceAtPurchase") AS revenue
        FROM order_items oi
            JOIN orders o ON o."orderId" = oi."orderId"
            JOIN goods g ON g."goodId" = oi."goodId"
            JOIN categories c ON c."categoryId" = g."categoryId"
        WHERE o."orderStatus" = 'Completed'
          AND g."isDeleted" = false
        GROUP BY c."categoryId", c."categoryName", g."goodId", g."goodName"
        HAVING SUM(oi.quantity * oi."priceAtPurchase") > 0
    ),
    ranked AS (
        SELECT
            r.*,
            ROW_NUMBER() OVER (
                PARTITION BY r."categoryId"
                ORDER BY r.revenue DESC, r."goodId"
            ) AS rank_in_category
        FROM revenue_per_good r
    )
    SELECT
        "categoryId",
        "categoryName",
        "goodId",
        "goodName",
        revenue::float8 AS "revenue",
        rank_in_category::int AS "rankInCategory"
    FROM ranked
    WHERE rank_in_category <= ${topN}
    ORDER BY "categoryName", rank_in_category
  `;
}