"use client";

import { useMemo, useState } from "react";

import { Badge, Eyebrow } from "@/components/cksui";
import type { Messages } from "@/lib/i18n/messages";

import {
  makeRecipes,
  renderNode,
  tokenize,
  type Recipe,
  type RecipeCopy,
  type Token,
} from "./_recipes";

/**
 * The component playground.
 *
 * Pick a component, pick its options, and the JSX writes itself out beside the
 * thing it builds. The code is not a sample kept next to a demo: it is the same
 * tree the demo is rendered from, printed. See `_recipes.tsx`.
 *
 * Choices are radio groups, not buttons. They are one of a set, which is what a
 * radio group is, and it arrives with arrow keys and a single tab stop already
 * built.
 */

const defaultsFor = (recipe: Recipe) =>
  Object.fromEntries(
    recipe.controls.map((control) => [control.name, control.values[0]]),
  );

export function Playground({
  labels,
  copy,
}: {
  labels: Messages["styleGuide"]["playground"];
  /** Every specimen's name, description, labels, and sample content. */
  copy: RecipeCopy;
}) {
  const recipes = useMemo(() => makeRecipes(copy), [copy]);

  const [activeId, setActiveId] = useState(recipes[0].id);
  const [choices, setChoices] = useState<
    Record<string, Record<string, string>>
  >(() => Object.fromEntries(recipes.map((r) => [r.id, defaultsFor(r)])));

  const recipe = recipes.find((r) => r.id === activeId) ?? recipes[0];
  const tree = recipe.build(choices[recipe.id]);
  const tokens = tokenize(tree);

  const choose = (control: string, value: string) =>
    setChoices((current) => ({
      ...current,
      [recipe.id]: { ...current[recipe.id], [control]: value },
    }));

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card">
      <div className="border-b border-border p-5">
        <RadioRow
          legend={labels.component}
          name="playground-component"
          values={recipes.map((r) => r.id)}
          options={Object.fromEntries(recipes.map((r) => [r.id, r.name]))}
          value={recipe.id}
          onChange={setActiveId}
          prominent
        />
        <p className="mt-4 max-w-measure-wide text-sm text-pretty text-muted-foreground">
          {recipe.description}
        </p>
      </div>

      {recipe.controls.length > 0 ? (
        <div className="flex flex-wrap gap-x-8 gap-y-4 border-b border-border p-5">
          {recipe.controls.map((control) => (
            <RadioRow
              key={control.name}
              legend={control.label}
              name={`${recipe.id}-${control.name}`}
              values={control.values}
              options={control.options}
              value={choices[recipe.id][control.name]}
              onChange={(value) => choose(control.name, value)}
            />
          ))}
        </div>
      ) : null}

      {/* The component and the code that makes it, side by side. Stacked below
          `lg`: at half a phone's width the source wraps into nonsense. */}
      <div className="grid grid-cols-1 lg:grid-cols-2">
        <section
          aria-label={labels.renderedLabel}
          className="flex min-h-40 flex-col border-b border-border bg-background p-5 lg:border-r lg:border-b-0"
        >
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <Eyebrow>{labels.rendered}</Eyebrow>
            <Badge>
              <code>data-slot=&quot;{recipe.slot}&quot;</code>
            </Badge>
          </div>
          <div className="flex flex-1 flex-wrap items-center gap-3">
            {renderNode(tree)}
          </div>
        </section>

        <section aria-label={labels.source} className="min-w-0 p-5">
          <Eyebrow className="mb-4">{labels.source}</Eyebrow>
          <pre className="overflow-x-auto text-xs leading-relaxed sm:text-sm">
            <code>
              {tokens.map((token, index) => (
                <span key={index} className={COLOR[token.kind]}>
                  {token.text}
                </span>
              ))}
            </code>
          </pre>
        </section>
      </div>
    </div>
  );
}

/**
 * Syntax colors, from tokens that already exist.
 *
 * Every one of these clears AA against `card` in all three themes and both
 * modes, and `check:contrast` gates them — a highlighter that needed its own
 * palette would be a second color system smuggled in beside the first.
 */
const COLOR: Record<Token["kind"], string> = {
  tag: "text-primary",
  prop: "text-accent-foreground",
  value: "text-card-foreground",
  text: "text-card-foreground",
  punct: "text-muted-foreground",
};

function RadioRow({
  legend,
  name,
  values,
  options,
  value,
  onChange,
  prominent = false,
}: {
  legend: string;
  name: string;
  values: readonly string[];
  /** What each value is called on screen; a value without one shows as is. */
  options?: Record<string, string>;
  value: string;
  onChange: (value: string) => void;
  prominent?: boolean;
}) {
  return (
    <fieldset>
      <Eyebrow asChild className="mb-2">
        <legend>{legend}</legend>
      </Eyebrow>

      <div className="flex flex-wrap gap-2">
        {values.map((option) => (
          <label
            key={option}
            className={[
              "inline-flex min-h-tap items-center rounded-control border-control font-sans font-medium transition-colors",
              "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring",
              prominent
                ? // The component picker: a real control boundary and full
                  // strength text, so it reads as the primary choice.
                  "border-input px-4 text-sm font-medium text-foreground hover:border-primary hover:bg-raised has-[:checked]:bg-accent has-[:checked]:text-accent-foreground"
                : // Its variables: a hairline and quieter type. Same mechanism,
                  // visibly subordinate to the thing it configures.
                  "border-border px-3 text-xs tracking-[0.06em] text-muted-foreground hover:border-input hover:bg-raised has-[:checked]:border-input has-[:checked]:bg-accent has-[:checked]:text-accent-foreground",
            ].join(" ")}
          >
            {/* The real control, kept in the accessibility tree and in the tab
                order — only its default appearance is hidden. */}
            <input
              type="radio"
              name={name}
              value={option}
              checked={value === option}
              onChange={() => onChange(option)}
              className="sr-only"
            />
            {options?.[option] ?? option}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
