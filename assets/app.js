/*!
 * app.js — Briefcheck 화면. 판정은 brief.js, 이 파일은 입력·그리기·내보내기만 한다.
 */
import { lintBrief, findingsSummary, buildSkeleton, estimateTokens, toMarkdown, AXES } from "./brief.js";

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const LANG = () => (document.documentElement.lang === "en" ? "en" : "ko");
const KO = LANG() === "ko";

const AXIS_LABEL = {
  ko: { goal: "목적", map: "구조", commands: "실행", verify: "검증", boundary: "경계", gotcha: "함정" },
  en: { goal: "Purpose", map: "Structure", commands: "Commands", verify: "Verification", boundary: "Boundaries", gotcha: "Gotchas" },
};

const SECRET_LABEL = {
  ko: { anthropic_key: "Anthropic 키", github_token: "GitHub 토큰", aws_key: "AWS 키", jwt: "JWT", private_key: "개인 키 블록", phone: "휴대전화번호", resident_id: "주민등록번호" },
  en: { anthropic_key: "Anthropic key", github_token: "GitHub token", aws_key: "AWS key", jwt: "JWT", private_key: "private-key block", phone: "phone number", resident_id: "resident ID" },
};

const TX = {
  ko: {
    placeholder: "지침 문서를 붙여넣으세요",
    status: (c, l, t) => `${c}자 · ${l}줄 · 추정 ${t}토큰`,
    statusEmpty: "문서를 기다리는 중입니다.",
    empty: "검사할 문서가 없습니다.",
    gatePass: "적용 가능 — 막는 항목이 없습니다",
    gateBlocked: (n) => `적용 전 수정 필요 — 차단 ${n}건`,
    gateNone: "—",
    scoreNote: (g) => `등급 ${g}`,
    axesNote: (p, n) => `${p} / ${n} 축`,
    sev: { blocker: "차단", warn: "주의", info: "정보" },
    codes: {
      placeholder: "미확정 표식",
      secret: "비밀값",
      conflict: "상충",
      vague: "모호한 표현",
      size_long: "길이",
      size_too_long: "길이",
      duplicate: "중복",
      anchor_weak: "검증 가능성",
      missing_goal: "빠진 축",
      missing_map: "빠진 축",
      missing_commands: "빠진 축",
      missing_verify: "빠진 축",
      missing_boundary: "빠진 축",
      missing_gotcha: "빠진 축",
    },
    text: {
      placeholder: (f) => `「${f.text}」 — 확정되지 않은 자리입니다.`,
      secret: (f) => `${SECRET_LABEL.ko[f.kind] || "비밀값"}처럼 보이는 문자열이 있습니다(값은 표시하지 않음).`,
      conflict: (f) => `「${f.path}」에 반대되는 두 지시가 있습니다 — ${f.a}행은 금지, ${f.b}행은 수정.`,
      vague: (f) => `「${f.word}」 — 무엇을 해야 하는지 문장만으로는 정해지지 않습니다.`,
      size_long: (f) => `추정 ${num(f.tokens)}토큰 — 루트 지침으로는 깁니다(권장 3,000 이하).`,
      size_too_long: (f) => `추정 ${num(f.tokens)}토큰 — 이 길이면 뒤쪽 규칙이 잘 지켜지지 않습니다(권장 3,000 이하).`,
      duplicate: (f) => `${f.first}행과 같은 문장이 반복됩니다.`,
      anchor_weak: (f) => `규칙 ${f.total}개 중 ${f.anchored}개만 경로·명령·숫자를 가집니다.`,
      missing: (key) => `축 「${AXIS_LABEL.ko[key]}」이 없습니다.`,
    },
    fix: {
      placeholder: "확정된 값으로 바꾸세요 — 이 자리는 에이전트가 추측하게 둡니다.",
      secret: "키는 문서가 아니라 비밀 관리자로 옮기고, 여기서는 이름만 부르세요.",
      conflict: "한쪽을 지우거나 범위를 나누세요(예: 「읽기 금지, 버그 보고만」).",
      vague: "숫자·경로·명령 중 하나를 붙여 판정 가능한 말로 바꾸세요.",
      size: "모듈별 CLAUDE.md로 나누고 루트는 짧게 유지하세요.",
      duplicate: "같은 문장은 하나만 남기세요.",
      anchor_weak: "각 규칙에 파일 경로나 검사 명령을 붙이세요.",
      missing: "골격을 붙이고 실제 값으로 채우세요.",
    },
    line: (n) => `${n}행`,
    findingEmpty: "차단도 주의도 없습니다.",
    axes: { on: "있음", off: "없음", todo: "골격을 붙이세요", see: "근거 보기" },
    axisHead: "축", stateHead: "상태", evHead: "근거", todoHead: "다음 할 일",
    skeletonNone: "빠진 섹션이 없습니다 — 모든 축이 있습니다.",
    skeletonNote: (n) => `${n}개 축의 골격`,
    copyOk: "복사했습니다.",
    copyFail: "복사하지 못했습니다 — 직접 선택해 주세요.",
    loadedFlawed: "표본을 열었습니다 — 고칠 것 투성이.",
    loadedGood: "표본을 열었습니다 — 통과하는 지침.",
    cleared: "문서를 비웠습니다.",
    parsed: "검사를 마쳤습니다.",
    fileFail: "파일을 읽지 못했습니다.",
    printed: "인쇄 창을 열었습니다.",
    sentences: {
      extent: (p) => `${num(p.chars)}자 · ${p.lines}줄 · 추정 ${num(p.tokens)}토큰입니다.`,
      score: (p) => `점수는 <b>${p.score}</b>/100, 등급 <b>${p.grade}</b>입니다.`,
      axes: (p) => `여섯 축 중 <b>${p.present}</b>축이 있습니다.`,
      blocked: (p) => `차단 <b>${p.n}</b>건(${p.codes.map((c) => TX.ko.codes[c] || c).join(" · ")})이 있어 이대로는 적용하지 않는 편이 좋습니다.`,
      clear: "차단 항목이 없습니다 — 실행을 막는 자리는 발견되지 않았습니다.",
      placeholders: (p) => `확정되지 않은 자리 <b>${p.n}</b>개 — 에이전트가 여기서 추측합니다.`,
      secrets: (p) => `비밀값처럼 보이는 문자열 <b>${p.n}</b>건(${p.kinds.map((k) => SECRET_LABEL.ko[k] || k).join(" · ")}) — 값은 표시하지 않았습니다.`,
      conflicts: (p) => `같은 경로에 반대되는 지시 <b>${p.n}</b>쌍이 있습니다.`,
      missing: (p) => `빠진 축: <b>${p.keys.map((k) => AXIS_LABEL.ko[k]).join(" · ")}</b>.`,
      vague: (p) => `모호한 표현 <b>${p.n}</b>건 — ${Object.entries(p.words).map(([w, n]) => `「${w}」 ${n}`).join(", ")}.`,
      anchor: (p) => `규칙 ${p.total}개 중 <b>${p.anchored}</b>개(${p.pct}%)에 경로·명령·숫자가 붙어 있습니다.`,
      duplicate: (p) => `같은 문장이 <b>${p.n}</b>번 반복됩니다.`,
      method: "판정은 문장의 품질이 아니라 실행 가능성만 봤고, 문서는 고쳐 쓰지 않았습니다. 추정 토큰은 한글 1자≈1, 그 밖 4자≈1로 센 값입니다.",
    },
    classOf: (c) => TX.ko.codes[c] || c,
    title: "Briefcheck — 지침 진단",
    severity: "심각도", lineHead: "행", issueHead: "내용",
  },
  en: {
    placeholder: "Paste an instruction file",
    status: (c, l, t) => `${num(c)} chars · ${l} lines · ~${num(t)} tokens`,
    statusEmpty: "Waiting for a document.",
    empty: "Nothing to check.",
    gatePass: "Ready to use — nothing blocks it",
    gateBlocked: (n) => `Fix before use — ${n} blocker(s)`,
    gateNone: "—",
    scoreNote: (g) => `grade ${g}`,
    axesNote: (p, n) => `${p} / ${n} axes`,
    sev: { blocker: "blocker", warn: "warning", info: "info" },
    codes: {
      placeholder: "Unsettled marker",
      secret: "Secret",
      conflict: "Conflict",
      vague: "Vague wording",
      size_long: "Length",
      size_too_long: "Length",
      duplicate: "Duplicate",
      anchor_weak: "Checkability",
      missing_goal: "Missing axis",
      missing_map: "Missing axis",
      missing_commands: "Missing axis",
      missing_verify: "Missing axis",
      missing_boundary: "Missing axis",
      missing_gotcha: "Missing axis",
    },
    text: {
      placeholder: (f) => `“${f.text}” — a spot that is not settled.`,
      secret: (f) => `Something that looks like a ${SECRET_LABEL.en[f.kind] || "secret"} (the value is not shown).`,
      conflict: (f) => `“${f.path}” gets two opposite instructions — line ${f.a} forbids, line ${f.b} edits.`,
      vague: (f) => `“${f.word}” — the sentence alone does not decide what to do.`,
      size_long: (f) => `About ${num(f.tokens)} tokens — long for a root brief (3,000 is the comfort line).`,
      size_too_long: (f) => `About ${num(f.tokens)} tokens — at this length the later rules stop being followed (3,000 is the comfort line).`,
      duplicate: (f) => `Same sentence as line ${f.first}.`,
      anchor_weak: (f) => `Only ${f.anchored} of ${f.total} rules carry a path, command or number.`,
      missing: (key) => `The “${AXIS_LABEL.en[key]}” axis is missing.`,
    },
    fix: {
      placeholder: "Fill in the real value — otherwise the agent guesses here.",
      secret: "Move the key to a secret manager and name it here instead.",
      conflict: "Delete one side or split the scope (e.g. “read-only; report bugs only”).",
      vague: "Add a number, path or command so the sentence can be checked.",
      size: "Split into per-module CLAUDE.md files and keep the root short.",
      duplicate: "Keep one copy.",
      anchor_weak: "Attach a file path or a check command to each rule.",
      missing: "Paste the skeleton and fill it with real values.",
    },
    line: (n) => `line ${n}`,
    findingEmpty: "No blockers and no warnings.",
    axes: { on: "present", off: "missing", todo: "Paste the skeleton", see: "see evidence" },
    axisHead: "Axis", stateHead: "State", evHead: "Evidence", todoHead: "Next",
    skeletonNone: "Nothing missing — all six axes are present.",
    skeletonNote: (n) => `Skeleton for ${n} axes`,
    copyOk: "Copied.",
    copyFail: "Copy failed — please select it yourself.",
    loadedFlawed: "Sample loaded — the one with problems.",
    loadedGood: "Sample loaded — one that passes.",
    cleared: "Document cleared.",
    parsed: "Check finished.",
    fileFail: "Could not read that file.",
    printed: "Print dialog opened.",
    sentences: {
      extent: (p) => `${num(p.chars)} characters, ${p.lines} lines, about ${num(p.tokens)} tokens.`,
      score: (p) => `Score <b>${p.score}</b>/100, grade <b>${p.grade}</b>.`,
      axes: (p) => `<b>${p.present}</b> of the six axes are present.`,
      blocked: (p) => `${p.n} blocker(s) — ${p.codes.map((c) => TX.en.codes[c] || c).join(" · ")} — should be fixed before use.`,
      clear: "No blockers: nothing that stops execution was found.",
      placeholders: (p) => `${p.n} unsettled marker(s) — the agent will guess here.`,
      secrets: (p) => `${p.n} secret-like string(s) (${p.kinds.map((k) => SECRET_LABEL.en[k] || k).join(" · ")}); values were not displayed.`,
      conflicts: (p) => `${p.n} path(s) receive opposite instructions.`,
      missing: (p) => `Missing axes: <b>${p.keys.map((k) => AXIS_LABEL.en[k]).join(" · ")}</b>.`,
      vague: (p) => `${p.n} vague phrase(s) — ${Object.entries(p.words).map(([w, n]) => `“${w}” ${n}`).join(", ")}.`,
      anchor: (p) => `${p.anchored} of ${p.total} rules (${p.pct}%) carry a path, command or number.`,
      duplicate: (p) => `${p.n} sentence(s) repeat.`,
      method: "The check looked only at whether the text can be executed, not at how well it is written, and it did not rewrite anything. Tokens are estimated at 1 per Korean character and 1 per 4 other characters.",
    },
    classOf: (c) => TX.en.codes[c] || c,
    title: "Briefcheck — brief diagnosis",
    severity: "severity", lineHead: "line", issueHead: "issue",
  },
};
const t = TX[KO ? "ko" : "en"];

