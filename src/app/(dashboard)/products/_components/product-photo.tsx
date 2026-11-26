"use client";

import { ImageOff } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/utils";

export default function ProductPhoto({ src, alt = "", preview = false }: {
  src?: string;
  alt?: string;
  preview?: boolean;
}) {
  const [failedSrc, setFailedSrc] = useState<string>();
  const source = src?.trim();
  const showImage = source && source !== failedSrc && /^(https?:\/\/|blob:|\/(?!\/))/i.test(source);

  return (
    <div className={cn(
      "relative grid shrink-0 place-items-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50",
      preview ? "h-32 w-full sm:h-36" : "size-12 sm:size-14",
    )}>
      {showImage ? (
        <Image
          key={source}
          src={source}
          alt={alt}
          fill
          unoptimized
          sizes={preview ? "(min-width: 640px) 32rem, 90vw" : "(min-width: 640px) 56px, 48px"}
          className={preview ? "object-contain" : "object-cover"}
          referrerPolicy="no-referrer"
          onError={() => setFailedSrc(source)}
        />
      ) : (
        <ImageOff aria-hidden="true" className="size-5 text-slate-500" />
      )}
      {!showImage && preview && <span className="sr-only">ছবির প্রিভিউ পাওয়া যায়নি।</span>}
    </div>
  );
}
