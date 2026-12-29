"use client";

import { useRef, useState } from "react";

import { cn, Icon, PersonTag } from "@/components/cksui";
import type { Messages } from "@/lib/i18n/messages";

import deck from "../deck.module.css";
import { useMainAction } from "../deck-context";
import { useScene, useSlide, type Cue } from "../scene";
import styles from "./find-and-share.module.css";
import { useGlide } from "./glide";
import { SearchBox, useCursor } from "./parts";
import parts from "./parts.module.css";
import {
  countOf,
  HEAT,
  usePlaylist,
  VIDEOS,
  VideoStill,
  type Video,
} from "./playlist";
import { PLACE_COUNT, PlaylistMap, type MapControls } from "./playlist-map";

type Find = {
  query: string;
  list: Video[];
  /** Pressed. The library steps aside and the three places come in. */
  sent: boolean;
  /** How many places it has reached, and how many are playing it. */
  on: number;
  lit: number;
  /** It's playing everywhere. */
  shared: boolean;
};

const UNSENT = { sent: false, on: 0, lit: 0, shared: false };
const SENT = { sent: true, on: PLACE_COUNT, lit: PLACE_COUNT, shared: true };

/**
 * A search, a playlist, and one button that puts it on a tailboard tablet, a
 * break-room TV and a page anyone can open. The scene does it once; the
 * search, the videos and the button are all the visitor's after that.
 */
export function FindAndShare({
  copy,
  places,
  playlist,
}: {
  copy: Messages["scenes"]["findAndShare"];
  places: Messages["scenes"]["places"];
  playlist: Messages["scenes"]["playlist"];
}) {
  const card = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const map = useRef<MapControls>(null);
  const { cursor, tap, hide } = useCursor();
  const { active } = useSlide();
  const { own, keep } = usePlaylist();
  const [said, say] = useState("");

  const tile = (video: Video) =>
    card.current?.querySelector(`[data-glide="${video}"] i`);

  async function build({ wait, show }: Cue<Find>) {
    await tap(field.current, wait);
    for (const query of ["h", "he", "hea", "heat"]) {
      show({ query });
      await wait(query.length === 4 ? 520 : 170);
    }
    for (const [index, video] of HEAT.entries()) {
      await tap(tile(video), wait, index ? 340 : 480);
      show({ list: HEAT.slice(0, index + 1) });
      await wait(260);
    }
    await wait(200);
  }

  async function share({ wait, show }: Cue<Find>, [first]: Video[]) {
    show({ sent: true });
    await wait(920);
    await Promise.all(
      Array.from({ length: PLACE_COUNT }, async (_, place) => {
        await wait(place * 480);
        show({ on: place + 1 });
        await wait(440);
        map.current?.fly(place, first);
        await wait(1060);
        show({ lit: place + 1 });
      }),
    );
    await wait(500);
  }

  const { state, show, cut, play, still } = useScene<Find>({
    first: { query: "", list: [], ...UNSENT },
    last: { query: "heat", list: HEAT, ...(own?.length === 0 ? UNSENT : SENT) },
    async script(cue) {
      if (!own) await build(cue);
      const going = own ?? HEAT;
      if (!going.length) return;
      await tap(button.current, cue.wait, 480);
      hide();
      await share(cue, going);
    },
  });
  const { query, sent, on, lit, shared } = state;
  const list = own ?? state.list;
  useGlide(card, still);
  useMainAction({ quiet: active && !shared });

  const found = VIDEOS.filter((video) =>
    playlist.videos[video].toLowerCase().includes(query.trim().toLowerCase()),
  );

  const takeOver = () => {
    cut();
    hide();
    map.current?.clear();
  };
  const onSearch = (next: string) => {
    takeOver();
    show({ query: next });
  };
  const onToggle = (video: Video) => {
    takeOver();
    const next = list.includes(video)
      ? list.filter((item) => item !== video)
      : [...list, video];
    keep(next);
    say(countOf(next, playlist));
  };
  const onShare = () => {
    takeOver();
    if (still) return show(SENT);
    show(UNSENT);
    play(async (cue) => {
      await share(cue, list);
      cue.show(SENT);
    });
  };

  return (
    <PlaylistMap
      ref={map}
      label={copy.label}
      copy={places}
      playlist={list}
      on={on}
      lit={lit}
      className={sent ? undefined : styles.alone}
    >
      <div className={styles.source}>
        <div
          ref={card}
          data-source
          className={cn(parts.screen, parts.edged, styles.library)}
        >
          <SearchBox>
            <input
              ref={field}
              type="search"
              value={query}
              placeholder={copy.search}
              aria-label={copy.search}
              autoComplete="off"
              onChange={(event) => onSearch(event.target.value)}
            />
          </SearchBox>

          <div
            data-swipes
            data-few={found.length < 4 || undefined}
            className={styles.videos}
          >
            {found.map((video) => {
              const picked = list.includes(video);
              return (
                <button
                  key={video}
                  type="button"
                  aria-pressed={picked}
                  data-glide={video}
                  onClick={() => onToggle(video)}
                >
                  <VideoStill video={video} />
                  <i>
                    <Icon name={picked ? "check" : "plus"} />
                  </i>
                  <span>{playlist.videos[video]}</span>
                </button>
              );
            })}
            {found.length ? null : <p>{copy.none}</p>}
          </div>

          <div className={styles.playlist}>
            <span aria-hidden="true" className={styles.stack}>
              {HEAT.map((_, index) => {
                const video = list[index];
                return video ? (
                  <span
                    key={video}
                    data-glide={`in-${video}`}
                    data-glide-from={video}
                  >
                    <VideoStill video={video} />
                  </span>
                ) : (
                  <i key={index} />
                );
              })}
            </span>
            <span>
              <b>{playlist.name}</b>
              <small>{countOf(list, playlist)}</small>
            </span>
            <button
              ref={button}
              type="button"
              disabled={!list.length}
              onClick={onShare}
              className={cn(deck.button, !shared && deck.main)}
            >
              {shared ? copy.again : sent ? copy.shared : copy.share}
            </button>
          </div>
        </div>
        <PersonTag person="safety">{places.people.safety}</PersonTag>
        <p role="status" className="sr-only">
          {said}
        </p>
      </div>
      {cursor}
    </PlaylistMap>
  );
}
