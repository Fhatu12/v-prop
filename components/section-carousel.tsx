"use client";

import Image from "next/image";
import type {
  MouseEvent as ReactMouseEvent,
  TouchEvent as ReactTouchEvent,
} from "react";
import { useEffect, useRef, useState } from "react";
import { uiButtonSecondaryClass, uiCardClass } from "@/components/ui";
import type { SectionImage } from "@/lib/section-images";

type SectionCarouselProps = {
  images: SectionImage[];
};

export function SectionCarousel({ images }: SectionCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const touchStartXRef = useRef(0);
  const touchStartYRef = useRef(0);
  const touchDeltaXRef = useRef(0);
  const touchDeltaYRef = useRef(0);
  const dragStartXRef = useRef(0);
  const dragDeltaXRef = useRef(0);
  const isDraggingRef = useRef(false);
  const lastWheelNavigationAtRef = useRef(0);

  function showPrevious() {
    setActiveIndex((currentIndex) =>
      currentIndex === 0 ? images.length - 1 : currentIndex - 1,
    );
  }

  function showNext() {
    setActiveIndex((currentIndex) =>
      currentIndex === images.length - 1 ? 0 : currentIndex + 1,
    );
  }

  function onTouchStart(event: ReactTouchEvent<HTMLDivElement>) {
    const touch = event.touches[0];
    touchStartXRef.current = touch.clientX;
    touchStartYRef.current = touch.clientY;
    touchDeltaXRef.current = 0;
    touchDeltaYRef.current = 0;
  }

  function onTouchMove(event: ReactTouchEvent<HTMLDivElement>) {
    const touch = event.touches[0];
    touchDeltaXRef.current = touch.clientX - touchStartXRef.current;
    touchDeltaYRef.current = touch.clientY - touchStartYRef.current;
  }

  function onTouchEnd() {
    if (
      Math.abs(touchDeltaXRef.current) > 40 &&
      Math.abs(touchDeltaXRef.current) > Math.abs(touchDeltaYRef.current)
    ) {
      if (touchDeltaXRef.current > 0) {
        showPrevious();
      } else {
        showNext();
      }
    }
    touchDeltaXRef.current = 0;
    touchDeltaYRef.current = 0;
  }

  function onMouseDown(event: ReactMouseEvent<HTMLDivElement>) {
    isDraggingRef.current = true;
    dragStartXRef.current = event.clientX;
    dragDeltaXRef.current = 0;
  }

  function onMouseMove(event: ReactMouseEvent<HTMLDivElement>) {
    if (!isDraggingRef.current) {
      return;
    }

    dragDeltaXRef.current = event.clientX - dragStartXRef.current;
  }

  function endMouseDrag() {
    if (!isDraggingRef.current) {
      return;
    }

    if (Math.abs(dragDeltaXRef.current) > 60) {
      if (dragDeltaXRef.current > 0) {
        showPrevious();
      } else {
        showNext();
      }
    }

    isDraggingRef.current = false;
    dragDeltaXRef.current = 0;
  }

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport || images.length === 0) {
      return;
    }
    const imagesCount = images.length;

    function onWheel(event: WheelEvent) {
      const isHorizontalIntent =
        Math.abs(event.deltaX) > Math.abs(event.deltaY) &&
        Math.abs(event.deltaX) > 12;
      if (!isHorizontalIntent) {
        return;
      }

      const now = Date.now();
      if (now - lastWheelNavigationAtRef.current < 250) {
        return;
      }

      event.preventDefault();
      lastWheelNavigationAtRef.current = now;

      setActiveIndex((currentIndex) =>
        event.deltaX > 0
          ? currentIndex === imagesCount - 1
            ? 0
            : currentIndex + 1
          : currentIndex === 0
            ? imagesCount - 1
            : currentIndex - 1,
      );
    }

    viewport.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      viewport.removeEventListener("wheel", onWheel);
    };
  }, [images.length]);

  if (images.length === 0) {
    return null;
  }

  const activeImage = images[activeIndex];

  return (
    <section
      suppressHydrationWarning
      className={`overflow-hidden ${uiCardClass}`}
    >
      <div
        ref={viewportRef}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={endMouseDrag}
        onMouseLeave={endMouseDrag}
        className="relative h-56 touch-pan-y select-none overflow-hidden cursor-grab active:cursor-grabbing sm:h-72"
      >
        <Image
          src={activeImage.src}
          alt={activeImage.alt}
          fill
          sizes="(max-width: 768px) 100vw, 1152px"
          className="object-cover"
        />
        <div
          className="pointer-events-none absolute inset-0 bg-[color:var(--foreground)]/35"
          aria-hidden="true"
        />
        {activeImage.caption && (
          <div className="absolute inset-x-0 bottom-0 p-4">
            <p className="text-sm font-medium text-[color:var(--primary-foreground)]">
              {activeImage.caption}
            </p>
          </div>
        )}
        <div className="absolute inset-x-0 top-0 flex items-center justify-between p-3">
          <button
            type="button"
            onClick={showPrevious}
            className={`${uiButtonSecondaryClass} min-h-0 px-3 py-1 text-xs`}
            aria-label="Show previous image"
          >
            Prev
          </button>
          <button
            type="button"
            onClick={showNext}
            className={`${uiButtonSecondaryClass} min-h-0 px-3 py-1 text-xs`}
            aria-label="Show next image"
          >
            Next
          </button>
        </div>
      </div>
      <div className="flex items-center justify-center gap-2 p-3">
        {images.map((image, index) => (
          <button
            key={`${image.src}-${index}`}
            type="button"
            onClick={() => setActiveIndex(index)}
            aria-label={`Show image ${index + 1}`}
            className={`h-2.5 w-2.5 rounded-full border border-[color:var(--border)] ${
              index === activeIndex
                ? "bg-[color:var(--accent)]"
                : "bg-[color:var(--muted)]"
            }`}
          />
        ))}
      </div>
    </section>
  );
}
