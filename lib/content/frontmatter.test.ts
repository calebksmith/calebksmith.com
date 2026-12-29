import { describe, expect, it } from "vitest";

import { parseFrontmatter, required, toCaseStudy } from "./frontmatter";

/**
 * A hand-written parser, tested. Most of these tests are about failure: a
 * content parser that quietly produces the wrong shape is worse than one that
 * throws, because the wrong shape reaches a page.
 */

const VALID = `---
title: Unified login: One sign-in for every platform
role: Product design, cross-platform
timeline: 2025
summary: Support tickets dropped 80%.
---

<Slides>
</Slides>
`;

describe("parseFrontmatter", () => {
  it("reads each line, and does not stop at a colon inside the value", () => {
    const { data } = parseFrontmatter(VALID, "login.mdx");
    expect(data.title).toBe("Unified login: One sign-in for every platform");
    expect(data.role).toBe("Product design, cross-platform");
    expect(data.timeline).toBe("2025");
    expect(data.summary).toBe("Support tickets dropped 80%.");
  });

  it("returns the body without the frontmatter block", () => {
    const { body } = parseFrontmatter(VALID, "login.mdx");
    expect(body.startsWith("<Slides>")).toBe(true);
    expect(body).not.toContain("timeline:");
  });

  it("strips quotes", () => {
    const { data } = parseFrontmatter(
      `---\ntitle: "Quoted"\n---\nbody\n`,
      "t.mdx",
    );
    expect(data.title).toBe("Quoted");
  });

  it("handles CRLF, so a file edited on Windows still parses", () => {
    const { data } = parseFrontmatter(
      "---\r\ntitle: Windows\r\n---\r\nbody\r\n",
      "t.mdx",
    );
    expect(data.title).toBe("Windows");
  });

  it("skips comments and blank lines", () => {
    const { data } = parseFrontmatter(
      `---\n# a comment\n\ntitle: Kept\n---\nbody\n`,
      "t.mdx",
    );
    expect(data).toEqual({ title: "Kept" });
  });

  it("names the file when there is no frontmatter block", () => {
    expect(() => parseFrontmatter("no frontmatter here", "broken.mdx")).toThrow(
      /broken\.mdx/,
    );
  });

  it("names the file and the line when a line has no colon", () => {
    expect(() =>
      parseFrontmatter(`---\ntitle: Fine\nnonsense\n---\nbody\n`, "bad.mdx"),
    ).toThrow(/bad\.mdx[\s\S]*nonsense/);
  });
});

describe("required", () => {
  it("returns the value when there is one", () => {
    expect(required({ title: "Yes" }, "title", "f.mdx")).toBe("Yes");
  });

  it("throws, naming the file and the key, when it is missing or empty", () => {
    expect(() => required({}, "title", "f.mdx")).toThrow(/f\.mdx.*"title"/);
    expect(() => required({ title: "" }, "title", "f.mdx")).toThrow(/f\.mdx/);
  });
});

describe("toCaseStudy", () => {
  const data = {
    title: "Unified login: One sign-in for every platform",
    role: "Design lead",
    platform: "Web portal",
    timeline: "2025",
    outcome: "−80% support tickets",
    summary: "One sign-in.",
    order: "2",
  };

  it("splits the title into the name and the headline", () => {
    const study = toCaseStudy("unified-login.mdx", data, "body");
    expect(study).toMatchObject({
      slug: "unified-login",
      name: "Unified login",
      descriptor: "One sign-in for every platform",
      order: 2,
      draft: false,
      body: "body",
    });
  });

  it("rejects a title that doesn't name the feature first", () => {
    for (const title of ["One sign-in", "Unified login: ", ": One sign-in"]) {
      expect(() => toCaseStudy("f.mdx", { ...data, title }, "b")).toThrow(
        /Name: What it is/,
      );
    }
  });

  it("rejects a headline that starts in lowercase", () => {
    expect(() =>
      toCaseStudy("f.mdx", { ...data, title: "Login: one sign-in" }, "b"),
    ).toThrow(/capital/);
  });

  it.each(["role", "platform", "timeline", "outcome", "summary", "order"])(
    "needs %s",
    (key) => {
      expect(() => toCaseStudy("f.mdx", { ...data, [key]: "" }, "b")).toThrow(
        new RegExp(`f\\.mdx.*"${key}"`),
      );
    },
  );

  it("needs an order that is a whole number", () => {
    expect(() =>
      toCaseStudy("f.mdx", { ...data, order: "first" }, "b"),
    ).toThrow(/order/);
  });

  it("reads a draft, and stops at a value it can't be sure of", () => {
    expect(toCaseStudy("f.mdx", { ...data, draft: "true" }, "b").draft).toBe(
      true,
    );
    expect(() => toCaseStudy("f.mdx", { ...data, draft: "yes" }, "b")).toThrow(
      /true or false/,
    );
  });
});