let state = { text: "", res: null, filter: "all" };

const num = (v) => (v == null || Number.isNaN(Number(v)) ? "—" : Number(v).toLocaleString("en-US"));
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/* ── 실행 ──────────────────────────────────────────────────────────── */

async function loadSample(which, announce = true) {
  const file = which === "good"
    ? (KO ? "data/sample-good-ko.md" : "data/sample-good-en.md")
    : (KO ? "data/sample-brief-ko.md" : "data/sample-brief-en.md");
  try {
    const res = await fetch(file, { cache: "no-cache" });
    const text = await res.text();
    $("#brief-text").value = text.trim();
    run(false);
    if (announce) setStatus(which === "good" ? t.loadedGood : t.loadedFlawed, "ok");
  } catch (e) {
    setStatus(t.fileFail, "warn");
  }
}

function run(announce = true) {
  const text = $("#brief-text").value;
  state.text = text;
  if (!text.trim()) {
    state.res = null;
    renderEmpty();
    setStatus(t.statusEmpty, "warn");
    return;
  }
  state.res = lintBrief(text, { lang: KO ? "ko" : "en" });
  renderAll();
  const st = state.res.stats;
  setStatus(t.status(st.chars, st.lines, st.tokens), "ok");
  if (announce) setStatus(t.parsed, "ok");
}

