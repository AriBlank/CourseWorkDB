/** Базовий клас для всіх помилок */
export class AppError extends Error {
  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

/** Вхідні дані не пройшли валідацію */
export class ValidationError extends AppError {
  constructor(public readonly details: string[]) {
    super(`Validation failed: ${details.join("; ")}`);
  }
}

/** Потрібну сутність не знайдено */
export class NotFoundError extends AppError {}


/** Товар із такою назвою вже є в цій категорії */
export class DuplicateGoodError extends AppError {
  constructor(goodName: string, categoryName: string) {
    super(`Good "${goodName}" already exists in category "${categoryName}"`);
  }
}

/** Коли одночасно змінюють дані товару */
export class ConcurrentUpdateError extends AppError {
  constructor(goodId: number) {
    super(`The good ${goodId} was modified concurrently while you were working. Please reload the current state and try the operation again.`);
  }
}

/* Замовлення не можна видалити (не скасоване або є оплачений платіж) */
export class OrderNotDeletableError extends AppError {
  constructor(orderId: number, reason: string) {
    super(`Order ${orderId} cannot be deleted: ${reason}`);
  }
}

//корисувач не активний
export class CustomerInactiveError extends AppError {
    constructor(customerId: number) {
        super(`Customer "${customerId}" is inactive`);
    }
}

//одночасно змінюють дані про одного корисутвача
export class CustomerConcurrentUpdateError extends AppError {
    constructor(customerId: number) {
        super(`Customer ${customerId} was modified concurrently. Please try again.`);
    }
}

//email вже використовується іншим покупцем
export class DuplicateCustomerEmailError extends AppError {
    constructor(email: string) {
        super(`Email "${email}" is already used by another customer`);
    }
}