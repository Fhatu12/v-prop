-- AlterTable
ALTER TABLE "Location" ADD COLUMN "localMunicipality" TEXT;
ALTER TABLE "Location" ADD COLUMN "subArea" TEXT;

-- CreateIndex
CREATE INDEX "Location_province_district_localMunicipality_town_idx" ON "Location"("province", "district", "localMunicipality", "town");
