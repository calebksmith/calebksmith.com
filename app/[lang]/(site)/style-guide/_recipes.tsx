"use client";

import { createElement, type ElementType, type ReactNode } from "react";

import type { Messages } from "@/lib/i18n/messages";

import {
  Badge,
  Button,
  Eyebrow,
  Icon,
  PersonTag,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/cksui";

/**
 * The playground's component specimens, described as trees rather than as JSX.
 *
 * This is the whole point of the file. A playground that keeps a rendered
 * example next to a hand-written code sample has two sources of truth, and the
 * sample is wrong the first time someone edits the example and forgets it. Here
 * a recipe returns one `Element` tree, and the tree is projected two ways:
 * `renderNode` builds it out of the real cksUI exports, and `tokenize` writes it
 * out as JSX. Neither can describe something the other doesn't.
 *
 * So the code on screen is not a description of the component beside it. It is
 * the same object, printed.
 */

type PropValue = string | boolean;

type Element = {
  tag: string;
  props?: Record<string, PropValue>;
  children?: Child[];
};

type Child = Element | string;

/**
 * Tags the recipes may use, resolved to the real components.
 *
 * Keeping the map explicit means a typo in a recipe shows up as a literal tag
 * on the page rather than silently rendering nothing.
 */
const REGISTRY: Record<string, ElementType> = {
  Badge,
  Button,
  Eyebrow,
  Icon,
  PersonTag,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
};

/* --- Projection one: the live component ----------------------------------- */

export function renderNode(node: Child, key?: number): ReactNode {
  if (typeof node === "string") return node;

  const type = REGISTRY[node.tag] ?? node.tag;
  const props: Record<string, unknown> = key === undefined ? {} : { key };

  for (const [name, value] of Object.entries(node.props ?? {})) {
    // `false` means "not written", matching how the printer omits it.
    if (value === false) continue;
    props[name] = value;
  }

  const children = node.children?.map((child, index) =>
    renderNode(child, index),
  );

  return children
    ? createElement(type, props, ...children)
    : createElement(type, props);
}

/* --- Projection two: the JSX ---------------------------------------------- */

type TokenKind = "tag" | "prop" | "value" | "text" | "punct";
export type Token = { text: string; kind: TokenKind };

/**
 * Writes a tree as JSX.
 *
 * Emitted as tokens rather than a string so the code panel can color it by
 * meaning. Highlighting a finished string with regular expressions would be
 * guessing at a structure this already knows.
 */
export function tokenize(node: Child): Token[] {
  const out: Token[] = [];
  emit(node, 0, out);
  return out;
}

function emit(node: Child, depth: number, out: Token[]) {
  const pad = "  ".repeat(depth);

  if (typeof node === "string") {
    out.push({ text: pad + node, kind: "text" });
    return;
  }

  out.push({ text: `${pad}<`, kind: "punct" });
  out.push({ text: node.tag, kind: "tag" });

  for (const [name, value] of Object.entries(node.props ?? {})) {
    if (value === false) continue;

    out.push({ text: " ", kind: "punct" });
    out.push({ text: name, kind: "prop" });

    // A boolean prop is written bare — `disabled`, not `disabled={true}`.
    if (value === true) continue;

    out.push({ text: "=", kind: "punct" });

    out.push({ text: `"${value}"`, kind: "value" });
  }

  const children = node.children ?? [];

  if (children.length === 0) {
    out.push({ text: " />", kind: "punct" });
    return;
  }

  out.push({ text: ">", kind: "punct" });

  // A lone string child stays on the tag's own line, the way it would be typed.
  if (children.length === 1 && typeof children[0] === "string") {
    out.push({ text: children[0], kind: "text" });
    out.push({ text: "</", kind: "punct" });
    out.push({ text: node.tag, kind: "tag" });
    out.push({ text: ">", kind: "punct" });
    return;
  }

  for (const child of children) {
    out.push({ text: "\n", kind: "punct" });
    emit(child, depth + 1, out);
  }

  out.push({ text: `\n${pad}</`, kind: "punct" });
  out.push({ text: node.tag, kind: "tag" });
  out.push({ text: ">", kind: "punct" });
}

/* --- The recipes ---------------------------------------------------------- */

/** The playground's copy: names, descriptions, labels, and sample content. */
export type RecipeCopy = Messages["styleGuide"]["recipes"];

export type Control = {
  /** Matches the key the recipe reads from `choices`. */
  name: string;
  label: string;
  /** First value is the default. */
  values: readonly string[];
  /** What each value is called on screen, when it isn't the value itself. */
  options?: Record<string, string>;
};

export type Recipe = {
  id: string;
  name: string;
  slot: string;
  description: string;
  controls: Control[];
  build: (choices: Record<string, string>) => Element;
};

/** The words every recipe shows about itself, picked from its copy. */
const text = ({
  name,
  description,
}: {
  name: string;
  description: string;
}) => ({
  name,
  description,
});

export function makeRecipes(copy: RecipeCopy): Recipe[] {
  return [
    {
      id: "button",
      slot: "button",
      ...text(copy.button),
      controls: [
        {
          name: "variant",
          label: copy.button.controls.variant,
          values: ["primary", "secondary", "outline", "ghost"],
        },
        {
          name: "size",
          label: copy.button.controls.size,
          values: ["md", "sm", "lg"],
        },
        {
          name: "state",
          label: copy.button.controls.state,
          values: ["default", "disabled"],
        },
      ],
      build: (choices) => ({
        tag: "Button",
        props: {
          ...(choices.variant === "primary"
            ? {}
            : { variant: choices.variant }),
          ...(choices.size === "md" ? {} : { size: choices.size }),
          ...(choices.state === "disabled" ? { disabled: true } : {}),
        },
        children: [copy.button.sample],
      }),
    },
    {
      id: "badge",
      slot: "badge",
      ...text(copy.badge),
      controls: [
        {
          name: "variant",
          label: copy.badge.controls.variant,
          values: ["outline", "soft", "solid"],
        },
        {
          name: "label",
          label: copy.badge.controls.label,
          values: copy.badge.samples,
        },
      ],
      build: (choices) => ({
        tag: "Badge",
        props: {
          ...(choices.variant === "outline"
            ? {}
            : { variant: choices.variant }),
        },
        children: [choices.label],
      }),
    },
    {
      id: "person-tag",
      slot: "person-tag",
      ...text(copy["person-tag"]),
      controls: [
        {
          name: "person",
          label: copy["person-tag"].controls.person,
          values: ["lead", "field", "desk", "admin", "safety"],
          options: copy["person-tag"].people,
        },
      ],
      build: (choices) => ({
        tag: "PersonTag",
        props: { person: choices.person },
        children: [
          copy["person-tag"].people[
            choices.person as keyof RecipeCopy["person-tag"]["people"]
          ],
        ],
      }),
    },
    {
      id: "eyebrow",
      slot: "eyebrow",
      ...text(copy.eyebrow),
      controls: [
        {
          name: "tone",
          label: copy.eyebrow.controls.tone,
          values: ["muted", "primary", "strong"],
        },
        {
          name: "size",
          label: copy.eyebrow.controls.size,
          values: ["md", "sm"],
        },
      ],
      build: (choices) => ({
        tag: "Eyebrow",
        props: {
          ...(choices.tone === "muted" ? {} : { tone: choices.tone }),
          ...(choices.size === "md" ? {} : { size: choices.size }),
        },
        children: [copy.eyebrow.sample],
      }),
    },
    {
      id: "icon",
      slot: "icon",
      ...text(copy.icon),
      controls: [
        {
          name: "name",
          label: copy.icon.controls.name,
          values: [
            "arrow-right",
            "check",
            "trophy",
            "clipboard",
            "shield",
            "ai",
            "eye",
            "crosshair",
          ],
        },
      ],
      build: (choices) => ({
        tag: "Icon",
        props: { name: choices.name, className: "size-6" },
      }),
    },
    {
      id: "table",
      slot: "table",
      ...text(copy.table),
      controls: [],
      build: () => {
        const sample = copy.table.sample;
        return {
          tag: "Table",
          props: { "aria-label": sample.label },
          children: [
            {
              tag: "TableHeader",
              children: [
                {
                  tag: "TableRow",
                  children: [
                    sample.platform,
                    sample.tokens,
                    sample.components,
                  ].map((head) => ({
                    tag: "TableHead",
                    props: { scope: "col" },
                    children: [head],
                  })),
                },
              ],
            },
            {
              tag: "TableBody",
              children: sample.rows.map(([platform, tokens, components]) => ({
                tag: "TableRow",
                children: [
                  {
                    tag: "TableHead",
                    props: { scope: "row" },
                    children: [platform],
                  },
                  { tag: "TableCell", children: [tokens] },
                  { tag: "TableCell", children: [components] },
                ],
              })),
            },
          ],
        };
      },
    },
  ];
}
