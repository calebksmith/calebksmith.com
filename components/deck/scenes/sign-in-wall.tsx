"use client";

import { useRef } from "react";

import { cn, Icon, PersonTag } from "@/components/cksui";
import type { Messages } from "@/lib/i18n/messages";

import { useScene } from "../scene";
import { useCursor } from "./parts";
import parts from "./parts.module.css";
import { VIDEOS, VideoStill } from "./playlist";
import styles from "./sign-in-wall.module.css";

/** The videos someone tries, by where they are in the library. */
const TRIED = [2, 6];

/**
 * The problem: the library loads, a sign-in screen covers it, and every tap
 * on a video ends there.
 */
export function SignInWall({
  copy,
}: {
  copy: Messages["scenes"]["signInWall"];
}) {
  const videos = useRef<HTMLDivElement>(null);
  const { cursor, tap, hide } = useCursor();
  const { state } = useScene({
    first: { shut: false, bumps: 0 },
    last: { shut: true, bumps: 0 },
    async script({ wait, show }) {
      await wait(1150);
      show({ shut: true });
      await wait(800);
      for (const [turn, video] of TRIED.entries()) {
        await tap(
          videos.current?.children[video],
          wait,
          turn ? undefined : 620,
        );
        show({ bumps: turn + 1 });
        await wait(620);
      }
      hide();
    },
  });

  return (
    <div className={styles.wall}>
      <div
        role="img"
        aria-label={copy.label}
        data-shut={state.shut || undefined}
        className={cn(parts.screen, styles.app)}
      >
        <div className={styles.top}>
          <i />
          <i />
          <i />
        </div>
        <div className={styles.side}>
          <i />
          <i />
          <i />
          <i />
          <i />
        </div>
        <div ref={videos} className={styles.videos}>
          {VIDEOS.map((video) => (
            <span key={video}>
              <VideoStill video={video} />
              <i />
            </span>
          ))}
        </div>
        {/* A new one each time it's hit, so the shake starts over. */}
        <div
          key={state.bumps}
          data-bumped={state.bumps || undefined}
          className={styles.lock}
        >
          <Icon name="lock" />
          <b>{copy.title}</b>
          <i />
          <i />
        </div>
        {cursor}
      </div>
      <PersonTag person="field">{copy.people}</PersonTag>
    </div>
  );
}
