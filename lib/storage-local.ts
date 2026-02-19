import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import type {
  ListingImageStorage,
  ListingImageUploadInput,
} from "@/lib/storage";

const localUploadRoot = path.join(
  process.cwd(),
  "public",
  "uploads",
  "listings",
);

const supportedImageExtensions: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

function sanitizePathSegment(value: string): string {
  return value.replace(/[^a-z0-9_-]+/gi, "-").replace(/(^-+|-+$)/g, "");
}

function sanitizeFilenameBase(filename: string): string {
  const baseName = path.parse(filename).name || "image";
  const sanitized = sanitizePathSegment(baseName.toLowerCase());
  return sanitized || "image";
}

function resolveExtension(input: ListingImageUploadInput): string {
  const fromContentType = supportedImageExtensions[input.contentType];
  if (fromContentType) {
    return fromContentType;
  }

  const fromFilename = path.extname(input.filename).replace(".", "");
  if (fromFilename && /^[a-z0-9]+$/i.test(fromFilename)) {
    return fromFilename.toLowerCase();
  }

  return "jpg";
}

function getRelativePathForUrl(url: string): string | null {
  if (!url.startsWith("/uploads/listings/")) {
    return null;
  }

  const relativePath = decodeURIComponent(
    url.replace("/uploads/listings/", ""),
  );
  if (
    !relativePath ||
    relativePath.includes("..") ||
    relativePath.startsWith("/")
  ) {
    return null;
  }

  return relativePath;
}

export function createLocalListingImageStorage(): ListingImageStorage {
  return {
    async upload(input) {
      const listingId = sanitizePathSegment(input.listingId.toLowerCase());
      const filenameBase = sanitizeFilenameBase(input.filename);
      const extension = resolveExtension(input);
      const fileName = `${Date.now()}-${randomUUID()}-${filenameBase}.${extension}`;
      const listingFolder = path.join(localUploadRoot, listingId);
      const absoluteFilePath = path.join(listingFolder, fileName);

      await mkdir(listingFolder, { recursive: true });
      await writeFile(absoluteFilePath, input.buffer);

      return {
        url: `/uploads/listings/${listingId}/${fileName}`,
      };
    },
    async deleteByUrl(url) {
      const relativePath = getRelativePathForUrl(url);
      if (!relativePath) {
        return;
      }

      const absolutePath = path.resolve(localUploadRoot, relativePath);
      const resolvedRoot = path.resolve(localUploadRoot);
      if (!absolutePath.startsWith(resolvedRoot)) {
        return;
      }

      try {
        await unlink(absolutePath);
      } catch (error) {
        const code =
          error && typeof error === "object" && "code" in error
            ? String(error.code)
            : "";
        if (code !== "ENOENT") {
          throw error;
        }
      }
    },
  };
}
