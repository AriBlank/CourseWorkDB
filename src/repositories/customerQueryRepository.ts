import { prisma } from "../db.js";

// отримання активних покупців разом з їхніми замовленнями
export function findActiveCustomers(
    page: number,
    pageSize: number
) {
    return prisma.customer.findMany({
        where: {
            isActive: true
        },
        orderBy: {
            createdAt: "desc"
        },
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: {
            customerId: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
            isActive: true,
            createdAt: true,
            orders: {
                select: {
                    orderId: true,
                    orderDate: true,
                    orderStatus: true
                }
            }
        }
    });
}