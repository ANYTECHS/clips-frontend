DROP INDEX IF EXISTS "Subscription_paymentMethod_idx";
ALTER TABLE "Subscription" DROP COLUMN IF EXISTS "paymentMethod";
