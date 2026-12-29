/**
 * Environment access.
 *
 * Read through this module rather than touching process.env directly, so that a
 * missing variable fails with a sentence telling you what to do instead of an
 * `undefined` propagating into a connection string.
 *
 * Every accessor is a lazy getter on purpose: importing this file must never
 * throw. `next build` imports modules that transitively reach here on routes
 * that do not actually query, and eager validation would break the build on a
 * machine without a database URL.
 */

function required(name: string, hint: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `Missing required environment variable ${name}. ${hint} ` +
        `See .env.example and docs/decisions/0002-database.md.`,
    );
  }
  return value;
}

export const env = {
  get databaseUrl(): string {
    return required(
      "DATABASE_URL",
      "Copy the pooled connection string from your Neon project dashboard.",
    );
  },

  /** Salt for hashing visitor IPs in the visitor log. */
  get visitorHashSalt(): string {
    return required(
      "VISITOR_HASH_SALT",
      "Any long random string; rotating it resets repeat-view detection.",
    );
  },

  /**
   * Signs the personal access links to the gated screenshots. The same value
   * must be in Vercel and in `.env.local`, where `npm run access:link` signs.
   */
  get accessSecret(): string {
    return required(
      "ACCESS_SECRET",
      "Any long random string, e.g. `openssl rand -base64 32`. Rotating it revokes every access link.",
    );
  },

  /** Access-link ids that no longer work, comma-separated. Optional. */
  get accessRevoked(): string[] {
    return (process.env.ACCESS_REVOKED ?? "")
      .split(",")
      .map((id) => id.trim())
      .filter(Boolean);
  },
} as const;
