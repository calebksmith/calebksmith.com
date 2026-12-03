import { describe, expect, it } from "vitest";

import { jsonLd, profilePage } from "./structured-data";

describe("profilePage", () => {
  const person = profilePage("en").mainEntity;

  it("names the person, the title and the city from the résumé", () => {
    expect(person.name).toBe("Caleb Smith");
    expect(person.jobTitle).toBe("Senior Product Designer");
    expect(person.address.addressLocality).toBe("Seattle");
    expect(person.address.addressRegion).toBe("WA");
  });

  it("links the profiles that are the same person", () => {
    expect(person.sameAs).toEqual([
      "https://www.linkedin.com/in/calebksmith",
      "https://github.com/calebksmith",
    ]);
  });
});

describe("jsonLd", () => {
  it("can't close the script tag it sits in", () => {
    expect(jsonLd({ name: "</script>" })).not.toContain("</script>");
  });
});
