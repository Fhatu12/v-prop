import type { Prisma } from "@prisma/client";

const currencyFormatter = new Intl.NumberFormat("en-ZA", {
  style: "currency",
  currency: "ZAR",
  maximumFractionDigits: 0,
});

const allowedRemoteImageHosts = new Set([
  "picsum.photos",
  "images.unsplash.com",
]);

export const localPlaceholderImagePath = "/property-placeholder.svg";

export function formatCurrency(amount: number): string {
  return currencyFormatter.format(amount);
}

export function getImageUrls(images: Prisma.JsonValue | null): string[] {
  if (!Array.isArray(images)) {
    return [];
  }

  return images.filter(
    (image): image is string => typeof image === "string" && image.length > 0,
  );
}

export function toDisplayImageUrl(imageUrl: string | undefined | null): string {
  if (!imageUrl) {
    return localPlaceholderImagePath;
  }

  if (imageUrl.startsWith("/")) {
    return imageUrl;
  }

  try {
    const parsedUrl = new URL(imageUrl);
    const isAllowedProtocol =
      parsedUrl.protocol === "https:" || parsedUrl.protocol === "http:";

    if (isAllowedProtocol && allowedRemoteImageHosts.has(parsedUrl.hostname)) {
      return imageUrl;
    }
  } catch {
    return localPlaceholderImagePath;
  }

  return localPlaceholderImagePath;
}
