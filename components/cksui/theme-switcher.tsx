"use client";

import {
  DEFAULT_MODE,
  DEFAULT_THEME,
  MODE_COOKIE,
  THEME_COOKIE,
  THEME_COOKIE_MAX_AGE,
  type Mode,
  type Theme,
} from "@/lib/theme";

import type { Messages } from "@/lib/i18n/messages";

import { cn } from "./lib/cn";
import { useHtmlAttribute } from "./lib/use-html-attribute";

/**
 * Appearance controls: light, dark, or high contrast.
 *
 * One choice for the visitor, two attributes underneath. Light and dark set
 * `data-mode` on the default palette; high contrast sets `data-theme` and
 * leaves the mode to the system, so it follows the device into dark. Until a
 * visitor picks one, nothing is checked and the page follows the system.
 *
 * Radio inputs rather than buttons with click handlers. That is not a stylistic
 * preference: a radio group gives arrow-key navigation, roving focus, and the
 * correct "2 of 3" announcement for free, and getting those right by hand is
 * exactly the kind of thing that looks fine and fails in a screen reader.
 * The inputs are transparent but never `display: none`, so they stay focusable
 * and the label styling keys off `peer-focus-visible`.
 */

const CHOICES = ["light", "dark", "contrast"] as const;
type Choice = (typeof CHOICES)[number];

function writeCookie(name: string, value: string) {
  document.cookie = `${name}=${value}; path=/; max-age=${THEME_COOKIE_MAX_AGE}; samesite=lax`;
}

export type ThemeSwitcherLabels = Messages["themeSwitcher"];

export function ThemeSwitcher({
  labels,
  className,
}: {
  labels: ThemeSwitcherLabels;
  className?: string;
}) {
  const theme = useHtmlAttribute<Theme>("data-theme", DEFAULT_THEME);
  const mode = useHtmlAttribute<Mode>("data-mode", DEFAULT_MODE);
  const current: Choice | "" =
    theme === "contrast" ? "contrast" : mode === "system" ? "" : mode;

  /**
   * Writes the attributes and the cookies. No setState — the MutationObserver
   * behind `useHtmlAttribute` sees the change and re-renders, so the DOM stays
   * the single source of truth instead of being shadowed by a copy in React.
   */
  function apply(next: Choice) {
    const root = document.documentElement;
    const nextTheme: Theme = next === "contrast" ? "contrast" : DEFAULT_THEME;
    const nextMode: Mode = next === "contrast" ? DEFAULT_MODE : next;
    if (nextTheme === DEFAULT_THEME) root.removeAttribute("data-theme");
    else root.setAttribute("data-theme", nextTheme);
    if (nextMode === DEFAULT_MODE) root.removeAttribute("data-mode");
    else root.setAttribute("data-mode", nextMode);
    writeCookie(THEME_COOKIE, nextTheme);
    writeCookie(MODE_COOKIE, nextMode);
  }

  return (
    <Group
      className={className}
      legend={labels.legend}
      name="ck-appearance"
      options={CHOICES.map((value) => ({
        value,
        label: labels.choices[value],
      }))}
      value={current}
      onChange={(value) => apply(value as Choice)}
    />
  );
}

function Group({
  className,
  legend,
  name,
  options,
  value,
  onChange,
}: {
  className?: string;
  legend: string;
  name: string;
  options: readonly { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <fieldset
      data-slot="theme-switcher"
      className={cn("border-0 p-0", className)}
    >
      {/* Named for screen readers only: wherever the switcher sits, the
          panel or section around it already says "Appearance" on screen. */}
      <legend className="sr-only">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label key={option.value} className="relative inline-flex">
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="peer absolute inset-0 h-full w-full cursor-pointer opacity-0"
            />
            <span
              className={cn(
                "inline-flex min-h-tap items-center rounded-control border-control px-3 font-sans text-sm font-medium transition-[color,background-color,border-color,scale] peer-active:scale-97",
                "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring",
                value === option.value
                  ? "border-primary bg-accent text-accent-foreground"
                  : "border-input bg-background text-foreground hover:border-primary hover:bg-raised",
              )}
            >
              {option.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
