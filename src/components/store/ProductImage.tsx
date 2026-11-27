interface ProductImageProps {
  name: string;
  imageUrl: string | null;
  categoryName: string;
  size?: "card" | "detail";
}

export function ProductImage({
  name,
  imageUrl,
  categoryName,
  size = "card",
}: ProductImageProps) {
  const heightClass = size === "detail" ? "h-72 sm:h-96" : "h-48";

  if (imageUrl) {
    return (
      <div
        className={`overflow-hidden rounded-lg border border-zinc-200 bg-zinc-50 ${heightClass}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageUrl}
          alt={name}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`flex flex-col items-center justify-center rounded-lg border border-emerald-100 bg-emerald-50/60 px-4 text-center ${heightClass}`}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        className="mb-2 h-10 w-10 text-emerald-700/70"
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
      <span className="text-xs font-medium tracking-wide text-emerald-800 uppercase">
        {categoryName}
      </span>
      <span className="mt-1 line-clamp-1 text-xs text-emerald-700/80">
        {name}
      </span>
    </div>
  );
}
