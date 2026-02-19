"use client";

import Image from "next/image";
import { useState } from "react";
import { uiCardClass } from "@/components/ui";

type ListingGalleryImage = {
  src: string;
  alt: string;
};

type ListingGalleryProps = {
  images: ListingGalleryImage[];
  initialIndex?: number;
};

function clampIndex(index: number, maxIndex: number): number {
  if (index < 0) {
    return 0;
  }
  if (index > maxIndex) {
    return maxIndex;
  }
  return index;
}

export function ListingGallery({
  images,
  initialIndex = 0,
}: ListingGalleryProps) {
  const maxIndex = Math.max(images.length - 1, 0);
  const [activeIndex, setActiveIndex] = useState(() =>
    clampIndex(initialIndex, maxIndex),
  );

  if (images.length === 0) {
    return null;
  }

  const activeImage = images[activeIndex] ?? images[0];

  return (
    <section className="space-y-3">
      <div
        className={`relative h-72 overflow-hidden sm:h-[420px] ${uiCardClass}`}
      >
        <Image
          src={activeImage.src}
          alt={activeImage.alt}
          fill
          sizes="100vw"
          className="object-cover"
        />
      </div>

      {images.length > 1 && (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {images.map((image, index) => {
            const isActive = index === activeIndex;
            return (
              <button
                key={`${image.src}-${index}`}
                type="button"
                aria-current={isActive ? "true" : undefined}
                onClick={() => setActiveIndex(index)}
                className={`relative h-20 overflow-hidden rounded-md transition focus-visible:outline-none ${
                  isActive
                    ? "ring-2 ring-[color:var(--ring)]"
                    : "border border-[color:var(--border)] hover:brightness-95"
                }`}
              >
                <Image
                  src={image.src}
                  alt={image.alt}
                  fill
                  sizes="200px"
                  className="object-cover"
                />
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
