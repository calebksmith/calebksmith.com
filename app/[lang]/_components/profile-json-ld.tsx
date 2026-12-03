import type { Locale } from "@/lib/i18n/config";
import { jsonLd, profilePage } from "@/lib/structured-data";

/** The homepage's structured data. See `lib/structured-data.ts`. */
export function ProfileJsonLd({ locale }: { locale: Locale }) {
  return (
    <script
      type="application/ld+json"
      // Built from typed site data and escaped by `jsonLd`, never user input.
      dangerouslySetInnerHTML={{ __html: jsonLd(profilePage(locale)) }}
    />
  );
}
