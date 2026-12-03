import { describe, expect, it } from "vitest";
import { kindOf, makeCase, parseDiff, report } from "./snapshot-check.mjs";

const change = (path: string, status = "M", added = 1, removed = 1) => ({
  status,
  path,
  added,
  removed,
});

describe("kindOf", () => {
  it("sorts copy, upkeep and code", () => {
    expect(kindOf("lib/i18n/messages/en.ts")).toBe("copy");
    expect(kindOf("src/content/work/en/login.mdx")).toBe("copy");
    expect(kindOf("lib/content/resume/en.ts")).toBe("copy");
    expect(kindOf("lib/content/resume/index.ts")).toBe("code");
    expect(kindOf("package-lock.json")).toBe("upkeep");
    expect(kindOf(".github/workflows/checks.yml")).toBe("upkeep");
    expect(kindOf("lib/visitor.test.ts")).toBe("upkeep");
    expect(kindOf("components/cksui/table.tsx")).toBe("code");
    expect(kindOf("CLAUDE.md")).toBe("code");
    expect(kindOf("eslint-rules/ck.mjs")).toBe("code");
  });

  it("matches a listed file exactly, not by prefix", () => {
    expect(kindOf("package.json.bak")).toBe("code");
  });
});

describe("makeCase", () => {
  it("has no case for copy and upkeep alone", () => {
    const result = makeCase([
      change("lib/i18n/messages/en.ts"),
      change("package-lock.json"),
    ]);
    expect(result.caseFor).toEqual([]);
    expect(report(result)).toMatch(
      /^\*\*No snapshot refresh is needed with this merge\.\*\*/,
    );
  });

  it("counts a new case study as a new page", () => {
    const { caseFor } = makeCase([
      change("src/content/work/en/new-study.mdx", "A"),
    ]);
    expect(caseFor[0]).toContain("Pages were added or removed");
  });

  it("flags the README and CLAUDE.md", () => {
    const { caseFor } = makeCase([change("CLAUDE.md")]);
    expect(caseFor[0]).toContain("older description");
  });

  it("flags the guardrails", () => {
    const { caseFor } = makeCase([change("eslint-rules/ck.mjs")]);
    expect(caseFor[0]).toContain("guardrails");
  });

  it("argues for waiting when the code change is small", () => {
    const { caseFor, caseAgainst } = makeCase([
      change("app/[lang]/experience/page.tsx", "M", 10, 4),
      change("lib/i18n/messages/en.ts"),
    ]);
    expect(caseFor).toHaveLength(1);
    expect(caseAgainst[0]).toContain("14 lines across 1 file");
    expect(caseAgainst[1]).toContain("already live");
  });

  it("has no case for waiting when a component is new", () => {
    const result = makeCase([change("components/cksui/new.tsx", "A", 5, 0)]);
    expect(result.caseAgainst).toEqual([]);
    expect(report(result, "2026-10-21")).toContain(
      "**Case for waiting**\n- None.",
    );
  });

  it("says the snapshot matches when nothing changed", () => {
    expect(report(makeCase([]))).toContain("The snapshot matches main.");
  });
});

describe("parseDiff", () => {
  it("joins statuses with line counts", () => {
    expect(
      parseDiff(
        "M\tCLAUDE.md\nA\tpublic/a.webp\n",
        "3\t1\tCLAUDE.md\n-\t-\tpublic/a.webp\n",
      ),
    ).toEqual([
      { status: "M", path: "CLAUDE.md", added: 3, removed: 1 },
      { status: "A", path: "public/a.webp", added: 0, removed: 0 },
    ]);
  });
});
