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