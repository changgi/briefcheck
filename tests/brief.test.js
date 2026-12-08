import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  parseBrief, estimateTokens, lintBrief, findingsSummary, buildSkeleton,
  pathsIn, evidenceFor, toMarkdown, AXES,
} from "../assets/brief.js";

const ROOT = path.resolve(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(ROOT, "data", f), "utf8");
const FLAWED = read("sample-brief-ko.md");
const GOOD = read("sample-good-ko.md");
const FLAWED_EN = read("sample-brief-en.md");
const GOOD_EN = read("sample-good-en.md");

describe("token estimate", () => {
  it("counts a Korean character as about one token", () => {
    expect(estimateTokens("가나다라마")).toBe(5);
  });
  it("counts four other characters as about one token", () => {
    expect(estimateTokens("abcdefgh")).toBe(2);
    expect(estimateTokens("")).toBe(0);
  });
  it("handles a mixed line", () => {
    const n = estimateTokens("테스트 npm run test");
    expect(n).toBe(6);
    expect(estimateTokens("테스트를 실행하고 결과를 확인합니다")).toBeGreaterThan(15);
  });
});

describe("parsing", () => {
  const doc = parseBrief(FLAWED);

  it("finds headings with their line numbers", () => {
    expect(doc.headings.length).toBeGreaterThanOrEqual(6);
    expect(doc.headings[0].level).toBe(1);
    expect(doc.headings.some((h) => h.text.includes("이 프로젝트"))).toBe(true);
  });

  it("finds fenced blocks and marks their lines", () => {
    expect(doc.fences.length).toBe(1);
    expect(doc.fences[0].lang).toBe("bash");
    expect(doc.fenceLines.has(doc.fences[0].start)).toBe(true);
  });

  it("counts characters without whitespace", () => {
    expect(doc.chars).toBeGreaterThan(400);
    expect(doc.chars).toBeLessThan(FLAWED.length);
  });

  it("normalizes CRLF", () => {
    const d = parseBrief("# a\r\n\r\ntext\r\n");
    expect(d.lines[0]).toBe("# a");
  });

  it("does not treat a heading inside a fence as a heading", () => {
    const d = parseBrief("```\n# not a heading\n```\n# real");
    expect(d.headings).toHaveLength(1);
    expect(d.headings[0].text).toBe("real");
  });
});

describe("paths", () => {
  it("reads backticked and bare paths", () => {
    expect(pathsIn("`src/legacy/` 는 금지")).toContain("src/legacy");
    expect(pathsIn("see README.md")).toContain("README.md");
    expect(pathsIn("run backend/main.py")).toContain("backend/main.py");
  });
  it("ignores prose and times", () => {
    expect(pathsIn("2026/08/25 06:00")).toEqual([]);
    expect(pathsIn("그냥 문장입니다")).toEqual([]);
  });
});

describe("six axes", () => {
  it("finds all six in the good sample", () => {
    const r = lintBrief(GOOD);
    expect(r.sections.map((s) => s.present)).toEqual([true, true, true, true, true, true]);
  });

  it("finds the missing axis in the flawed sample", () => {
    const r = lintBrief(FLAWED);
    const missing = r.sections.filter((s) => !s.present).map((s) => s.key);
    expect(missing).toEqual(["verify"]);
  });

  it("gives the evidence line for a present axis", () => {
    const doc = parseBrief(GOOD);
    const ev = evidenceFor(doc, "goal");
    expect(ev.line).toBe(3);
    expect(ev.text).toContain("이 프로젝트");
  });

  it("keeps the six axis keys stable", () => {
    expect(AXES.map((a) => a.key)).toEqual(["goal", "map", "commands", "verify", "boundary", "gotcha"]);
  });
});

describe("blockers", () => {
  it("counts unsettled placeholders", () => {
    const r = lintBrief(FLAWED);
    const ph = r.findings.filter((f) => f.code === "placeholder");
    expect(ph.length).toBe(2);
    expect(ph.every((f) => f.severity === "blocker")).toBe(true);
  });

  it("recognizes several placeholder styles", () => {
    const r = lintBrief("# a\n- <확인 필요: 경로>\n- TBD\n- path/to/file\n- YOUR_API_KEY\n");
    expect(r.findings.filter((f) => f.code === "placeholder").length).toBeGreaterThanOrEqual(4);
  });

  it("does not flag a finished document", () => {
    const r = lintBrief(GOOD);
    expect(r.findings.filter((f) => f.code === "placeholder")).toHaveLength(0);
  });

  it("finds a secret without repeating its value", () => {
    const FAKE_KEY = "sk-ant-" + "a".repeat(20);
    const r = lintBrief("# a\n- key: " + FAKE_KEY + "\n");
    const f = r.findings.find((x) => x.code === "secret");
    expect(f).toBeTruthy();
    expect(f.kind).toBe("anthropic_key");
    expect(JSON.stringify(r.findings)).not.toContain(FAKE_KEY);
    expect(f.excerpt).toContain("●●●");
  });

  it("detects phone and resident-id shapes", () => {
    const r = lintBrief("# a\n- 연락처 010-1234-5678\n- 900101-1234567\n");
    const kinds = r.findings.filter((f) => f.code === "secret").map((f) => f.kind);
    expect(kinds).toContain("phone");
    expect(kinds).toContain("resident_id");
  });

  it("finds a conflict on the same path", () => {
    const r = lintBrief(FLAWED);
    const c = r.findings.find((f) => f.code === "conflict");
    expect(c).toBeTruthy();
    expect(c.path).toBe("src/legacy");
  });

  it("does not read 「수정 금지」 as permission", () => {
    const r = lintBrief("# a\n- `src/legacy/` 는 수정 금지입니다.\n");
    expect(r.findings.filter((f) => f.code === "conflict")).toHaveLength(0);
  });

  it("flags an over-long brief", () => {
    const long = "# a\n" + Array.from({ length: 900 }, (_, i) => `- rule ${i} for the module in src/m${i}/app.py`).join("\n");
    const r = lintBrief(long);
    expect(r.findings.some((f) => f.code === "size_too_long" || f.code === "size_long")).toBe(true);
  });
});

