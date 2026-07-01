-- CreateEnum
CREATE TYPE "public"."LocationType" AS ENUM (
  'PROVINCE',
  'DISTRICT_MUNICIPALITY',
  'LOCAL_MUNICIPALITY',
  'MARKET_REGION',
  'MARKET_NODE',
  'FORMAL_TOWN',
  'TOWNSHIP',
  'SUBURB',
  'VILLAGE',
  'FARM_AREA',
  'TOURISM_NODE',
  'BORDER_NODE',
  'INDUSTRIAL_NODE',
  'LOCALITY',
  'SUB_AREA'
);

-- CreateEnum
CREATE TYPE "public"."LocationScope" AS ENUM (
  'STATUTORY',
  'PRODUCT_DEFINED',
  'HISTORICAL_CONTEXT'
);

-- AlterTable
ALTER TABLE "public"."Location"
  ADD COLUMN "locationType" "public"."LocationType" NOT NULL DEFAULT 'LOCALITY',
  ADD COLUMN "locationScope" "public"."LocationScope" NOT NULL DEFAULT 'PRODUCT_DEFINED',
  ADD COLUMN "canonicalName" TEXT,
  ADD COLUMN "canonicalSlug" TEXT,
  ADD COLUMN "parentId" TEXT,
  ADD COLUMN "municipalityCode" TEXT,
  ADD COLUMN "districtCode" TEXT,
  ADD COLUMN "sourceLabel" TEXT,
  ADD COLUMN "deferredReason" TEXT,
  ADD COLUMN "legacySlugs" JSONB,
  ADD COLUMN "isCanonical" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "isSelectable" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "isBrowseLanding" BOOLEAN NOT NULL DEFAULT true;

-- CreateTable
CREATE TABLE "public"."LocationAlias" (
  "id" TEXT NOT NULL,
  "locationId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "kind" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "LocationAlias_pkey" PRIMARY KEY ("id")
);

-- Normalise existing municipality display values while retaining route slugs.
UPDATE "public"."Location"
SET "localMunicipality" = CASE "localMunicipality"
  WHEN 'makhado' THEN 'Makhado'
  WHEN 'thulamela' THEN 'Thulamela'
  WHEN 'musina' THEN 'Musina'
  WHEN 'collins-chabane' THEN 'Collins Chabane'
  ELSE "localMunicipality"
END
WHERE "localMunicipality" IN (
  'makhado',
  'thulamela',
  'musina',
  'collins-chabane'
);

-- Vuwani is a Collins Chabane municipal node. Preserve row IDs and listing FKs.
UPDATE "public"."Location"
SET
  "localMunicipality" = 'Collins Chabane',
  "legacySlugs" = '["makhado/vuwani"]'::jsonb,
  "sourceLabel" = 'Collins Chabane Municipality IDP 2025/26'
WHERE "town" = 'Vuwani'
  AND "district" = 'Vhembe';

UPDATE "public"."Location"
SET
  "districtCode" = 'DC34',
  "municipalityCode" = CASE "localMunicipality"
    WHEN 'Musina' THEN 'LIM341'
    WHEN 'Thulamela' THEN 'LIM343'
    WHEN 'Makhado' THEN 'LIM344'
    WHEN 'Collins Chabane' THEN 'LIM345'
    ELSE "municipalityCode"
  END,
  "canonicalName" = COALESCE("subArea", "area", "town"),
  "canonicalSlug" = lower(regexp_replace(COALESCE("subArea", "area", "town"), '[^a-zA-Z0-9]+', '-', 'g')),
  "locationType" = CASE
    WHEN "subArea" IS NOT NULL THEN 'SUB_AREA'::"public"."LocationType"
    WHEN "town" = 'Louis Trichardt (Makhado)' THEN 'FORMAL_TOWN'::"public"."LocationType"
    WHEN "town" = 'Dzanani' THEN 'FORMAL_TOWN'::"public"."LocationType"
    WHEN "town" = 'Musina' THEN 'FORMAL_TOWN'::"public"."LocationType"
    WHEN "town" = 'Malamulele' THEN 'MARKET_NODE'::"public"."LocationType"
    WHEN "town" = 'Vuwani' THEN 'MARKET_NODE'::"public"."LocationType"
    WHEN "town" = 'Tshipise' THEN 'TOURISM_NODE'::"public"."LocationType"
    WHEN "area" IN ('Nancefield', 'Section E') THEN 'TOWNSHIP'::"public"."LocationType"
    WHEN "town" IN ('Mukula', 'Mavambe') THEN 'VILLAGE'::"public"."LocationType"
    ELSE 'LOCALITY'::"public"."LocationType"
  END,
  "isCanonical" = true
