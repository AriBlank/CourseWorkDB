import { prisma } from "../db.js";

import { Prisma } from "../../generated/prisma/client";

import {
    NotFoundError,
    CustomerInactiveError,
    ValidationError
} from "../../src/errors.js";

import {
    findCustomerById,
    findGoodsByIds,
    decreaseGoodQuantity,
    createOrderRecord
} from "../repositories/orderPaymentRepository.js";

import {
    validateCreateOrder,
    type CreateOrderInput
} from "../validators/orderPaymentValidator.js";

export async function createOrderWithPayment(input: CreateOrderInput) {

    //перевірка та очищення вхідних даних 
    const data = validateCreateOrder(input);
    //створення транзакції
    return prisma.$transaction(async (tx) => {

        //пошук користувача
        const customer = await findCustomerById(tx, data.customerId);
        if (!customer) {
            throw new NotFoundError(`Customer with ID ${data.customerId} was not found`);
        }

        //перевірка активності користувача
        if (!customer.isActive) {
            throw new CustomerInactiveError(data.customerId);
        }

        //отримання товарів
        const goods = await findGoodsByIds(
            tx,
            data.items.map(item => item.goodId)
        );


        let totalAmount = new Prisma.Decimal(0);
        const orderItems: {
            goodId: number;
            quantity: number;
            priceAtPurchase: Prisma.Decimal;
        }[] = [];
        //цикл для кожного товару в замовленні; перевіряє товари та розраховує суму
        for (const item of data.items) {

            const good = goods.find(g => g.goodId === item.goodId);

            //перевірка існування товару
            if (!good || good.isDeleted) {
                throw new NotFoundError(`Good with ID ${item.goodId} was not found`);
            }

            //перевірка наявності товару
            if (good.goodStatus !== "In Stock") {
                throw new ValidationError([`Good "${good.goodName}" is out of stock`]);
            }

            //перевірка достатньої кількості
            if (good.goodQuantity < item.quantity) {
                throw new ValidationError([`Not enough quantity of "${good.goodName}". Available: ${good.goodQuantity}, requested: ${item.quantity}`]);
            }

            //зменшення кількості товару після покупки
            const updateResult = await decreaseGoodQuantity(
                tx,
                good.goodId,
                item.quantity
            );

            if (updateResult.count !== 1) {
                throw new ValidationError([
                    `Good "${good.goodName}" no longer has enough available stock`
                ]);
            }

            //додавання вартості товару до загальної суми
            totalAmount = totalAmount.plus(
                good.goodPrice.mul(item.quantity)
            );

            //дані про товар для таблиці OrderItem
            orderItems.push({
                goodId: item.goodId,
                quantity: item.quantity,
                priceAtPurchase: good.goodPrice
            });
        }

        //створення замовлення, товарів та оплати
        return createOrderRecord(tx, {
            customerId: data.customerId,
            orderDeliveryPlace: data.orderDeliveryPlace,
            paymentMethod: data.paymentMethod,
            totalAmount,
            items: orderItems
        });
    });
}
