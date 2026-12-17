import { findActiveCustomers } from "../repositories/customerQueryRepository.js";

import {
    validateActiveCustomers,
    type ActiveCustomersInput
} from "../validators/customerQueryValidator.js";
//функція яка повертає сторінки з активними покупцями 
export async function getActiveCustomers(input: ActiveCustomersInput) {
    const data = validateActiveCustomers(input);

    return findActiveCustomers(data.page, data.pageSize);
}