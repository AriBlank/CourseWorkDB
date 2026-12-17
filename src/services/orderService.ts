import { prisma } from "../db";
import { NotFoundError, OrderNotDeletableError } from "../errors";
import {
  countCustomerOrders,
  countOrderItems,
  deleteOrderIfCancelled,
  deletePaymentsOfOrder,
  findCustomerById,
  findCustomerOrdersPage,
  findOrderWithPayments,
} from "../repositories/orderRepository";
import { type DeleteOrderInput, validateDeleteOrderInput } from "../validators/orderValidator";
import { type ListCustomerOrdersInput, validateListCustomerOrdersInput } from "../validators/queryValidator";

export async function deleteCancelledOrder(input: DeleteOrderInput) {
  // 1. Валідація до транзакції
  const data = validateDeleteOrderInput(input);

  return prisma.$transaction(async (tx) => {
    // 2. Знайти замовлення разом із платежами
    const order = await findOrderWithPayments(tx, data.orderId);
    if (!order) {
      throw new NotFoundError(`Order ${data.orderId} not found`);
    }

    // 3. Видаляти можна лише скасоване замовлення
    if (order.orderStatus !== "Cancelled") {
      throw new OrderNotDeletableError(order.orderId, "only cancelled orders can be deleted");
    }

    // 4. Оплачений платіж видаляти не можна: гроші не повернуті
    const hasPaidPayment = order.payments.some((payment) => payment.paymentStatus === "Paid");
    if (hasPaidPayment) {
      throw new OrderNotDeletableError(order.orderId, "it has a paid payment");
    }

    // 5. Рахуємо позиції ДО видалення (після нього вони зникнуть каскадом)
    const itemsCount = await countOrderItems(tx, data.orderId);

    // 6. Спершу платежі (RESTRICT не дасть видалити замовлення, поки вони є)
    const deletedPayments = await deletePaymentsOfOrder(tx, data.orderId);

    // 7. Видаляємо замовлення, лише якщо воно все ще скасоване
    const deletedOrder = await deleteOrderIfCancelled(tx, data.orderId);
    if (deletedOrder.count === 0) {
      // Статус змінили, поки ми працювали. Кидаємо помилку, і транзакція відкотить видалення платежів
      throw new OrderNotDeletableError(order.orderId, "it was changed while deleting");
    }

    // 8. Звіт про те, що видалено
    return {
      orderId: data.orderId,
      deletedItems: itemsCount,
      deletedPayments: deletedPayments.count,
    };
  });
}

export async function listCustomerOrders(input: ListCustomerOrdersInput) {
  // 1. Валідація до транзакції
  const data = validateListCustomerOrdersInput(input);

  return prisma.$transaction(async (tx) => {
    // 2. Чи існує клієнт?
    const customer = await findCustomerById(tx, data.customerId);
    if (!customer) {
      throw new NotFoundError(`Customer ${data.customerId} not found`);
    }

    // 3. Скільки замовлень пропустити
    const skip = (data.page - 1) * data.pageSize;

    // 4. Сторінка замовлень і загальна кількість
    const items = await findCustomerOrdersPage(tx, data.customerId, skip, data.pageSize);
    const total = await countCustomerOrders(tx, data.customerId);

    // 5. Результат
    return {
      items,
      total,
      page: data.page,
      pageSize: data.pageSize,
      totalPages: Math.ceil(total / data.pageSize),
    };
  });
}