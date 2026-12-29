/**
 * The complete database schema.
 *
 * Deliberately small. Case studies are MDX files (ADR 0004) and the résumé is
 * structured data in lib/content/, so neither needs a table. What is left is
 * the one thing that needs a database: the visitor log for the portfolio and
 * its access links.
 *
 * The live database may still hold the tables of the cover letter system,
 * which was removed in December 2026 (ADR 0003). Nothing here reads them, and
 * `db:generate` will want to drop them. Look at what they hold first.
 *
 * drizzle-kit reads this file to generate migrations, and the client is
 * constructed with it so the relational query API works. A new table must be
 * re-exported here or it will silently not exist.
 */

export * from "./analytics";
