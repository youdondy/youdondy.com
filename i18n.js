/* 언어 설정: 한국어 / English.
   영어일 때는 화면에 그려지는 한국어 문구를 i18n-en.js 사전(window.I18N_EN)에서 찾아 바꿔 보여준다.
   앱 코드는 그대로 두고, 화면(DOM 글자·속성)과 캔버스 글자만 바꾸는 방식이라 새 문구는 사전에만 추가하면 된다.
   처음 방문하면 브라우저 언어를 따르고, 설정 앱에서 고르면 그 값을 저장한다 */
const LANG = (() => {
  const KEY = 'yd.lang';
  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch { /* 저장소 막힘: 브라우저 언어를 따른다 */ }
  const browserKo = /^ko\b/i.test(navigator.language || '');
  const cur = saved === 'ko' || saved === 'en' ? saved : (browserKo ? 'ko' : 'en');

  const api = {
    get: () => cur,
    set(v) {
      if (v === cur) return;
      try { localStorage.setItem(KEY, v); } catch { /* 저장 실패해도 이번 화면은 바꾼다 */ }
      location.reload(); // 앱·게임이 그려 둔 글자를 모두 새로 그리려면 다시 불러오는 게 가장 확실하다
    },
    t: (s) => s,
  };
  if (cur !== 'en') return api;

  document.documentElement.lang = 'en';
  const DICT = window.I18N_EN || {};
  const HANGUL = /[가-힣]/;
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  // {0} 같은 자리표시가 있는 문구는 정규식으로 바꿔 둔다 (긴 문구부터 검사)
  const PATTERNS = Object.keys(DICT)
    .filter(k => /\{\d+\}/.test(k))
    .sort((a, b) => b.length - a.length)
    .map(k => {
      const order = [];
      // 숫자가 들어가는 자리가 많아서 숫자부터 맞춰 보고, 아니면 가장 짧게 맞춘다 ({2}{3}처럼 붙은 자리 대비)
      const src = esc(k).replace(/\\\{(\d+)\\\}/g, (_, n) => { order.push(Number(n)); return '(-?\\d[\\d.,]*|[\\s\\S]*?)'; });
      return { re: new RegExp('^' + src + '$'), order, en: DICT[k] };
    });

  // 사전에 없는 날짜·요일 표기
  const WEEK = { 일: 'Sun', 월: 'Mon', 화: 'Tue', 수: 'Wed', 목: 'Thu', 금: 'Fri', 토: 'Sat' };
  const RULES = [
    [/^([일월화수목금토])요일$/, (_, d) => ({ 일: 'Sunday', 월: 'Monday', 화: 'Tuesday', 수: 'Wednesday', 목: 'Thursday', 금: 'Friday', 토: 'Saturday' })[d]],
    [/\(([일월화수목금토])\)/g, (_, d) => `(${WEEK[d]})`],
  ];

  const cache = new Map();
  function tr(text) {
    if (typeof text !== 'string' || !HANGUL.test(text)) return text;
    if (cache.has(text)) return cache.get(text);
    const lead = text.match(/^\s*/)[0], tail = text.match(/\s*$/)[0];
    const core = text.trim();
    let out = DICT[core];
    if (out === undefined) {
      for (const p of PATTERNS) {
        const m = core.match(p.re);
        if (!m) continue;
        const caps = p.order.map((_, i) => m[i + 1]);
        // 자리에 들어간 값이 한국어면 그 값도 번역해 보고, 안 되면 이 패턴은 맞지 않는 것으로 본다
        const vals = caps.map(c => (HANGUL.test(c) ? tr(c) : c));
        if (vals.some(v => HANGUL.test(v))) continue;
        const byNum = {};
        p.order.forEach((n, i) => { byNum[n] = vals[i]; });
        out = p.en.replace(/\{(\d+)\}/g, (_, n) => byNum[n] ?? '');
        break;
      }
    }
    if (out === undefined) {
      let r = core;
      for (const [re, fn] of RULES) r = r.replace(re, fn);
      out = r;
    }
    const res = lead + out + tail;
    if (cache.size > 5000) cache.clear();
    cache.set(text, res);
    return res;
  }
  api.t = tr;

  // 방문자가 쓴 글, 곡 제목처럼 번역하면 안 되는 곳
  const SKIP = 'script, style, textarea, input, [contenteditable], .memo-card > p, .song-title-row > b, .song-sub, .song-note, .gb-card, .no-i18n';
  const ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];
  const skipped = (el) => !!(el && el.closest && el.closest(SKIP));
  const SKIP_ATTR = SKIP.replace('textarea, input, ', ''); // 입력칸의 안내 문구(placeholder)는 번역한다

  function fixText(node) {
    if (!HANGUL.test(node.nodeValue) || skipped(node.parentElement)) return;
    const v = tr(node.nodeValue);
    if (v !== node.nodeValue) node.nodeValue = v;
  }
  function fixAttrs(el) {
    if (el.closest && el.closest(SKIP_ATTR)) return;
    for (const a of ATTRS) {
      const v = el.getAttribute(a);
      if (!v || !HANGUL.test(v)) continue;
      const t = tr(v);
      if (t !== v) el.setAttribute(a, t); // 같은 값을 다시 넣으면 감시자가 또 깨어나 무한 반복된다
    }
  }
  function walk(root) {
    if (root.nodeType === 3) { fixText(root); return; }
    if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
    if (root.nodeType === 1) { fixAttrs(root); if (skipped(root)) return; }
    const it = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    for (let n = it.nextNode(); n; n = it.nextNode()) {
      if (n.nodeType === 3) fixText(n); else fixAttrs(n);
    }
  }

  const obs = new MutationObserver(list => {
    for (const m of list) {
      if (m.type === 'characterData') fixText(m.target);
      else if (m.type === 'attributes') fixAttrs(m.target);
      else m.addedNodes.forEach(walk);
    }
  });
  obs.observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  api.observer = obs; // 참조를 잡아 두지 않으면 브라우저가 감시자를 정리해 버려 새로 그린 화면이 번역되지 않는다
  walk(document.documentElement);
  document.title = tr(document.title);

  // 게임이 캔버스에 직접 그리는 글자. 영어가 길어 화면 밖으로 나가면 폭을 줄여 맞춘다
  const C2D = CanvasRenderingContext2D.prototype;
  function fitWidth(ctx, x) {
    const m = ctx.getTransform(), a = m.a || 1;
    const left = -m.e / a, right = (ctx.canvas.width - m.e) / a;
    const pad = (right - left) * 0.03;
    const al = ctx.textAlign;
    const w = al === 'center' ? 2 * Math.min(x - left, right - x)
      : (al === 'right' || al === 'end') ? x - left : right - x;
    return w - pad;
  }
  for (const fn of ['fillText', 'strokeText']) {
    const orig = C2D[fn];
    C2D[fn] = function (text, x, y, maxWidth) {
      const s = String(text), t = tr(s);
      if (t !== s && maxWidth === undefined) {
        const w = fitWidth(this, x);
        if (w > 0 && this.measureText(t).width > w) return orig.call(this, t, x, y, w);
      }
      return maxWidth === undefined ? orig.call(this, t, x, y) : orig.call(this, t, x, y, maxWidth);
    };
  }
  // 개발자 콘솔에 남기는 인사말
  const log = console.log.bind(console);
  console.log = (...args) => log(...args.map(a => (typeof a === 'string' ? tr(a) : a)));

  const origMeasure = C2D.measureText;
  C2D.measureText = function (text) { return origMeasure.call(this, tr(String(text))); };

  // 한국어 날짜 형식을 영어 날짜로
  const D = Date.prototype;
  for (const fn of ['toLocaleDateString', 'toLocaleString', 'toLocaleTimeString']) {
    const orig = D[fn];
    D[fn] = function (loc, opt) { return orig.call(this, loc === 'ko-KR' ? 'en-US' : loc, opt); };
  }

  return api;
})();