WHERE "district" = 'Vhembe';

UPDATE "public"."Location"
SET
  "deferredReason" = 'Makonde relocation remains deferred pending stronger source validation.',
  "sourceLabel" = COALESCE("sourceLabel", 'Vhembe demarcation audit 2026-06-30')
WHERE "subArea" = 'Makonde'
  AND "district" = 'Vhembe';

UPDATE "public"."Location" child
SET "parentId" = parent."id"
FROM "public"."Location" parent
WHERE child."province" = parent."province"
  AND child."district" = parent."district"
  AND child."localMunicipality" = parent."localMunicipality"
  AND child."town" = parent."town"
  AND child."area" = parent."area"
  AND child."subArea" IS NOT NULL
  AND parent."subArea" IS NULL;

-- Seed alias compatibility for existing rows. The seed script maintains these
-- deterministically after reset; this migration protects already-deployed data.
INSERT INTO "public"."LocationAlias" ("id", "locationId", "name", "slug", "kind")
SELECT concat('loc_alias_', substr(md5("id" || ':louis-trichardt'), 1, 24)), "id", 'Louis Trichardt', 'louis-trichardt', 'town'
FROM "public"."Location"
WHERE "town" = 'Louis Trichardt (Makhado)'
ON CONFLICT DO NOTHING;

INSERT INTO "public"."LocationAlias" ("id", "locationId", "name", "slug", "kind")
SELECT concat('loc_alias_', substr(md5("id" || ':makhado-town'), 1, 24)), "id", 'Makhado', 'makhado', 'town'
FROM "public"."Location"
WHERE "town" = 'Louis Trichardt (Makhado)'
ON CONFLICT DO NOTHING;

INSERT INTO "public"."LocationAlias" ("id", "locationId", "name", "slug", "kind")
SELECT concat('loc_alias_', substr(md5("id" || ':messina'), 1, 24)), "id", 'Messina', 'messina', 'town'
FROM "public"."Location"
WHERE "town" = 'Musina'
ON CONFLICT DO NOTHING;

INSERT INTO "public"."LocationAlias" ("id", "locationId", "name", "slug", "kind")
SELECT concat('loc_alias_', substr(md5("id" || ':tshipise-resort'), 1, 24)), "id", 'Tshipise Resort', 'tshipise-resort', 'town'
FROM "public"."Location"
WHERE "town" = 'Tshipise'
ON CONFLICT DO NOTHING;

INSERT INTO "public"."LocationAlias" ("id", "locationId", "name", "slug", "kind")
SELECT concat('loc_alias_', substr(md5("id" || ':former-mutale'), 1, 24)), "id", 'Former Mutale area', 'former-mutale-area', 'historical'
FROM "public"."Location"
WHERE "town" IN ('Mukula')
ON CONFLICT DO NOTHING;

INSERT INTO "public"."LocationAlias" ("id", "locationId", "name", "slug", "kind")
SELECT concat('loc_alias_', substr(md5("id" || ':legacy-makhado-vuwani'), 1, 24)), "id", 'Makhado / Vuwani', 'makhado-vuwani', 'legacy-route'
FROM "public"."Location"
WHERE "town" = 'Vuwani'
ON CONFLICT DO NOTHING;

-- CreateIndex
CREATE UNIQUE INDEX "LocationAlias_locationId_slug_kind_key" ON "public"."LocationAlias"("locationId", "slug", "kind");
CREATE INDEX "LocationAlias_slug_kind_idx" ON "public"."LocationAlias"("slug", "kind");
CREATE INDEX "LocationAlias_locationId_idx" ON "public"."LocationAlias"("locationId");
CREATE INDEX "Location_canonicalSlug_idx" ON "public"."Location"("canonicalSlug");
CREATE INDEX "Location_locationType_isSelectable_idx" ON "public"."Location"("locationType", "isSelectable");
CREATE INDEX "Location_parentId_idx" ON "public"."Location"("parentId");

-- AddForeignKey
ALTER TABLE "public"."Location"
  ADD CONSTRAINT "Location_parentId_fkey"
  FOREIGN KEY ("parentId") REFERENCES "public"."Location"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "public"."LocationAlias"
  ADD CONSTRAINT "LocationAlias_locationId_fkey"
  FOREIGN KEY ("locationId") REFERENCES "public"."Location"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
