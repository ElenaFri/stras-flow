/*
  Warnings:

  - You are about to drop the `_POI_Equipment` table. If the table is not empty, all the data it contains will be lost.
  - You are about to alter the column `sizes` on the `EquipmentType` table. The data in that column could be lost. The data in that column will be cast from `String` to `Json`.

*/
-- DropIndex
DROP INDEX "_POI_Equipment_B_index";

-- DropIndex
DROP INDEX "_POI_Equipment_AB_unique";

-- DropTable
PRAGMA foreign_keys=off;
DROP TABLE "_POI_Equipment";
PRAGMA foreign_keys=on;

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_EquipmentType" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "sizes" JSONB,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT INTO "new_EquipmentType" ("createdAt", "description", "id", "name", "sizes") SELECT "createdAt", "description", "id", "name", "sizes" FROM "EquipmentType";
DROP TABLE "EquipmentType";
ALTER TABLE "new_EquipmentType" RENAME TO "EquipmentType";
CREATE UNIQUE INDEX "EquipmentType_name_key" ON "EquipmentType"("name");
CREATE TABLE "new_PlacedEquipment" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "typeId" INTEGER NOT NULL,
    "poiId" INTEGER,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "lat" REAL NOT NULL,
    "lon" REAL NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PlacedEquipment_typeId_fkey" FOREIGN KEY ("typeId") REFERENCES "EquipmentType" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "PlacedEquipment_poiId_fkey" FOREIGN KEY ("poiId") REFERENCES "PointOfInterest" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_PlacedEquipment" ("createdAt", "id", "lat", "lon", "quantity", "typeId") SELECT "createdAt", "id", "lat", "lon", "quantity", "typeId" FROM "PlacedEquipment";
DROP TABLE "PlacedEquipment";
ALTER TABLE "new_PlacedEquipment" RENAME TO "PlacedEquipment";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
