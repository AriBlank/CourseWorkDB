import type { Prisma } from "../../generated/prisma/client";

// Знайти замовлення разом із платежами
export function findOrderWithPayments(
    tx: Prisma.TransactionClient, 
    orderId: number
) {
  return tx.order.findUnique({
    where: { orderId },
    include: { payments: true },
  });
}

// Порахувати позиції замовлення
export function countOrderItems(
    tx: Prisma.TransactionClient, 
    orderId: number
) {
  return tx.orderItem.count({ 
    where: { orderId } 
  });
}

// Видалити всі платежі замовлення
export function deletePaymentsOfOrder(
    tx: Prisma.TransactionClient, 
    orderId: number
) {
  return tx.payment.deleteMany({ 
    where: { orderId } 
  });
}

// Видалити замовлення, ЛИШЕ ЯКЩО воно скасоване
export function deleteOrderIfCancelled(
    tx: Prisma.TransactionClient, 
    orderId: number
) {
  return tx.order.deleteMany({
    where: { orderId, orderStatus: "Cancelled" },
  });
}

// Чи існує клієнт
export function findCustomerById(
    tx: Prisma.TransactionClient,
    customerId: number,
) {
  return tx.customer.findUnique({
    where: { customerId },
    select: { customerId: true },
  });
}

// Сторінка замовлень клієнта разом із платежами, найновіші першими
export function findCustomerOrdersPage(
    tx: Prisma.TransactionClient,
    customerId: number,
    skip: number,
    take: number,
) {
  return tx.order.findMany({
    where: { customerId },
    include: { payments: { orderBy: [{ paymentDate: "asc" }, { paymentId: "asc" }] } },
    orderBy: [{ orderDate: "desc" }, { orderId: "desc" }],
    skip,
    take,
  });
}

// Загальна кількість замовлень клієнта
export function countCustomerOrders(
    tx: Prisma.TransactionClient,
    customerId: number,
) {
  return tx.order.count({
    where: { customerId },
  });
}