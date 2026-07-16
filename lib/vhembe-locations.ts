import type { LocationScope, LocationType } from "@prisma/client";

export type VhembeMunicipality = {
  name: string;
  slug: string;
  code: string;
};

export type VhembeCanonicalLocation = {
  key: string;
  municipality: string;
  town: string;
  area: string;
  subArea?: string;
  type: LocationType;
  scope: LocationScope;
  aliases?: Array<{ name: string; kind: string }>;
  legacySlugs?: string[];
  sourceLabel: string;
  deferredReason?: string;
  isBrowseLanding?: boolean;
};

export const vhembeDistrict = {
  province: "Limpopo",
  district: "Vhembe",
  districtCode: "DC34",
};

export const vhembeMunicipalities: VhembeMunicipality[] = [
  { name: "Musina", slug: "musina", code: "LIM341" },
  { name: "Makhado", slug: "makhado", code: "LIM344" },
  { name: "Thulamela", slug: "thulamela", code: "LIM343" },
  { name: "Collins Chabane", slug: "collins-chabane", code: "LIM345" },
];

export const vhembeMunicipalityByName = new Map(
  vhembeMunicipalities.map((municipality) => [
    municipality.name,
    municipality,
  ]),
);

export function toSlug(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function normalizeMunicipalityName(value: string | null | undefined) {
  if (!value) {
    return "";
  }

  const normalizedValue = value.trim().toLowerCase();
  return (
    vhembeMunicipalities.find(
      (municipality) =>
        municipality.slug === normalizedValue ||
        municipality.name.toLowerCase() === normalizedValue,
    )?.name ?? value.trim()
  );
}

export function getMunicipalityCode(name: string | null | undefined) {
  const normalizedName = normalizeMunicipalityName(name);
  return vhembeMunicipalityByName.get(normalizedName)?.code ?? null;
}

export const legacyTownRouteAliases: Record<
  string,
  { localMunicipalitySlug: string; townSlug: string }
> = {
  "makhado/vuwani": {
    localMunicipalitySlug: "collins-chabane",
    townSlug: "vuwani",
  },
};

export const locationSearchAliases: Record<string, string[]> = {
  "louis-trichardt": ["Louis Trichardt (Makhado)", "Louis Trichardt"],
  makhado: ["Louis Trichardt (Makhado)", "Makhado"],
  messina: ["Musina", "Messina"],
  "tshipise-resort": ["Tshipise", "Tshipise Resort"],
  "former-mutale": ["Mukula", "Makuya", "Former Mutale area"],
  mutale: ["Mukula", "Makuya", "Former Mutale area"],
  "tshilamba-tshandama": ["Tshilamba", "Tshandama"],
  "vhufuli-tshitereke": ["Vhufuli", "Tshitereke"],
};

const sourceLabels = {
  makhado: "Makhado Municipality IDP 2025/26",
  thulamela: "Thulamela Municipality IDP review",
  collins: "Collins Chabane Municipality IDP 2025/26",
  musina: "Musina Municipality IDP 2025/26",
  audit: "Vhembe demarcation audit 2026-06-30",
};

export const phaseOneVhembeLocations: VhembeCanonicalLocation[] = [
  {
    key: "makhado-louis-trichardt",
    municipality: "Makhado",
    town: "Louis Trichardt (Makhado)",
    area: "Louis Trichardt (Makhado)",
    type: "FORMAL_TOWN",
    scope: "STATUTORY",
    aliases: [
      { name: "Louis Trichardt", kind: "town" },
      { name: "Makhado", kind: "town" },
    ],
    sourceLabel: sourceLabels.makhado,
  },
  {
    key: "makhado-dzanani",
    municipality: "Makhado",
    town: "Dzanani",
    area: "Dzanani",
    type: "FORMAL_TOWN",
    scope: "STATUTORY",
    aliases: [{ name: "Makhado A", kind: "town" }],
    sourceLabel: sourceLabels.makhado,
  },
  {
    key: "makhado-vleifontein",
    municipality: "Makhado",
    town: "Vleifontein",
    area: "Vleifontein",
    type: "FORMAL_TOWN",
    scope: "STATUTORY",
    sourceLabel: sourceLabels.makhado,
  },
  {
    key: "makhado-waterval",
    municipality: "Makhado",
    town: "Waterval",
    area: "Waterval",
    type: "FORMAL_TOWN",
    scope: "STATUTORY",
    sourceLabel: sourceLabels.makhado,
  },
  {
    key: "makhado-elim",
    municipality: "Makhado",
    town: "Elim",
    area: "Elim",
    type: "MARKET_NODE",
    scope: "PRODUCT_DEFINED",
    sourceLabel: sourceLabels.makhado,
  },
  {
    key: "makhado-levubu",
    municipality: "Makhado",
    town: "Levubu",
    area: "Levubu",
    type: "FARM_AREA",
    scope: "PRODUCT_DEFINED",
    sourceLabel: sourceLabels.makhado,
  },
  {
    key: "makhado-tshakhuma",
    municipality: "Makhado",
    town: "Tshakhuma",
    area: "Tshakhuma",
    type: "MARKET_NODE",
    scope: "PRODUCT_DEFINED",
    sourceLabel: sourceLabels.makhado,
  },
  {
    key: "thulamela-thohoyandou",
    municipality: "Thulamela",
    town: "Thohoyandou",
    area: "Thohoyandou",
    type: "MARKET_NODE",
    scope: "PRODUCT_DEFINED",
    sourceLabel: sourceLabels.thulamela,
  },
  {
    key: "thulamela-sibasa",
    municipality: "Thulamela",
    town: "Sibasa",
    area: "Sibasa",
    type: "MARKET_NODE",
    scope: "PRODUCT_DEFINED",
    sourceLabel: sourceLabels.thulamela,
  },
  {
    key: "thulamela-shayandima",
    municipality: "Thulamela",
    town: "Shayandima",
    area: "Shayandima",
    type: "TOWNSHIP",
    scope: "PRODUCT_DEFINED",
    sourceLabel: sourceLabels.thulamela,
  },
  {
    key: "thulamela-makwarela",
    municipality: "Thulamela",
    town: "Makwarela",
    area: "Makwarela",
    type: "TOWNSHIP",
    scope: "PRODUCT_DEFINED",
    sourceLabel: sourceLabels.thulamela,
  },
  {
    key: "thulamela-tshilamba",
    municipality: "Thulamela",
    town: "Tshilamba",
    area: "Tshilamba",
    type: "MARKET_NODE",
    scope: "PRODUCT_DEFINED",
    aliases: [{ name: "Tshilamba-Tshandama", kind: "paired-node" }],
    sourceLabel: sourceLabels.thulamela,
  },
  {
    key: "thulamela-tshandama",
    municipality: "Thulamela",
    town: "Tshandama",
    area: "Tshandama",
    type: "MARKET_NODE",
    scope: "PRODUCT_DEFINED",
    aliases: [{ name: "Tshilamba-Tshandama", kind: "paired-node" }],
    sourceLabel: sourceLabels.thulamela,
  },
  {
    key: "thulamela-makonde-deferred",
    municipality: "Thulamela",
    town: "Makonde",
    area: "Makonde",
    type: "LOCALITY",
    scope: "PRODUCT_DEFINED",
    sourceLabel: sourceLabels.audit,
    deferredReason:
      "Makonde relocation remains deferred pending stronger source validation.",
    isBrowseLanding: false,
  },
  {
    key: "thulamela-lwamondo",
    municipality: "Thulamela",
    town: "Lwamondo",
    area: "Lwamondo",
    type: "VILLAGE",
    scope: "PRODUCT_DEFINED",
    sourceLabel: sourceLabels.thulamela,
  },
  {
    key: "thulamela-tshaulu",
    municipality: "Thulamela",
    town: "Tshaulu",
    area: "Tshaulu",
    type: "VILLAGE",
    scope: "PRODUCT_DEFINED",
    sourceLabel: sourceLabels.thulamela,
  },
  {
    key: "thulamela-tshikombani",
    municipality: "Thulamela",
    town: "Tshikombani",
    area: "Tshikombani",
    type: "VILLAGE",
    scope: "PRODUCT_DEFINED",
    sourceLabel: sourceLabels.thulamela,
  },
  {
    key: "thulamela-vhufuli",
    municipality: "Thulamela",
    town: "Vhufuli",
    area: "Vhufuli",
    type: "VILLAGE",
    scope: "PRODUCT_DEFINED",
    aliases: [{ name: "Vhufuli-Tshitereke", kind: "paired-node" }],
    sourceLabel: sourceLabels.thulamela,
  },
  {
    key: "thulamela-tshitereke",
    municipality: "Thulamela",
    town: "Tshitereke",
    area: "Tshitereke",
    type: "VILLAGE",
    scope: "PRODUCT_DEFINED",
    aliases: [{ name: "Vhufuli-Tshitereke", kind: "paired-node" }],
    sourceLabel: sourceLabels.thulamela,
  },
  {
    key: "thulamela-makuya",
    municipality: "Thulamela",
    town: "Makuya",
    area: "Makuya",
    type: "VILLAGE",
    scope: "HISTORICAL_CONTEXT",
    aliases: [{ name: "Former Mutale area", kind: "historical" }],
    sourceLabel: sourceLabels.thulamela,
  },
  {
    key: "thulamela-tshixwadza",
    municipality: "Thulamela",
    town: "Tshixwadza",
    area: "Tshixwadza",
    type: "VILLAGE",
    scope: "PRODUCT_DEFINED",
    sourceLabel: sourceLabels.thulamela,
  },
  {
    key: "collins-malamulele",
    municipality: "Collins Chabane",
    town: "Malamulele",
    area: "Malamulele",
    type: "MARKET_NODE",
    scope: "PRODUCT_DEFINED",
    sourceLabel: sourceLabels.collins,
  },
  {
    key: "collins-vuwani",
    municipality: "Collins Chabane",
    town: "Vuwani",
    area: "Vuwani",
    type: "MARKET_NODE",
    scope: "PRODUCT_DEFINED",
    aliases: [{ name: "Makhado / Vuwani", kind: "legacy-route" }],
    legacySlugs: ["makhado/vuwani"],
    sourceLabel: sourceLabels.collins,
  },
  {
    key: "collins-saselamani",
    municipality: "Collins Chabane",
    town: "Saselamani",
    area: "Saselamani",
    type: "MARKET_NODE",
    scope: "PRODUCT_DEFINED",
    sourceLabel: sourceLabels.collins,
  },
  {
    key: "collins-hlanganani",
    municipality: "Collins Chabane",
    town: "Hlanganani",
    area: "Hlanganani",
    type: "MARKET_NODE",
    scope: "PRODUCT_DEFINED",
    sourceLabel: sourceLabels.collins,
  },
  {
    key: "collins-njhakanjhaka",
    municipality: "Collins Chabane",
    town: "Njhakanjhaka",
    area: "Njhakanjhaka",
    type: "VILLAGE",
    scope: "PRODUCT_DEFINED",
    sourceLabel: sourceLabels.collins,
  },
  {
    key: "collins-tiyani",
    municipality: "Collins Chabane",
    town: "Tiyani",
    area: "Tiyani",
    type: "VILLAGE",
    scope: "PRODUCT_DEFINED",
    sourceLabel: sourceLabels.collins,
  },
  {
    key: "collins-mavambe",
    municipality: "Collins Chabane",
    town: "Mavambe",
    area: "Mavambe",
    type: "VILLAGE",
    scope: "PRODUCT_DEFINED",
    sourceLabel: sourceLabels.collins,
  },
  {
    key: "musina-musina",
    municipality: "Musina",
    town: "Musina",
    area: "Musina",
    type: "FORMAL_TOWN",
    scope: "STATUTORY",
    aliases: [{ name: "Messina", kind: "town" }],
    sourceLabel: sourceLabels.musina,
  },
  {
    key: "musina-nancefield",
    municipality: "Musina",
    town: "Musina",
    area: "Nancefield",
    type: "TOWNSHIP",
    scope: "PRODUCT_DEFINED",
    sourceLabel: sourceLabels.musina,
  },
  {
    key: "musina-tshipise",
    municipality: "Musina",
    town: "Tshipise",
    area: "Tshipise",
    type: "TOURISM_NODE",
    scope: "PRODUCT_DEFINED",
    aliases: [{ name: "Tshipise Resort", kind: "town" }],
    sourceLabel: sourceLabels.musina,
  },
  {
    key: "musina-pontdrift",
    municipality: "Musina",
    town: "Pontdrift",
    area: "Pontdrift",
    type: "BORDER_NODE",
    scope: "PRODUCT_DEFINED",
    sourceLabel: sourceLabels.musina,
  },
  {
    key: "musina-madimbo",
    municipality: "Musina",
    town: "Madimbo",
    area: "Madimbo",
    type: "VILLAGE",
    scope: "PRODUCT_DEFINED",
    sourceLabel: sourceLabels.musina,
  },
  {
    key: "musina-mopane",
    municipality: "Musina",
    town: "Mopane",
    area: "Mopane",
    type: "TOURISM_NODE",
    scope: "PRODUCT_DEFINED",
    sourceLabel: sourceLabels.musina,
  },
];

export function getLocationSearchTerms(query: string): string[] {
  const normalizedQuery = toSlug(query);
  const aliases = locationSearchAliases[normalizedQuery] ?? [];
  return Array.from(new Set([query.trim(), ...aliases].filter(Boolean)));
}
