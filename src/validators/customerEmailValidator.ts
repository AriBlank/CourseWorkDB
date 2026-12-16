import { ValidationError } from "../errors.js";

//тип вхідних даних
export type UpdateCustomerEmailInput = {
    customerId: number;
    newEmail: string;
};

//функція для перевірки вхідних даних перед зміною емейла покупця
export function validateUpdateCustomerEmail(
    input: UpdateCustomerEmailInput
): UpdateCustomerEmailInput {
    const errors: string[] = [];

    //перевірка айді покупця
    if (!Number.isInteger(input.customerId) || input.customerId <= 0) {
        errors.push("CustomerId must be a positive integer");
    }

    //перевірка типу та очищення від пробілів
    const email = typeof input.newEmail === "string"
        ? input.newEmail.trim()
        : "";

    //перевірка на порожній емейл
    if (!email) {
        errors.push("Email cannot be empty");
    } else {
    //перевірка чи відповідає емейл шаблону
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            errors.push("Invalid email format");
        }

        if (email.length > 150) {
            errors.push("Email cannot exceed 150 characters");
        }
    }

    //первірка масиву з помилками
    if (errors.length > 0) {
        throw new ValidationError(errors);
    }

    //повернення перевірених даних
    return {
        ...input,
        newEmail: email
    };
}
