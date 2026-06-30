-- CreateTable
CREATE TABLE "Development" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "town" TEXT NOT NULL,
    "area" TEXT,
    "description" TEXT NOT NULL,
    "priceFrom" INTEGER,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Listing" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "price" INTEGER NOT NULL,
    "saleType" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "propertyType" TEXT NOT NULL,
    "bedrooms" INTEGER,
    "bathrooms" INTEGER,
    "parking" INTEGER,
    "erfSize" INTEGER,
    "floorSize" INTEGER,
    "addressText" TEXT NOT NULL,
    "lat" REAL,
    "lng" REAL,
    "images" JSONB NOT NULL,
    "featured" BOOLEAN NOT NULL DEFAULT false,
    "publishedAt" DATETIME,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "locationId" TEXT NOT NULL,
    "agentId" TEXT NOT NULL,
    CONSTRAINT "Listing_locationId_fkey" FOREIGN KEY ("locationId") REFERENCES "Location" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Listing_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "Agent" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_Listing" ("addressText", "agentId", "bathrooms", "bedrooms", "category", "createdAt", "description", "erfSize", "floorSize", "id", "images", "lat", "lng", "locationId", "parking", "price", "propertyType", "saleType", "status", "title", "updatedAt") SELECT "addressText", "agentId", "bathrooms", "bedrooms", "category", "createdAt", "description", "erfSize", "floorSize", "id", "images", "lat", "lng", "locationId", "parking", "price", "propertyType", "saleType", "status", "title", "updatedAt" FROM "Listing";
DROP TABLE "Listing";
ALTER TABLE "new_Listing" RENAME TO "Listing";
CREATE INDEX "Listing_saleType_category_status_createdAt_idx" ON "Listing"("saleType", "category", "status", "createdAt");
CREATE INDEX "Listing_status_publishedAt_featured_idx" ON "Listing"("status", "publishedAt", "featured");
CREATE INDEX "Listing_locationId_idx" ON "Listing"("locationId");
CREATE INDEX "Listing_agentId_idx" ON "Listing"("agentId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "Development_town_createdAt_idx" ON "Development"("town", "createdAt");
