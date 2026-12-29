import Image from "next/image";

import { PICTURE, onPicture } from "./picture";
import type { Point } from "./places";

/**
 * The whole map as a small picture, with a dot where a case study lives on
 * it. Decorative: the link around it says where it goes.
 */
export function MapThumb({ spot }: { spot?: Point }) {
  const at = spot && onPicture(spot);
  return (
    <>
      <Image
        src={PICTURE.src.now}
        alt=""
        width={PICTURE.width}
        height={PICTURE.height}
        sizes="82px"
        className="h-full w-full object-contain"
      />
      {at ? (
        <span
          aria-hidden="true"
          className="absolute size-2.5 -translate-1/2 rounded-full border-2 border-card bg-primary shadow-rest"
          style={{ left: `${at.x * 100}%`, top: `${at.y * 100}%` }}
        />
      ) : null}
    </>
  );
}
