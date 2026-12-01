"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

/** A picture that could not be loaded leaves no frame behind. */
export function RepositoryFigure({
  alt,
  caption,
  className,
  src,
}: {
  alt: string;
  caption?: string;
  className?: string;
  src: string;
}) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return (
    <figure className={cn("repository-figure", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        alt={alt}
        decoding="async"
        onError={() => setFailed(true)}
        referrerPolicy="no-referrer"
        src={src}
      />
      {caption ? <figcaption>{caption}</figcaption> : null}
    </figure>
  );
}
