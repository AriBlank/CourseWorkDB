import type { Prisma } from "../../generated/prisma/client";

//пошук покупця за його айді
export function findCustomerById(
    tx: Prisma.TransactionClient,
    customerId: number
) {
    return tx.customer.findUnique({
        where: {
            customerId
        },
        select:{
            customerId: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
            isActive: true,
            createdAt: true,
            updatedAt: true
        }
    });
}

// пошук покупця за email
export function findCustomerByEmail(
    tx: Prisma.TransactionClient,
    email: string
) {
    return tx.customer.findUnique({
        where: {
            email
        },
        select:{
            customerId:true
        }
    });
}

//зміна email з перевіркою поточного стану покупця
export function updateCustomerEmail(
    tx: Prisma.TransactionClient,
    data: {
        customerId: number;
        currentEmail: string;
        currentUpdatedAt: Date;
        newEmail: string;
    }
) {
    return tx.customer.updateMany({
        where: {
            customerId: data.customerId,
            isActive: true,
            email: data.currentEmail,
            updatedAt: data.currentUpdatedAt
        },
        data: {
            email: data.newEmail
        }
    });
}
