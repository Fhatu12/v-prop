export type VhembePropertyImageCategory =
  | "residential"
  | "townhouse"
  | "vacant-land"
  | "agricultural"
  | "farm-smallholding"
  | "commercial"
  | "hospitality"
  | "industrial";

export type VhembePropertyImageRecord = {
  filename: string;
  publicPath: string;
  category: VhembePropertyImageCategory;
  compatiblePropertyTypes: string[];
  intendedMunicipality: string;
  intendedMarketNodeOrLocality: string;
  synthetic: true;
  syntheticSourceDescription: string;
  altText: string;
  qualityStatus: "approved";
  allowedListingUseTags: string[];
};

const sourceDescription =
  "Synthetic demonstration asset extracted from an AI-generated composite; not native documentary property photography.";

const imagePath = (filename: string) => `/images/listings/vhembe/${filename}`;

export const rejectedVhembePropertyImageFilenames = [
  "vhembe-commercial-02.jpg",
  "vhembe-commercial-03.jpg",
  "vhembe-hospitality-03.jpg",
  "vhembe-residential-11.jpg",
] as const;

export const vhembePropertyImageManifest: VhembePropertyImageRecord[] = [
  {
    filename: "vhembe-commercial-01.jpg",
    publicPath: imagePath("vhembe-commercial-01.jpg"),
    category: "commercial",
    compatiblePropertyTypes: ["Retail", "Office"],
    intendedMunicipality: "Thulamela",
    intendedMarketNodeOrLocality: "Thohoyandou roadside node",
    synthetic: true,
    syntheticSourceDescription: sourceDescription,
    altText:
      "Synthetic demonstration image of a roadside retail storefront in a Vhembe setting.",
    qualityStatus: "approved",
    allowedListingUseTags: ["retail", "office"],
  },
  {
    filename: "vhembe-commercial-04.jpg",
    publicPath: imagePath("vhembe-commercial-04.jpg"),
    category: "commercial",
    compatiblePropertyTypes: ["Retail", "Office"],
    intendedMunicipality: "Collins Chabane",
    intendedMarketNodeOrLocality: "Malamulele retail node",
    synthetic: true,
    syntheticSourceDescription: sourceDescription,
    altText:
      "Synthetic demonstration image of small retail units in a Vhembe town setting.",
    qualityStatus: "approved",
    allowedListingUseTags: ["retail", "office"],
  },
  {
    filename: "vhembe-commercial-05.jpg",
    publicPath: imagePath("vhembe-commercial-05.jpg"),
    category: "commercial",
    compatiblePropertyTypes: ["Retail", "Office", "Warehouse"],
    intendedMunicipality: "Makhado",
    intendedMarketNodeOrLocality: "Louis Trichardt regional-road node",
    synthetic: true,
    syntheticSourceDescription: sourceDescription,
    altText:
      "Synthetic demonstration image of a two-storey commercial building in a Vhembe roadside setting.",
    qualityStatus: "approved",
    allowedListingUseTags: ["retail", "office", "warehouse"],
  },
  {
    filename: "vhembe-hospitality-01.jpg",
    publicPath: imagePath("vhembe-hospitality-01.jpg"),
    category: "hospitality",
    compatiblePropertyTypes: ["Guesthouse", "Lodge", "Accommodation"],
    intendedMunicipality: "Thulamela",
    intendedMarketNodeOrLocality: "Thohoyandou hospitality context",
    synthetic: true,
    syntheticSourceDescription: sourceDescription,
    altText:
      "Synthetic demonstration image of a thatched lodge-style building in a Vhembe setting.",
    qualityStatus: "approved",
    allowedListingUseTags: ["hospitality"],
  },
  {
    filename: "vhembe-hospitality-02.jpg",
    publicPath: imagePath("vhembe-hospitality-02.jpg"),
    category: "hospitality",
    compatiblePropertyTypes: ["Guesthouse", "Lodge", "Accommodation"],
    intendedMunicipality: "Makhado",
    intendedMarketNodeOrLocality: "Louis Trichardt lodge context",
    synthetic: true,
    syntheticSourceDescription: sourceDescription,
    altText:
      "Synthetic demonstration image of a lodge courtyard and pool in a Vhembe setting.",
    qualityStatus: "approved",
    allowedListingUseTags: ["hospitality"],
  },
  {
    filename: "vhembe-industrial-01.jpg",
    publicPath: imagePath("vhembe-industrial-01.jpg"),
    category: "industrial",
    compatiblePropertyTypes: ["Warehouse", "Workshop", "Light Industrial"],
    intendedMunicipality: "Makhado",
    intendedMarketNodeOrLocality: "Louis Trichardt industrial edge",
    synthetic: true,
    syntheticSourceDescription: sourceDescription,
    altText:
      "Synthetic demonstration image of a small warehouse with a roller door in a Vhembe industrial setting.",
    qualityStatus: "approved",
    allowedListingUseTags: ["warehouse"],
  },
  {
    filename: "vhembe-industrial-02.jpg",
    publicPath: imagePath("vhembe-industrial-02.jpg"),
    category: "industrial",
    compatiblePropertyTypes: ["Warehouse", "Workshop", "Light Industrial"],
    intendedMunicipality: "Musina",
    intendedMarketNodeOrLocality: "Musina regional-road industrial node",
    synthetic: true,
    syntheticSourceDescription: sourceDescription,
    altText:
      "Synthetic demonstration image of a fenced light-industrial yard in a dry Vhembe setting.",
    qualityStatus: "approved",
    allowedListingUseTags: ["warehouse"],
  },
  {
    filename: "vhembe-land-01.jpg",
    publicPath: imagePath("vhembe-land-01.jpg"),
    category: "vacant-land",
    compatiblePropertyTypes: ["Vacant Land/Plot"],
    intendedMunicipality: "Thulamela",
    intendedMarketNodeOrLocality: "Thohoyandou settlement edge",
    synthetic: true,
    syntheticSourceDescription: sourceDescription,
    altText:
      "Synthetic demonstration image of vacant grassland near homes in a Vhembe setting.",
    qualityStatus: "approved",
    allowedListingUseTags: ["vacant-land"],
  },
  {
    filename: "vhembe-land-02.jpg",
    publicPath: imagePath("vhembe-land-02.jpg"),
    category: "vacant-land",
    compatiblePropertyTypes: ["Vacant Land/Plot"],
    intendedMunicipality: "Makhado",
    intendedMarketNodeOrLocality: "Louis Trichardt serviced stand context",
    synthetic: true,
    syntheticSourceDescription: sourceDescription,
    altText:
      "Synthetic demonstration image of a vacant serviced stand beside a local road in Vhembe.",
    qualityStatus: "approved",
    allowedListingUseTags: ["vacant-land"],
  },
  {
    filename: "vhembe-land-03.jpg",
    publicPath: imagePath("vhembe-land-03.jpg"),
    category: "vacant-land",
    compatiblePropertyTypes: ["Vacant Land/Plot", "Smallholding"],
    intendedMunicipality: "Musina",
    intendedMarketNodeOrLocality: "Dry rural Vhembe land context",
    synthetic: true,
    syntheticSourceDescription: sourceDescription,
    altText:
      "Synthetic demonstration image of open dry rural land with distant hills in Vhembe.",
    qualityStatus: "approved",
    allowedListingUseTags: ["vacant-land", "farm-smallholding"],
  },
  {
    filename: "vhembe-land-04.jpg",
    publicPath: imagePath("vhembe-land-04.jpg"),
    category: "agricultural",
    compatiblePropertyTypes: ["Agricultural Property", "Smallholding"],
    intendedMunicipality: "Makhado",
    intendedMarketNodeOrLocality: "Agricultural edge near Louis Trichardt",
    synthetic: true,
    syntheticSourceDescription: sourceDescription,
    altText:
      "Synthetic demonstration image of cultivated agricultural rows below hills in Vhembe.",
    qualityStatus: "approved",
    allowedListingUseTags: ["farm-smallholding"],
  },
  {
    filename: "vhembe-land-05.jpg",
    publicPath: imagePath("vhembe-land-05.jpg"),
    category: "farm-smallholding",
    compatiblePropertyTypes: ["Farm", "Smallholding"],
    intendedMunicipality: "Thulamela",
    intendedMarketNodeOrLocality: "Rural smallholding context",
    synthetic: true,
    syntheticSourceDescription: sourceDescription,
    altText:
      "Synthetic demonstration image of a smallholding with low buildings and hills in a Vhembe setting.",
    qualityStatus: "approved",
    allowedListingUseTags: ["farm-smallholding"],
  },
  {
    filename: "vhembe-residential-01.jpg",
    publicPath: imagePath("vhembe-residential-01.jpg"),
    category: "residential",
    compatiblePropertyTypes: ["House", "Garden Cottage"],
    intendedMunicipality: "Thulamela",
    intendedMarketNodeOrLocality: "Semi-rural Thohoyandou context",
    synthetic: true,
    syntheticSourceDescription: sourceDescription,
    altText:
      "Synthetic demonstration image of a single-storey family home in a semi-rural Vhembe setting.",
    qualityStatus: "approved",
    allowedListingUseTags: ["residential-house", "garden-cottage"],
  },
  {
    filename: "vhembe-residential-02.jpg",
    publicPath: imagePath("vhembe-residential-02.jpg"),
    category: "residential",
    compatiblePropertyTypes: ["House", "Townhouse"],
    intendedMunicipality: "Makhado",
    intendedMarketNodeOrLocality: "Louis Trichardt residential context",
    synthetic: true,
    syntheticSourceDescription: sourceDescription,
    altText:
      "Synthetic demonstration image of a walled single-storey home in a Vhembe town setting.",
    qualityStatus: "approved",
    allowedListingUseTags: ["residential-house", "townhouse", "rental-unit"],
  },
  {
    filename: "vhembe-residential-03.jpg",
    publicPath: imagePath("vhembe-residential-03.jpg"),
    category: "residential",
    compatiblePropertyTypes: ["House", "Garden Cottage"],
    intendedMunicipality: "Thulamela",
    intendedMarketNodeOrLocality: "Sibasa residential context",
    synthetic: true,
    syntheticSourceDescription: sourceDescription,
    altText:
      "Synthetic demonstration image of a modest brick home behind a low wall in Vhembe.",
    qualityStatus: "approved",
    allowedListingUseTags: ["residential-house", "garden-cottage"],
  },
  {
    filename: "vhembe-residential-04.jpg",
    publicPath: imagePath("vhembe-residential-04.jpg"),
    category: "residential",
    compatiblePropertyTypes: ["House", "Townhouse"],
    intendedMunicipality: "Musina",
    intendedMarketNodeOrLocality: "Musina residential context",
    synthetic: true,
    syntheticSourceDescription: sourceDescription,
    altText:
      "Synthetic demonstration image of a neat single-storey house with a paved entrance in Vhembe.",
    qualityStatus: "approved",
    allowedListingUseTags: ["residential-house", "townhouse", "rental-unit"],
  },
  {
    filename: "vhembe-residential-05.jpg",
    publicPath: imagePath("vhembe-residential-05.jpg"),
    category: "residential",
    compatiblePropertyTypes: ["House", "Townhouse"],
    intendedMunicipality: "Makhado",
    intendedMarketNodeOrLocality: "Louis Trichardt residential context",
    synthetic: true,
    syntheticSourceDescription: sourceDescription,
    altText:
      "Synthetic demonstration image of a secure suburban-style home in a Vhembe setting.",
    qualityStatus: "approved",
    allowedListingUseTags: ["residential-house", "townhouse", "rental-unit"],
  },
  {
    filename: "vhembe-residential-06.jpg",
    publicPath: imagePath("vhembe-residential-06.jpg"),
    category: "residential",
    compatiblePropertyTypes: ["House", "Garden Cottage"],
    intendedMunicipality: "Thulamela",
    intendedMarketNodeOrLocality: "Thohoyandou garden-home context",
    synthetic: true,
    syntheticSourceDescription: sourceDescription,
    altText:
      "Synthetic demonstration image of a shaded single-storey home with a garden in Vhembe.",
    qualityStatus: "approved",
    allowedListingUseTags: ["residential-house", "garden-cottage"],
  },
  {
    filename: "vhembe-residential-07.jpg",
    publicPath: imagePath("vhembe-residential-07.jpg"),
    category: "residential",
    compatiblePropertyTypes: ["House", "Garden Cottage"],
    intendedMunicipality: "Collins Chabane",
    intendedMarketNodeOrLocality: "Malamulele residential context",
    synthetic: true,
    syntheticSourceDescription: sourceDescription,
    altText:
      "Synthetic demonstration image of a yellow single-storey home with trees in a Vhembe setting.",
    qualityStatus: "approved",
    allowedListingUseTags: ["residential-house", "garden-cottage"],
  },
  {
    filename: "vhembe-residential-08.jpg",
    publicPath: imagePath("vhembe-residential-08.jpg"),
    category: "residential",
    compatiblePropertyTypes: ["House", "Garden Cottage"],
    intendedMunicipality: "Makhado",
    intendedMarketNodeOrLocality: "Makhado brick-home context",
    synthetic: true,
    syntheticSourceDescription: sourceDescription,
    altText:
      "Synthetic demonstration image of a compact brick home with a metal roof in Vhembe.",
    qualityStatus: "approved",
    allowedListingUseTags: ["residential-house", "garden-cottage"],
  },
  {
    filename: "vhembe-residential-09.jpg",
    publicPath: imagePath("vhembe-residential-09.jpg"),
    category: "residential",
    compatiblePropertyTypes: ["House", "Townhouse"],
    intendedMunicipality: "Collins Chabane",
    intendedMarketNodeOrLocality: "Vuwani residential context",
    synthetic: true,
    syntheticSourceDescription: sourceDescription,
    altText:
      "Synthetic demonstration image of a single-storey home with a tiled roof in Vhembe.",
    qualityStatus: "approved",
    allowedListingUseTags: ["residential-house", "townhouse", "rental-unit"],
  },
  {
    filename: "vhembe-residential-10.jpg",
    publicPath: imagePath("vhembe-residential-10.jpg"),
    category: "residential",
    compatiblePropertyTypes: ["House", "Garden Cottage"],
    intendedMunicipality: "Collins Chabane",
    intendedMarketNodeOrLocality: "Vuwani",
    synthetic: true,
    syntheticSourceDescription: sourceDescription,
    altText:
      "Synthetic demonstration image of a rural single-storey home with hills behind it in Vhembe.",
    qualityStatus: "approved",
    allowedListingUseTags: ["residential-house", "garden-cottage"],
  },
  {
    filename: "vhembe-residential-12.jpg",
    publicPath: imagePath("vhembe-residential-12.jpg"),
    category: "residential",
    compatiblePropertyTypes: ["House", "Garden Cottage"],
    intendedMunicipality: "Musina",
    intendedMarketNodeOrLocality: "Dry rural residential context",
    synthetic: true,
    syntheticSourceDescription: sourceDescription,
    altText:
      "Synthetic demonstration image of modest rural homes below low hills in a Vhembe setting.",
    qualityStatus: "approved",
    allowedListingUseTags: ["residential-house", "garden-cottage"],
  },
  {
    filename: "vhembe-townhouse-01.jpg",
    publicPath: imagePath("vhembe-townhouse-01.jpg"),
    category: "townhouse",
    compatiblePropertyTypes: ["Townhouse", "Apartment/Flat"],
    intendedMunicipality: "Makhado",
    intendedMarketNodeOrLocality: "Louis Trichardt townhouse context",
    synthetic: true,
    syntheticSourceDescription: sourceDescription,
    altText:
      "Synthetic demonstration image of connected townhouse-style homes in a Vhembe setting.",
    qualityStatus: "approved",
    allowedListingUseTags: ["townhouse", "rental-unit"],
  },
  {
    filename: "vhembe-townhouse-02.jpg",
    publicPath: imagePath("vhembe-townhouse-02.jpg"),
    category: "townhouse",
    compatiblePropertyTypes: ["Townhouse", "Apartment/Flat"],
    intendedMunicipality: "Thulamela",
    intendedMarketNodeOrLocality: "Thohoyandou secure-complex context",
    synthetic: true,
    syntheticSourceDescription: sourceDescription,
    altText:
      "Synthetic demonstration image of a secure townhouse complex entrance in a Vhembe setting.",
    qualityStatus: "approved",
    allowedListingUseTags: ["townhouse", "rental-unit"],
  },
  {
    filename: "vhembe-townhouse-03.jpg",
    publicPath: imagePath("vhembe-townhouse-03.jpg"),
    category: "townhouse",
    compatiblePropertyTypes: ["Townhouse", "Apartment/Flat"],
    intendedMunicipality: "Collins Chabane",
    intendedMarketNodeOrLocality: "Vuwani townhouse context",
    synthetic: true,
    syntheticSourceDescription: sourceDescription,
    altText:
      "Synthetic demonstration image of brick townhouse-style units in a Vhembe setting.",
    qualityStatus: "approved",
    allowedListingUseTags: ["townhouse", "rental-unit"],
  },
];
