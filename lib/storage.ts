import { createLocalListingImageStorage } from "@/lib/storage-local";

export type ListingImageUploadInput = {
  listingId: string;
  buffer: Buffer;
  filename: string;
  contentType: string;
};

export type ListingImageUploadResult = {
  url: string;
};

export type ListingImageStorage = {
  upload: (input: ListingImageUploadInput) => Promise<ListingImageUploadResult>;
  deleteByUrl: (url: string) => Promise<void>;
};

export const listingImageStorage: ListingImageStorage =
  createLocalListingImageStorage();
