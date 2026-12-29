import { Archivo, IBM_Plex_Mono, Inter_Tight } from "next/font/google";

import { ThemeScript } from "@/components/theme-script";

import "@/app/globals.css";

/**
 * Archivo is the display face — headings and the name only.
 * It is a variable font, so no `weight` is needed.
 */
const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  display: "swap",
});

/**
 * Inter Tight carries reading text: paragraphs, list items, quotes and
 * captions. A variable font, so no `weight` is needed.
 */
const interTight = Inter_Tight({
  variable: "--font-inter-tight",
  subsets: ["latin"],
  display: "swap",
});

/**
 * IBM Plex Mono carries the interface: labels, tables, spec rows, navigation
 * and code. Not a variable font, so the weights in use must be declared
 * explicitly.
 */
const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
  // Labels can wait a moment. The first picture shouldn't.
  preload: false,
});

/**
 * The document shell: <html>, <body>, fonts, and the theme script.
 *
 * There are two root layouts — the localized public site under `app/[lang]`,
 * and the English-only letters system under `app/(letters)` — because the
 * public site's root sits below a dynamic segment so `<html lang>` can be set
 * per locale. Both render through this, so the shell exists once.
 */
export function Document({
  lang,
  children,
}: {
  lang: string;
  children: React.ReactNode;
}) {
  return (
    <html
      lang={lang}
      className={`${archivo.variable} ${interTight.variable} ${plexMono.variable} h-full`}
      suppressHydrationWarning
    >
      <body className="flex min-h-full flex-col bg-background text-foreground">
        {/* First child of <body> so it executes before any content paints. */}
        <ThemeScript />

        {children}
      </body>
    </html>
  );
}
