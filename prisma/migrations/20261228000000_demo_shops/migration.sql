-- AlterTable
ALTER TABLE "Shop" ADD COLUMN "demo" BOOLEAN NOT NULL DEFAULT false;

-- CreateIndex
CREATE INDEX "Shop_demo_createdAt_idx" ON "Shop"("demo", "createdAt");
