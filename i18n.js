/*!
 * i18n.template.js v2.1 — KO/EN bilingual overlay, zero network requests.
 *
 *   <script src="./i18n.js" data-base="ko" data-slot=".topbar__inner" data-theme="light" defer></script>
 *
 * Language resolution, highest priority first:
 *   1. URL            ?lang=ko | ?lang=en      (explicit; remembered for this browser)
 *   2. localStorage   i18n-lang                (the visitor pressed KO | EN)
 *   3. automatic      timezone Asia/Seoul or navigator.language "ko*" → ko, else en
 * Search/preview bots are left on the base language so the Korean original stays indexed.
 *
 * The KO/EN control sits in the header (data-slot); on ≤640px, or inside a header that
 * has backdrop-filter/transform, it moves to <body> as a fixed 44×44 pill (a fixed child
 * of a filtered element would be positioned by that element, not the viewport).
 * <html lang> and data-lang are set synchronously so hub-nav.js (which watches them)
 * follows without extra wiring.
 *
 * Dictionary keys are Korean strings exactly as rendered; values are the English edition.
 * Inline markup (<em>, <b>, <a>) is allowed in values.
 */
(function () {
  'use strict';

  var DICT = {
"01 — 입력": "01 — input",
"02 — 진단": "02 — diagnosis",
"03 — 축": "03 — axes",
"04 — 골격": "04 — skeleton",
"05 — 보고서": "05 — report",
"06 — 규칙": "06 — rules",
"36줄 · 440토큰": "36 lines · 440 tokens",
"Briefcheck 홈": "Briefcheck home",
"CLAUDE.md · 표본": "CLAUDE.md · sample",
"CLAUDE.md·AGENTS.md를 붙여넣으면 여섯 축(목적·구조·실행·검증·경계·함정)과 실행을 막는 자리(미확정 표식·비밀값·상충)를 검사하고, 빠진 섹션의 골격을 돌려줍니다. 문서를 고쳐 쓰지는 않습니다.": "Paste a CLAUDE.md or AGENTS.md and it checks six axes (purpose, structure, commands, verification, boundaries, gotchas) and the spots that stop execution (unsettled markers, secrets, conflicts), then returns a skeleton for what is missing. It does not rewrite your document.",
"GitHub 저장소": "GitHub repository",
"MIT 라이선스": "MIT licence",
"© 2026 송창기 · MIT License · 개인정보 처리 없음(no server)": "© 2026 Song Chang-gi · MIT License · no personal data processed (no server)",
"· 외부 CDN 0 · 정적 페이지": "· zero external CDN · static page",
"값": "Value",
"검사하기": "Check",
"검증": "Verification",
"경계": "Boundaries",
"고쳐 쓰지 않음": "No rewriting",
"골격": "Skeleton",
"골격 .md 저장": "Save skeleton .md",
"골격 복사": "Copy skeleton",
"구조": "Structure",
"규칙": "Rules",
"근거": "Evidence",
"내 지침 넣기": "Use my own brief",
"다음 할 일": "Next",
"마크다운이면 됩니다. 머리글(#)로 섹션을 찾고, 코드 블록의 명령과 경로를 읽습니다. 검사는 브라우저 안에서만 돌고, 문서는 저장되지 않습니다.": "Markdown is enough. Sections are found by their headings (#); commands and paths are read from code blocks. The check runs inside the browser and nothing is stored.",
"막는 것": "What blocks it",
"만든 사람": "Made by",
"모호한 표현": "Vague wording",
"목적": "Purpose",
"무엇을 판정하고, 무엇은 하지 않는가": "What it judges, and what it will not do",
"무엇이 실행을 막는가": "What stops execution",
"문장 복사": "Copy sentences",
"문장마다 그 숫자가 나온 조건(문자 수·줄 수·추정 토큰·판정 규칙)을 함께 적습니다. 추정 토큰은 정확한 토크나이저가 아니라 예산 감각용입니다.": "Every sentence carries the conditions that produced it (characters, lines, estimated tokens, the rule used). The token figure is an estimate for budgeting, not a real tokenizer.",
"문장이 좋은지는 보지 않습니다. 에이전트가 그 문장으로 실행할 수 있는지만 봅니다 — 경로가 있는지, 명령이 붙어 있는지, 확정됐는지.": "It does not judge whether the writing is good. It asks whether an agent could act on it — is there a path, a command, a settled value.",
"미확정 표식": "Unsettled marker",
"바닥글 링크": "Footer links",
"발견한 것": "What it found",
"버전": "Version",
"보고서": "Report",
"붙여 넣을 골격": "Skeleton to paste",
"붙여넣은 문서는 어디로도 전송되지 않고 저장되지도 않습니다. 이 페이지는 서버 없이 브라우저에서만 계산합니다.": "The pasted document is never sent anywhere and never stored. This page computes inside your browser with no server.",
"비밀값은 세기만": "Secrets are counted, not shown",
"비밀값처럼 보이는 문자열은 값을 화면에 다시 쓰지 않고 위치와 종류만 셉니다. 검사기는 문서를 네트워크로 보내지 않습니다.": "Strings that look like secrets are counted by position and kind; their values are not written back to the screen. The checker sends nothing over the network.",
"비우기": "Clear",
"빠진 섹션의 골격": "Skeleton for what is missing",
"빠진 축의 제목과 한 줄 안내만 붙입니다. 프로젝트 사실은 지어내지 않으므로, 안내를 실제 내용으로 바꾸는 일은 사람이 합니다.": "It adds only the headings and a one-line note for each missing axis. It does not invent project facts, so turning the notes into real content stays with a person.",
"사용 안내": "How to use",
"상충하는 지시": "Conflicting instructions",
"상태": "State",
"소스": "Source",
"숫자에 조건을 붙여": "Numbers, with their conditions",
"실행": "Commands",
"실행 가능성만 봄": "Only executability",
"실행되는지": "can it be executed?",
"심각도 필터": "Severity filter",
"에이전트에 주는 지침이 실행 가능한지 검사하는 정적 페이지입니다. 여섯 축과 실행을 막는 자리만 보고, 문서를 고쳐 쓰거나 어디로 보내지 않습니다.": "A static page that checks whether the instructions you hand an agent can be executed. It looks only at the six axes and the spots that stop execution, and it neither rewrites nor sends your document.",
"여섯 축": "Six axes",
"여섯 축과 그 근거": "The six axes, and their evidence",
"원문 + 골격 저장": "Save original + skeleton",
"이 도구는 브라우저에서 문서를 검사합니다. JavaScript를 켜 주세요.": "This tool checks documents in your browser. Please enable JavaScript.",
"인쇄 · PDF": "Print · PDF",
"자동 수정": "Auto-fix",
"자동 수정은 하지 않습니다. 빠진 섹션의 제목과 안내만 붙입니다. 프로젝트 사실을 지어내면 지침이 아니라 거짓말이 됩니다.": "It never auto-fixes. It only adds headings and notes for missing sections; inventing project facts would make the brief a lie.",
"적용 전 수정 필요": "Fix before use",
"전송": "Sent",
"전체": "All",
"정보": "Info",
"주요 섹션": "Main sections",
"주의": "Warnings",
"지시문 검사": "Brief check",
"지시문이": "Your brief —",
"지침": "Brief",
"지침 넣기로 바로 가기": "Skip to the brief",
"지침 문서": "Brief document",
"지침을 그대로 붙여넣으세요": "Paste the brief as it is",
"진단": "Diagnosis",
"진단 .md 저장": "Save diagnosis .md",
"차단": "Blockers",
"차단은 그대로 두면 에이전트가 멈추거나 잘못 실행하는 자리입니다 — 미확정 표식, 비밀값, 상충하는 지시, 6,000토큰 초과. 주의는 실행은 되지만 결과가 흔들리는 자리입니다.": "A blocker is a spot where an agent stops or runs the wrong thing — an unsettled marker, a secret, a conflicting instruction, more than 6,000 tokens. A warning still runs but makes the result wobble.",
"채점": "Score",
"축": "Axes",
"축은 「있음/없음」만 봅니다. 있으면 근거가 된 줄을, 없으면 붙일 골격을 보여 줍니다. 판정 기준은 아래 규칙 절에 적어 두었습니다.": "An axis is only present or missing. When present, the line that proved it is shown; when missing, the skeleton to paste. The criteria are listed under Rules below.",
"키처럼 보이는 문자열은 위치와 종류만 세고 값은 다시 쓰지 않습니다. 진단 파일에도 마스킹해서 남깁니다.": "Key-like strings are counted by position and kind, and values are never written back — the diagnosis file keeps them masked too.",
"파일 선택": "Choose a file",
"판정 규칙": "Judging rules",
"표본 — 고칠 것 투성이": "Sample — full of problems",
"표본 — 통과하는 지침": "Sample — one that passes",
"표본 검사하기": "Check the sample",
"표본 지침 채점 요약": "Sample brief score summary",
"함정": "Gotchas"
};
  var RULES = [];
  var TITLE_EN = "Briefcheck — can your instructions be executed?";
  var META_EN = {"description": "Paste a CLAUDE.md or AGENTS.md: Briefcheck checks six axes (purpose, structure, commands, verification, boundaries, gotchas) and the spots that stop execution (unsettled markers, secrets, conflicts), then returns a skeleton for what is missing. The document never leaves your browser.", "og:locale": "en_US", "og:title": "Can your instructions be executed?", "og:description": "Six axes and the spots that stop execution, checked inside your browser. Pasted documents are never sent.", "og:image:alt": "Briefcheck screen — a score card and the six axes", "twitter:title": "Briefcheck — can your instructions be executed?", "twitter:description": "Six axes and the spots that stop execution, checked on your own document, in the browser."};
  var SITE_CSS = "";

  var KO = /[\uac00-\ud7af]/;
  var KO_G = /[\uac00-\ud7af]/g;
  var LS_KEY = 'i18n-lang';
  var BOT = /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|embedly|pinterest|kakaotalk|telegrambot|whatsapp|discordbot/i;

  var script = document.currentScript || document.querySelector('script[src*="i18n.js"]');
  var ds = (script && script.dataset) || {};
  var slotSel = ds.slot || '';
  var baseLang = (ds.base || 'ko').toLowerCase().slice(0, 2) === 'en' ? 'en' : 'ko';
  if (ds.key) LS_KEY = ds.key;

  var params = null;
  try { params = new URLSearchParams(location.search); } catch (e) { params = null; }

  function paramLang() {
    try {
      var v = String((params && params.get('lang')) || '').toLowerCase();
      return v === 'en' || v === 'ko' ? v : '';
    } catch (e) { return ''; }
  }

  function storedLang() {
    try {
      var v = String(localStorage.getItem(LS_KEY) || '').toLowerCase();
      return v === 'en' || v === 'ko' ? v : '';
    } catch (e) { return ''; }
  }

  function remember(lang) {
    try { localStorage.setItem(LS_KEY, lang); } catch (e) { /* private mode */ }
  }

  function autoLang() {
    try {
      if (BOT.test(navigator.userAgent || '')) return baseLang;
      var tz = '';
      try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { tz = ''; }
      var nav = String(navigator.language || navigator.userLanguage || '').toLowerCase();
      if (tz === 'Asia/Seoul' || nav.indexOf('ko') === 0) return 'ko';
      return 'en';
    } catch (e) { return baseLang; }
  }

  var qLang = paramLang();
  var lang, source;
  if (qLang) {
    lang = qLang;
    source = 'url';
    remember(lang);          // a shared ?lang=en link keeps its language on later pages
  } else {
    var s = storedLang();
    if (s) { lang = s; source = 'stored'; }
    else { lang = autoLang(); source = 'auto'; }
  }
  var isEN = lang === 'en';

  /* 계열 내비(hub-nav.js)가 실행 순서와 무관하게 같은 언어를 보도록 즉시 동기화한다. */
  try {
    document.documentElement.lang = lang;
    document.documentElement.setAttribute('data-lang', lang);
    document.documentElement.setAttribute('data-i18n-source', source);
  } catch (e) { /* noop */ }

  function norm(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }

  function lookup(s) {
    var k = norm(s);
    if (!k || !KO.test(k)) return null;
    return Object.prototype.hasOwnProperty.call(DICT, k) ? DICT[k] : null;
  }

  /* Dynamic strings (counts, dates, numbers) — an ordered rule list per site. */
  /* 억원 → KRW with a readable magnitude (437억원 → KRW 43.7bn, 74,000억원 → KRW 7.4tn). */
  function eok(n) {
    if (!isFinite(n)) return null;
    var v, u;
    if (n >= 10000) { v = n / 10000; u = 'tn'; }
    else if (n >= 10) { v = n / 10; u = 'bn'; }
    else { v = n * 100; u = 'm'; }
    var d = v >= 100 ? 0 : 1;
    return 'KRW ' + v.toFixed(d).replace(/\.0$/, '') + u;
  }

  function ruleify(s) {
    if (!KO.test(s)) return null;
    var out = s;
    for (var i = 0; i < RULES.length; i++) {
      var r = RULES[i], fmt = r[3] || '';
      try {
        if (fmt === 'eok') {
          out = out.replace(new RegExp(r[0], r[1] || 'g'), function (m, g1) {
            var t = eok(parseFloat(String(g1).replace(/,/g, '')));
            return t == null ? m : t;
          });
        } else {
          out = out.replace(new RegExp(r[0], r[1] || 'g'), r[2]);
        }
      } catch (e) { /* noop */ }
    }
    /* Accept a partial rule pass when most of the Korean is gone — the echo of a
       user's own query (?q=진료기록부) legitimately stays in Korean. */
    if (out === s) return null;
    var before = (s.match(KO_G) || []).length, after = (out.match(KO_G) || []).length;
    return !after || after <= before * 0.4 ? out : null;
  }

  var ATTRS = ['placeholder', 'aria-label', 'title', 'alt', 'aria-description'];

  function applyAttrs(root) {
    var els = root.querySelectorAll('[placeholder],[aria-label],[title],[alt],[aria-description]');
    for (var i = 0; i < els.length; i++) {
      var el = els[i], tag = (el.tagName || '').toLowerCase();
      if (tag === 'script' || tag === 'style') continue;
      for (var j = 0; j < ATTRS.length; j++) {
        var a = ATTRS[j], v = el.getAttribute(a);
        if (!v || !KO.test(v)) continue;
        var t = lookup(v) || ruleify(v);
        if (t != null) el.setAttribute(a, t);
      }
    }
  }

  /* A text node inside <pre>/<code> can hold several lines; translate line by line so the
     terminal layout and its indentation survive. */
  function applyLines(n) {
    var raw = n.nodeValue;
    if (raw.indexOf('\n') < 0) return null;
    var lines = raw.split('\n'), hit = false;
    for (var i = 0; i < lines.length; i++) {
      var m = lines[i].match(/^(\s*)([\s\S]*?)(\s*)$/);
      if (!m || !KO.test(m[2])) continue;
      var t = lookup(m[2]) || ruleify(m[2]);
      if (t != null) { lines[i] = m[1] + t + m[3]; hit = true; }
    }
    return hit ? lines.join('\n') : null;
  }

  function applyTextNodes(root) {
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var jobs = [], n, t, r;
    while ((n = walker.nextNode())) {
      if (!n.nodeValue || !KO.test(n.nodeValue)) continue;
      var parent = (n.parentNode && n.parentNode.nodeName || '').toLowerCase();
      if (parent === 'script' || parent === 'style') continue;   /* JS/CSS 문자열은 건드리지 않는다 */
      t = lookup(n.nodeValue);
      if (t != null) { jobs.push([n, t, 1]); continue; }
      var pl = applyLines(n);
      if (pl != null) { jobs.push([n, pl, 0]); continue; }
      r = ruleify(n.nodeValue);
      if (r != null) jobs.push([n, r, 0]);
    }
    for (var i = 0; i < jobs.length; i++) {
      if (!jobs[i][2]) { jobs[i][0].nodeValue = jobs[i][1]; continue; }
      var raw = jobs[i][0].nodeValue;
      var lead = (raw.match(/^\s*/) || [''])[0];
      var trail = (raw.match(/\s*$/) || [''])[0];
      jobs[i][0].nodeValue = lead + jobs[i][1] + trail;
    }
  }

  /* Block pass: a sentence split by inline markup (<b>, <br>, <em>) is matched whole.
     Only an element that holds Korean in its *own* text nodes qualifies — a decorative
     container (<div class="ph"><span class="dots">…</span><b>실측 규모</b></div>) whose
     Korean sits inside styled children keeps its structure; the child is translated by
     the text-node pass instead. Interactive or media descendants are never replaced
     unless the EN edition carries its own <a>/<button> markup. */
  var BLOCK_SEL = 'h1,h2,h3,h4,h5,h6,p,li,td,th,summary,figcaption,dt,dd,blockquote,caption,label,div,strong,em,b,small';
  var GUARD = 'a,button,input,select,textarea,img,svg,video,iframe,audio,[role="button"],[onclick]';

  function ownText(el) {
    var s = '';
    for (var n = el.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 3) s += n.nodeValue;
    }
    return s;
  }

  function applyBlocks(root) {
    var els = root.querySelectorAll(BLOCK_SEL);
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (!el.children.length) continue;
      if (!KO.test(ownText(el))) continue;
      if (!KO.test(el.textContent)) continue;
      var t = lookup(el.innerText) || lookup(el.textContent);
      if (t == null) continue;
      if (el.querySelector(GUARD) && t.indexOf('<a ') === -1 && t.indexOf('<button') === -1) continue;
      el.innerHTML = t;
    }
  }

  function setMeta() {
    if (!isEN) return;
    if (TITLE_EN && document.title !== TITLE_EN) document.title = TITLE_EN;
    for (var k in META_EN) {
      if (!Object.prototype.hasOwnProperty.call(META_EN, k)) continue;
      var el = document.querySelector('meta[name="' + k + '"],meta[property="' + k + '"]');
      if (el) el.setAttribute('content', META_EN[k]);
    }
  }

  var applying = false;
  function applyAll() {
    if (applying) return;
    applying = true;
    try {
      if (document.body) {
        applyBlocks(document.body);
        applyTextNodes(document.body);
        applyAttrs(document.body);
      }
      setMeta();
    } finally { applying = false; }
  }

  /* ── KO/EN control — header slot, fixed pill as fallback ─────────────────── */
  var CSS = '' +
    '.ls{--ls-line:rgba(127,127,127,.42);--ls-hover:rgba(127,127,127,.14);--ls-on:rgba(127,127,127,.20);' +
    '--ls-ink:#0f172a;color:var(--ls-ink);' +
    'display:inline-flex;align-items:center;gap:0;flex:0 0 auto;padding:2px;border:1px solid var(--ls-line);' +
    'border-radius:999px;font:800 12px/1 ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;' +
    'letter-spacing:.04em;vertical-align:middle}' +
    '.ls[data-ink="light"]{--ls-ink:#f5f7fa;--ls-line:rgba(255,255,255,.46);--ls-hover:rgba(255,255,255,.16);--ls-on:rgba(255,255,255,.24)}' +
    '.ls a{display:inline-flex;align-items:center;justify-content:center;min-width:44px;min-height:44px;padding:0 10px;' +
    'border-radius:999px;color:var(--ls-ink);text-decoration:none;transition:background-color .18s,color .18s}' +
    '.ls a:hover{background:var(--ls-hover)}' +
    '.ls a:focus-visible{outline:2px solid currentColor;outline-offset:2px}' +
    '.ls a[aria-current="true"]{background:var(--ls-on);text-decoration:underline;text-underline-offset:3px;text-decoration-thickness:2px}' +
    '.ls-sep{width:1px;height:14px;background:var(--ls-line)}' +
    '.ls .ls-d{display:contents}' +
    '.ls .ls-m{display:none}' +
    '@media (max-width:640px){.ls .ls-d{display:none}.ls .ls-m{display:inline-flex}}' +
    /* 떠 있는 필: backdrop-filter/transform 이 걸린 헤더 안에서는 position:fixed 의 기준이
       그 헤더가 되므로 body 로 옮겨 단다. 어두운 판 위에서도 4.5:1 이 넘는 밝은 잉크. */
    '.ls[data-placed="float"]{position:fixed;left:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:2147483000;' +
    '--ls-ink:#f8fafc;--ls-line:rgba(255,255,255,.46);--ls-hover:rgba(255,255,255,.16);--ls-on:rgba(255,255,255,.24);' +
    'background:rgba(18,22,30,.92);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);' +
    'box-shadow:0 6px 22px rgba(0,0,0,.28)}' +
    '.ls[data-placed="float"] a{min-width:44px;min-height:44px}' +
    '#ls-fixed{position:fixed;left:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:2147483000;' +
    'background:rgba(18,22,30,.92);color:#f8fafc;--ls-ink:#f8fafc;--ls-line:rgba(255,255,255,.46);' +
    '--ls-hover:rgba(255,255,255,.16);--ls-on:rgba(255,255,255,.24);' +
    '-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);box-shadow:0 6px 22px rgba(0,0,0,.28)}' +
    '#ls-fixed a{min-width:44px;min-height:44px}' +
    '#ls-fixed[data-inv="1"]{background:rgba(255,255,255,.94);color:#0f172a;--ls-ink:#0f172a;' +
    '--ls-line:rgba(15,23,42,.20);--ls-hover:rgba(15,23,42,.06);--ls-on:rgba(15,23,42,.12)}' +
    '@media print{.ls,#ls-fixed{display:none}}';

  function hrefFor(target) {
    var u;
    try { u = new URL(location.href); } catch (e) {
      return target === 'en' ? '?lang=en' : '?lang=ko';
    }
    u.searchParams.set('lang', target);   /* KO 쪽도 lang=ko 로 못 박아 공유·재방문에 같은 언어가 뜨게 */
    return u.pathname + (u.search || '') + u.hash;
  }

  function esc(s) { return String(s).replace(/"/g, '%22').replace(/</g, '%3C'); }

  function buildSwitch() {
    if (document.getElementById('ls-fixed') || document.querySelector('.ls')) return;
    var st = document.createElement('style');
    st.textContent = CSS + SITE_CSS;
    document.head.appendChild(st);

    var box = document.createElement('div');
    box.className = 'ls';
    box.setAttribute('data-ink', ds.ink || 'dark');
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', isEN ? 'Language' : 'Language / 언어');
    box.innerHTML =
      '<span class="ls-d">' +
      '<a href="' + esc(hrefFor('ko')) + '" lang="ko" hreflang="ko" data-set="ko"' + (isEN ? '' : ' aria-current="true"') + '>KO</a>' +
      '<span class="ls-sep" aria-hidden="true"></span>' +
      '<a href="' + esc(hrefFor('en')) + '" lang="en" hreflang="en" data-set="en"' + (isEN ? ' aria-current="true"' : '') + '>EN</a>' +
      '</span>' +
      '<a class="ls-m" href="' + esc(hrefFor(isEN ? 'ko' : 'en')) + '" lang="' + (isEN ? 'ko' : 'en') + '"' +
      ' data-set="' + (isEN ? 'ko' : 'en') + '" hreflang="' + (isEN ? 'ko' : 'en') + '"' +
      ' aria-label="' + (isEN ? 'View in Korean' : 'View in English') + '">' +
      (isEN ? 'KO' : 'EN') + '</a>';

    /* 토글 클릭 = 수동 선택 → localStorage 에 남겨 다음 페이지·재방문에도 유지. */
    box.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target;
      while (a && a !== box && !(a.getAttribute && a.getAttribute('data-set'))) a = a.parentNode;
      if (a && a !== box) remember(a.getAttribute('data-set'));
    });

    var host = null;
    if (slotSel) {
      try { host = document.querySelector(slotSel); } catch (e) { host = null; }
    }

    function narrow() {
      try { return window.matchMedia('(max-width:640px)').matches; } catch (e) { return false; }
    }
    /* 헤더에 backdrop-filter 가 있으면 fixed 자식이 뷰포트가 아니라 그 헤더 기준으로
       놓인다 → body 로 옮긴다(transform 은 애니메이션 중인 헤더까지 끌어내지 않도록 보지 않는다). */
    function filtered(el) {
      try {
        var cs = window.getComputedStyle(el);
        var v = cs.backdropFilter || cs.webkitBackdropFilter || '';
        return !!v && v !== 'none';
      } catch (e) { return false; }
    }
    function place() {
      if (!host) {
        box.id = 'ls-fixed';
        box.setAttribute('data-placed', 'float');
        if (box.parentNode !== document.body) document.body.appendChild(box);
        return;
      }
      var float = narrow() || filtered(host);
      var target = float ? document.body : host;
      if (box.parentNode !== target) target.appendChild(box);
      box.setAttribute('data-placed', float ? 'float' : 'header');
    }
    place();
    if (window.matchMedia) {
      try {
        var mq = window.matchMedia('(max-width:640px)');
        if (mq.addEventListener) mq.addEventListener('change', place);
        else if (mq.addListener) mq.addListener(place);
      } catch (e) { /* noop */ }
    }
    window.addEventListener('resize', place, { passive: true });
  }

  function start() {
    if (isEN) applyAll();
    buildSwitch();
    if (!isEN) return;
    // dynamic content (React views, hub-nav, tab panels) — re-apply as it appears
    var pending = false;
    var obs = new MutationObserver(function () {
      if (pending) return;
      pending = true;
      setTimeout(function () { pending = false; applyAll(); }, 60);
    });
    obs.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  function boot() {
    var delay = Number(ds.delay || 0);
    if (ds.when === 'load') setTimeout(start, delay || 150);
    else start();
  }
  if (document.readyState === 'complete') boot();
  else if (ds.when === 'load') window.addEventListener('load', boot);
  else if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
