import { prisma } from "../db.js";

import {
    NotFoundError,
    CustomerInactiveError,
    DuplicateCustomerEmailError,
    CustomerConcurrentUpdateError
} from "../errors.js";

import {
    findCustomerById,
    findCustomerByEmail,
    updateCustomerEmail as updateCustomerEmailRecord
} from "../repositories/customerEmailRepository.js";

import {
    validateUpdateCustomerEmail,
    type UpdateCustomerEmailInput
} from "../validators/customerEmailValidator.js";


export async function updateCustomerEmail(
    input: UpdateCustomerEmailInput
) {
    const data = validateUpdateCustomerEmail(input);

    return await prisma.$transaction(async (tx) => {

        //пошук покупця
        const customer = await findCustomerById(tx, data.customerId);

        if (!customer) {
            throw new NotFoundError("Customer not found");
        }

        //перевірка активності покупця
        if (!customer.isActive) {
            throw new CustomerInactiveError(customer.customerId);
        }

        //якщо email не змінюється
        if (customer.email === data.newEmail) {
            return customer;
        }

        //перевірка, чи не зайнятий новий email
        const existingCustomer = await findCustomerByEmail(tx, data.newEmail);

        if (existingCustomer) {
            throw new DuplicateCustomerEmailError(data.newEmail);
        }

        //зміна email з перевіркою поточного стану покупця
        const result = await updateCustomerEmailRecord(tx, {
            customerId: customer.customerId,
            currentEmail: customer.email,
            currentUpdatedAt: customer.updatedAt,
            newEmail: data.newEmail
        });

        //перевірка результату оновлення
        if (result.count !== 1) {
            throw new CustomerConcurrentUpdateError(customer.customerId);
        }

        //отримання оновлених даних
        const updatedCustomer = await findCustomerById(tx, customer.customerId);

        if (!updatedCustomer) {
            throw new NotFoundError("Customer not found");
        }

        return updatedCustomer;
    });
}