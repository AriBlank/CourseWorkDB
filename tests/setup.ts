import dotenv from "dotenv";

dotenv.config({ path: ".env.test", override: true });

if (!process.env.DATABASE_URL?.includes("shop_test")) {
  throw new Error("Refusing to run tests: DATABASE_URL must point to the shop_test database");
}