function setStatus(msg, kind) {
  const el = $("#input-status");
  el.textContent = msg;
  el.dataset.kind = kind || "";
}

/* ── 그리기 ────────────────────────────────────────────────────────── */

function renderScore(res) {
  $("#score").textContent = res.score.toFixed(1).replace(/\.0$/, "");
  const g = $("#grade");
  g.textContent = res.grade;
  g.dataset.grade = res.grade;
  $("#score-note").textContent = t.scoreNote(res.grade);
  const gate = $("#gate");
  gate.dataset.pass = res.gate.pass ? "1" : "0";
  gate.textContent = res.gate.pass ? t.gatePass : t.gateBlocked(res.gate.blockers);
  $("#c-block").textContent = res.counts.blocker || 0;
  $("#c-warn").textContent = res.counts.warn || 0;
  $("#c-info").textContent = res.counts.info || 0;
  const present = res.sections.filter((s) => s.present).length;
  $("#axes-note").textContent = t.axesNote(present, res.sections.length);
}

function renderAxes(res) {
  $("#axis-bars").innerHTML = res.sections.map((s) => `
    <div class="axis" data-on="${s.present ? 1 : 0}">
      <span class="axis__name">${esc(KO ? s.ko : s.en)}</span>
      <span class="axis__track"><i style="width:${s.present ? 100 : 6}%"></i></span>
      <span class="axis__val">${s.present ? t.axes.on : t.axes.off}</span>
    </div>`).join("");
}

