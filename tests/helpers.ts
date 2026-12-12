import { prisma } from "../src/db";

export async function resetDb() {
  const rows = await prisma.$queryRaw<{ db: string }[]>`SELECT current_database() AS db`;
  if (!rows[0].db.endsWith("_test")) {
    throw new Error(`resetDb refused: connected to "${rows[0].db}", which is not a test database`);
  }
  await prisma.$executeRawUnsafe(
    `TRUNCATE TABLE reviews, payments, order_items, orders, goods, categories, customers RESTART IDENTITY CASCADE`,
  );
}