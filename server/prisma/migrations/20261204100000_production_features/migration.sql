-- AlterTable
ALTER TABLE "AdminAuditLog" ADD COLUMN     "details" TEXT;

-- AlterTable
ALTER TABLE "Booking" ADD COLUMN     "actualReturnedAt" TIMESTAMP(3),
ADD COLUMN     "commissionAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "durationHours" INTEGER NOT NULL DEFAULT 24,
ADD COLUMN     "pickupConditionNotes" TEXT,
ADD COLUMN     "rentalAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "returnConditionNotes" TEXT,
ADD COLUMN     "statusReason" TEXT;

-- AlterTable
ALTER TABLE "Dispute" ADD COLUMN     "aiAnalysis" TEXT,
ADD COLUMN     "textEvidence" TEXT;

-- AlterTable
ALTER TABLE "Item" ADD COLUMN     "aiSummary" TEXT,
ADD COLUMN     "isArchived" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "moderationNote" TEXT,
ADD COLUMN     "tags" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- AlterTable
ALTER TABLE "Message" ADD COLUMN     "isRead" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "NeedRequest" ADD COLUMN     "aiParsedSummary" TEXT,
ADD COLUMN     "category" TEXT,
ADD COLUMN     "parsedByAi" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "NeedRequestItem" ADD COLUMN     "category" TEXT,
ADD COLUMN     "matchReason" TEXT,
ADD COLUMN     "matchScore" DOUBLE PRECISION;

-- AlterTable
ALTER TABLE "Notification" ADD COLUMN     "link" TEXT,
ADD COLUMN     "type" TEXT;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "aiTrustSummary" TEXT,
ADD COLUMN     "idRejectionReason" TEXT,
ADD COLUMN     "notificationPrefs" JSONB;

-- CreateTable
CREATE TABLE "Category" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "icon" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Category_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Category_name_key" ON "Category"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Category_slug_key" ON "Category"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Review_bookingId_reviewerId_key" ON "Review"("bookingId", "reviewerId");

