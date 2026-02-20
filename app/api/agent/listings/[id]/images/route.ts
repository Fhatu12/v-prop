import { revalidatePath } from "next/cache";
import { ListingStatus, Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import {
  getAuthenticatedAgentUser,
  verifyAgentCsrfTokenValue,
} from "@/lib/agent-auth-server";
import { writeAuditLog } from "@/lib/audit";
import { prisma } from "@/lib/prisma";
import { listingImageStorage } from "@/lib/storage";

export const runtime = "nodejs";

const maxImageSizeBytes = 5 * 1024 * 1024;
const maxImagesPerRequest = 6;
const maxImagesPerListing = 12;
const allowedImageMimeTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

type RouteContext = {
  params: Promise<{ id: string }> | { id: string };
};

type ListingImagePayload = {
  id: string;
  url: string;
  sortOrder: number;
};

class MaxImagesExceededError extends Error {}

function jsonError(status: number, error: string) {
  return NextResponse.json({ ok: false, error }, { status });
}

function normalizeId(value: unknown): string {
  if (typeof value !== "string") {
    return "";
  }

  const normalized = value.trim();
  if (
    !normalized ||
    normalized.length > 40 ||
    !/^[a-z0-9]+$/i.test(normalized)
  ) {
    return "";
  }

  return normalized;
}

function getCsrfHeaderToken(request: Request): string {
  const token = request.headers.get("x-csrf-token");
  return token ? token.trim() : "";
}

function getRequestIp(request: Request): string | undefined {
  const xForwardedFor = request.headers.get("x-forwarded-for");
  if (xForwardedFor) {
    const forwardedIp = xForwardedFor.split(",")[0]?.trim();
    if (forwardedIp) {
      return forwardedIp;
    }
  }

  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) {
    return realIp;
  }

  return undefined;
}

async function getAuthorizedDraftListingId(
  request: Request,
  context: RouteContext,
): Promise<
  | {
      listingId: string;
      actorId: string;
      actorEmail: string;
      ip?: string;
    }
  | NextResponse
> {
  const user = await getAuthenticatedAgentUser();
  if (!user) {
    return jsonError(401, "Unauthorized");
  }

  const csrfToken = getCsrfHeaderToken(request);
  if (!(await verifyAgentCsrfTokenValue(csrfToken))) {
    return jsonError(403, "Invalid request");
  }

  const { id } = await context.params;
  const listingId = normalizeId(id);
  if (!listingId) {
    return jsonError(400, "Invalid listing id");
  }

  const listing = await prisma.listing.findFirst({
    where: {
      id: listingId,
      agentId: user.agentId,
      status: ListingStatus.DRAFT,
    },
    select: {
      id: true,
    },
  });

  if (!listing) {
    return jsonError(404, "Listing not found");
  }

  return {
    listingId: listing.id,
    actorId: user.agentId,
    actorEmail: user.email,
    ip: getRequestIp(request),
  };
}

async function getSortedListingImages(
  listingId: string,
  tx: Prisma.TransactionClient | typeof prisma = prisma,
): Promise<ListingImagePayload[]> {
  return tx.listingImage.findMany({
    where: {
      listingId,
    },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    select: {
      id: true,
      url: true,
      sortOrder: true,
    },
  });
}

async function syncListingImageJson(
  listingId: string,
  tx: Prisma.TransactionClient,
): Promise<ListingImagePayload[]> {
  const images = await getSortedListingImages(listingId, tx);
  await tx.listing.update({
    where: {
      id: listingId,
    },
    data: {
      images: images.map((image) => image.url),
    },
  });
  return images;
}

async function reindexListingImages(
  listingId: string,
  tx: Prisma.TransactionClient,
): Promise<void> {
  const images = await getSortedListingImages(listingId, tx);
  await Promise.all(
    images.map((image, index) =>
      image.sortOrder === index
        ? Promise.resolve()
        : tx.listingImage.update({
            where: {
              id: image.id,
            },
            data: {
              sortOrder: index,
            },
          }),
    ),
  );
}