function findingText(f) {
  if (f.code.startsWith("missing_")) return t.text.missing(f.axis);
  const fn = t.text[f.code];
  return fn ? fn(f) : f.code;
}

function findingFix(f) {
  if (f.code.startsWith("missing_")) return t.fix.missing;
  const key = f.code.startsWith("size") ? "size" : f.code;
  return t.fix[key] || "";
}

function renderFindings(res) {
  const list = res.findings.filter((f) => state.filter === "all" || f.severity === state.filter);
  const order = { blocker: 0, warn: 1, info: 2 };
  list.sort((a, b) => (order[a.severity] - order[b.severity]) || (a.line - b.line));
  const el = $("#findings");
  if (!list.length) {
    el.innerHTML = `<li class="empty" data-sev="info">${esc(state.filter === "all" ? t.findingEmpty : (KO ? "이 심각도에 해당하는 항목이 없습니다." : "Nothing at this severity."))}</li>`;
    return;
  }
  el.innerHTML = list.slice(0, 60).map((f) => `
    <li data-sev="${f.severity}">
      <span class="sev" data-sev="${f.severity}">${esc(t.sev[f.severity])}</span>
      <div class="finding__body">
        <div class="finding__head">
          <span class="finding__code">${esc(t.classOf(f.code))}</span>
          ${f.line ? `<span class="finding__line">${esc(t.line(f.line))}</span>` : ""}
        </div>
        <p class="finding__text">${esc(findingText(f))}</p>
        ${f.excerpt ? `<p class="finding__text"><code>${esc(f.excerpt)}</code></p>` : ""}
        <p class="finding__fix">→ ${esc(findingFix(f))}</p>
      </div>
    </li>`).join("");
}

function renderAxisTable(res) {
  $("#axis-table tbody").innerHTML = res.sections.map((s) => {
    const ev = s.evidence
      ? `<b>${esc(t.line(s.evidence.line))}</b> · ${esc((s.evidence.text || "").trim().slice(0, 70))}`
      : "—";
    return `<tr>
      <td class="name">${esc(KO ? s.ko : s.en)}</td>
      <td><span class="state" data-on="${s.present ? 1 : 0}"><i></i>${s.present ? t.axes.on : t.axes.off}</span></td>
      <td class="ev">${ev}</td>
      <td class="todo">${s.present ? "—" : esc(KO ? s.hint.ko : s.hint.en)}</td>
    </tr>`;
  }).join("");
}

