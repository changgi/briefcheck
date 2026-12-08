/*!
 * brief.js — 에이전트 지침(CLAUDE.md·AGENTS.md) 검사 엔진 (의존 0).
 *
 * 하는 일: 마크다운 지침을 읽어 → 6개 축(목적·구조·실행·검증·경계·주의)의 유무와 근거를 찾고
 *          → 실행을 막는 자리(미확정 표식·비밀값·상충)를 세고 → 모호어·길이·중복·검증 가능성을 재고
 *          → 점수·판정·문장 재료·빠진 섹션 골격을 돌려준다.
 *
 * 하지 않는 일: 문서를 고쳐 쓰지 않는다. 프로젝트 사실을 지어내지 않는다.
 *              비밀값은 값을 옮기지 않고 위치와 종류만 센다(화면 밖으로 내보내지 않음).
 */

/* ── 읽기 ──────────────────────────────────────────────────────────────── */

export function parseBrief(text) {
  // 끝의 빈 줄은 줄 수에 세지 않는다 — 파일과 붙여넣기가 같은 수를 내도록.
  const src = String(text || "").replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").replace(/\s+$/, "");
  const lines = src.split("\n");
  const headings = [];
  const fences = [];
  let inFence = false;
  let fence = null;

  lines.forEach((line, i) => {
    const f = line.match(/^\s*(```+|~~~+)\s*([\w+-]*)/);
    if (f) {
      if (!inFence) {
        inFence = true;
        fence = { mark: f[1][0], lang: f[2] || "", start: i + 1, end: null, code: [] };
      } else {
        inFence = false;
        fence.end = i + 1;
        fences.push(fence);
        fence = null;
      }
      return;
    }
    if (inFence) {
      if (fence) fence.code.push(line);
      return;
    }
    const h = line.match(/^(#{1,6})\s+(.+?)\s*#*\s*$/);
    if (h) headings.push({ level: h[1].length, text: h[2].trim(), line: i + 1 });
  });
  if (inFence && fence) { fence.end = lines.length; fences.push(fence); }

  const fenceLines = new Set();
  for (const fc of fences) for (let i = fc.start; i <= (fc.end || fc.start); i++) fenceLines.add(i);

  const chars = src.replace(/\s/g, "").length;
  const korean = (src.match(/[\uac00-\ud7af]/g) || []).length;
  const words = src.trim() ? src.trim().split(/\s+/).length : 0;

  return { src, lines, headings, fences, fenceLines, chars, korean, words, tokens: estimateTokens(src) };
}

/** 대략의 토큰 수 — 한글 1자≈1토큰, 그 밖 4자≈1토큰 (정확한 토크나이저가 아니라 예산 감각용). */
export function estimateTokens(text) {
  const s = String(text || "");
  const ko = (s.match(/[\uac00-\ud7af]/g) || []).length;
  const rest = s.length - ko;
  return Math.round(ko + rest / 4);
}

/* ── 6축 ──────────────────────────────────────────────────────────────── */

export const AXES = [
  { key: "goal", ko: "목적", en: "Purpose", hint: { ko: "무엇을 하는 프로젝트인가를 두세 문장으로", en: "what the project does, in two or three sentences" } },
  { key: "map", ko: "구조", en: "Structure", hint: { ko: "어디에 무엇이 있는지(디렉터리·핵심 파일)", en: "where things live (directories, key files)" } },
  { key: "commands", ko: "실행", en: "Commands", hint: { ko: "설치·실행·검사 명령을 실제로 붙여넣을 수 있게", en: "install, run and lint commands that can be pasted as-is" } },
  { key: "verify", ko: "검증", en: "Verification", hint: { ko: "무엇이 통과인지(테스트·기준)", en: "what counts as done (tests, criteria)" } },
  { key: "boundary", ko: "경계", en: "Boundaries", hint: { ko: "건드리면 안 되는 것과 권한", en: "what must not be touched, and permissions" } },
  { key: "gotcha", ko: "함정", en: "Gotchas", hint: { ko: "매번 되풀이되는 함정", en: "traps that repeat every session" } },
];

const RE = {
  goalHead: /이\s*프로젝트|프로젝트\s*개요|목적|소개|개요|무엇을\s*하는|overview|purpose|about|what this|summary/i,
  mapHead: /구조|구성|디렉터리|폴더|목차|파일\s*구조|structure|layout|tree|files|directories/i,
  cmdHead: /명령|실행|설치|빌드|테스트|commands?|run|install|build|test/i,
  verifyHead: /검증|완료\s*기준|수용\s*기준|definition of done|acceptance|checks?|verify|testing/i,
  boundaryHead: /금지|권한|하지\s*말|주의\s*사항|경계|rules?|policy|guardrails?|don'?t|never/i,
  gotchaHead: /주의|함정|gotcha|caveat|watch out|beware|pitfall/i,
  runCmd: /\b(npm|pnpm|yarn|bun|npx|python3?|pip|uv|poetry|pytest|make|cargo|go|gradle|mvn|dotnet|node|docker|flask|uvicorn|deno)\b\s+[^\n]*/i,
  testCmd: /\b(test|pytest|vitest|jest|e2e|playwright|cypress|check|lint|ruff|eslint|tsc)\b/i,
  koreanVague: ["적절히", "적당히", "알아서", "잘 ", "최대한", "가능하면", "필요하면", "필요시", "상황에 따라", "등등", "기타 등등", "대충", "알맞게", "유연하게", "합리적으로"],
  englishVague: ["as needed", "as appropriate", "appropriately", "properly", "reasonable", "if necessary", "etc.", "and so on", "some ", "various", "flexible"],
  placeholder: [
    /<\s*확인\s*필요[^>]*>/g,
    /<\s*(?:여기에|경로|값|이름|프로젝트|URL|주소)[^>\n]{0,40}>/g,
    /\bTBD\b/g, /\bTODO\b/g, /\bFIXME\b/g, /\?\?\?/g,
    /\bYOUR[_A-Z]{2,}\b/g, /\byour-[a-z-]{3,}\b/g,
    /\bpath\/to\b/gi, /\bexample\.com\b/g, /\bxxxx+\b/gi,
    /\[[^\]]{0,30}(?:채우기|입력|작성|TODO)[^\]]{0,30}\]/g,
  ],
  secret: [
    [/sk-ant-[A-Za-z0-9_-]{16,}/, "anthropic_key"],
    [/ghp_[A-Za-z0-9]{30,}/, "github_token"],
    [/AKIA[0-9A-Z]{16}/, "aws_key"],
    [/eyJhbGciOi[A-Za-z0-9_-]{20,}/, "jwt"],
    [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, "private_key"],
    [/\b01[016789]-?\d{3,4}-?\d{4}\b/, "phone"],
    [/\b\d{6}-[1-4]\d{6}\b/, "resident_id"],
  ],
  forbid: /금지|하지\s*마|하지\s*말|건드리지|수정하지|변경하지|삭제하지|never|do not|don'?t|forbidden|prohibited/i,
  allow: /수정|고[치쳐칩친]|편집|바꿔|바꾸|변경|추가|삭제|edit|modify|change|fix|update|remove|delete/i,
};

const norm = (s) => String(s || "").replace(/\s+/g, " ").trim();

/** 인라인 코드·경로처럼 보이는 토큰을 뽑는다 (`app/`, `README.md`, `src/main.py`). */
export function pathsIn(line) {
  const out = new Set();
  const text = String(line || "");
  for (const m of text.matchAll(/`([^`\n]{1,80})`/g)) {
    const v = m[1].trim();
    if (/[/\\]/.test(v) || /\.[a-z0-9]{1,6}$/i.test(v)) out.add(v.replace(/\/+$/, ""));
  }
  for (const m of text.matchAll(/(^|[\s(])([A-Za-z0-9_.-]+\/[A-Za-z0-9_./-]*)/g)) {
    const v = m[2].replace(/[.,;:)]+$/, "");
    if (/^\d+\/\d+/.test(v)) continue;                 // 날짜·분수는 경로가 아니다
    if (v.includes("/") && v.length > 2) out.add(v);
  }
  for (const m of text.matchAll(/(^|[\s(`])([A-Za-z0-9_-]+\.(?:md|py|js|mjs|ts|tsx|jsx|json|ya?ml|toml|txt|sh|ps1|css|html))\b/g)) {
    out.add(m[2]);
  }
  return [...out];
}

/* ── 검사 ──────────────────────────────────────────────────────────────── */

const SECTION_TESTS = {
  goal: (doc) => doc.headings.some((h) => RE.goalHead.test(h.text)),
  map: (doc) => doc.headings.some((h) => RE.mapHead.test(h.text)) || pathTokens(doc).length >= 3,
  commands: (doc) => doc.fences.some((f) => f.code.some((l) => RE.runCmd.test(l))),
  verify: (doc) => {
    const inFence = doc.fences.some((f) => f.code.some((l) => RE.runCmd.test(l) && RE.testCmd.test(l)));
    const outside = doc.lines.some((l, i) => !doc.fenceLines.has(i + 1) && RE.verifyHead.test(l) && /(테스트|test|검증|확인|기준|통과)/.test(l));
    return inFence || outside;
  },
  boundary: (doc) => doc.lines.some((l, i) => !doc.fenceLines.has(i + 1) && RE.forbid.test(l)),
  gotcha: (doc) => doc.headings.some((h) => RE.gotchaHead.test(h.text)) || doc.lines.some((l, i) => !doc.fenceLines.has(i + 1) && RE.gotchaHead.test(l)),
};

/** 축마다 근거가 된 첫 줄을 찾는다(표에 그대로 보여 주기 위해). */
export function evidenceFor(doc, key) {
  const inFence = (i) => doc.fenceLines.has(i + 1);
  const heading = (re) => doc.headings.find((h) => re.test(h.text));
  const line = (re, extra) => {
    for (let i = 0; i < doc.lines.length; i++) {
      if (inFence(i)) continue;
      if (re.test(doc.lines[i]) && (!extra || extra.test(doc.lines[i]))) return { line: i + 1, text: doc.lines[i] };
    }
    return null;
  };
  const fenceLine = (re, extra) => {
    for (const f of doc.fences) {
      for (let k = 0; k < f.code.length; k++) {
        if (re.test(f.code[k]) && (!extra || extra.test(f.code[k]))) return { line: f.start + 1 + k, text: f.code[k], code: true };
      }
    }
    return null;
  };
  if (key === "goal") { const h = heading(RE.goalHead); return h ? { line: h.line, text: h.text } : null; }
  if (key === "map") {
    const h = heading(RE.mapHead);
    if (h) return { line: h.line, text: h.text };
    for (let i = 0; i < doc.lines.length; i++) {
      if (inFence(i)) continue;
      if (pathsIn(doc.lines[i]).length) return { line: i + 1, text: doc.lines[i] };
    }
    return null;
  }
  if (key === "commands") return fenceLine(RE.runCmd);
  if (key === "verify") return fenceLine(RE.runCmd, RE.testCmd) || line(RE.verifyHead, /(테스트|test|검증|확인|기준|통과)/);
  if (key === "boundary") return line(RE.forbid);
  if (key === "gotcha") { const h = heading(RE.gotchaHead); return h ? { line: h.line, text: h.text } : line(RE.gotchaHead); }
  return null;
}

function pathTokens(doc) {
  const set = new Set();
  doc.lines.forEach((l, i) => {
    if (doc.fenceLines.has(i + 1)) return;
    for (const p of pathsIn(l)) set.add(p);
  });
  return [...set];
}

function excerpt(line, max = 90) {
  const s = norm(line);
  return s.length > max ? s.slice(0, max - 1) + "…" : s;
}

export function lintBrief(text, opts = {}) {
  const doc = parseBrief(text);
  const findings = [];
  const add = (severity, code, line, extra = {}) => findings.push({ severity, code, line, ...extra });

  if (!doc.src.trim()) {
    return {
      empty: true, doc, findings: [], sections: [], axes: [], score: 0, grade: "F",
      gate: { pass: false, blockers: 0 }, counts: {}, stats: {}, skeleton: "",
    };
  }

  // A. 6축
  const sections = AXES.map((a) => {
    const present = !!SECTION_TESTS[a.key](doc);
    return { key: a.key, ko: a.ko, en: a.en, present, hint: a.hint, evidence: evidenceFor(doc, a.key) };
  });

  // B. 미확정 자리 — 실행을 막는다
  const placeholders = [];
  doc.lines.forEach((line, i) => {
    if (doc.fenceLines.has(i + 1)) return;
    for (const re of RE.placeholder) {
      re.lastIndex = 0;
      let m;
      while ((m = re.exec(line))) {
        placeholders.push({ line: i + 1, text: m[0], excerpt: excerpt(line) });
        if (m[0].length === 0) break;
      }
    }
  });
  const uniqPlaceholders = dedupeBy(placeholders, (p) => `${p.line}:${p.text}`);
  for (const p of uniqPlaceholders.slice(0, 20)) add("blocker", "placeholder", p.line, { text: p.text, excerpt: p.excerpt });

  // C. 비밀값 — 값은 옮기지 않고 종류만
  const secrets = [];
  doc.src.split("\n").forEach((line, i) => {
    for (const [re, kind] of RE.secret) {
      const m = line.match(re);
      if (m) secrets.push({ line: i + 1, kind, excerpt: excerpt(line).replace(m[0], "●●●") });
    }
  });
  for (const s of dedupeBy(secrets, (s) => `${s.line}:${s.kind}`).slice(0, 10)) {
    add("blocker", "secret", s.line, { kind: s.kind, excerpt: s.excerpt });
  }

  // D. 상충 — 같은 경로에 금지와 수정이 함께
  const forb = [], allo = [];
  doc.lines.forEach((line, i) => {
    if (doc.fenceLines.has(i + 1)) return;
    const ps = pathsIn(line);
    if (!ps.length) return;
    // 같은 줄이 「금지」와 「수정」을 함께 말하면(예: "수정 금지") 허용으로 세지 않는다.
    if (RE.forbid.test(line)) ps.forEach((p) => forb.push({ path: p, line: i + 1, excerpt: excerpt(line) }));
    else if (RE.allow.test(line)) ps.forEach((p) => allo.push({ path: p, line: i + 1, excerpt: excerpt(line) }));
  });
  const conflicts = [];
  for (const f of forb) {
    const hit = allo.find((a) => a.path === f.path && a.line !== f.line);
    if (hit) conflicts.push({ path: f.path, forbidLine: f.line, allowLine: hit.line, forbid: f.excerpt, allow: hit.excerpt });
  }
  for (const c of dedupeBy(conflicts, (c) => `${c.path}`).slice(0, 10)) {
    add("blocker", "conflict", c.allowLine, { path: c.path, a: c.forbidLine, b: c.allowLine, x: c.forbid, y: c.allow });
  }

  // E. 모호 지시
  const vague = [];
  doc.lines.forEach((line, i) => {
    if (doc.fenceLines.has(i + 1)) return;
    const l = line.toLowerCase();
    for (const w of RE.koreanVague) {
      if (line.includes(w)) vague.push({ line: i + 1, word: w.trim(), excerpt: excerpt(line) });
    }
    for (const w of RE.englishVague) {
      if (l.includes(w)) vague.push({ line: i + 1, word: w.trim(), excerpt: excerpt(line) });
    }
  });
  const vagueUniq = dedupeBy(vague, (v) => `${v.line}:${v.word}`);
  for (const v of vagueUniq.slice(0, 24)) add("warn", "vague", v.line, { word: v.word, excerpt: v.excerpt });

  // F. 길이·예산
  const tokens = doc.tokens;
  if (tokens > 6000) add("blocker", "size_too_long", 0, { tokens });
  else if (tokens > 3000) add("warn", "size_long", 0, { tokens });

  // G. 중복
  const seen = new Map();
  doc.lines.forEach((line, i) => {
    if (doc.fenceLines.has(i + 1)) return;
    const s = norm(line);
    if (s.length < 12 || s.startsWith("#") || s.startsWith("|")) return;
    if (seen.has(s)) add("info", "duplicate", i + 1, { first: seen.get(s), excerpt: excerpt(line) });
    else seen.set(s, i + 1);
  });

  // H. 검증 가능성 — 규칙에 경로·명령·숫자가 붙었는가
  const ruleLines = doc.lines.filter((l, i) => {
    if (doc.fenceLines.has(i + 1)) return false;
    const s = norm(l);
    return s.length > 8 && /^(\s*[-*+]|\s*\d+[.)])\s+/.test(l);
  });
  const anchored = ruleLines.filter((l) => pathsIn(l).length > 0 || /\d/.test(l) || /`[^`]+`/.test(l) || RE.runCmd.test(l));
  const anchorRatio = ruleLines.length ? anchored.length / ruleLines.length : 1;
  if (ruleLines.length >= 4 && anchorRatio < 0.6) add("warn", "anchor_weak", 0, { total: ruleLines.length, anchored: anchored.length });

  // I. 빠진 축
  for (const s of sections) if (!s.present) add("warn", `missing_${s.key}`, 0, { axis: s.key });

  // 점수
  const counts = countBy(findings, (f) => f.severity);
  const blockers = findings.filter((f) => f.severity === "blocker");
  const missing = sections.filter((s) => !s.present).length;
  let score = 100;
  score -= Math.min(48, blockers.filter((f) => f.code === "placeholder").length * 4);
  score -= Math.min(30, blockers.filter((f) => f.code === "secret").length * 15);
  score -= Math.min(24, blockers.filter((f) => f.code === "conflict").length * 8);
  score -= missing * 6;
  score -= Math.min(20, vagueUniq.length * 1.5);
  if (tokens > 6000) score -= 10;
  else if (tokens > 3000) score -= 4;
  score -= Math.min(6, counts.info ? counts.info * 1 : 0);
  if (ruleLines.length >= 4) score -= Math.round((1 - anchorRatio) * 8);
  score = Math.max(0, Math.min(100, Math.round(score * 10) / 10));

  const grade = score >= 95 ? "A+" : score >= 85 ? "A" : score >= 75 ? "B" : score >= 60 ? "C" : score >= 40 ? "D" : "F";
  const gate = {
    pass: blockers.length === 0,
    blockers: blockers.length,
    reasons: [...new Set(blockers.map((b) => b.code))],
  };

  const stats = {
    chars: doc.chars, korean: doc.korean, lines: doc.lines.length, words: doc.words, tokens,
    headings: doc.headings.length, fences: doc.fences.length, paths: pathTokens(doc).length,
    rules: ruleLines.length, anchored: anchored.length, anchorRatio,
    placeholders: uniqPlaceholders.length, secrets: secrets.length, conflicts: new Set(conflicts.map((c) => c.path)).size,
    vague: vagueUniq.length,
  };

  return {
    empty: false, doc, findings, sections, score, grade, gate, counts, stats,
    axes: sections.map((s) => ({ key: s.key, ko: s.ko, en: s.en, value: s.present ? 100 : 0 })),
    vagueWords: countBy(vagueUniq, (v) => v.word),
    skeleton: buildSkeleton(sections, opts.lang || "ko"),
  };
}

function dedupeBy(arr, key) {
  const seen = new Set(), out = [];
  for (const x of arr) {
    const k = key(x);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(x);
  }
  return out;
}

function countBy(arr, key) {
  const m = {};
  for (const x of arr) {
    const k = key(x);
    m[k] = (m[k] || 0) + 1;
  }
  return m;
}

/* ── 골격 ──────────────────────────────────────────────────────────────── */

const SKELETON_TEXT = {
  goal: {
    head: "## 이 프로젝트", headEn: "## What this is",
    ko: "무엇을 하는지 두세 문장으로. 누가 쓰는지, 어떤 입력이 들어와 어떤 결과가 나오는지.",
    en: "What this does, in two or three sentences: who uses it, what goes in, what comes out.",
  },
  map: {
    head: "## 어디에 무엇이", headEn: "## Where things live",
    ko: "디렉터리와 핵심 파일을 한 줄씩. 실제 경로만 적으세요(없는 경로는 에이전트를 헤매게 합니다).",
    en: "Directories and key files, one line each. Real paths only — invented paths make the agent wander.",
  },
  commands: {
    head: "## 명령어", headEn: "## Commands",
    ko: "설치·실행·검사 명령을 그대로 붙여넣을 수 있게 코드 블록으로.",
    en: "Install, run and lint commands in a code block that can be pasted as-is.",
  },
  verify: {
    head: "## 완료 기준", headEn: "## Done means",
    ko: "무엇이 통과인지. 테스트 명령과 눈으로 확인할 항목을 함께.",
    en: "What counts as done: the test command, plus what to check by eye.",
  },
  boundary: {
    head: "## 건드리면 안 되는 것", headEn: "## Boundaries",
    ko: "수정 금지 경로, 비밀값 취급, 배포 권한. 경로를 그대로 적으세요.",
    en: "Paths that must not change, how secrets are handled, deploy permissions. Name the paths.",
  },
  gotcha: {
    head: "## 매번 걸리는 함정", headEn: "## Gotchas that repeat",
    ko: "지난 세션에서 실제로 되풀이된 실수만. 추측은 적지 마세요.",
    en: "Only the traps that actually repeated in past sessions. No guesses.",
  },
};

export function buildSkeleton(sections, lang = "ko") {
  const missing = sections.filter((s) => !s.present);
  if (!missing.length) return "";
  const out = [];
  for (const s of missing) {
    const t = SKELETON_TEXT[s.key];
    out.push(lang === "en" ? t.headEn : t.head);
    out.push(`<!-- ${lang === "en" ? t.en : t.ko} -->`);
    if (s.key === "commands") out.push("```bash", "# " + (lang === "en" ? "install / run / test" : "설치 / 실행 / 테스트"), "```");
    out.push("");
  }
  return out.join("\n").trim();
}

/* ── 보고서 문장 재료 ──────────────────────────────────────────────────── */

export function findingsSummary(res) {
  if (res.empty) return [];
  const st = res.stats;
  const out = [
    { code: "extent", chars: st.chars, lines: st.lines, tokens: st.tokens },
    { code: "score", score: res.score, grade: res.grade },
    { code: "axes", present: res.sections.filter((s) => s.present).length, total: res.sections.length },
  ];
  if (res.gate.blockers) out.push({ code: "blocked", n: res.gate.blockers, codes: res.gate.reasons });
  else out.push({ code: "clear" });
  if (st.placeholders) out.push({ code: "placeholders", n: st.placeholders });
  if (st.secrets) out.push({ code: "secrets", n: st.secrets, kinds: [...new Set(res.findings.filter((f) => f.code === "secret").map((f) => f.kind))] });
  if (st.conflicts) out.push({ code: "conflicts", n: st.conflicts });
  const missing = res.sections.filter((s) => !s.present);
  if (missing.length) out.push({ code: "missing", keys: missing.map((s) => s.key) });
  if (st.vague) out.push({ code: "vague", n: st.vague, words: res.vagueWords });
  if (st.rules >= 4) out.push({ code: "anchor", total: st.rules, anchored: st.anchored, pct: Math.round(st.anchorRatio * 100) });
  if (res.counts.info) out.push({ code: "duplicate", n: res.counts.info });
  out.push({ code: "method" });
  return out;
}

/* ── 내보내기 ──────────────────────────────────────────────────────────── */

export function toMarkdown(res, sentences, labels = {}) {
  const head = `| ${labels.severity || "severity"} | ${labels.line || "line"} | ${labels.issue || "issue"} |`;
  const rows = res.findings
    .filter((f) => f.severity !== "info" || true)
    .slice(0, 80)
    .map((f) => `| ${f.severity} | ${f.line || "—"} | ${(f.excerpt || f.code).replace(/\|/g, "\\|")} |`);
  return [
    `# ${labels.title || "Briefcheck"}`,
    "",
    ...sentences.map((s, i) => `${i + 1}. ${s}`),
    "",
    head,
    "| --- | --- | --- |",
    ...rows,
    "",
  ].join("\n");
}
