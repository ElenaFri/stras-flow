-- AlterTable
ALTER TABLE "TypeEquipement" ADD COLUMN "description" TEXT;
ALTER TABLE "TypeEquipement" ADD COLUMN "sizes" TEXT;

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_EquipementPlace" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "typeId" INTEGER NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "lat" REAL NOT NULL,
    "lon" REAL NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "EquipementPlace_typeId_fkey" FOREIGN KEY ("typeId") REFERENCES "TypeEquipement" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_EquipementPlace" ("id", "lat", "lon", "quantity", "typeId") SELECT "id", "lat", "lon", "quantity", "typeId" FROM "EquipementPlace";
DROP TABLE "EquipementPlace";
ALTER TABLE "new_EquipementPlace" RENAME TO "EquipementPlace";
CREATE TABLE "new_PointInteret" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "lat" REAL NOT NULL,
    "lon" REAL NOT NULL,
    "comment" TEXT,
    "photos" JSONB,
    "orderIndex" INTEGER,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT INTO "new_PointInteret" ("comment", "id", "lat", "lon", "orderIndex", "photos") SELECT "comment", "id", "lat", "lon", "orderIndex", "photos" FROM "PointInteret";
DROP TABLE "PointInteret";
ALTER TABLE "new_PointInteret" RENAME TO "PointInteret";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
