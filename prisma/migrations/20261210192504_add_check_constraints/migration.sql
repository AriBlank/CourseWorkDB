-- customers
ALTER TABLE "customers"
  ADD CONSTRAINT "chk_customers_email_format"
    CHECK ("email" ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  ADD CONSTRAINT "chk_customers_phone_format"
    CHECK ("phone" IS NULL OR "phone" ~ '^\+?[0-9]{7,15}$');

-- goods
ALTER TABLE "goods"
  ADD CONSTRAINT "chk_goods_price_nonnegative" CHECK ("goodPrice" >= 0),
  ADD CONSTRAINT "chk_goods_quantity_nonnegative" CHECK ("goodQuantity" >= 0),
  ADD CONSTRAINT "chk_goods_status_valid"
    CHECK ("goodStatus" IN ('In Stock', 'Out of Stock', 'Discontinued'));

-- orders
ALTER TABLE "orders"
  ADD CONSTRAINT "chk_orders_status_valid"
    CHECK ("orderStatus" IN ('Pending', 'Paid', 'Shipped', 'Completed', 'Cancelled'));

-- order_items
ALTER TABLE "order_items"
  ADD CONSTRAINT "chk_order_items_quantity_positive" CHECK ("quantity" > 0),
  ADD CONSTRAINT "chk_order_items_price_nonnegative" CHECK ("priceAtPurchase" >= 0);

-- payments
ALTER TABLE "payments"
  ADD CONSTRAINT "chk_payments_amount_nonnegative" CHECK ("paymentAmount" >= 0),
  ADD CONSTRAINT "chk_payments_method_valid"
    CHECK ("paymentMethod" IN ('Card', 'Cash', 'Bank Transfer')),
  ADD CONSTRAINT "chk_payments_status_valid"
    CHECK ("paymentStatus" IN ('Pending', 'Paid', 'Failed', 'Refunded'));

-- reviews
ALTER TABLE "reviews"
  ADD CONSTRAINT "chk_reviews_rating_range" CHECK ("rating" BETWEEN 1 AND 5);