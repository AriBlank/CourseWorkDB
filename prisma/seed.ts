import "dotenv/config";
import { createHash } from "node:crypto";
import { fakerUK as faker } from "@faker-js/faker";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

faker.seed(42);

const CUSTOMERS_COUNT = 40;
const ORDERS_COUNT = 150;

const catalog: Record<string, { description: string; goods: [string, number, number][] }> = {
  Смартфони: {
    description: "Смартфони та аксесуари",
    goods: [
      ["iPhone 15 128GB", 39999, 25],
      ["Samsung Galaxy S24", 34999, 30],
      ["Xiaomi Redmi Note 13", 9999, 80],
      ["Google Pixel 8", 29999, 12],
      ["Motorola Edge 40", 15999, 0],
    ],
  },
  Ноутбуки: {
    description: "Ноутбуки для роботи та ігор",
    goods: [
      ["MacBook Air M2", 52999, 10],
      ["Lenovo ThinkPad E14", 31999, 15],
      ["ASUS ROG Strix G16", 64999, 6],
      ["Acer Aspire 5", 22999, 40],
      ["HP Pavilion 15", 25999, 18],
    ],
  },
  Навушники: {
    description: "Бездротові та дротові навушники",
    goods: [
      ["AirPods Pro 2", 10999, 50],
      ["Sony WH-1000XM5", 13999, 20],
      ["JBL Tune 520BT", 1799, 120],
      ["Samsung Galaxy Buds2", 3999, 60],
      ["Logitech G435", 2499, 35],
    ],
  },
  "Побутова техніка": {
    description: "Техніка для дому",
    goods: [
      ["Пилосос Dyson V12", 24999, 14],
      ["Робот-пилосос Xiaomi S10", 11999, 22],
      ["Мультиварка Redmond", 2899, 45],
      ["Кавомашина De'Longhi", 17999, 9],
      ["Електрочайник Philips", 1499, 90],
    ],
  },
  Книги: {
    description: "Паперові книги",
    goods: [
      ["SQL для початківців", 450, 200],
      ["Чистий код", 690, 80],
      ["Кобзар", 320, 150],
      ["Атомні звички", 399, 110],
      ["Дизайн даних у highload-системах", 1190, 30],
    ],
  },
  Одяг: {
    description: "Одяг та взуття",
    goods: [
      ["Худі унісекс", 1299, 70],
      ["Джинси Levi's 501", 3299, 40],
      ["Кросівки Nike Air Max", 5499, 25],
      ["Футболка базова", 399, 300],
      ["Куртка зимова", 4999, 0],
    ],
  },
  "Спорт і відпочинок": {
    description: "Товари для спорту та активного відпочинку",
    goods: [
      ["Йога-килимок", 799, 100],
      ["Гантелі 2x10 кг", 1999, 35],
      ["Велосипед гірський", 14999, 8],
      ["Намет 3-місний", 3499, 20],
      ["Футбольний м'яч Adidas", 1199, 60],
    ],
  },
  "Ігри та консолі": {
    description: "Приставки, ігри, аксесуари",
    goods: [
      ["PlayStation 5", 24999, 11],
      ["Xbox Series X", 23999, 9],
      ["Nintendo Switch OLED", 15999, 17],
      ["Геймпад DualSense", 2999, 55],
      ["Гра The Last of Us Part II", 1499, 70],
    ],
  },
};

const PAYMENT_METHODS = ["Card", "Cash", "Bank Transfer"] as const;

const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");
const money = (cents: number) => (cents / 100).toFixed(2);

