"use client";

import { useRef } from "react";

import { Icon } from "@/components/cksui";
import type { Messages } from "@/lib/i18n/messages";

import { useScene, type Cue } from "../scene";
import { SearchBox } from "./parts";
import { HEAT, VideoStill } from "./playlist";
import styles from "./search-retest.module.css";
import { Version, Versions } from "./versions";

/** Everyone who tested it, and everyone who got stuck. */
const TESTERS = 4;

type Kind = "all" | "videos" | "documents";
const KINDS: Kind[] = ["all", "videos", "documents"];

type Search = {
  query: string;
  kind: Kind;
  /** The caret is in the box. */
  typing: boolean;
  /** What we learned is showing. */
  told: boolean;
};
type Retest = { tested: Search; fixed: Search; showing: number };
type Side = "tested" | "fixed";
const SIDES: Side[] = ["tested", "fixed"];

/** Where the last search left off: a document, with the type still on. */
const BEFORE = "permit";
const AFTER = "heat";
const START: Search = {
  query: BEFORE,
  kind: "documents",
  typing: false,
  told: false,
};
const END: Search = { ...START, query: AFTER, told: true };
const DONE: Retest = {
  tested: END,
  fixed: { ...END, kind: "all" },
  showing: 0,
};

/**
 * The same new search in both versions. Clearing the search leaves the type
 * on in the one we tested, so nothing comes up. The next day's clears both.
 */
export function SearchRetest({
  copy,
  videos,
}: {
  copy: Messages["scenes"]["searchRetest"];
  videos: Messages["scenes"]["playlist"]["videos"];
}) {
  const second = useRef<HTMLDivElement>(null);
  const everything = useRef<HTMLButtonElement>(null);

  const { state, show, cut } = useScene<Retest>({
    first: { tested: START, fixed: START, showing: 0 },
    last: DONE,
    async script(cue) {
      const search = async (side: Side) => {
        let now = START;
        const step = (next: Partial<Search>) => {
          now = { ...now, ...next };
          cue.show({ [side]: now });
        };
        await cue.wait(700);
        step({ typing: true });
        for (let left = BEFORE.length - 1; left >= 0; left--) {
          await cue.wait(left ? 55 : 120);
          step({ query: BEFORE.slice(0, left) });
        }
        await cue.wait(420);
        if (side === "fixed") step({ kind: "all" });
        await cue.wait(520);
        for (let typed = 1; typed <= AFTER.length; typed++) {
          step({ query: AFTER.slice(0, typed) });
          await cue.wait(150);
        }
        step({ typing: false });
        await cue.wait(550);
        step({ told: true });
      };
      await inTurn(cue, search);
      await cue.wait(700);
    },
  });

  // Side by side, both run at once. One at a time, the second follows.
  async function inTurn(
    { wait, show: next }: Cue<Retest>,
    run: (side: Side) => Promise<void>,
  ) {
    if (second.current?.offsetParent) {
      await Promise.all(SIDES.map(run));
      return;
    }
    await run("tested");
    await wait(1900);
    next({ showing: 1 });
    await run("fixed");
  }

  const files = [
    ...HEAT.map((video) => ({
      name: videos[video],
      kind: "videos" as const,
      picture: <VideoStill video={video} />,
    })),
    ...copy.documents.map((name) => ({
      name,
      kind: "documents" as const,
      picture: (
        <span className={styles.document}>
          <Icon name="document" />
        </span>
      ),
    })),
  ];

  // Someone who can't wait for the story gets its ending, then their change.
  const settled =
    state.tested.told && state.fixed.told
      ? state
      : { ...DONE, showing: state.showing };
  const change = (side: Side, next: Partial<Search>) => {
    cut();
    show({ ...settled, [side]: { ...settled[side], ...next } });
  };
  /** Its button goes with it, so focus moves to the type that's on now. */
  const clear = (next: Partial<Search>) => {
    everything.current?.focus({ preventScroll: true });
    change("fixed", { ...next, kind: "all" });
  };
  const onShow = (showing: number) => {
    cut();
    show({ ...settled, showing });
  };

  return (
    <Versions
      label={copy.label}
      names={copy.versions}
      showing={state.showing}
      onShow={onShow}
      className={styles.retest}
    >
      {SIDES.map((side, index) => {
        const { query, kind, typing, told } = state[side];
        const found = files.filter(
          (file) =>
            (kind === "all" || file.kind === kind) &&
            file.name.toLowerCase().includes(query),
        );
        const stuck = !found.length && query === AFTER;
        return (
          <Version key={side} off={index !== state.showing}>
            <h3 className={styles.title}>{copy.versions[index]}</h3>
            <div ref={index ? second : undefined} className={styles.search}>
              <SearchBox>
                <div>
                  {query}
                  {typing ? <i /> : null}
                  {query ? null : (
                    <span className={styles.hint}>{copy.search}</span>
                  )}
                </div>
              </SearchBox>
              <div role="group" aria-label={copy.kind} className={styles.kinds}>
                {KINDS.map((item) => (
                  <button
                    key={item}
                    ref={
                      side === "fixed" && item === "all"
                        ? everything
                        : undefined
                    }
                    type="button"
                    aria-pressed={item === kind}
                    data-stuck={(stuck && item === kind) || undefined}
                    onClick={() => change(side, { kind: item })}
                  >
                    {copy.kinds[item]}
                  </button>
                ))}
              </div>
              <div className={styles.filters}>
                {side === "fixed" && kind !== "all" ? (
                  <button
                    type="button"
                    aria-label={copy.clear.replace("{name}", copy.kinds[kind])}
                    onClick={() => clear({})}
                  >
                    {copy.kinds[kind]}
                    <Icon name="close" />
                  </button>
                ) : null}
                {side === "fixed" && query ? (
                  <button
                    type="button"
                    aria-label={copy.clear.replace("{name}", query)}
                    onClick={() => clear({ query: "" })}
                  >
                    {copy.quoted.replace("{query}", query)}
                    <Icon name="close" />
                  </button>
                ) : null}
              </div>
              {found.length ? (
                <ul className={styles.found}>
                  {found.map((file) => (
                    <li key={file.name}>
                      {file.picture}
                      <span>{file.name}</span>
                    </li>
                  ))}
                </ul>
              ) : query ? (
                <p className={styles.nothing}>
                  <b>{copy.nothing.replace("{query}", query)}</b>
                  {copy.stillOn.replace("{kind}", copy.kinds[kind])}
                </p>
              ) : (
                <div className={styles.nothing} />
              )}
            </div>
            <p
              data-on={told || undefined}
              data-tone={side}
              className={styles.learned}
            >
              <span className={styles.testers}>
                {side === "tested" ? (
                  Array.from({ length: TESTERS }, (_, tester) => (
                    <Icon key={tester} name="close" />
                  ))
                ) : (
                  <Icon name="check" />
                )}
              </span>
              {copy.learned[side]}
            </p>
          </Version>
        );
      })}
    </Versions>
  );
}
