-- AlterTable
ALTER TABLE "StatusSubscription" ADD COLUMN     "pageId" TEXT;

-- CreateTable
CREATE TABLE "StatusPage" (
    "id" TEXT NOT NULL,
    "teamId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "visibility" TEXT NOT NULL,
    "published" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StatusPage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StatusPageService" (
    "id" TEXT NOT NULL,
    "pageId" TEXT NOT NULL,
    "serviceId" TEXT NOT NULL,

    CONSTRAINT "StatusPageService_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "StatusPage_slug_key" ON "StatusPage"("slug");

-- CreateIndex
CREATE INDEX "StatusPage_teamId_idx" ON "StatusPage"("teamId");

-- CreateIndex
CREATE INDEX "StatusPageService_serviceId_idx" ON "StatusPageService"("serviceId");

-- CreateIndex
CREATE UNIQUE INDEX "StatusPageService_pageId_serviceId_key" ON "StatusPageService"("pageId", "serviceId");

-- CreateIndex
CREATE INDEX "StatusSubscription_pageId_idx" ON "StatusSubscription"("pageId");

-- AddForeignKey
ALTER TABLE "StatusSubscription" ADD CONSTRAINT "StatusSubscription_pageId_fkey" FOREIGN KEY ("pageId") REFERENCES "StatusPage"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StatusPage" ADD CONSTRAINT "StatusPage_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StatusPageService" ADD CONSTRAINT "StatusPageService_pageId_fkey" FOREIGN KEY ("pageId") REFERENCES "StatusPage"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StatusPageService" ADD CONSTRAINT "StatusPageService_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "Service"("id") ON DELETE CASCADE ON UPDATE CASCADE;
