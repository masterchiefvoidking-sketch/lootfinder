-- CreateTable
CREATE TABLE "Listing" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "category" TEXT NOT NULL,
    "price" REAL NOT NULL,
    "estimatedMarketValue" REAL NOT NULL DEFAULT 0,
    "estimatedSavings" REAL NOT NULL DEFAULT 0,
    "seller" TEXT NOT NULL DEFAULT '',
    "sellerType" TEXT NOT NULL DEFAULT 'UNKNOWN',
    "location" TEXT NOT NULL DEFAULT '',
    "latitude" REAL,
    "longitude" REAL,
    "distanceMiles" REAL,
    "listingDate" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" DATETIME,
    "condition" TEXT NOT NULL DEFAULT 'UNKNOWN',
    "brand" TEXT NOT NULL DEFAULT '',
    "model" TEXT NOT NULL DEFAULT '',
    "serialNumber" TEXT,
    "ageYears" INTEGER,
    "accessories" TEXT NOT NULL DEFAULT '[]',
    "pickupShipping" TEXT NOT NULL DEFAULT 'UNKNOWN',
    "negotiable" BOOLEAN NOT NULL DEFAULT false,
    "listingUrl" TEXT,
    "sourceId" TEXT,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "dealRating" TEXT NOT NULL DEFAULT 'UNKNOWN',
    "confidenceScore" REAL NOT NULL DEFAULT 0,
    "ratingExplanation" TEXT NOT NULL DEFAULT '',
    "normalizedTitle" TEXT NOT NULL DEFAULT '',
    "importMethod" TEXT NOT NULL DEFAULT 'manual',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Listing_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "Source" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ListingPhoto" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "listingId" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "caption" TEXT NOT NULL DEFAULT '',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ListingPhoto_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ListingHistory" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "listingId" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "field" TEXT NOT NULL DEFAULT '',
    "previousValue" TEXT NOT NULL DEFAULT '',
    "newValue" TEXT NOT NULL DEFAULT '',
    "explanation" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ListingHistory_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PriceEstimate" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "listingId" TEXT NOT NULL,
    "estimatedValue" REAL NOT NULL,
    "confidenceScore" REAL NOT NULL DEFAULT 0,
    "method" TEXT NOT NULL DEFAULT 'heuristic',
    "factors" TEXT NOT NULL DEFAULT '[]',
    "retailPrice" REAL,
    "verifiedSale" REAL,
    "isVerified" BOOLEAN NOT NULL DEFAULT false,
    "notes" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PriceEstimate_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ComparableItem" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "listingId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "price" REAL NOT NULL,
    "source" TEXT NOT NULL DEFAULT '',
    "condition" TEXT NOT NULL DEFAULT 'UNKNOWN',
    "url" TEXT,
    "distanceMiles" REAL,
    "soldDate" DATETIME,
    "isVerified" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ComparableItem_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Wishlist" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "profileId" TEXT,
    "name" TEXT NOT NULL,
    "keywords" TEXT NOT NULL DEFAULT '[]',
    "categories" TEXT NOT NULL DEFAULT '[]',
    "targetPrice" REAL,
    "maxDistanceMiles" REAL,
    "preferredBrands" TEXT NOT NULL DEFAULT '[]',
    "minCondition" TEXT NOT NULL DEFAULT 'UNKNOWN',
    "urgency" TEXT NOT NULL DEFAULT 'MEDIUM',
    "notifyOnMatch" BOOLEAN NOT NULL DEFAULT true,
    "notifyOnPriceDrop" BOOLEAN NOT NULL DEFAULT true,
    "savingsThreshold" REAL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Wishlist_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "UserProfile" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PriceAlert" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "profileId" TEXT,
    "wishlistId" TEXT,
    "listingId" TEXT,
    "alertType" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL DEFAULT '',
    "threshold" REAL,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "isTriggered" BOOLEAN NOT NULL DEFAULT false,
    "triggeredAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PriceAlert_wishlistId_fkey" FOREIGN KEY ("wishlistId") REFERENCES "Wishlist" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "PriceAlert_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "SavedListing" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "listingId" TEXT NOT NULL,
    "profileId" TEXT,
    "status" TEXT NOT NULL DEFAULT 'WATCHING',
    "notes" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "SavedListing_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ListingNote" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "listingId" TEXT NOT NULL,
    "profileId" TEXT,
    "noteType" TEXT NOT NULL DEFAULT 'general',
    "content" TEXT NOT NULL,
    "isPrivate" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ListingNote_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Purchase" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "listingId" TEXT NOT NULL,
    "profileId" TEXT,
    "purchasePrice" REAL NOT NULL,
    "travelCost" REAL NOT NULL DEFAULT 0,
    "taxes" REAL NOT NULL DEFAULT 0,
    "fees" REAL NOT NULL DEFAULT 0,
    "repairs" REAL NOT NULL DEFAULT 0,
    "totalCost" REAL NOT NULL DEFAULT 0,
    "marketValueAtPurchase" REAL NOT NULL DEFAULT 0,
    "margin" REAL,
    "isResale" BOOLEAN NOT NULL DEFAULT false,
    "purchaseDate" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "notes" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Purchase_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Purchase_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "UserProfile" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "TravelEstimate" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "listingId" TEXT NOT NULL,
    "distanceMiles" REAL NOT NULL,
    "drivingMinutes" REAL,
    "fuelCost" REAL NOT NULL DEFAULT 0,
    "timeCost" REAL NOT NULL DEFAULT 0,
    "totalTravelCost" REAL NOT NULL DEFAULT 0,
    "costPerMile" REAL NOT NULL DEFAULT 0.67,
    "isEstimate" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "TravelEstimate_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ListingAnalytics" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "profileId" TEXT,
    "averageSavings" REAL NOT NULL DEFAULT 0,
    "averagePurchasePrice" REAL NOT NULL DEFAULT 0,
    "favoriteCategories" TEXT NOT NULL DEFAULT '[]',
    "favoriteBrands" TEXT NOT NULL DEFAULT '[]',
    "averageDistanceMiles" REAL NOT NULL DEFAULT 0,
    "totalPurchases" INTEGER NOT NULL DEFAULT 0,
    "bestSearchTerms" TEXT NOT NULL DEFAULT '[]',
    "snapshotData" TEXT NOT NULL DEFAULT '{}',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ListingAnalytics_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "UserProfile" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "Listing_category_status_price_idx" ON "Listing"("category", "status", "price");

