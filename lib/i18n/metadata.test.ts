import { describe, expect, it } from "vitest";

import { homeText, pageMetadata } from "./metadata";

describe("pageMetadata", () => {
  const meta = pageMetadata("en", "/work/login", {
    title: "Login — Caleb Smith",
    description: "One sign-in.",
  });

  // A page that sets `openGraph` replaces the layout's whole object, so the
  // image and URL have to come from here or the shared link has neither.
  it("gives every page its own preview image and URL", () => {
    expect(meta.openGraph).toMatchObject({
      url: "/work/login",
      siteName: "Caleb Smith",
      images: [{ url: "/en/opengraph-image", width: 1200, height: 630 }],
    });
    expect(meta.twitter).toMatchObject({ title: "Login — Caleb Smith" });
  });

  it("keeps the canonical on the bare English path", () => {
    expect(meta.alternates?.canonical).toBe("/work/login");
  });
});

describe("homeText", () => {
  it("names the city in the homepage title and description", () => {
    const { title, description } = homeText("en");
    expect(title).toContain("Seattle");
    expect(description).toContain("Seattle");
  });
});
