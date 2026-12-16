import type { Prisma } from "../../generated/prisma/client";

//пошук користувача за його айді
export function findCustomerById(
    tx: Prisma.TransactionClient,
    customerId: number
) {
    return tx.customer.findUnique({
        where: {
            customerId
        }
    });
}

//пошук товарів та повернення повної інформації про них по айді
export function findGoodsByIds(
    tx: Prisma.TransactionClient,
    goodIds: number[]
) {
    return tx.good.findMany({
        where: {
            goodId: {
                in: goodIds
            }
        }
    });
}

//запис даних та створення замовлення в бд
export function createOrderRecord(
    tx: Prisma.TransactionClient,
    data: {
        customerId: number;
        orderDeliveryPlace: string;
        paymentMethod: "Card" | "Cash" | "Bank Transfer";
        totalAmount: Prisma.Decimal;
        items: {
            goodId: number;
            quantity: number;
            priceAtPurchase: Prisma.Decimal;
        }[];
    }
) {
    return tx.order.create({
        data: {
            customerId: data.customerId,
            orderDeliveryPlace: data.orderDeliveryPlace,

            orderItems: {
                create: data.items
            },

            payments: {
                create: {
                    paymentAmount: data.totalAmount,
                    paymentMethod: data.paymentMethod
                }
            }
        },

        include: {
            customer: {
                select: {
                    customerId: true,
                    firstName: true,
                    lastName: true,
                    email: true,
                    phone: true,
                    isActive: true,
                    createdAt: true
                }
            },
            orderItems: {
                include: {
                    good: true
                }
            },
            payments: true
        }
    });
}

//зменшення кількості товару після замовлення
export function decreaseGoodQuantity(
    tx: Prisma.TransactionClient,
    goodId: number,
    quantity: number
) {
    return tx.good.updateMany({
        where: {
            goodId,
            isDeleted: false,
            goodQuantity: {
                gte: quantity
            }
        },
        data: {
            goodQuantity: {
                decrement: quantity
            }
        }
    });
}