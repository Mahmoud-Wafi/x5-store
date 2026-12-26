import type { ImgHTMLAttributes } from "react";
import type { Img } from "@/types";

type Props = {
  image: Pick<Img, "url" | "url_400" | "url_800" | "url_1600" | "alt" | "width" | "height">;
  /** قيمة sizes للمتصفح: بتحدد أي مقاس ينزّل (400 للموبايل، 1600 للريتينا) */
  sizes: string;
  alt?: string;
  priority?: boolean;
} & Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "srcSet" | "sizes" | "alt">;

/** صورة responsive: srcset بالمقاسات التلاتة اللي السيرفر بيطلعها. */
export function Picture({ image, sizes, alt, priority, className = "", ...rest }: Props) {
  const srcSet = [`${image.url_400} 400w`, `${image.url_800} 800w`, `${image.url_1600} 1600w`].join(", ");
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={image.url_800 || image.url}
      srcSet={srcSet}
      sizes={sizes}
      alt={alt ?? image.alt}
      width={image.width || undefined}
      height={image.height || undefined}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      className={className}
      {...rest}
    />
  );
}