-- CreateIndex
CREATE INDEX "Listing_dealRating_confidenceScore_idx" ON "Listing"("dealRating", "confidenceScore");

-- CreateIndex
CREATE INDEX "Listing_distanceMiles_idx" ON "Listing"("distanceMiles");

-- CreateIndex
CREATE INDEX "Listing_estimatedSavings_idx" ON "Listing"("estimatedSavings");

-- CreateIndex
CREATE INDEX "Listing_listingDate_idx" ON "Listing"("listingDate");

-- CreateIndex
CREATE INDEX "Listing_normalizedTitle_idx" ON "Listing"("normalizedTitle");

-- CreateIndex
CREATE INDEX "Listing_brand_model_idx" ON "Listing"("brand", "model");

-- CreateIndex
CREATE INDEX "Listing_status_createdAt_idx" ON "Listing"("status", "createdAt");

-- CreateIndex
CREATE INDEX "ListingPhoto_listingId_idx" ON "ListingPhoto"("listingId");

-- CreateIndex
CREATE INDEX "ListingHistory_listingId_createdAt_idx" ON "ListingHistory"("listingId", "createdAt");

-- CreateIndex
CREATE INDEX "PriceEstimate_listingId_createdAt_idx" ON "PriceEstimate"("listingId", "createdAt");

-- CreateIndex
CREATE INDEX "ComparableItem_listingId_idx" ON "ComparableItem"("listingId");

-- CreateIndex
CREATE INDEX "Wishlist_profileId_isActive_idx" ON "Wishlist"("profileId", "isActive");

-- CreateIndex
CREATE INDEX "PriceAlert_profileId_isRead_idx" ON "PriceAlert"("profileId", "isRead");

-- CreateIndex
CREATE INDEX "PriceAlert_listingId_idx" ON "PriceAlert"("listingId");

-- CreateIndex
CREATE INDEX "PriceAlert_wishlistId_idx" ON "PriceAlert"("wishlistId");

-- CreateIndex
CREATE INDEX "SavedListing_profileId_status_idx" ON "SavedListing"("profileId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "SavedListing_listingId_profileId_key" ON "SavedListing"("listingId", "profileId");

-- CreateIndex
CREATE INDEX "ListingNote_listingId_idx" ON "ListingNote"("listingId");

-- CreateIndex
CREATE INDEX "Purchase_profileId_purchaseDate_idx" ON "Purchase"("profileId", "purchaseDate");

-- CreateIndex
CREATE INDEX "Purchase_listingId_idx" ON "Purchase"("listingId");

-- CreateIndex
CREATE INDEX "TravelEstimate_listingId_idx" ON "TravelEstimate"("listingId");

-- CreateIndex
CREATE INDEX "ListingAnalytics_profileId_createdAt_idx" ON "ListingAnalytics"("profileId", "createdAt");