function renderSkeleton(res) {
  const sk = res.skeleton || "";
  const code = $("#skeleton code");
  code.textContent = sk || t.skeletonNone;
  $("#draft-note").textContent = sk ? t.skeletonNote(res.sections.filter((s) => !s.present).length) : "—";
}

function renderReport(res) {
  const raw = findingsSummary(res);
  const list = raw.map((f) => {
    const fn = t.sentences[f.code];
    if (!fn && f.code !== "method") return "";
    const text = typeof fn === "function" ? fn(f) : t.sentences[f.code];
    return `<li>${text}</li>`;
  }).filter(Boolean);
  $("#report-body").innerHTML = list.join("");
  return list;
}

function renderAll() {
  if (!state.res) return;
  renderScore(state.res);
  renderAxes(state.res);
  renderFindings(state.res);
  renderAxisTable(state.res);
  renderSkeleton(state.res);
  renderReport(state.res);
}

function renderEmpty() {
  ["#score", "#grade"].forEach((s) => { $(s).textContent = "—"; });
  $("#gate").dataset.pass = "";
  $("#gate").textContent = t.gateNone;
  ["#c-block", "#c-warn", "#c-info"].forEach((s) => { $(s).textContent = "0"; });
  $("#axis-bars").innerHTML = "";
  $("#findings").innerHTML = "";
  $("#axis-table tbody").innerHTML = "";
  $("#skeleton code").textContent = "—";
  $("#report-body").innerHTML = "";
}

/* ── 내보내기 ──────────────────────────────────────────────────────── */

function download(name, text, mime) {
  const blob = new Blob([text], { type: mime || "text/plain;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800);
}

function reportSentences() {
  return [...$("#report-body").querySelectorAll("li")].map((li) => li.textContent.trim());
}

/* ── 연결 ──────────────────────────────────────────────────────────── */

$("#run-btn").addEventListener("click", () => run(true));
$("#load-sample").addEventListener("click", () => loadSample("flawed", true));
$("#sample-flawed").addEventListener("click", () => loadSample("flawed", true));
$("#sample-good").addEventListener("click", () => loadSample("good", true));
$("#clear-btn").addEventListener("click", () => {
  $("#brief-text").value = "";
  state.res = null;
  renderEmpty();
  setStatus(t.cleared, "warn");
});
$("#file-input").addEventListener("change", async (ev) => {
  const f = ev.target.files && ev.target.files[0];
  if (!f) return;
  try {
    $("#brief-text").value = (await f.text()).trim();
    run(true);
  } catch (e) {
    setStatus(t.fileFail, "warn");
  }
});
$$(".seg[data-sev]").forEach((btn) => {
  btn.addEventListener("click", () => {
    state.filter = btn.dataset.sev;
    $$(".seg[data-sev]").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
    if (state.res) renderFindings(state.res);
  });
});
$("#copy-skeleton").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(state.res && state.res.skeleton ? state.res.skeleton : "");
    $("#copy-status").textContent = t.copyOk;
  } catch (e) {
    $("#copy-status").textContent = t.copyFail;
  }
});
$("#export-skeleton").addEventListener("click", () => {
  if (!state.res || !state.res.skeleton) return;
  download("brief-skeleton.md", state.res.skeleton + "\n", "text/markdown;charset=utf-8");
});
$("#export-merged").addEventListener("click", () => {
  if (!state.res) return;
  const merged = state.text.replace(/\s*$/, "\n") + "\n\n---\n\n" + (state.res.skeleton || "");
  download("brief-with-skeleton.md", merged, "text/markdown;charset=utf-8");
});
$("#export-report").addEventListener("click", () => {
  if (!state.res) return;
  const md = toMarkdown(state.res, reportSentences(), {
    title: t.title, severity: t.severity, line: t.lineHead, issue: t.issueHead, code: t.classOf,
  });
  download("brief-diagnosis.md", md, "text/markdown;charset=utf-8");
});
$("#copy-report").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(reportSentences().map((s, i) => `${i + 1}. ${s}`).join("\n"));
    $("#report-status").textContent = t.copyOk;
  } catch (e) {
    $("#report-status").textContent = t.copyFail;
  }
});
$("#print-report").addEventListener("click", () => {
  window.print();
  $("#report-status").textContent = t.printed;
});

$("#brief-text").placeholder = t.placeholder;
loadSample("flawed", false);