export async function POST(request: Request, context: RouteContext) {
  const authorization = await getAuthorizedDraftListingId(request, context);
  if (authorization instanceof NextResponse) {
    return authorization;
  }

  const { listingId, actorId, actorEmail, ip } = authorization;
  const formData = await request.formData();
  const files = formData
    .getAll("files")
    .filter((entry): entry is File => entry instanceof File);

  if (files.length < 1) {
    return jsonError(400, "Select at least one image");
  }
  if (files.length > maxImagesPerRequest) {
    return jsonError(
      400,
      `Upload up to ${maxImagesPerRequest} images per request`,
    );
  }

  for (const file of files) {
    if (!allowedImageMimeTypes.has(file.type)) {
      return jsonError(400, "Only JPG, PNG, and WEBP images are allowed");
    }
    if (file.size < 1 || file.size > maxImageSizeBytes) {
      return jsonError(400, "Each image must be 5MB or smaller");
    }
  }

  const uploadedImageUrls: string[] = [];

  try {
    for (const file of files) {
      const buffer = Buffer.from(await file.arrayBuffer());
      const uploadResult = await listingImageStorage.upload({
        listingId,
        buffer,
        filename: file.name,
        contentType: file.type,
      });
      uploadedImageUrls.push(uploadResult.url);
    }

    const images = await prisma.$transaction(async (tx) => {
      const existingCount = await tx.listingImage.count({
        where: {
          listingId,
        },
      });
      if (existingCount + uploadedImageUrls.length > maxImagesPerListing) {
        throw new MaxImagesExceededError(
          `A listing can have up to ${maxImagesPerListing} images`,
        );
      }

      const aggregateResult = await tx.listingImage.aggregate({
        where: {
          listingId,
        },
        _max: {
          sortOrder: true,
        },
      });
      const nextSortOrder = (aggregateResult._max.sortOrder ?? -1) + 1;

      await tx.listingImage.createMany({
        data: uploadedImageUrls.map((url, index) => ({
          listingId,
          url,
          sortOrder: nextSortOrder + index,
        })),
      });

      await reindexListingImages(listingId, tx);
      return syncListingImageJson(listingId, tx);
    });

    revalidatePath("/agent");
    revalidatePath("/agent/listings");
    revalidatePath(`/agent/listings/${listingId}`);
    revalidatePath(`/listing/${listingId}`);

    await writeAuditLog({
      actorType: "AGENT",
      actorId,
      actorEmail,
      action: "LISTING_IMAGES_UPLOAD",
      entityType: "LISTING",
      entityId: listingId,
      summary: `Agent uploaded ${uploadedImageUrls.length} image(s) to listing ${listingId}.`,
      metadata: {
        uploadedCount: uploadedImageUrls.length,
        totalImageCount: images.length,
      },
      ip,
    });

    return NextResponse.json({
      ok: true,
      images,
    });
  } catch (error) {
    await Promise.allSettled(
      uploadedImageUrls.map((url) => listingImageStorage.deleteByUrl(url)),
    );
    if (error instanceof MaxImagesExceededError) {
      return jsonError(
        409,
        `A listing can have up to ${maxImagesPerListing} images`,
      );
    }

    return jsonError(500, "Unable to upload images");
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  const authorization = await getAuthorizedDraftListingId(request, context);
  if (authorization instanceof NextResponse) {
    return authorization;
  }

  const { listingId, actorId, actorEmail, ip } = authorization;
  const body = (await request.json().catch(() => null)) as {
    imageId?: unknown;
  } | null;
  const imageId = normalizeId(body?.imageId);
  if (!imageId) {
    return jsonError(400, "Invalid image id");
  }

  const image = await prisma.listingImage.findFirst({
    where: {
      id: imageId,
      listingId,
    },
    select: {
      id: true,
      url: true,
    },
  });
  if (!image) {
    return jsonError(404, "Image not found");
  }

  try {
    const images = await prisma.$transaction(async (tx) => {
      await tx.listingImage.delete({
        where: {
          id: image.id,
        },
      });
      await reindexListingImages(listingId, tx);
      return syncListingImageJson(listingId, tx);
    });

    await listingImageStorage.deleteByUrl(image.url);

    revalidatePath("/agent");
    revalidatePath("/agent/listings");
    revalidatePath(`/agent/listings/${listingId}`);
    revalidatePath(`/listing/${listingId}`);

    await writeAuditLog({
      actorType: "AGENT",
      actorId,
      actorEmail,
      action: "LISTING_IMAGES_DELETE",
      entityType: "LISTING",
      entityId: listingId,
      summary: `Agent deleted an image from listing ${listingId}.`,
      metadata: {
        imageId: image.id,
        totalImageCount: images.length,
      },
      ip,
    });

    return NextResponse.json({
      ok: true,
      images,
    });
  } catch {
    return jsonError(500, "Unable to delete image");
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  const authorization = await getAuthorizedDraftListingId(request, context);
  if (authorization instanceof NextResponse) {
    return authorization;
  }

  const { listingId, actorId, actorEmail, ip } = authorization;
  const body = (await request.json().catch(() => null)) as {
    orderedIds?: unknown;
  } | null;
  if (!body || !Array.isArray(body.orderedIds)) {
    return jsonError(400, "Invalid order payload");
  }

  const orderedIds = body.orderedIds
    .map((id) => normalizeId(id))
    .filter(Boolean);
  if (orderedIds.length < 1 || orderedIds.length > maxImagesPerListing) {
    return jsonError(400, "Invalid image order");
  }

  const existingImages = await getSortedListingImages(listingId);
  if (existingImages.length !== orderedIds.length) {
    return jsonError(400, "Image order mismatch");
  }

  const existingIds = new Set(existingImages.map((image) => image.id));
  if (orderedIds.some((id) => !existingIds.has(id))) {
    return jsonError(400, "Image order mismatch");
  }

  try {
    const images = await prisma.$transaction(async (tx) => {
      await Promise.all(
        orderedIds.map((imageId, index) =>
          tx.listingImage.update({
            where: {
              id: imageId,
            },
            data: {
              sortOrder: index,
            },
          }),
        ),
      );
      return syncListingImageJson(listingId, tx);
    });

    revalidatePath("/agent");
    revalidatePath("/agent/listings");
    revalidatePath(`/agent/listings/${listingId}`);
    revalidatePath(`/listing/${listingId}`);

    await writeAuditLog({
      actorType: "AGENT",
      actorId,
      actorEmail,
      action: "LISTING_IMAGES_REORDER",
      entityType: "LISTING",
      entityId: listingId,
      summary: `Agent reordered images for listing ${listingId}.`,
      metadata: {
        totalImageCount: images.length,
      },
      ip,
    });

    return NextResponse.json({
      ok: true,
      images,
    });
  } catch {
    return jsonError(500, "Unable to reorder images");
  }
}
