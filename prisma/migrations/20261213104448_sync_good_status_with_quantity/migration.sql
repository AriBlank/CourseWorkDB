-- AlterTable
ALTER TABLE "goods" ALTER COLUMN "goodStatus" SET DEFAULT 'Out of Stock';

--видалення чека з обмеженнями для статусу
ALTER TABLE "goods"
DROP CONSTRAINT "chk_goods_status_valid";

--функція для зміни статусу згідно кількості
CREATE OR REPLACE FUNCTION sync_good_status_with_quantity()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW."goodQuantity" = 0 THEN
        NEW."goodStatus" := 'Out of Stock';
    ELSE
        NEW."goodStatus" := 'In Stock';
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql; 

--тригер на додавання або оновлення кількості/статусу товара
CREATE TRIGGER trg_sync_good_status
BEFORE INSERT OR UPDATE OF "goodQuantity", "goodStatus"
ON "goods"
FOR EACH ROW
EXECUTE FUNCTION sync_good_status_with_quantity();

--чек на обмеження значень для статусу
ALTER TABLE "goods"
ADD CONSTRAINT "chk_goods_status_valid"
CHECK ("goodStatus" IN ('In Stock', 'Out of Stock'));

--чек на обмеження комбінацій для статусу та кількості
ALTER TABLE "goods"
ADD CONSTRAINT "chk_goods_status_quantity_consistent"
CHECK (
    ("goodQuantity" = 0 AND "goodStatus" = 'Out of Stock')
    OR
    ("goodQuantity" > 0 AND "goodStatus" = 'In Stock')
);