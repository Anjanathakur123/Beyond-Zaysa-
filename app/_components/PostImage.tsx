import Image from "next/image";
import type { PostImage as PostImageData } from "@/lib/wordpress";

/**
 * Fills its (relatively positioned) parent. Falls back to a tinted placeholder when the post
 * has no featured image. Parent must set the aspect ratio and `relative overflow-hidden`.
 */
export function PostImage({
  image,
  sizes,
  priority = false,
  className = "",
}: {
  image: PostImageData | null;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  if (!image) {
    return (
      <div
        aria-hidden
        className="absolute inset-0 flex items-center justify-center bg-bz-gold/20 text-bz-brown/40"
      >
        <span className="font-heading text-4xl">ॐ</span>
      </div>
    );
  }
  return (
    <Image
      src={image.src}
      alt={image.alt}
      fill
      sizes={sizes}
      priority={priority}
      className={`object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-out-strong motion-safe:group-hover:scale-[1.03] ${className}`}
    />
  );
}
