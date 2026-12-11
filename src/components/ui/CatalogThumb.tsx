import Image from "next/image";
import { isCatalogCdnUrl, resolveCatalogImageUrl } from "@/lib/utils/catalog-image";
import { cn } from "@/lib/utils";

type CatalogThumbProps = {
  src?: string | null;
  alt: string;
  className?: string;
  /** Eager load for hero previews only */
  priority?: boolean;
  /** Passed to next/image for responsive CDN transforms */
  sizes?: string;
};

/** Small admin thumbnail — lazy load; optimized when served from catalog CDN. */
export function CatalogThumb({
  src,
  alt,
  className,
  priority = false,
  sizes = "80px",
}: CatalogThumbProps) {
  const resolved = resolveCatalogImageUrl(src);
  if (!resolved) {
    return <div className={cn("bg-gray-100", className)} aria-hidden />;
  }

  if (isCatalogCdnUrl(resolved)) {
    return (
      <div className={cn("relative overflow-hidden", className)}>
        <Image
          src={resolved}
          alt={alt}
          fill
          sizes={sizes}
          quality={70}
          className="object-cover"
          loading={priority ? "eager" : "lazy"}
          priority={priority}
        />
      </div>
    );
  }

  return (
    <img
      src={resolved}
      alt={alt}
      className={className}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      fetchPriority={priority ? "high" : "low"}
    />
  );
}