/*
  Warnings:

  - You are about to drop the column `status` on the `PointOfInterest` table. All the data in the column will be lost.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_PointOfInterest" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "address" TEXT,
    "eventId" INTEGER NOT NULL,
    "geometryId" INTEGER,
    "lat" REAL NOT NULL,
    "lon" REAL NOT NULL,
    "orderIndex" INTEGER,
    "expectedInstall" DATETIME,
    "expectedRemove" DATETIME,
    "comment" TEXT,
    "photos" JSONB,
    "treated" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "PointOfInterest_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "PointOfInterest_geometryId_fkey" FOREIGN KEY ("geometryId") REFERENCES "Geometry" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_PointOfInterest" ("address", "comment", "eventId", "expectedInstall", "expectedRemove", "geometryId", "id", "lat", "lon", "name", "orderIndex", "photos") SELECT "address", "comment", "eventId", "expectedInstall", "expectedRemove", "geometryId", "id", "lat", "lon", "name", "orderIndex", "photos" FROM "PointOfInterest";
DROP TABLE "PointOfInterest";
ALTER TABLE "new_PointOfInterest" RENAME TO "PointOfInterest";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
