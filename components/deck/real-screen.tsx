"use client";

import { useRef } from "react";

import { cn, Icon } from "@/components/cksui";
import { GatedImage } from "@/components/gated-image";

import styles from "./deck.module.css";
import dialog from "./real-screen.module.css";

export type Screen = {
  src: string;
  alt: string;
  width: number;
  height: number;
};

/**
 * The real screen behind a recreated one, for someone who opened a personal
 * access link. Everyone else sees neither the button nor a sign that it's
 * missing; the recreation tells the same story. The theme script marks the
 * page before first paint, and the image route checks the link itself.
 */
export function RealScreen({
  screen,
  label,
  close,
}: {
  screen: Screen;
  label: string;
  close: string;
}) {
  const box = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        type="button"
        onClick={() => box.current?.showModal()}
        className={cn(styles.button, styles.screen)}
      >
        <Icon name="eye" className="size-5" />
        {label}
      </button>
      {/* The browser gives a dialog Escape, keeps focus inside it, and closes
          it on a click outside. */}
      <dialog
        ref={box}
        closedby="any"
        aria-label={screen.alt}
        className={dialog.box}
      >
        <div style={{ aspectRatio: `${screen.width}/${screen.height}` }}>
          <GatedImage {...screen} src={`/api/media/${screen.src}`} />
        </div>
        <button
          type="button"
          onClick={() => box.current?.close()}
          className={styles.button}
        >
          <Icon name="close" className="size-5" />
          {close}
        </button>
      </dialog>
    </>
  );
}
