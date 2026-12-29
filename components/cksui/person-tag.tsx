import type { ComponentProps } from "react";

import { cn } from "./lib/cn";

/**
 * The kinds of people the case studies are about. Each has one face and one
 * shade of blue, used wherever they appear, so a reader learns them once.
 */
export const PEOPLE = {
  field: {
    face: "/media/people/field.webp",
    fill: "bg-person-field text-person-foreground",
  },
  lead: {
    face: "/media/people/lead.webp",
    fill: "bg-person-lead text-person-foreground",
  },
  desk: {
    face: "/media/people/desk.webp",
    fill: "bg-person-desk text-person-foreground",
  },
  admin: {
    face: "/media/people/admin.webp",
    fill: "bg-person-admin text-person-foreground",
  },
  safety: {
    face: "/media/people/safety.webp",
    fill: "bg-person-safety text-person-foreground",
  },
} as const;

export type Person = keyof typeof PEOPLE;

/** A person's face, round. Decorative: their name is always beside it. */
export function PersonFace({
  person,
  className,
}: {
  person: Person;
  className?: string;
}) {
  return (
    // 176px files, far smaller than anything the image optimizer would save.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      data-slot="person-face"
      src={PEOPLE[person].face}
      alt=""
      width={44}
      height={44}
      className={cn("aspect-square rounded-full object-cover", className)}
    />
  );
}

const TAG =
  "inline-flex h-8 items-center gap-2.5 rounded-full pr-3.5 font-mono text-sm font-medium whitespace-nowrap ring-1 ring-border";

/** Who something is for: their name in their color, with their face. */
export function PersonTag({
  person,
  className,
  children,
  ...props
}: ComponentProps<"span"> & { person: Person }) {
  return (
    <span
      data-slot="person-tag"
      className={cn(TAG, PEOPLE[person].fill, className)}
      {...props}
    >
      <PersonFace person={person} className="h-full" />
      {children}
    </span>
  );
}

/**
 * The same tag as a button that can be on or off, at a full touch size. When
 * on, it wears a ring in the page's main color.
 */
export function PersonButton({
  person,
  className,
  children,
  ...props
}: ComponentProps<"button"> & { person: Person }) {
  return (
    <button
      type="button"
      data-slot="person-button"
      className={cn(
        TAG,
        "h-tap pr-4 transition-[box-shadow,opacity,translate] hover:-translate-y-px hover:ring-2 hover:ring-foreground active:translate-y-0 aria-pressed:ring-3 aria-pressed:ring-primary",
        PEOPLE[person].fill,
        className,
      )}
      {...props}
    >
      <PersonFace person={person} className="h-full" />
      {children}
    </button>
  );
}
