import areas01Image from "@/public/images/sections/areas/areas-01.jpg";
import areas02Image from "@/public/images/sections/areas/areas-02.jpg";
import areas03Image from "@/public/images/sections/areas/areas-03.jpg";
import areas04Image from "@/public/images/sections/areas/areas-04.jpg";
import buy01Image from "@/public/images/sections/buy/buy-01.jpg";
import buy02Image from "@/public/images/sections/buy/buy-02.jpg";
import buy03Image from "@/public/images/sections/buy/buy-03.jpg";
import buy04Image from "@/public/images/sections/buy/buy-04.jpg";
import commercial01Image from "@/public/images/sections/commercial/commercial-01.jpg";
import commercial02Image from "@/public/images/sections/commercial/commercial-02.jpg";
import commercial03Image from "@/public/images/sections/commercial/commercial-03.jpg";
import commercial04Image from "@/public/images/sections/commercial/commercial-04.jpg";
import developments01Image from "@/public/images/sections/developments/developments-01.jpg";
import developments02Image from "@/public/images/sections/developments/developments-02.jpg";
import developments03Image from "@/public/images/sections/developments/developments-03.jpg";
import developments04Image from "@/public/images/sections/developments/developments-04.jpg";
import rent01Image from "@/public/images/sections/rent/rent-01.jpg";
import rent02Image from "@/public/images/sections/rent/rent-02.jpg";
import rent03Image from "@/public/images/sections/rent/rent-03.jpg";
import rent04Image from "@/public/images/sections/rent/rent-04.jpg";

export type SectionImage = {
  src: string;
  alt: string;
  caption?: string;
};

export const buyImages: SectionImage[] = [
  {
    src: buy01Image.src,
    alt: "Countryside property landscape in Vhembe",
    caption: "Browse houses, farms, and land for sale.",
  },
  {
    src: buy02Image.src,
    alt: "Open rural terrain and property plots",
    caption: "Find listings across key Vhembe towns.",
  },
  {
    src: buy03Image.src,
    alt: "Farmland and tree-lined open fields",
    caption: "Compare options with practical search filters.",
  },
  {
    src: buy04Image.src,
    alt: "Fenced property land in a rural setting",
    caption: "Explore residential and agricultural opportunities.",
  },
];

export const rentImages: SectionImage[] = [
  {
    src: rent01Image.src,
    alt: "Village homes and rental-ready neighborhood",
    caption: "Rental homes and flats across Vhembe.",
  },
  {
    src: rent02Image.src,
    alt: "Residential street and houses",
    caption: "Filter by town, budget, and bedroom count.",
  },
  {
    src: rent03Image.src,
    alt: "Apartment and housing district at sunset",
    caption: "See fresh rental stock in one place.",
  },
  {
    src: rent04Image.src,
    alt: "Urban neighborhood with mixed housing",
    caption: "Browse long-term and immediate options.",
  },
];

export const commercialImages: SectionImage[] = [
  {
    src: commercial01Image.src,
    alt: "Commercial district skyline",
    caption: "Retail, office, and mixed-use opportunities.",
  },
  {
    src: commercial02Image.src,
    alt: "City-center buildings and business corridor",
    caption: "Search commercial stock by area and price.",
  },
  {
    src: commercial03Image.src,
    alt: "Urban business district with high-rise buildings",
    caption: "Find owner-occupied and investment assets.",
  },
  {
    src: commercial04Image.src,
    alt: "Modern office towers in a city setting",
    caption: "View sale and rental listings in one directory.",
  },
];

export const areasImages: SectionImage[] = [
  {
    src: areas01Image.src,
    alt: "Rural road and settlement landscape in Limpopo",
    caption: "Discover towns and local listing activity in Vhembe.",
  },
  {
    src: areas02Image.src,
    alt: "Village houses beside mountain foothills",
    caption: "Use town directories to jump into results quickly.",
  },
  {
    src: areas03Image.src,
    alt: "Wide valley with rural homes and trees",
    caption: "Browse areas for both sale and rental stock.",
  },
  {
    src: areas04Image.src,
    alt: "Open countryside with hills and fields",
    caption: "Navigate by location before applying filters.",
  },
];

export const developmentsImages: SectionImage[] = [
  {
    src: developments01Image.src,
    alt: "Rural land corridor suitable for new projects",
    caption: "Track planned and new development opportunities.",
  },
  {
    src: developments02Image.src,
    alt: "Open buildable terrain in a semi-rural area",
    caption: "Explore projects across residential and mixed use.",
  },
  {
    src: developments03Image.src,
    alt: "Farmland and expansion land near settlements",
    caption: "See locations, phases, and indicative entry pricing.",
  },
  {
    src: developments04Image.src,
    alt: "Emerging urban edge with development potential",
    caption: "Compare available projects across Vhembe.",
  },
];
