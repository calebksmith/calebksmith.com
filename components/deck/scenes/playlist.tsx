"use client";

import { createContext, use, useMemo, useState, type ReactNode } from "react";

import { cn } from "@/components/cksui";
import type { Messages } from "@/lib/i18n/messages";

import styles from "./playlist.module.css";
import { Shot } from "./parts";
import parts from "./parts.module.css";

/** The nine videos in the study's library, in the order it shows them. */
export const VIDEOS = [
  "brief",
  "field",
  "heat",
  "lift",
  "shoulder",
  "stretch",
  "water",
  "sun",
  "trench",
] as const;
export type Video = (typeof VIDEOS)[number];

/** The playlist the study builds: what a search for "heat" finds. */
export const HEAT: Video[] = ["heat", "water", "sun"];

/** What to keep in view where a picture is cropped tall. */
const FOCUS: Partial<Record<Video, string>> = {
  water: "64% 35%",
  sun: "76% 60%",
  trench: "50% 15%",
};

export function VideoStill({ video }: { video: Video }) {
  return (
    <Shot
      src={`/media/videos/${video}.webp`}
      style={{ objectPosition: FOCUS[video] }}
    />
  );
}

type Copy = Messages["scenes"]["playlist"];

export const countOf = (list: Video[], { count }: Copy) =>
  list.length === 1
    ? count.one
    : count.other.replace("{n}", String(list.length));

type Own = {
  /** The visitor's version, once they've changed it. */
  own: Video[] | null;
  keep: (list: Video[]) => void;
};

const PlaylistContext = createContext<Own>({ own: null, keep: () => {} });
export const usePlaylist = () => use(PlaylistContext);

/**
 * One playlist for the whole study. Until a visitor changes it, each slide
 * plays its own part of the story; after that, every slide shows theirs.
 */
export function PlaylistProvider({ children }: { children: ReactNode }) {
  const [own, keep] = useState<Video[] | null>(null);
  const value = useMemo(() => ({ own, keep }), [own]);
  return <PlaylistContext value={value}>{children}</PlaylistContext>;
}

/** The playlist as a card, over the study's opening photo. */
export function PlaylistCard({ copy }: { copy: Copy }) {
  const { own } = usePlaylist();
  const list = own ?? HEAT;
  return (
    <div aria-hidden="true" className={cn(parts.screen, styles.card)}>
      <div>
        {list.slice(0, 3).map((video) => (
          <VideoStill key={video} video={video} />
        ))}
      </div>
      <b>{copy.name}</b>
      <small>{countOf(list, copy)}</small>
    </div>
  );
}
