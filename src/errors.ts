/** Базовий клас для всіх наших помилок. */
export class AppError extends Error {
  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

/** Вхідні дані не пройшли валідацію. */
export class ValidationError extends AppError {
  constructor(public readonly details: string[]) {
    super(`Validation failed: ${details.join("; ")}`);
  }
}

/** Потрібну сутність не знайдено. */
export class NotFoundError extends AppError {}