async function main() {
  console.log("Очищення таблиць...");
  await prisma.$executeRawUnsafe(
    `TRUNCATE TABLE reviews, payments, order_items, orders, goods, categories, customers RESTART IDENTITY CASCADE`,
  );

  // Categories + Goods 
  console.log("Категорії та товари...");
  const goods: { goodId: number; goodPrice: number }[] = [];
  for (const [categoryName, { description, goods: items }] of Object.entries(catalog)) {
    const category = await prisma.category.create({ data: { categoryName, description } });
    for (const [goodName, price, qty] of items) {
      const good = await prisma.good.create({
        data: {
          categoryId: category.categoryId,
          goodName,
          goodPrice: price.toFixed(2),
          goodDescription: `${goodName} - ${description.toLowerCase()}`,
          goodQuantity: qty,
          goodStatus: qty === 0 ? "Out of Stock" : "In Stock",
        },
      });
      goods.push({ goodId: good.goodId, goodPrice: price });
    }
  }

  // Customers 
  console.log("Клієнти...");
  const customerIds: number[] = [];
  for (let i = 1; i <= CUSTOMERS_COUNT; i++) {
    const customer = await prisma.customer.create({
      data: {
        firstName: faker.person.firstName(),
        lastName: faker.person.lastName(),
        email: `user${i}@example.com`,
        phone: `+38050${String(1000000 + i)}`,
        passwordHash: sha256(`password${i}`),
        isActive: i % 10 !== 0,
        createdAt: faker.date.past({ years: 1.5 }),
      },
    });
    customerIds.push(customer.customerId);
  }

  // Orders + Items + Payments 
  console.log("Замовлення...");
  const completedPairs = new Map<string, { customerId: number; goodId: number; after: Date }>();

  for (let i = 0; i < ORDERS_COUNT; i++) {
    const customerId = faker.helpers.arrayElement(customerIds);
    const orderDate = faker.date.recent({ days: 365 });
    const status = faker.helpers.weightedArrayElement([
      { weight: 50, value: "Completed" },
      { weight: 15, value: "Shipped" },
      { weight: 10, value: "Paid" },
      { weight: 10, value: "Pending" },
      { weight: 15, value: "Cancelled" },
    ]);

    const picked = faker.helpers.arrayElements(goods, { min: 1, max: 4 });
    const items = picked.map((g) => ({
      goodId: g.goodId,
      quantity: faker.number.int({ min: 1, max: 3 }),
      priceCents: Math.round(g.goodPrice * 100 * faker.number.float({ min: 0.9, max: 1.05 })),
    }));
    const totalCents = items.reduce((s, it) => s + it.quantity * it.priceCents, 0);

    const paymentStatus =
      status === "Pending"
        ? "Pending"
        : status === "Cancelled"
          ? faker.helpers.arrayElement(["Refunded", "Failed"])
          : "Paid";

    await prisma.order.create({
      data: {
        customerId,
        orderDate,
        orderStatus: status,
        orderDeliveryPlace: `${faker.location.city()}, ${faker.location.streetAddress()}`,
        orderItems: {
          create: items.map((it) => ({
            goodId: it.goodId,
            quantity: it.quantity,
            priceAtPurchase: money(it.priceCents),
          })),
        },
        payments: {
          create: {
            paymentAmount: money(totalCents),
            paymentMethod: faker.helpers.arrayElement(PAYMENT_METHODS),
            paymentStatus,
            paymentDate: new Date(orderDate.getTime() + 60 * 60 * 1000),
          },
        },
      },
    });

    if (status === "Completed") {
      for (const it of items) {
        completedPairs.set(`${customerId}-${it.goodId}`, { customerId, goodId: it.goodId, after: orderDate });
      }
    }
  }

  // Reviews
  console.log("Відгуки...");
  let reviewsCount = 0;
  for (const { customerId, goodId, after } of completedPairs.values()) {
    if (!faker.datatype.boolean({ probability: 0.6 })) continue;
    const rating = faker.helpers.weightedArrayElement([
      { weight: 5, value: 1 },
      { weight: 8, value: 2 },
      { weight: 15, value: 3 },
      { weight: 32, value: 4 },
      { weight: 40, value: 5 },
    ]);
    await prisma.review.create({
      data: {
        customerId,
        goodId,
        rating,
        comment: faker.datatype.boolean({ probability: 0.7 }) ? faker.lorem.sentence() : null,
        createdAt: faker.date.soon({ days: 14, refDate: after }),
      },
    });
    reviewsCount++;
  }

  console.log(
    `Готово: ${Object.keys(catalog).length} категорій, ${goods.length} товарів, ${CUSTOMERS_COUNT} клієнтів, ${ORDERS_COUNT} замовлень, ${reviewsCount} відгуків.`,
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());