/*
  Warnings:

  - You are about to drop the column `poiId` on the `PlacedEquipment` table. All the data in the column will be lost.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_PlacedEquipment" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "typeId" INTEGER NOT NULL,
    "eventId" INTEGER NOT NULL,
    "elements" INTEGER NOT NULL,
    "elementLength" REAL,
    "lat" REAL NOT NULL,
    "lon" REAL NOT NULL,
    "geometry" JSONB,
    "installAt" DATETIME,
    "removeAt" DATETIME,
    "comment" TEXT,
    CONSTRAINT "PlacedEquipment_typeId_fkey" FOREIGN KEY ("typeId") REFERENCES "EquipmentType" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "PlacedEquipment_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_PlacedEquipment" ("comment", "elementLength", "elements", "eventId", "geometry", "id", "installAt", "lat", "lon", "removeAt", "typeId") SELECT "comment", "elementLength", "elements", "eventId", "geometry", "id", "installAt", "lat", "lon", "removeAt", "typeId" FROM "PlacedEquipment";
DROP TABLE "PlacedEquipment";
ALTER TABLE "new_PlacedEquipment" RENAME TO "PlacedEquipment";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
