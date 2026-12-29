"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";

import { cn, Icon, PersonTag } from "@/components/cksui";
import type { Messages } from "@/lib/i18n/messages";

import { useScene, type Cue } from "../scene";
import styles from "./edit-once.module.css";
import { useGlide } from "./glide";
import { useCursor } from "./parts";
import parts from "./parts.module.css";
import { countOf, HEAT, usePlaylist, VideoStill, type Video } from "./playlist";
import {
  FLIGHT,
  PLACE_COUNT,
  PlaylistMap,
  type MapControls,
} from "./playlist-map";

type Edit = {
  list: Video[];
  /** What the screens still play while a change is on its way to them. */
  behind: Video[] | null;
};

/** What the scene adds. */
const ADDED: Video = "brief";
/** What to offer next, best first. The first three not in the list show. */
const OFFERED: Video[] = [
  "brief",
  "trench",
  "lift",
  "field",
  "stretch",
  "shoulder",
  "heat",
  "water",
  "sun",
];

/**
 * One edit, and all three places change with it. A video added or moved to
 * the top plays first, everywhere.
 */
export function EditOnce({
  copy,
  places,
  playlist,
}: {
  copy: Messages["scenes"]["editOnce"];
  places: Messages["scenes"]["places"];
  playlist: Messages["scenes"]["playlist"];
}) {
  const card = useRef<HTMLDivElement>(null);
  const map = useRef<MapControls>(null);
  const { cursor, tap, hide } = useCursor();
  const { own, keep } = usePlaylist();
  const [said, say] = useState("");

  const send = async ({ wait, show }: Cue<Edit>, [first]: Video[]) => {
    for (let place = 0; place < PLACE_COUNT; place++) {
      map.current?.fly(place, first);
    }
    await wait(FLIGHT);
    show({ behind: null });
    await wait(450);
  };

  const { state, show, cut, play, still } = useScene<Edit>({
    first: { list: HEAT, behind: null },
    last: { list: [ADDED, ...HEAT], behind: null },
    async script(cue) {
      await cue.wait(700);
      if (own) {
        if (own.length) await send(cue, own);
        return;
      }
      await tap(
        card.current?.querySelector(`[data-add="${ADDED}"]`),
        cue.wait,
        620,
      );
      hide();
      const next = [ADDED, ...HEAT];
      cue.show({ list: next, behind: HEAT });
      await send(cue, next);
    },
  });
  const list = own ?? state.list;
  useGlide(card, still);

  /** Changes the list, and puts focus on the row that changed. */
  const change = (next: Video[], focus: string) => {
    cut();
    hide();
    map.current?.clear();
    const [first] = next;
    const flies = first !== undefined && !still;
    flushSync(() => {
      keep(next);
      show({ behind: flies ? list : null });
      say(
        first
          ? copy.changed
              .replace("{count}", countOf(next, playlist))
              .replace("{name}", playlist.videos[first])
          : copy.emptied,
      );
    });
    const target =
      card.current?.querySelector<HTMLElement>(focus) ??
      card.current?.querySelector("button");
    target?.focus({ preventScroll: true });
    if (flies) play((cue) => send(cue, next));
  };
  const toTop = (video: Video) =>
    change(
      [video, ...list.filter((item) => item !== video)],
      `[data-remove="${video}"]`,
    );
  const remove = (video: Video) =>
    change(
      list.filter((item) => item !== video),
      "[data-remove]",
    );

  return (
    <PlaylistMap
      ref={map}
      label={copy.label}
      copy={places}
      playlist={state.behind ?? list}
    >
      <div className={styles.source}>
        <div
          ref={card}
          data-source
          className={cn(parts.screen, parts.edged, styles.editor)}
        >
          <p className={styles.top}>
            <b>{playlist.name}</b>
            <span>{countOf(list, playlist)}</span>
          </p>
          {list.length ? (
            <ol className={styles.rows}>
              {list.map((video, index) => {
                const name = playlist.videos[video];
                return (
                  <li key={video} data-glide={video}>
                    <VideoStill video={video} />
                    <span>
                      {name}
                      {index ? null : <small>{copy.first}</small>}
                    </span>
                    {index ? (
                      <button
                        type="button"
                        aria-label={copy.toTop.replace("{name}", name)}
                        onClick={() => toTop(video)}
                      >
                        <Icon name="arrow-up" />
                      </button>
                    ) : null}
                    <button
                      type="button"
                      data-remove={video}
                      aria-label={copy.remove.replace("{name}", name)}
                      onClick={() => remove(video)}
                    >
                      <Icon name="close" />
                    </button>
                  </li>
                );
              })}
            </ol>
          ) : (
            <p className={styles.empty}>
              <b>{copy.empty.title}</b>
              {copy.empty.line}
            </p>
          )}
          <div className={styles.add}>
            <span>{copy.add}</span>
            <div>
              {OFFERED.filter((video) => !list.includes(video))
                .slice(0, 3)
                .map((video) => (
                  <button
                    key={video}
                    type="button"
                    data-add={video}
                    data-glide={video}
                    aria-label={copy.addOne.replace(
                      "{name}",
                      playlist.videos[video],
                    )}
                    onClick={() =>
                      change([video, ...list], `[data-remove="${video}"]`)
                    }
                  >
                    <VideoStill video={video} />
                    <i>
                      <Icon name="plus" />
                    </i>
                  </button>
                ))}
            </div>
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
