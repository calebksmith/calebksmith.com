"use client";

import { type Person, PersonButton, PersonTag } from "@/components/cksui";

import styles from "./deck.module.css";
import { useDeck } from "./deck-context";
import { useSlide } from "./scene";

/**
 * The people a study is about. Choosing one follows them through it: the
 * slides about anyone else are left out until you stop. On one page there are
 * no slides to leave out, so they're only names.
 */
export function FollowPeople({
  people,
  label,
  names,
}: {
  people: Person[];
  label: string;
  names: Record<Person, string>;
}) {
  const { following, follow } = useDeck();
  const { page } = useSlide();

  if (page) {
    return (
      <ul className={styles.people}>
        {people.map((person) => (
          <li key={person}>
            <PersonTag person={person}>{names[person]}</PersonTag>
          </li>
        ))}
      </ul>
    );
  }
  return (
    <div role="group" aria-label={label} className={styles.people}>
      {people.map((person) => (
        <PersonButton
          key={person}
          person={person}
          aria-pressed={following === person}
          onClick={() => follow(following === person ? null : person)}
        >
          {names[person]}
        </PersonButton>
      ))}
    </div>
  );
}
