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

function isSvgImage(src: string): boolean {
  return src.endsWith(".svg");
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

  function showPrevious(): void {
    setActiveIndex((currentIndex) =>
      currentIndex === 0 ? maxIndex : currentIndex - 1,
    );
  }

  function showNext(): void {
    setActiveIndex((currentIndex) =>
      currentIndex === maxIndex ? 0 : currentIndex + 1,
    );
  }

  return (
    <section className="min-w-0 space-y-3">
      <div
        className={`relative h-72 overflow-hidden sm:h-[420px] ${uiCardClass}`}
      >
        <Image
          src={activeImage.src}
          alt={activeImage.alt}
          fill
          unoptimized={isSvgImage(activeImage.src)}
          sizes="100vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent" />
        <div className="absolute bottom-3 right-3 rounded-full bg-black/55 px-2.5 py-1 text-xs font-medium text-white">
          {activeIndex + 1} / {images.length}
        </div>
        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={showPrevious}
              className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full border border-white/40 bg-black/45 px-3 py-1 text-sm font-semibold text-white transition hover:bg-black/60"
              aria-label="Previous photo"
            >
              {"<"}
            </button>
            <button
              type="button"
              onClick={showNext}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full border border-white/40 bg-black/45 px-3 py-1 text-sm font-semibold text-white transition hover:bg-black/60"
              aria-label="Next photo"
            >
              {">"}
            </button>
          </>
        )}
      </div>

      {images.length > 1 && (
        <div className="grid min-w-0 grid-cols-3 gap-2 sm:grid-cols-7">
          {images.map((image, index) => {
            const isActive = index === activeIndex;
            return (
              <button
                key={`${image.src}-${index}`}
                type="button"
                aria-current={isActive ? "true" : undefined}
                aria-label={`Show photo ${index + 1} of ${images.length}`}
                onClick={() => setActiveIndex(index)}
                className={`relative h-20 overflow-hidden rounded-md transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[color:var(--ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[color:var(--background)] ${
                  isActive
                    ? "ring-2 ring-[color:var(--ring)]"
                    : "border border-[color:var(--border)] opacity-90 hover:brightness-95"
                }`}
              >
                <Image
                  src={image.src}
                  alt={image.alt}
                  fill
                  unoptimized={isSvgImage(image.src)}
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
