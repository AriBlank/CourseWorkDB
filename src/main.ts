import { prisma } from "./db";
import { AppError } from "./errors";
import { createGoodWithCategory, listGoodsByCategory, updateGood } from "./services/goodService";
import { deleteCancelledOrder, listCustomerOrders } from "./services/orderService";
import { getTopGoodsByCategory } from "./services/analyticsService";

import { getActiveCustomers } from "./services/customerQueryService";
import { getLeastPurchasedGoods } from "./services/goodPopularityService";
import { getGoodsSortedByPrice } from "./services/goodQueryService";
import { updateCustomerEmail } from "./services/customerEmailService";
import { softDeleteGoodById } from "./services/goodSoftDeleteService";
import { createOrderWithPayment } from "./services/orderPaymentService";

const DEMO_GOOD_PREFIX = "Demo good ";
const DEMO_CATEGORY = "Demo category";

// prints a result as readable JSON (Decimal and Date values become strings)
function printJson(result: unknown) {
  console.log(JSON.stringify(result, null, 2));
}

// runs one demo step and prints its result. Expected errors (AppError) are printed, not thrown.
async function step<T>(
  title: string,
  run: () => Promise<T>,
  print: (result: T) => void = printJson,
): Promise<T | undefined> {
  console.log(`\n=== ${title}`);
  try {
    const result = await run();
    print(result);
    return result;
  } catch (error) {
    if (error instanceof AppError) {
      console.log(`Expected error: ${error.constructor.name}: ${error.message}`);
      return undefined;
    }
    throw error;
  }
}

// removes everything the demo creates, so every run starts from the same state
async function cleanupDemoData() {
  await prisma.good.deleteMany({ where: { goodName: { startsWith: DEMO_GOOD_PREFIX } } });
  await prisma.category.deleteMany({ where: { categoryName: DEMO_CATEGORY } });
}

async function main() {
  await cleanupDemoData();

   let demoOrderId: number | undefined;  

  const goodName = `${DEMO_GOOD_PREFIX}${Date.now()}`;

  // create category + good in one transaction
  const created = await step("1. Create a good with its category", () =>
    createGoodWithCategory({
      goodName,
      goodPrice: 199.99,
      goodQuantity: 5,
      categoryName: DEMO_CATEGORY,
      categoryDescription: "Created by the demo script",
    }),
  );

  // create with a duplicate name: the whole transaction is rejected
  await step("1b. Create the same good again (expect DuplicateGoodError)", () =>
    createGoodWithCategory({
      goodName,
      goodPrice: 199.99,
      categoryName: DEMO_CATEGORY,
    }),
  );

  // update with optimistic locking
  if (created) {
    const updated = await step("2. Update the price (optimistic locking)", () =>
      updateGood({
        goodId: created.goodId,
        expectedUpdatedAt: created.updatedAt,
        newPrice: 249.99,
      }),
    );

    // Reusing the OLD updatedAt simulates a user who read the good before the update
    if (updated) {
      await step("2b. Update with a stale updatedAt (expect ConcurrentUpdateError)", () =>
        updateGood({
          goodId: created.goodId,
          expectedUpdatedAt: created.updatedAt,
          newPrice: 300,
        }),
      );
    }

    // select list goods of a category with pagination
    await step("3. List goods of the demo category (page 1, size 5)", () =>
      listGoodsByCategory({ categoryId: created.categoryId, page: 1, pageSize: 5 }),
    );
  }

  // select orders of a customer with payments
  const customer = await prisma.customer.findFirst({ 
    where: { isActive: true },
    orderBy: { customerId: "asc" } });
  if (customer) {
    await step(`4. Orders of customer ${customer.customerId} (page 1, size 3)`, () =>
      listCustomerOrders({ customerId: customer.customerId, page: 1, pageSize: 3 }),
    );
  } else {
    console.log("\n=== 4. No customers found. Run `npm run seed` first.");
  }

  // top goods per category by revenue
  await step(
    "5. Top 3 goods per category by revenue",
    () => getTopGoodsByCategory({ topN: 3 }),
    (rows) => console.table(rows),
  );

  // hard delete of a cancelled order
  if (created && customer) {
    const cancelled = await prisma.order.create({
      data: {
        customerId: customer.customerId,
        orderDate: new Date(),
        orderStatus: "Cancelled",
        orderDeliveryPlace: "Kyiv, Demo street 1",
        orderItems: {
          create: [{ goodId: created.goodId, quantity: 1, priceAtPurchase: 249.99 }],
        },
      },
    });

    await step(`6. Delete cancelled order ${cancelled.orderId}`, () =>
      deleteCancelledOrder({ orderId: cancelled.orderId }),
    );
  }


  // 7. Goods sorted by price
  await step("7. Goods sorted by price", () =>
    getGoodsSortedByPrice({ page: 1, pageSize: 5 }),
  );

  // 8. Active customers with orders
  await step("8. Active customers with orders", () =>
    getActiveCustomers({ page: 1, pageSize: 5 }),
  );

  // 9. Least purchased and never purchased goods
  await step("9. Least purchased goods", () =>
    getLeastPurchasedGoods(),
  );
  // 10. Create order with payment
  if (created && customer) {
    const demoOrder = await step("10. Create order with payment", () =>
      createOrderWithPayment({
        customerId: customer.customerId,
        orderDeliveryPlace: "Kyiv, Demo street 1",
        paymentMethod: "Card",
        items: [
          {
            goodId: created.goodId,
            quantity: 1,
          },
        ],
      }),
    );

    if (demoOrder) {
      demoOrderId = demoOrder.orderId;
    }
  }

  // 11. Update customer email
  if (customer) {
    const originalEmail = customer.email;
    const demoEmail = `demo-${Date.now()}@example.com`;

    await step(`11. Update email of customer ${customer.customerId}`, async () => {
      let wasUpdated = false;

      try {
        const updatedCustomer = await updateCustomerEmail({
          customerId: customer.customerId,
          newEmail: demoEmail,
        });

        wasUpdated = true;

        return updatedCustomer;
      } finally {
        // restore original email
        if (wasUpdated) {
          await updateCustomerEmail({
            customerId: customer.customerId,
            newEmail: originalEmail,
          });
        }
      }
    });
  }

  // 12. Soft delete demo good
  if (created) {
    await step(`12. Soft delete good ${created.goodId}`, () =>
      softDeleteGoodById({ goodId: created.goodId }),
    );
  }

  // cleanup demo order
  if (demoOrderId !== undefined) {
    await prisma.orderItem.deleteMany({
      where: { orderId: demoOrderId },
    });

    await prisma.payment.deleteMany({
      where: { orderId: demoOrderId },
    });

    await prisma.order.deleteMany({
      where: { orderId: demoOrderId },
    });
  }
  await cleanupDemoData();
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());