"use client";

import { useState } from "react";

interface ProductImageProps {
  name: string;
  imageUrl: string | null;
  categoryName: string;
  size?: "card" | "detail" | "thumb";
  className?: string;
}

export function ProductImage({
  name,
  imageUrl,
  categoryName,
  size = "card",
  className = "",
}: ProductImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(imageUrl && failedSrc !== imageUrl);

  const containerDimensions =
    size === "thumb"
      ? "h-20 w-20 rounded-xl"
      : size === "detail"
        ? "aspect-[4/3] w-full rounded-2xl"
        : "aspect-[4/3] w-full rounded-xl";

  if (showImage && imageUrl) {
    return (
      <div
        className={`overflow-hidden border border-stone-200/80 bg-stone-100 ${containerDimensions} ${className}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageUrl}
          alt={name}
          onError={() => setFailedSrc(imageUrl)}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
      </div>
    );
  }

  return (
    <div
      className={`flex flex-col items-center justify-center border border-emerald-100 bg-gradient-to-br from-emerald-50/80 to-stone-100 px-3 text-center ${containerDimensions} ${className}`}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        className={`${size === "thumb" ? "h-6 w-6" : "mb-2 h-10 w-10"} text-emerald-700/70`}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M12 21c4.97 0 9-4.03 9-9 0-4.5-3.5-8.5-9-9-5.5.5-9 4.5-9 9 0 4.97 4.03 9 9 9Z"
        />
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M12 3v18M12 12c2.5-2.5 5-3 7-3M12 15c-2.5-2.5-5-3-7-3"
        />
      </svg>
      {size !== "thumb" && (
        <>
          <span className="text-xs font-medium tracking-wide text-emerald-800 uppercase">
            {categoryName}
          </span>
          <span className="mt-1 line-clamp-1 text-xs text-emerald-700/80">
            {name}
          </span>
        </>
      )}
    </div>
  );
}
