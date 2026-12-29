"use client";

import type { ReactNode } from "react";

import { useSlide } from "./scene";

/** A slide's heading, which is also what names the slide. */
export function SlideTitle({ children }: { children: ReactNode }) {
  const { id } = useSlide();
  // Focus can land here, when what had it is gone. See `useKeptFocus`.
  return (
    <h2 id={`${id}-title`} tabIndex={-1}>
      {children}
    </h2>
  );
}
