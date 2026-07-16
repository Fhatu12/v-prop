import {
  vhembePropertyImageManifest,
  type VhembePropertyImageRecord,
} from "@/data/vhembe-property-image-manifest";

const manifestByPublicPath = new Map(
  vhembePropertyImageManifest.map((image) => [image.publicPath, image]),
);
const manifestByFilename = new Map(
  vhembePropertyImageManifest.map((image) => [image.filename, image]),
);

function normalizeImagePath(imagePath: string): string {
  if (imagePath.startsWith("/")) {
    return imagePath.split("?")[0] ?? imagePath;
  }

  try {
    const parsedUrl = new URL(imagePath);
    return parsedUrl.pathname;
  } catch {
    return imagePath;
  }
}

export function getVhembePropertyImageRecord(
  imagePath: string | null | undefined,
): VhembePropertyImageRecord | null {
  if (!imagePath) {
    return null;
  }

  const normalizedPath = normalizeImagePath(imagePath);
  const filename = normalizedPath.split("/").pop();

  return (
    manifestByPublicPath.get(normalizedPath) ??
    (filename ? manifestByFilename.get(filename) : undefined) ??
    null
  );
}

export function getVhembePropertyImageAlt(
  imagePath: string | null | undefined,
  fallbackAlt: string,
): string {
  const manifestAlt = getVhembePropertyImageRecord(imagePath)?.altText.trim();
  return manifestAlt || fallbackAlt;
}