describe("warnings", () => {
  it("counts vague phrases", () => {
    const r = lintBrief(FLAWED);
    const words = r.findings.filter((f) => f.code === "vague").map((f) => f.word);
    expect(words).toContain("적절히");
    expect(words).toContain("알아서");
    expect(r.stats.vague).toBe(5);
  });

  it("finds English vague phrases too", () => {
    const r = lintBrief(FLAWED_EN);
    expect(r.stats.vague).toBeGreaterThanOrEqual(2);
  });

  it("reports duplicated sentences", () => {
    const line = "- `src/app.py` 파일을 먼저 읽고 고칩니다.";
    const r = lintBrief(`# a\n${line}\n${line}\n`);
    expect(r.findings.some((f) => f.code === "duplicate")).toBe(true);
  });

  it("reports rules without anchors", () => {
    const r = lintBrief("# a\n" + Array.from({ length: 6 }, () => "- 항상 좋은 코드를 작성합니다.").join("\n"));
    expect(r.findings.some((f) => f.code === "anchor_weak")).toBe(true);
  });

  it("gives every missing axis its own finding", () => {
    const r = lintBrief("# a\n짧은 문서입니다.");
    const missing = r.findings.filter((f) => f.code.startsWith("missing_"));
    expect(missing.length).toBeGreaterThanOrEqual(4);
  });
});

describe("score and gate", () => {
  const flawed = lintBrief(FLAWED);
  const good = lintBrief(GOOD);

  it("scores the good sample above the flawed one", () => {
    expect(good.score).toBeGreaterThan(flawed.score);
    expect(good.score).toBeGreaterThanOrEqual(95);
  });

  it("closes the gate when a blocker exists", () => {
    expect(flawed.gate.pass).toBe(false);
    expect(flawed.gate.blockers).toBe(3);
    expect(good.gate.pass).toBe(true);
  });

  it("maps scores to grades", () => {
    expect(good.grade).toBe("A+");
    expect(flawed.grade).toBe("C");
  });

  it("gives an empty document a zero and no gate", () => {
    const r = lintBrief("   ");
    expect(r.empty).toBe(true);
    expect(r.score).toBe(0);
    expect(r.gate.pass).toBe(false);
  });

  it("keeps the score inside 0..100", () => {
    const worst = lintBrief("# a\n" + "- <확인 필요> TBD path/to/x\n".repeat(30) + ("sk-ant-" + "b".repeat(20) + "\n").repeat(10));
    expect(worst.score).toBeGreaterThanOrEqual(0);
    expect(worst.score).toBeLessThanOrEqual(100);
  });

  it("works the same for the English pair", () => {
    const en = lintBrief(FLAWED_EN);
    const enGood = lintBrief(GOOD_EN);
    expect(en.gate.pass).toBe(false);
    expect(enGood.gate.pass).toBe(true);
    expect(enGood.score).toBeGreaterThan(en.score);
  });
});

describe("skeleton and report", () => {
  it("writes a skeleton only for missing axes", () => {
    const r = lintBrief(FLAWED);
    expect(r.skeleton).toContain("## 완료 기준");
    expect(r.skeleton).not.toContain("## 이 프로젝트");
    expect(r.skeleton).toContain("<!--");
  });

  it("writes the skeleton in the document's language", () => {
    const r = lintBrief(FLAWED_EN, { lang: "en" });
    expect(r.skeleton).toContain("## Done means");
    expect(r.skeleton).not.toMatch(/[\uac00-\ud7af]/);
  });

  it("returns an empty skeleton when nothing is missing", () => {
    expect(lintBrief(GOOD).skeleton).toBe("");
    expect(buildSkeleton(lintBrief(GOOD).sections)).toBe("");
  });

  it("summarizes with conditions", () => {
    const r = lintBrief(FLAWED);
    const s = findingsSummary(r);
    const extent = s.find((x) => x.code === "extent");
    expect(extent.chars).toBe(r.stats.chars);
    expect(extent.lines).toBe(r.doc.lines.length);
    expect(extent.lines).toBeGreaterThan(30);
    expect(s.find((x) => x.code === "blocked").n).toBe(3);
    expect(s.find((x) => x.code === "missing").keys).toEqual(["verify"]);
    expect(s.find((x) => x.code === "vague").words.적절히).toBe(1);
  });

  it("writes a diagnosis in Markdown", () => {
    const r = lintBrief(FLAWED);
    const md = toMarkdown(r, ["첫 문장"], { title: "진단" });
    expect(md.startsWith("# 진단")).toBe(true);
    expect(md).toContain("1. 첫 문장");
    expect(md).toContain("| blocker |");
  });
});
