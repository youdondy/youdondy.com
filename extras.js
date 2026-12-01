/* 폰다운 기능: 푸시 알림 흉내, 다크 모드, 무중력 스위치(아이콘이 둥둥 떠다니고 잡아서 던질 수 있음) */

/* ---------- 푸시 알림 ---------- */
const Notice = (() => {
  const queue = [];
  let showing = false, timer;
  function next() {
    if (showing || !queue.length) return;
    const n = queue.shift(), el = $('notice');
    showing = true;
    el.innerHTML = `<div class="ic" style="background:${n.color};color:${n.fg || '#fff'}">${n.icon}</div><div class="nt"><b>${n.app}</b><span class="muted">지금</span><p><b>${n.title}</b> ${n.body}</p></div>`;
    el.onclick = () => { hide(); n.onTap && n.onTap(); };
    el.classList.add('show'); Sound.sfx('notify');
    clearTimeout(timer); timer = setTimeout(hide, 4500);
  }
  function hide() { $('notice').classList.remove('show'); setTimeout(() => { showing = false; next(); }, 400); }
  return { push(n) { queue.push(n); next(); } };
})();

let noticedThisVisit = false;
function onHomeShown() {
  ZeroG.attach();
  if (typeof HomePet !== 'undefined') HomePet.attach();
  if (noticedThisVisit) return;
  noticedThisVisit = true;
  setTimeout(() => {
    if (current !== 'home' && current !== 'app') return;
    if (!store.get('yd.mailRead')) {
      const m = APPS.mail;
      Notice.push({ app: '메일', title: 'youdondy', body: '어서 오세요!', color: m.color, icon: appIcon(m), onTap: () => openApp('mail') });
    }
    const today = new Date().toDateString();
    if (store.get('yd.coinNote') !== today) {
      store.set('yd.coinNote', today);
      Mini.coins();
      const g = APPS.game;
      Notice.push({ app: '게임', title: '오늘의 코인', body: '3개가 들어왔어요. 인형뽑기 한 판 어때요?', color: g.color, icon: appIcon(g), onTap: () => playGame('crane') });
    }
  }, 2500);
}

/* ---------- 다크 모드: 자동(기기 설정 따라감) / 라이트 / 다크 ---------- */
const Theme = (() => {
  const mq = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : null;
  const get = () => store.get('yd.theme') || 'auto';
  function apply() {
    const t = get(), dark = t === 'dark' || (t === 'auto' && mq && mq.matches);
    document.body.classList.toggle('dark', !!dark);
  }
  if (mq && mq.addEventListener) mq.addEventListener('change', apply);
  apply();
  return { get, set(t) { store.set('yd.theme', t); apply(); } };
})();

/* ---------- 무중력 스위치 ---------- */
const ZeroG = (() => {
  let on = store.get('yd.zerog') === '1', bodies = [], raf = null, last = 0, drag = null;
  function bounds() { const r = $('home').getBoundingClientRect(); return { w: r.width, h: r.height, left: r.left, top: r.top }; }
  function attach() {
    stop();
    if (!on || current !== 'home') return;
    const B = bounds();
    bodies = [...document.querySelectorAll('#home .icon')].map(el => {
      const r = el.getBoundingClientRect();
      const b = { el, ox: r.left - B.left, oy: r.top - B.top, w: r.width, h: r.height, x: 0, y: 0, rot: 0,
        vx: (Math.random() - 0.5) * 70, vy: (Math.random() - 0.5) * 70, vr: (Math.random() - 0.5) * 40 };
      b.x = b.ox; b.y = b.oy;
      el.classList.add('floating');
      el.addEventListener('pointerdown', grab);
      el.addEventListener('click', blockClickAfterDrag, true);
      return b;
    });
    last = performance.now();
    raf = requestAnimationFrame(step);
  }
  function stop() { cancelAnimationFrame(raf); raf = null; }
  function step(t) {
    if (current !== 'home') { stop(); return; }
    const dt = Math.max(0, Math.min(0.04, (t - last) / 1000)); last = t;
    const B = bounds();
    bodies.forEach(b => {
      if (drag && drag.b === b) return;
      b.x += b.vx * dt; b.y += b.vy * dt; b.rot += b.vr * dt;
      b.vx *= Math.pow(0.9, dt); b.vy *= Math.pow(0.9, dt); b.vr *= Math.pow(0.7, dt);   // 거의 안 멈추는 우주 공간
      if (b.x < 0) { b.x = 0; b.vx = Math.abs(b.vx) * 0.85; }
      if (b.x + b.w > B.w) { b.x = B.w - b.w; b.vx = -Math.abs(b.vx) * 0.85; }
      if (b.y < 30) { b.y = 30; b.vy = Math.abs(b.vy) * 0.85; }
      if (b.y + b.h > B.h - 10) { b.y = B.h - 10 - b.h; b.vy = -Math.abs(b.vy) * 0.85; }
    });
    // 아이콘끼리 부딪히면 튕겨 나간다
    for (let i = 0; i < bodies.length; i++) for (let j = i + 1; j < bodies.length; j++) {
      const a = bodies[i], c = bodies[j], dx = (c.x + c.w / 2) - (a.x + a.w / 2), dy = (c.y + c.h / 2) - (a.y + a.h / 2);
      const d = Math.hypot(dx, dy) || 1, min = 44;
      if (d < min) {
        const nx = dx / d, ny = dy / d, push = (min - d) / 2;
        a.x -= nx * push; a.y -= ny * push; c.x += nx * push; c.y += ny * push;
        const rv = (c.vx - a.vx) * nx + (c.vy - a.vy) * ny;
        if (rv < 0) { a.vx += rv * nx; a.vy += rv * ny; c.vx -= rv * nx; c.vy -= rv * ny; }
      }
    }
    bodies.forEach(b => { b.el.style.transform = `translate(${b.x - b.ox}px, ${b.y - b.oy}px) rotate(${b.rot}deg)`; });
    raf = requestAnimationFrame(step);
  }
  function grab(e) {
    const b = bodies.find(x => x.el === e.currentTarget);
    if (!b) return;
    const B = bounds();
    drag = { b, dx: e.clientX - B.left - b.x, dy: e.clientY - B.top - b.y, lx: e.clientX, ly: e.clientY, lt: performance.now(), moved: 0 };
    b.el.setPointerCapture(e.pointerId);
    b.el.onpointermove = (ev) => {
      const now = performance.now(), dt = Math.max(1, now - drag.lt) / 1000;
      b.vx = (ev.clientX - drag.lx) / dt; b.vy = (ev.clientY - drag.ly) / dt;   // 놓는 순간의 속도로 던져진다
      drag.moved += Math.abs(ev.clientX - drag.lx) + Math.abs(ev.clientY - drag.ly);
      drag.lx = ev.clientX; drag.ly = ev.clientY; drag.lt = now;
      b.x = ev.clientX - B.left - drag.dx; b.y = ev.clientY - B.top - drag.dy;
    };
    b.el.onpointerup = () => {
      b.el.onpointermove = b.el.onpointerup = null;
      b.vx = Math.max(-1500, Math.min(1500, b.vx)); b.vy = Math.max(-1500, Math.min(1500, b.vy));
      b.vr = b.vx * 0.2;
      b.el.dataset.dragged = drag.moved > 8 ? '1' : '';
      drag = null;
    };
  }
  function blockClickAfterDrag(e) { if (e.currentTarget.dataset.dragged) { e.stopImmediatePropagation(); e.preventDefault(); e.currentTarget.dataset.dragged = ''; } }
  function set(v) {
    on = v; store.set('yd.zerog', v ? '1' : '');
    if (!v) {
      // 중력이 돌아오면 원래 자리로 내려앉는다
      stop();
      bodies.forEach(b => { b.el.style.transition = 'transform .7s cubic-bezier(.3,1.4,.5,1)'; b.el.style.transform = ''; b.el.classList.remove('floating'); setTimeout(() => { b.el.style.transition = ''; }, 800); });
      bodies = [];
    }
  }
  return { attach, set, get on() { return on; }, get bodies() { return bodies; } };
})();

/* ---------- 기믹 3: 개발자 도구 콘솔 이스터에그 ---------- */
(() => {
  if (typeof console === 'undefined' || !console.log) return;
  const art = [
    ' __   __ ___   _   _  ____    ___   _   _  ____  __   __',
    ' \\ \\ / // _ \\ | | | ||  _ \\  / _ \\ | \\ | ||  _ \\ \\ \\ / /',
    '  \\ V /| | | || | | || | | || | | ||  \\| || | | | \\ V / ',
    '   | | | |_| || |_| || |_| || |_| || |\\  || |_| |  | |  ',
    '   |_|  \\___/  \\___/ |____/  \\___/ |_| \\_||____/   |_|  ',
  ].join('\n');
  console.log('%c' + art, 'color:#ff5a36;font-weight:bold;line-height:1.15;');
  console.log(
    '%c코드 구경 중이신가요? 👀  %c' + (typeof EMAIL !== 'undefined' ? EMAIL : 'hello@youdondy.com'),
    'font-size:13px;font-weight:700;color:#1c1c1e;',
    'font-size:13px;font-weight:700;color:#1e88ff;text-decoration:underline;'
  );
  console.log('%c힌트: 홈 상단 배터리를 누르면 가상 충전이 되고, 독 위 인형을 탭하면 말을 걸어요 ⚡', 'font-size:11.5px;color:#6b7280;');
})();

/* ---------- 기믹 4: 실시간 배터리 소모 & 클릭 충전 ---------- */
const Battery = (() => {
  let pct = 87, charging = false, chargeTimer = null;
  const els = () => [...document.querySelectorAll('.status-bat')];
  const bars = () => pct > 60 ? '▮▮▮' : pct > 25 ? '▮▮▯' : '▮▯▯';

  function render() {
    const label = charging ? `⚡ ${pct}%` : `${bars()} ${pct}%`;
    els().forEach(el => {
      el.textContent = label;
      el.classList.toggle('charging', charging);
      el.classList.toggle('low', !charging && pct <= 18);
    });
    const phone = $('phone');
    if (phone) phone.classList.toggle('dimmed', !charging && pct <= 15);
  }

  function startCharge() {
    if (charging) { stopCharge(); toast('충전기를 뽑았어요'); return; }
    if (pct >= 100) { Sound.sfx('coin'); toast('이미 100% 완충 상태예요 ⚡'); return; }
    charging = true;
    Sound.sfx('coin');
    render();
    clearInterval(chargeTimer);
    chargeTimer = setInterval(() => {
      pct = Math.min(100, pct + 3);
      render();
      if (pct >= 100) {
        stopCharge();
        Sound.sfx('win');
        toast('⚡ 100% 완충 완료!');
      }
    }, 85);
  }

  function stopCharge() {
    charging = false;
    clearInterval(chargeTimer);
    chargeTimer = null;
    render();
  }

  // 실제 기기 배터리가 지원되면 초기값만 참고하고, 이후엔 소소하게 닳는 재미 연출
  if (navigator.getBattery) {
    navigator.getBattery().then(b => {
      if (b && typeof b.level === 'number') { pct = Math.max(5, Math.round(b.level * 100)); render(); }
    }).catch(() => {});
  }
  setInterval(() => {
    if (!charging && current !== 'lock' && pct > 1) { pct--; render(); }
  }, 24000);

  els().forEach(el => { el.onclick = startCharge; });
  render();
  return { get level() { return pct; }, get charging() { return charging; }, charge: startCharge };
})();

/* ---------- 기믹 5: 홈 화면 멀티 펫 엔진 (최대 4마리 · 공용 표정 변경 · 간식 쟁탈 · 무중력 물리 · 던지기/충돌/쓰다듬기) ---------- */
const HomePet = (() => {
  const host = $('homePets');
  if (!host) return { attach() {}, say() {}, tossSnack() {} };

  const DEFAULT_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="8 8 64 64"><circle cx="40" cy="43" r="22" fill="#ff6b4a" stroke="#2e2428" stroke-width="2.8"/><circle cx="46" cy="48" r="13" fill="#e5533c" opacity=".6"/><g class="pet-face-def"><ellipse cx="24" cy="49" rx="5" ry="3" fill="#ffb3c6" opacity=".72"/><ellipse cx="56" cy="49" rx="5" ry="3" fill="#ffb3c6" opacity=".72"/><circle cx="30" cy="42" r="4.2" fill="#2e2428"/><circle cx="50" cy="42" r="4.2" fill="#2e2428"/><circle cx="28.6" cy="40.5" r="1.5" fill="#fff"/><circle cx="48.6" cy="40.5" r="1.5" fill="#fff"/><path d="M36 48 Q40 52 44 48" fill="none" stroke="#2e2428" stroke-width="2.2" stroke-linecap="round"/></g><g class="pet-face-mood"></g></svg>`;
  const LINES = ['게임 한 판 할래?', '간식 던져줘 🍬', '절대색감 도전해볼래?', '무중력 켜고 던져봐!', '날 잡아봐~', '쓰다듬어줘 ♥', '오늘 뭐 먹지?'];
  const HURT_LINES = ['아야! 아파요... 💫', '벽이 너무 딱딱해!', '머리 띵해... 💫', '살살 던져줘요!', '으악! 멍들겠어 >_<'];
  const GRAB_LINES = ['으악! 내려놔!', '어지러워요~', '어디로 던지려고?!', '잡혔다!!', '날아갈 준비 완료!'];
  const PET_LINES = ['기분 좋아~ ♥', '헤헤 더 쓰다듬어줘 ♥', '최고야~ ✨', '간질간질 ♥', '행복해!'];
  const ANGRY_LINES = ['그만 찔러!! 💢', '아 진짜!! 💢', '흥! 삐졌어 💢'];
  const EAT_LINES = ['냠냠 맛있어! ♥', '우걱우걱 꿀맛! 🍬', '하나 더 줘~ ✨', '달콤해!! ♥'];
  const GREET_LINES = ['안녕!', '같이 놀자~', '하이파이브 ✋', '반가워 ✨'];
  const SNACK_ICONS = ['🍬', '🍪', '🍓', '🧁', '🍩'];

  const SIZE = 42, MAX_SNACKS = 3;
  let pets = [], snacks = [], raf = null, last = 0, greetCd = 0;

  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  function homeBox() {
    const h = $('home');
    const r = h ? h.getBoundingClientRect() : { width: 360, height: 760, left: 0, top: 0 };
    const miniOn = $('phone') && $('phone').classList.contains('yt-mini-home');
    return { w: r.width || 360, h: r.height || 760, left: r.left, top: r.top, floorY: (r.height || 760) - (miniOn ? 210 : 154) };
  }

  function say(p, msg, ms = 1800) {
    if (!p || !p.sayEl) return;
    p.sayEl.textContent = msg;
    p.sayEl.classList.add('show');
    clearTimeout(p.sayTimer);
    p.sayTimer = setTimeout(() => { if (p.sayEl) p.sayEl.classList.remove('show'); }, ms);
  }
  function spawnFx(p, sym, color) {
    if (!p || !p.fxEl || p.fxEl.childElementCount >= 5) return;
    const sp = document.createElement('span');
    sp.className = 'pet-p';
    sp.textContent = sym;
    if (color) sp.style.color = color;
    sp.style.left = (10 + Math.random() * 20) + 'px';
    p.fxEl.appendChild(sp);
    setTimeout(() => sp.remove(), 920);
  }
  function setBadge(p, txt) {
    if (!p.badgeEl) return;
    p.badgeEl.textContent = txt || '';
    p.badgeEl.classList.toggle('show', !!txt);
  }
  // 공용 표정 레이어만 최소 갱신 (상태가 바뀔 때만 1회 DOM 변경)
  const personaOf = (p) => (p && p.doll && window.Dolls && Dolls.persona && Dolls.persona(p.doll.id)) || null;
  function flashExpr(p, expr, sec) { p.expr = expr || ''; p.exprT = sec || 1.6; }
  function setMood(p, mood) {
    if (p.curMood === mood) return;
    p.curMood = mood;
    const faces = window.Dolls && Dolls.moodFaces;
    const html = (mood && faces && faces[mood]) || '';
    if (p.moodG) p.moodG.innerHTML = html;
    if (p.svgEl) p.svgEl.classList.toggle('has-mood', !!html);
  }

  function triggerHurt(p, msg) {
    if (p.hurtT > 0.45) return;
    const pe = personaOf(p);
    p.hurtT = 1.4; p.squashT = 0.25; p.idleTotal = 0; p.angryT = 0; p.happyT = 0; p.eatT = 0;
    const coolHurt = pe && (p.id === 'cat' || p.id === 'bcat' || p.id === 'capy');
    flashExpr(p, coolHurt ? 'deadpan' : 'hurt', 1.45);
    Sound.sfx('hit');
    spawnFx(p, coolHurt ? '💧' : '💫'); spawnFx(p, '✦', '#ffd60a');
    setBadge(p, coolHurt ? '-_-;' : '>_< 💫');
    say(p, (pe && pe.hurt) || msg || pick(HURT_LINES), 2100);
  }
  function triggerLove(p) {
    const pe = personaOf(p);
    const isAdhd = !!(pe && pe.adhd);
    const isI = !isAdhd && pe && pe.mbti && pe.mbti[0] === 'I';
    const isT = !isAdhd && pe && pe.mbti && pe.mbti[2] === 'T';
    p.idleTotal = 0; p.angryT = 0; p.hurtT = 0; p.happyT = 2.1;
    flashExpr(p, isAdhd ? 'sparkle' : isI && !isT ? 'shy' : isT ? 'smug' : 'happy', 2.1);
    setBadge(p, isAdhd ? '⚡ ♥' : isI && !isT ? '😳 ♥' : '♥');
    Sound.sfx('coin');
    spawnFx(p, '♥', '#ff5c8a'); spawnFx(p, isAdhd ? '⚡' : '✨', '#ffd60a');
    say(p, (pe && pe.pet) || pick(PET_LINES), 2000);
  }
  function triggerFlip(p) {
    const pe = personaOf(p);
    const isAdhd = !!(pe && pe.adhd);
    p.idleTotal = 0; p.angryT = 0; p.hurtT = 0; p.happyT = 1.35; p.flipT = 0.62;
    flashExpr(p, (isAdhd || (pe && pe.mbti[0] === 'E')) ? 'sparkle' : 'smug', 1.4);
    if (!ZeroG.on) { p.state = 'hop'; p.vy = -310; p.vx = p.dir * (isAdhd ? 150 : 95); }
    else { p.vy -= 140; p.vr = 640 * p.dir; }
    Sound.sfx('jump');
    spawnFx(p, isAdhd ? '⚡' : '✨', '#ffd60a'); spawnFx(p, '★', '#38bdf8');
    say(p, isAdhd ? '우다다 공중제비!! 어 잠깐 어지러워!! ⚡' : (!isAdhd && pe && pe.mbti[2] === 'T') ? '360도 회전 각도 완벽.' : '짜잔! 공중제비 ✨', 1600);
  }
  function startHop(p, dir, vxSpeed, vySpeed) {
    p.state = 'hop';
    p.dir = dir >= 0 ? 1 : -1;
    p.vx = p.dir * (vxSpeed || 152);
    p.vy = -(vySpeed || 320);
    p.squashT = 0.1;
    p.hopCd = 1.4 + Math.random() * 1.2;
    p.idleTotal = 0;
  }
  function tapPet(p) {
    p.idleTotal = 0;
    const pe = personaOf(p);
    const isAdhd = !!(pe && pe.adhd);
    const now = performance.now();
    if (p.state === 'sleep') {
      p.state = 'idle'; p.stateT = 1.6;
      if (!ZeroG.on) startHop(p, p.dir, 80, 220);
      flashExpr(p, 'shock', 1.0);
      setBadge(p, isAdhd ? '⚡' : '!');
      Sound.sfx('pop');
      say(p, isAdhd ? '헉! 나 지금 자면 안 되는데!! ⚡' : (!isAdhd && pe && pe.mbti[0] === 'I') ? '으악! 5분만 더 자게 놔둬...' : '으앗! 안 잤어!!', 1700);
      setTimeout(() => { if (p.hurtT <= 0 && p.angryT <= 0) setBadge(p, ''); }, 900);
      p.lastTapAt = now;
      return;
    }
    if (now - p.lastTapAt < 310) {
      p.lastTapAt = 0; p.pokeCount = 0;
      triggerFlip(p);
      return;
    }
    p.lastTapAt = now;
    p.pokeCount++;
    clearTimeout(p.pokeTimer);
    p.pokeTimer = setTimeout(() => { p.pokeCount = 0; }, 2600);
    if (p.pokeCount >= 5) {
      p.pokeCount = 0; p.happyT = 0;
      // 카피바라는 5번 찔러도 절대 화 안 내고 해탈!
      if (p.id === 'capy') {
        p.state = 'sleep'; setBadge(p, '🍊');
        flashExpr(p, 'sleep', 2.4);
        Sound.sfx('pop');
        say(p, pe.angry, 2300);
        return;
      }
      p.angryT = 3.2;
      flashExpr(p, 'angry', 3.2);
      setBadge(p, isAdhd ? '⚡💢' : '💢');
      Sound.sfx('hit');
      spawnFx(p, isAdhd ? '⚡' : '💢');
      if (isAdhd && !ZeroG.on) { p.zoomT = 2.6; startHop(p, Math.random() < 0.5 ? -1 : 1, 185, 290); }
      say(p, (pe && pe.angry) || pick(ANGRY_LINES), 2200);
      return;
    }
    Sound.sfx('pop');
    flashExpr(p, (pe && pe.mood) || 'happy', 1.9);
    if (!ZeroG.on) startHop(p, p.dir, isAdhd ? 135 : 55, isAdhd ? 250 : 185);
    else { p.vx += (Math.random() - 0.5) * 180; p.vy -= 130; p.vr = (Math.random() - 0.5) * 240; }
    const d = p.doll;
    let msg;
    if (typeof Battery !== 'undefined' && Battery.charging && Math.random() < 0.45) msg = isAdhd ? '충전 1000%!! 우다다 에너지 풀충 ⚡' : (pe && pe.mbti[2] === 'T') ? '전력 공급 확인. 효율 상승 ⚡' : '충전 중이라 힘난다 ⚡';
    else if (typeof Battery !== 'undefined' && Battery.level <= 22) msg = '배터리 충전해줘 ⚡';
    else if (window.ytIsPlaying && Math.random() < 0.45) msg = isAdhd ? '이 노래 템포 미쳤다!! 우다다 댄스 ♪' : (pe && pe.mbti[0] === 'E') ? '이 노래 미쳤다!! 같이 춤춰 ♪' : '이 노래 취향 저격이네... ♪';
    else if (pe && pe.tap && pe.tap.length && Math.random() < 0.85) msg = pick(pe.tap);
    else if (d && d.wing && Math.random() < 0.5) msg = `나 ${d.name}(${d.mbti})! 날 수 있어 🪽`;
    else msg = pick(LINES);
    say(p, msg, 2200);
  }

  function createPet(doll, idx, total) {
    const B = homeBox();
    const el = document.createElement('div');
    el.className = 'home-pet';
    el.setAttribute('role', 'button');
    el.setAttribute('tabindex', '0');
    el.setAttribute('aria-label', doll ? `${doll.name} (${doll.mbti || ''}) 펫` : '홈 인형 펫');
    const svg = doll ? Dolls.svg(doll, true) : DEFAULT_SVG;
    el.innerHTML = `<div class="pet-say"></div><div class="pet-badge"></div><div class="pet-fx"></div><div class="pet-body">${svg}</div>`;
    host.appendChild(el);

    const span = Math.max(60, B.w - SIZE - 44);
    const startX = total > 1 ? 22 + (span * idx) / (total - 1) : Math.min(B.w - SIZE - 24, 38);
    const p = {
      id: doll ? doll.id : '__default__',
      doll, el,
      bodyEl: el.querySelector('.pet-body'),
      sayEl: el.querySelector('.pet-say'),
      fxEl: el.querySelector('.pet-fx'),
      badgeEl: el.querySelector('.pet-badge'),
      svgEl: el.querySelector('.pet-body svg'),
      moodG: el.querySelector('.pet-face-mood'),
      curMood: '', expr: '', exprT: 0,
      x: startX, y: B.floorY, vx: 0, vy: 0, rot: 0, vr: 0, dir: idx % 2 ? -1 : 1,
      state: 'walk', stateT: 1.4 + Math.random() * 2.2, idleTotal: 0, bobT: Math.random() * 6,
      hurtT: 0, angryT: 0, happyT: 0, eatT: 0, flipT: 0, squashT: 0, noteCd: Math.random(),
      hopCd: 0.6 + Math.random() * 0.8, adhdCd: 1.4 + Math.random() * 1.4, zoomT: 0, adhdSleepT: 0,
      gimmickCd: 3.2 + Math.random() * 3.5, ghostT: 0, ghostWarped: false, boingLeft: 0, slideT: 0, invertT: 0,
      pokeCount: 0, pokeTimer: null, lastTapAt: 0, sayTimer: null,
      dragging: false, drag: null,
    };

    el.addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation();
      p.idleTotal = 0;
      const box = homeBox();
      p.dragging = true;
      p.drag = {
        pid: e.pointerId, sx: e.clientX, sy: e.clientY, lx: e.clientX, ly: e.clientY, lt: performance.now(),
        ox: e.clientX - box.left - p.x, oy: e.clientY - box.top - p.y,
        moved: 0, rubScore: 0, rubFired: false, grabSaid: false, lastDx: 0,
      };
      p.vx = 0; p.vy = 0; p.vr = 0; p.ghostT = 0; p.ghostWarped = false; p.boingLeft = 0; p.slideT = 0; p.invertT = 0;
      if (p.state === 'sleep' || p.state === 'hover') { p.state = 'idle'; setBadge(p, ''); }
      try { el.setPointerCapture(e.pointerId); } catch {}
    });
    el.addEventListener('pointermove', (e) => {
      if (!p.dragging || !p.drag || e.pointerId !== p.drag.pid) return;
      const box = homeBox(), now = performance.now();
      const dt = Math.max(8, now - p.drag.lt) / 1000;
      const dx = e.clientX - p.drag.lx, dy = e.clientY - p.drag.ly;
      const dist = Math.hypot(e.clientX - p.drag.sx, e.clientY - p.drag.sy);
      p.drag.moved += Math.hypot(dx, dy);

      if (dist < 28 && Math.abs(dx) > 1.2 && Math.abs(dy) < 12) {
        if (p.drag.lastDx && Math.sign(dx) !== Math.sign(p.drag.lastDx)) p.drag.rubScore += 1;
        p.drag.lastDx = dx;
        if (p.drag.rubScore >= 3 && !p.drag.rubFired) {
          p.drag.rubFired = true;
          triggerLove(p);
        }
      }
      if (dist >= 14 && !p.drag.rubFired) {
        p.x = Math.max(4, Math.min(box.w - SIZE - 4, e.clientX - box.left - p.drag.ox));
        p.y = Math.max(36, Math.min(box.h - SIZE - 16, e.clientY - box.top - p.drag.oy));
        p.vx = dx / dt; p.vy = dy / dt;
        p.rot = Math.max(-28, Math.min(28, dx * 2.4));
        if (!p.drag.grabSaid) {
          p.drag.grabSaid = true;
          p.state = 'grab';
          const pe = personaOf(p);
          const thrill = p.id === 'octo' || p.id === 'bat' || p.id === 'dragon' || p.id === 'phoenix';
          flashExpr(p, thrill ? 'smug' : 'shock', 2.0);
          Sound.sfx('grab');
          say(p, (pe && pe.grab) || pick(GRAB_LINES), 1700);
        }
      }
      p.drag.lx = e.clientX; p.drag.ly = e.clientY; p.drag.lt = now;
    });
    const endDrag = (e) => {
      if (!p.dragging || !p.drag || (e && e.pointerId !== p.drag.pid)) return;
      const info = p.drag;
      p.dragging = false; p.drag = null;
      try { el.releasePointerCapture(info.pid); } catch {}
      if (info.rubFired) { p.rot = 0; p.state = 'idle'; p.stateT = 1.6; return; }
      if (info.moved < 10) { p.rot = 0; tapPet(p); return; }
      p.vx = Math.max(-1350, Math.min(1350, p.vx));
      p.vy = Math.max(-1350, Math.min(1350, p.vy));
      p.vr = Math.max(-520, Math.min(520, p.vx * 0.45));
      p.state = 'fling';
      if (Math.hypot(p.vx, p.vy) > 360) {
        const pe = personaOf(p);
        flashExpr(p, pe && pe.adhd ? 'sparkle' : 'shock', 1.1);
        Sound.sfx('flip');
        say(p, pe && pe.adhd ? '우와아아 날아간다!! 더 세게!! ⚡' : (!pe || pe.adhd || pe.mbti[2] !== 'T') ? '으아아아~!!' : '포물선 궤도 진입!!', 1200);
      }
    };
    el.addEventListener('pointerup', endDrag);
    el.addEventListener('pointercancel', endDrag);
    el.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tapPet(p); } };
    return p;
  }

  function syncPets() {
    const list = (window.Dolls && Dolls.homePets) ? Dolls.homePets() : [];
    const want = list.length ? list : [null];
    const wantIds = want.map(d => (d ? d.id : '__default__'));
    const byId = new Map(pets.map(p => [p.id, p]));
    // 제거된 펫 DOM 정리
    pets.forEach(p => { if (!wantIds.includes(p.id)) p.el.remove(); });
    pets = want.map((d, i) => {
      const id = d ? d.id : '__default__';
      const ex = byId.get(id);
      if (ex) { ex.doll = d; return ex; }
      return createPet(d, i, want.length);
    });
  }

  // 간식 던지기 (최대 3개 동시, 펫들이 우르르 달려가 냠냠 먹기)
  function tossSnack() {
    if (current !== 'home') return;
    if (snacks.length >= MAX_SNACKS) {
      const old = snacks.shift();
      if (old && old.el) old.el.remove();
    }
    const B = homeBox();
    const sym = pick(SNACK_ICONS);
    const el = document.createElement('div');
    el.className = 'pet-snack';
    el.textContent = sym;
    host.appendChild(el);
    const s = {
      el, sym,
      x: B.w - 48,
      y: B.floorY - 22,
      vx: -(120 + Math.random() * 165),
      vy: ZeroG.on ? -(90 + Math.random() * 140) : -(320 + Math.random() * 140),
      rot: 0, vr: (Math.random() < 0.5 ? -1 : 1) * (180 + Math.random() * 180),
      age: 0,
    };
    snacks.push(s);
    Sound.sfx('pop');
    // 대표 1마리가 먼저 외치도록 (말풍선 겹침 방지)
    const eager = pets.find(p => !p.dragging && p.hurtT <= 0 && p.eatT <= 0);
    if (eager) say(eager, `간식이다!! ${sym}`, 1200);
    pets.forEach(p => { if (p.state === 'sleep') { p.state = 'idle'; setBadge(p, ''); } p.idleTotal = 0; });
  }
  const snackBtn = $('petSnackBtn');
  if (snackBtn) snackBtn.onclick = (e) => { e.stopPropagation(); tossSnack(); };

  function step(now) {
    if (current !== 'home') { cancelAnimationFrame(raf); raf = null; return; }
    const dt = Math.max(0, Math.min(0.045, (now - last) / 1000)); last = now;
    const B = homeBox();
    const isZero = ZeroG.on;
    if (greetCd > 0) greetCd -= dt;

    // 1) 간식 물리 이동
    for (let i = snacks.length - 1; i >= 0; i--) {
      const s = snacks[i];
      s.age += dt;
      if (s.age > 16) { s.el.remove(); snacks.splice(i, 1); continue; }
      if (isZero) {
        s.x += s.vx * dt; s.y += s.vy * dt; s.rot += s.vr * dt;
        s.vx *= Math.pow(0.92, dt); s.vy *= Math.pow(0.92, dt); s.vr *= Math.pow(0.8, dt);
        if (s.x < 12) { s.x = 12; s.vx = Math.abs(s.vx) * 0.8; }
        if (s.x > B.w - 34) { s.x = B.w - 34; s.vx = -Math.abs(s.vx) * 0.8; }
        if (s.y < 46) { s.y = 46; s.vy = Math.abs(s.vy) * 0.8; }
        if (s.y > B.floorY + 12) { s.y = B.floorY + 12; s.vy = -Math.abs(s.vy) * 0.8; }
      } else {
        s.vy += 860 * dt;
        s.x += s.vx * dt; s.y += s.vy * dt; s.rot += s.vr * dt;
        if (s.x < 12) { s.x = 12; s.vx = Math.abs(s.vx) * 0.6; }
        if (s.x > B.w - 34) { s.x = B.w - 34; s.vx = -Math.abs(s.vx) * 0.6; }
        if (s.y >= B.floorY + 12) {
          s.y = B.floorY + 12;
          if (Math.abs(s.vy) > 95) { s.vy = -Math.abs(s.vy) * 0.36; s.vx *= 0.65; s.vr *= 0.5; }
          else { s.vy = 0; s.vx *= Math.pow(0.05, dt); s.vr = 0; s.rot *= Math.pow(0.05, dt); }
        }
      }
      s.el.style.transform = `translate3d(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px, 0) rotate(${s.rot.toFixed(0)}deg)`;
    }

    // 2) 각 펫 물리 & AI
    const icons = isZero ? (ZeroG.bodies || []) : [];
    const peerAhead = (me, maxGap) => {
      for (let oi = 0; oi < pets.length; oi++) {
        const o = pets[oi];
        if (o === me || o.dragging || o.state === 'hop' || o.state === 'fly') continue;
        const ahead = (o.x - me.x) * me.dir;
        if (ahead > 4 && ahead < maxGap && Math.abs(o.y - me.y) < 26) return o;
      }
      return null;
    };
    for (let pi = 0; pi < pets.length; pi++) {
      const p = pets[pi];
      const pe = personaOf(p);
      const isAdhd = !!(pe && pe.adhd);
      const spdMul = (pe && pe.spd) || 1;
      const sleepSec = (pe && pe.slp) || 14;
      if (p.hurtT > 0) { p.hurtT = Math.max(0, p.hurtT - dt); if (p.hurtT === 0 && p.angryT <= 0 && p.state !== 'sleep') setBadge(p, ''); }
      if (p.angryT > 0) { p.angryT = Math.max(0, p.angryT - dt); if (p.angryT === 0 && p.hurtT <= 0 && p.state !== 'sleep') setBadge(p, ''); }
      if (p.happyT > 0) { p.happyT = Math.max(0, p.happyT - dt); if (p.happyT === 0 && p.hurtT <= 0 && p.angryT <= 0 && p.state !== 'sleep') setBadge(p, ''); }
      if (p.eatT > 0) p.eatT = Math.max(0, p.eatT - dt);
      if (p.exprT > 0) { p.exprT = Math.max(0, p.exprT - dt); if (p.exprT === 0) p.expr = ''; }
      if (p.squashT > 0) p.squashT = Math.max(0, p.squashT - dt);
      if (p.flipT > 0) p.flipT = Math.max(0, p.flipT - dt);
      if (p.hopCd > 0) p.hopCd = Math.max(0, p.hopCd - dt);
      if (p.zoomT > 0) p.zoomT = Math.max(0, p.zoomT - dt);
      if (p.slideT > 0) p.slideT = Math.max(0, p.slideT - dt);
      if (p.invertT > 0) p.invertT = Math.max(0, p.invertT - dt);
      if (p.ghostT > 0) {
        p.ghostT = Math.max(0, p.ghostT - dt);
        // 유령 투명화 중간 시점에 반대편으로 순간이동!
        if (!p.ghostWarped && p.ghostT <= 1.25 && !p.dragging && !isZero) {
          p.ghostWarped = true;
          p.x = Math.max(16, Math.min(B.w - SIZE - 16, B.w - SIZE - p.x));
          p.dir *= -1;
          spawnFx(p, '✦', '#c9c0ff');
          flashExpr(p, 'smug', 1.4);
          say(p, '어? 나 여기 있는데? 👻', 1500);
        }
        if (p.ghostT === 0) p.ghostWarped = false;
      }

      // 가장 가까운 간식 탐색
      let nearSnack = null, nearIdx = -1, nearDist = 1e9;
      if (!p.dragging && p.hurtT <= 0 && p.eatT <= 0 && snacks.length) {
        for (let si = 0; si < snacks.length; si++) {
          const d = Math.hypot((snacks[si].x + 11) - (p.x + SIZE / 2), (snacks[si].y + 11) - (p.y + SIZE / 2));
          if (d < nearDist) { nearDist = d; nearSnack = snacks[si]; nearIdx = si; }
        }
      }

      if (!p.dragging) {
        if (isZero) {
          p.idleTotal = 0;
          if (p.state === 'sleep') { p.state = 'walk'; setBadge(p, ''); }
          if (nearSnack) {
            const dx = (nearSnack.x + 11) - (p.x + SIZE / 2), dy = (nearSnack.y + 11) - (p.y + SIZE / 2);
            const d = Math.hypot(dx, dy) || 1;
            p.vx += (dx / d) * 280 * dt;
            p.vy += (dy / d) * 280 * dt;
          } else if (Math.hypot(p.vx, p.vy) < 22) {
            p.vx += (Math.random() - 0.5) * 48 * dt;
            p.vy += (Math.random() - 0.5) * 48 * dt;
          }
          p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
          p.vx *= Math.pow(0.86, dt); p.vy *= Math.pow(0.86, dt); p.vr *= Math.pow(0.75, dt);
          if (p.x < 4) { const imp = Math.abs(p.vx); p.x = 4; p.vx = imp * 0.82; p.vr = -p.vr * 0.7; if (imp > 250) triggerHurt(p); }
          if (p.x > B.w - SIZE - 4) { const imp = Math.abs(p.vx); p.x = B.w - SIZE - 4; p.vx = -imp * 0.82; p.vr = -p.vr * 0.7; if (imp > 250) triggerHurt(p); }
          if (p.y < 36) { const imp = Math.abs(p.vy); p.y = 36; p.vy = imp * 0.82; if (imp > 250) triggerHurt(p); }
          if (p.y > B.h - SIZE - 16) { const imp = Math.abs(p.vy); p.y = B.h - SIZE - 16; p.vy = -imp * 0.82; if (imp > 250) triggerHurt(p); }
          const pcx = p.x + SIZE / 2, pcy = p.y + SIZE / 2;
          for (let i = 0; i < icons.length; i++) {
            const ic = icons[i];
            const dx = pcx - (ic.x + ic.w / 2), dy = pcy - (ic.y + ic.h / 2);
            const d = Math.hypot(dx, dy) || 1, minD = 42;
            if (d < minD) {
              const nx = dx / d, ny = dy / d, push = minD - d;
              p.x += nx * push * 0.6; p.y += ny * push * 0.6;
              ic.x -= nx * push * 0.4; ic.y -= ny * push * 0.4;
              const rv = (p.vx - ic.vx) * nx + (p.vy - ic.vy) * ny;
              if (rv < 0) {
                const imp = -rv;
                p.vx -= rv * nx * 1.15; p.vy -= rv * ny * 1.15;
                ic.vx += rv * nx * 0.75; ic.vy += rv * ny * 0.75;
                p.vr = (Math.random() - 0.5) * 320;
                if (imp > 230) triggerHurt(p, '으악! 아이콘에 맞았어 💫');
              }
            }
          }
          if (Math.abs(p.vx) > 18) p.dir = p.vx >= 0 ? 1 : -1;
        } else {
          const onFloor = p.y >= B.floorY - 1 && Math.abs(p.vy) < 15 && p.state !== 'fly' && p.state !== 'hop' && p.state !== 'hover';
          if (p.state === 'hop') {
            // 옆 친구를 깔끔하게 뛰어넘는 포물선 점프 물리
            p.vy += 980 * dt;
            p.x += p.vx * dt; p.y += p.vy * dt;
            p.rot = p.dir * (p.vy < 0 ? -11 : 9);
            if ((p.id === 'phoenix' || p.id === 'dragon' || p.id === 'fox') && Math.random() < dt * 7) spawnFx(p, p.id === 'fox' ? '✦' : '🔥', p.id === 'dragon' ? '#34d399' : '#ff5a36');
            if (p.id === 'star' && Math.random() < dt * 8) spawnFx(p, Math.random() < 0.5 ? '★' : '✨', '#ffd60a');
            if (p.x < 6) { p.x = 6; p.vx = Math.abs(p.vx) * 0.85; p.dir = 1; }
            if (p.x > B.w - SIZE - 6) { p.x = B.w - SIZE - 6; p.vx = -Math.abs(p.vx) * 0.85; p.dir = -1; }
            if (p.y < 38) { p.y = 38; p.vy = Math.abs(p.vy) * 0.35; }
            if (p.y >= B.floorY) {
              p.y = B.floorY;
              if ((p.id === 'slime' || p.id === 'octo' || p.id === 'bunny') && p.boingLeft > 0) {
                p.boingLeft -= 1; p.vy = p.id === 'bunny' ? -215 : -195; p.vx = p.dir * (p.id === 'bunny' ? 95 : 75); p.squashT = 0.18;
                spawnFx(p, p.id === 'bunny' ? '🌸' : '🫧', p.id === 'bunny' ? '#ff9ec7' : '#7dd3fc');
              } else {
                p.vy = 0; p.vx = 0; p.rot = 0;
                p.squashT = 0.12; p.state = 'walk'; p.stateT = Math.max(p.stateT, 1.1);
              }
            }
          } else if (p.state === 'fling' || (!onFloor && p.state !== 'fly' && p.state !== 'hover')) {
            p.vy += 980 * dt;
            p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
            p.vx *= Math.pow(0.7, dt);
            if (p.x < 6) { const imp = Math.abs(p.vx); p.x = 6; p.vx = imp * 0.65; p.vr = -p.vr * 0.6; if (imp > 260) triggerHurt(p); }
            if (p.x > B.w - SIZE - 6) { const imp = Math.abs(p.vx); p.x = B.w - SIZE - 6; p.vx = -imp * 0.65; p.vr = -p.vr * 0.6; if (imp > 260) triggerHurt(p); }
            if (p.y < 38) { const imp = Math.abs(p.vy); p.y = 38; p.vy = imp * 0.55; if (imp > 280) triggerHurt(p, '천장에 쿵! 💫'); }
            if (p.y >= B.floorY) {
              const imp = Math.abs(p.vy);
              p.y = B.floorY;
              if (imp > 360) { p.vy = -imp * 0.36; p.vx *= 0.65; p.vr *= 0.5; triggerHurt(p, '아야! 엉덩이 아파 💫'); }
              else if (imp > 140) { p.vy = -imp * 0.22; p.vx *= 0.6; p.squashT = 0.16; Sound.sfx('thud'); }
              else { p.vy = 0; p.vx = 0; p.vr = 0; p.rot = 0; p.state = 'idle'; p.stateT = 1.1 + Math.random() * 1.4; }
            }
          } else if (nearSnack) {
            // 간식 발견 → 성격별 속도로 돌진! 앞에 친구가 있으면 점프로 건너뜀
            p.state = 'walk';
            const dx = (nearSnack.x + 11) - (p.x + SIZE / 2);
            p.dir = dx >= 0 ? 1 : -1;
            const rushMul = isAdhd ? spdMul * 1.25 : spdMul;
            if (p.hopCd <= 0 && peerAhead(p, 48)) {
              startHop(p, p.dir, 162 * Math.min(1.3, rushMul), 328);
            } else {
              p.x = Math.max(8, Math.min(B.w - SIZE - 8, p.x + p.dir * (96 * rushMul) * dt));
              p.y = B.floorY; p.rot *= Math.pow(0.02, dt);
              p.bobT += dt * 17 * rushMul;
              p.idleTotal = 0;
            }
          } else if (p.eatT > 0) {
            p.y = B.floorY; p.rot = Math.sin(now * 0.022) * 7; p.bobT += dt * 14;
          } else if (window.ytIsPlaying && p.hurtT <= 0 && p.angryT <= 0) {
            p.y = B.floorY; p.rot = Math.sin(now * 0.011 + pi * 1.3) * 11;
            p.bobT += dt * 12; p.noteCd -= dt;
            if (p.noteCd <= 0) { p.noteCd = 1.9 + Math.random(); spawnFx(p, Math.random() < 0.5 ? '♪' : '♫', '#ff5c8a'); }
            p.idleTotal = 0;
          } else if (p.state === 'hover') {
            // 우주냥 전용 자체 무중력 부양 기믹
            p.stateT -= dt; p.bobT += dt * 3.8; p.idleTotal = 0;
            p.x += p.dir * 28 * dt;
            p.y = B.floorY - 56 + Math.sin(p.bobT) * 14;
            p.rot = Math.sin(p.bobT * 0.7) * 18;
            if (Math.random() < dt * 2.8) spawnFx(p, Math.random() < 0.5 ? '✦' : '🪐', '#38bdf8');
            if (p.x < 16) { p.x = 16; p.dir = 1; }
            if (p.x > B.w - SIZE - 16) { p.x = B.w - SIZE - 16; p.dir = -1; }
            if (p.stateT <= 0) { p.state = 'hop'; p.vy = 10; p.vx = p.dir * 30; }
          } else if (p.state === 'fly' && p.doll && p.doll.wing) {
            p.stateT -= dt; p.bobT += dt * (p.id === 'bee' ? 16 : 9);
            p.x += p.dir * 42 * spdMul * dt;
            p.y = B.floorY - 46 + Math.sin(p.bobT) * (p.id === 'bee' ? 16 : 12);
            p.rot = p.invertT > 0 ? 180 : p.dir * 8;
            if ((p.id === 'phoenix' || p.id === 'dragon') && Math.random() < dt * 5.5) spawnFx(p, '🔥', p.id === 'phoenix' ? '#ff5a36' : '#34d399');
            else if (p.id === 'bee' && Math.random() < dt * 4.5) spawnFx(p, Math.random() < 0.5 ? '🌼' : '🍯', '#ffd60a');
            else if (p.id === 'angel' && Math.random() < dt * 4.5) spawnFx(p, Math.random() < 0.5 ? '🪽' : '♥', '#ff9ec7');
            else if (p.id === 'bat' && Math.random() < dt * 4.5) spawnFx(p, Math.random() < 0.5 ? '🌙' : '✦', '#a78bfa');
            else if (p.id === 'fairy' && Math.random() < dt * 5.5) spawnFx(p, Math.random() < 0.5 ? '🦋' : '🌸', '#c084fc');
            if (p.x < 16) { p.x = 16; p.dir = 1; }
            if (p.x > B.w - SIZE - 16) { p.x = B.w - SIZE - 16; p.dir = -1; }
            if (p.stateT <= 0) { p.invertT = 0; p.state = 'hop'; p.vy = 10; p.vx = p.dir * 35; p.rot = 0; }
          } else if (p.slideT > 0) {
            // 펭귄 전용 배 슬라이딩 기믹!
            p.y = B.floorY + 5; p.rot = p.dir * 78; p.idleTotal = 0;
            p.x += p.dir * 105 * dt;
            if (Math.random() < dt * 6) spawnFx(p, '❄️', '#bae6fd');
            if (p.x <= 14) { p.x = 14; p.dir = 1; }
            else if (p.x >= B.w - SIZE - 14) { p.x = B.w - SIZE - 14; p.dir = -1; }
            if (p.slideT <= 0.05) { p.rot = 0; p.squashT = 0.14; }
          } else {
            p.y = B.floorY; p.rot *= Math.pow(0.02, dt);
            p.idleTotal += dt; p.stateT -= dt;

            // 22종 캐릭터별 고유 특수 기믹 AI
            if (!isAdhd && p.hurtT <= 0 && p.angryT <= 0) {
              p.gimmickCd -= dt;
              if (p.gimmickCd <= 0) {
                if (p.id === 'ghost' && p.state !== 'sleep' && p.ghostT <= 0) {
                  p.ghostT = 2.5; p.ghostWarped = false;
                  p.gimmickCd = 6.5 + Math.random() * 4.5;
                  spawnFx(p, '👻', '#c9c0ff');
                  say(p, '스르륵... 투명 모드 👻', 1350);
                } else if (p.id === 'astro' && p.state !== 'sleep') {
                  p.state = 'hover'; p.stateT = 3.6 + Math.random() * 1.4;
                  p.gimmickCd = 7.0 + Math.random() * 4.5;
                  flashExpr(p, 'sparkle', 2.2);
                  spawnFx(p, '🪐', '#38bdf8');
                  say(p, '중력 해제... 우주 유영 중 🪐', 1800);
                } else if (p.id === 'capy' && (p.state === 'sleep' || p.state === 'idle')) {
                  p.gimmickCd = 2.6 + Math.random() * 1.6;
                  spawnFx(p, Math.random() < 0.65 ? '♨️' : '🍊', '#ff8c1a');
                } else if (p.id === 'frog' && p.state === 'walk' && p.hopCd <= 0) {
                  p.gimmickCd = 3.6 + Math.random() * 2.4;
                  startHop(p, p.dir, 178, 378);
                  if (Math.random() < 0.45) say(p, '개굴! 포물선 최적 각도 🐸', 1400);
                } else if ((p.id === 'slime' || p.id === 'octo') && p.state === 'walk' && p.hopCd <= 0) {
                  p.gimmickCd = 4.6 + Math.random() * 3.0;
                  p.boingLeft = 1;
                  startHop(p, p.dir, 130, 295);
                  spawnFx(p, '🫧', '#7dd3fc');
                } else if (p.id === 'peng' && p.state === 'walk') {
                  p.slideT = 1.6; p.gimmickCd = 6.2 + Math.random() * 3.8;
                  flashExpr(p, 'deadpan', 1.6);
                  spawnFx(p, '❄️', '#bae6fd');
                  say(p, '배 슬라이딩 규정 속도 준수 중 ❄️', 1550);
                } else if (p.id === 'fox' && p.state === 'walk' && p.hopCd <= 0) {
                  p.gimmickCd = 5.6 + Math.random() * 3.5;
                  startHop(p, p.dir, 185, 315); p.flipT = 0.62;
                  flashExpr(p, 'smug', 1.6);
                  spawnFx(p, '🔥', '#fb923c'); spawnFx(p, '✦', '#ffd60a');
                  say(p, '여우불에 홀릴 준비 됐어? 🦊', 1550);
                } else if (p.id === 'bee' && p.state !== 'sleep') {
                  p.state = 'fly'; p.stateT = 2.7; p.gimmickCd = 6.0 + Math.random() * 3.8;
                  flashExpr(p, 'smug', 1.7);
                  say(p, '윙윙~ 꽃가루 할당량 채우는 중! 🍯', 1550);
                } else if (p.id === 'bear' && p.state !== 'sleep') {
                  p.gimmickCd = 5.8 + Math.random() * 3.5;
                  flashExpr(p, 'happy', 1.6);
                  spawnFx(p, '🍯', '#f2c17d'); spawnFx(p, '♥', '#ff9ec7');
                  if (Math.random() < 0.65) say(p, '꿀 한 스푼 먹고 쉬어가~ 🍯', 1600);
                } else if (p.id === 'bunny' && p.state === 'walk' && p.hopCd <= 0) {
                  p.gimmickCd = 5.2 + Math.random() * 3.2;
                  p.boingLeft = 2; startHop(p, p.dir, 115, 255);
                  flashExpr(p, 'happy', 1.7);
                  if (Math.random() < 0.65) say(p, '깡총! 깡총! 기분 좋아졌어 🌸', 1500);
                } else if (p.id === 'chick' && p.state !== 'sleep' && p.hopCd <= 0) {
                  p.gimmickCd = 4.8 + Math.random() * 3.0;
                  startHop(p, p.dir, 145, 315); p.flipT = 0.62;
                  flashExpr(p, 'sparkle', 1.6);
                  spawnFx(p, '✨', '#ffd60a');
                  if (Math.random() < 0.6) say(p, '삐약!! 오늘 텐션 럭키비키!! ✨', 1500);
                } else if (p.id === 'mush' && (p.state === 'idle' || p.state === 'sleep')) {
                  p.gimmickCd = 4.8 + Math.random() * 3.2;
                  p.squashT = 0.32;
                  spawnFx(p, '🍄', '#ff8e72'); spawnFx(p, '✦', '#ffd8a8');
                  if (p.state !== 'sleep' && Math.random() < 0.6) say(p, '광합성 포자 팡팡... 움직이기 귀찮아 🍄', 1600);
                } else if (p.id === 'angel' && p.state !== 'sleep') {
                  p.state = 'fly'; p.stateT = 2.8; p.gimmickCd = 6.5 + Math.random() * 3.8;
                  flashExpr(p, 'happy', 1.8);
                  say(p, '오늘도 축복 가득하길~ 🪽', 1600);
                } else if (p.id === 'bat' && p.state !== 'sleep') {
                  p.state = 'fly'; p.stateT = 2.7; p.invertT = 2.6; p.gimmickCd = 6.2 + Math.random() * 3.8;
                  flashExpr(p, 'smug', 1.9);
                  say(p, '거꾸로 봐야 세상이 재밌지 😏', 1600);
                } else if (p.id === 'fairy' && p.state !== 'sleep') {
                  p.state = 'fly'; p.stateT = 3.0; p.gimmickCd = 6.4 + Math.random() * 3.8;
                  flashExpr(p, 'sparkle', 1.9);
                  say(p, '꽃가루 마법 흩뿌리기~ 🦋', 1600);
                } else if (p.id === 'star' && p.state !== 'sleep' && p.hopCd <= 0) {
                  p.gimmickCd = 5.4 + Math.random() * 3.5;
                  startHop(p, p.dir, 195, 345); p.flipT = 0.62;
                  flashExpr(p, 'sparkle', 1.8);
                  spawnFx(p, '★', '#ffd60a'); spawnFx(p, '✨', '#fff6c2');
                  say(p, '소원 빌어!! 슈팅스타 등장이야 ★', 1600);
                } else {
                  p.gimmickCd = 3.5 + Math.random() * 2.5;
                }
              }
            }

            // ADHD 전용 산만·우다다 행동 AI (길동이)
            if (isAdhd && p.hurtT <= 0) {
              if (p.state === 'sleep') {
                p.adhdSleepT += dt;
                if (p.adhdSleepT > 2.2) {
                  p.adhdSleepT = 0; setBadge(p, '');
                  startHop(p, Math.random() < 0.5 ? -1 : 1, 135, 260);
                  flashExpr(p, 'shock', 1.2);
                  say(p, '헉! 나 지금 자면 안 되는데!! ⚡', 1700);
                }
              } else {
                p.adhdSleepT = 0;
                p.adhdCd -= dt;
                if (p.adhdCd <= 0) {
                  p.adhdCd = 1.7 + Math.random() * 1.9;
                  const r = Math.random();
                  if (r < 0.32) {
                    p.zoomT = 1.8 + Math.random() * 1.1;
                    p.state = 'walk'; p.stateT = p.zoomT;
                    flashExpr(p, 'sparkle', 1.8);
                    spawnFx(p, '⚡', '#ffd60a');
                    if (Math.random() < 0.55) say(p, pick(['우다다다다!! ⚡', '브레이크 고장!! 🐾', '도파민 폭주 중!! ⚡']), 1400);
                  } else if (r < 0.58) {
                    p.dir *= -1;
                    startHop(p, p.dir, 130, 245);
                    flashExpr(p, 'shock', 1.2);
                    if (Math.random() < 0.6) say(p, pick(['어?! 저기 뭐 지나갔어?!', '아 맞다 뭐 하려 했지?!', '잠깐! 반대편에 뭐가!!']), 1500);
                  } else if (r < 0.82) {
                    startHop(p, p.dir, 150, 335);
                    if (Math.random() < 0.48) p.flipT = 0.62;
                    flashExpr(p, 'sparkle', 1.3);
                    spawnFx(p, '✨', '#ffd60a');
                  } else {
                    p.state = 'idle'; p.stateT = 0.7;
                    flashExpr(p, 'deadpan', 0.8);
                  }
                }
              }
            }

            if (p.state === 'hop' || p.state === 'hover') {
              // 위 기믹/ADHD 분기에서 방금 점프·부양 진입
            } else if (p.idleTotal > sleepSec && p.state !== 'sleep' && p.hurtT <= 0 && p.angryT <= 0 && p.zoomT <= 0) {
              p.state = 'sleep'; setBadge(p, 'Zzz');
            } else if (p.state === 'walk') {
              const zoomMul = p.zoomT > 0 ? 2.15 : 1;
              const frontPeer = p.hopCd <= 0 ? peerAhead(p, 44) : null;
              if (frontPeer && (frontPeer.state === 'sleep' || p.zoomT > 0 || greetCd > 0 || Math.random() < 0.65)) {
                startHop(p, p.dir, 152 * Math.min(1.3, spdMul), 325);
                if (isAdhd) spawnFx(p, '⚡', '#ffd60a');
              } else {
                p.x += p.dir * (30 * spdMul * zoomMul) * dt; p.bobT += dt * 11 * spdMul * (p.zoomT > 0 ? 1.5 : 1);
                if (p.zoomT > 0 && Math.random() < dt * 4.5) spawnFx(p, '⚡', '#ffd60a');
                if (p.x <= 14 || p.x >= B.w - SIZE - 14) {
                  const bounceDir = p.x <= 14 ? 1 : -1;
                  p.x = p.x <= 14 ? 14 : (B.w - SIZE - 14);
                  p.dir = bounceDir;
                  if (p.zoomT > 0) {
                    startHop(p, bounceDir, 155, 240);
                  } else if ((p.id === 'cat' || p.id === 'bcat') && p.hopCd <= 0 && Math.random() < 0.6) {
                    // 고양이·검은 고양이 전용 벽 차기 파쿠르!
                    startHop(p, bounceDir, 182, 345);
                    p.flipT = 0.62;
                    flashExpr(p, 'smug', 1.5);
                    spawnFx(p, '✨', '#a78bfa');
                    say(p, p.id === 'bcat' ? '최단 경로 파쿠르.' : '벽쯤이야.', 1400);
                  }
                }
                if (p.stateT <= 0 && p.zoomT <= 0 && p.state === 'walk') {
                  if (p.doll && p.doll.wing && Math.random() < 0.3) {
                    p.state = 'fly'; p.stateT = 3.0; say(p, '날개 펼쳐서 슝~ 🪽', 1300);
                  } else {
                    p.state = 'idle'; p.stateT = isAdhd ? (0.4 + Math.random() * 0.6) : (1.5 + Math.random() * 2.2);
                  }
                }
              }
            } else if (p.state === 'idle' && p.stateT <= 0) {
              p.state = 'walk';
              if (Math.random() < (isAdhd ? 0.65 : 0.48)) p.dir *= -1;
              p.stateT = isAdhd ? (1.2 + Math.random() * 1.4) : (2.0 + Math.random() * 3.0);
            }
          }
        }

        // 간식 먹기 판정!
        if (nearSnack && nearIdx >= 0) {
          const hitD = Math.hypot((nearSnack.x + 11) - (p.x + SIZE / 2), (nearSnack.y + 11) - (p.y + SIZE / 2));
          if (hitD < 28) {
            nearSnack.el.remove();
            snacks.splice(nearIdx, 1);
            p.eatT = 1.25; p.happyT = 1.9; p.squashT = 0.22;
            Sound.sfx('coin');
            spawnFx(p, '♥', '#ff5c8a'); spawnFx(p, '✨', '#ffd60a');
            say(p, (pe && pe.eat) || pick(EAT_LINES), 1900);
          }
        }
      }

      // 표정 상태 결정 (우선순위: 먹기 > 전용 감정 표정 > 아픔 > 화남 > 기쁨/춤 > 졸음 > 기본)
      const mood = p.eatT > 0 ? 'eat'
        : p.exprT > 0 && p.expr ? p.expr
        : p.hurtT > 0 ? 'hurt'
        : p.angryT > 0 ? 'angry'
        : (p.happyT > 0 || (window.ytIsPlaying && !p.dragging)) ? 'happy'
        : p.state === 'sleep' ? 'sleep'
        : '';
      setMood(p, mood);
    }

    // 3) 펫끼리 충돌 & MBTI/ADHD 케미 티키타카 대화 (점프 중인 펫은 머리 위로 통과)
    for (let i = 0; i < pets.length; i++) {
      for (let j = i + 1; j < pets.length; j++) {
        const a = pets[i], b = pets[j];
        if (a.dragging || b.dragging) continue;
        if (!isZero && (a.state === 'hop' || b.state === 'hop' || a.state === 'fly' || b.state === 'fly' || a.state === 'hover' || b.state === 'hover' || a.ghostT > 0 || b.ghostT > 0)) continue;
        const dx = (b.x - a.x), dy = (b.y - a.y);
        if (!isZero && Math.abs(dy) > 22 && a.state !== 'fling' && b.state !== 'fling') continue;
        const d = Math.hypot(dx, dy) || 0.1, minD = 32;
        if (d < minD) {
          const nx = dx / d, ny = dy / d, push = (minD - d) * 0.5;
          a.x -= nx * push; b.x += nx * push;
          if (isZero || a.state === 'fling' || b.state === 'fling') {
            a.y -= ny * push; b.y += ny * push;
            const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
            if (rv < 0) {
              const imp = -rv;
              a.vx += rv * nx * 0.8; a.vy += rv * ny * 0.8;
              b.vx -= rv * nx * 0.8; b.vy -= rv * ny * 0.8;
              if (imp > 220) {
                triggerHurt(a, '으악! 친구랑 쿵! 💫');
                triggerHurt(b, '아야! 조심해 💫');
              }
            }
          } else if (greetCd <= 0 && a.hurtT <= 0 && b.hurtT <= 0 && a.state !== 'sleep' && b.state !== 'sleep') {
            greetCd = 7.5;
            a.dir = -1; b.dir = 1;
            const pa = personaOf(a), pb = personaOf(b);
            const ma = (pa && pa.mbti) || 'ENFP', mb = (pb && pb.mbti) || 'ISFP';
            let lineA, lineB, moodA = 'happy', moodB = 'happy';
            if (ma === 'ADHD' || mb === 'ADHD') {
              const adhdPet = ma === 'ADHD' ? a : b, otherPet = ma === 'ADHD' ? b : a;
              const otherM = (personaOf(otherPet) && personaOf(otherPet).mbti) || 'ISFP';
              flashExpr(adhdPet, 'sparkle', 1.9);
              flashExpr(otherPet, otherM[2] === 'T' ? 'deadpan' : 'shock', 1.9);
              say(adhdPet, '야야 우다다 같이!! 어 잠깐 저기 뭐야?! ⚡', 1700);
              setTimeout(() => say(otherPet, otherM[2] === 'T' ? '정신 사나워... 동선 예측 불가' : '잠깐만 숨 좀 쉬고 뛰어 💧', 1850), 520);
              spawnFx(adhdPet, '⚡', '#ffd60a');
              startHop(adhdPet, otherPet.x >= adhdPet.x ? 1 : -1, 165, 330);
            } else if (ma[0] !== mb[0]) {
              // E와 I의 극과 극 케미
              const ePet = ma[0] === 'E' ? a : b, iPet = ma[0] === 'E' ? b : a;
              flashExpr(ePet, 'sparkle', 1.8); flashExpr(iPet, 'shy', 2.0);
              say(ePet, '야야 같이 놀자!! ✨', 1600);
              setTimeout(() => say(iPet, '기빨려... 5분만 혼자 있을게', 1800), 550);
              spawnFx(ePet, '✨', '#ffd60a');
            } else if (ma[2] !== mb[2]) {
              // T와 F의 팩폭 케미
              const fPet = ma[2] === 'F' ? a : b, tPet = ma[2] === 'F' ? b : a;
              flashExpr(fPet, 'shy', 1.8); flashExpr(tPet, 'deadpan', 2.0);
              say(fPet, '아까 부딪혀서 속상해 💧', 1600);
              setTimeout(() => say(tPet, '그래서 앞을 보고 걸었어야지', 1900), 550);
            } else if (ma[0] === 'E') {
              lineA = '오늘 텐션 미쳤다!!'; lineB = '당장 파티 열자!! 🎉'; moodA = moodB = 'sparkle';
              flashExpr(a, moodA, 1.8); flashExpr(b, moodB, 1.8);
              say(a, lineA, 1500); setTimeout(() => say(b, lineB, 1600), 500);
              spawnFx(b, '✨', '#ffd60a');
            } else if (ma[2] === 'T') {
              lineA = '동선 겹침. 좌측으로 비켜'; lineB = '확인. 효율적 이동 중'; moodA = moodB = 'deadpan';
              flashExpr(a, moodA, 1.8); flashExpr(b, moodB, 1.8);
              say(a, lineA, 1500); setTimeout(() => say(b, lineB, 1600), 500);
            } else {
              lineA = '오늘도 너무 수고했어 ♥'; lineB = '(편안한 침묵... 최고야 ♥)'; moodA = 'happy'; moodB = 'shy';
              flashExpr(a, moodA, 1.8); flashExpr(b, moodB, 1.8);
              say(a, lineA, 1500); setTimeout(() => say(b, lineB, 1600), 500);
              spawnFx(b, '♥', '#ff5c8a');
            }
          } else if (a.state === 'walk' && a.hopCd <= 0) {
            startHop(a, b.x >= a.x ? 1 : -1, 155, 320);
          } else if (b.state === 'walk' && b.hopCd <= 0) {
            startHop(b, a.x >= b.x ? 1 : -1, 155, 320);
          }
        }
      }
    }

    // 4) DOM 변환 반영 (GPU transform만 사용)
    for (let pi = 0; pi < pets.length; pi++) {
      const p = pets[pi];
      const walkBounce = (!isZero && !p.dragging && p.state === 'walk') ? -Math.abs(Math.sin(p.bobT)) * 4.5 : 0;
      const danceBounce = (!isZero && !p.dragging && window.ytIsPlaying && p.y >= B.floorY - 1) ? -Math.abs(Math.sin(p.bobT)) * 6 : 0;
      const flipRot = p.flipT > 0 ? (1 - p.flipT / 0.62) * 360 * p.dir : 0;
      const angryJitter = p.angryT > 0 ? Math.sin(now * 0.055) * 2.5 : 0;
      const eatPulse = p.eatT > 0 ? Math.sin(now * 0.032) * 0.12 : 0;
      const sx = (p.dir < 0 ? -1 : 1) * (p.squashT > 0 ? 1.24 : p.state === 'sleep' ? 1.06 : 1 + eatPulse);
      const sy = p.squashT > 0 ? 0.74 : p.state === 'sleep' ? (0.9 + Math.sin(now * 0.004) * 0.04) : (1 - eatPulse);

      p.el.classList.toggle('is-hurt', p.hurtT > 0);
      p.el.classList.toggle('is-grab', !!(p.dragging && p.drag && p.drag.grabSaid));
      p.el.classList.toggle('is-hop', p.state === 'hop' || p.state === 'hover');
      p.el.classList.toggle('is-ghost', p.ghostT > 0);
      p.el.style.transform = `translate3d(${(p.x + angryJitter).toFixed(1)}px, ${(p.y + walkBounce + danceBounce).toFixed(1)}px, 0)`;
      if (p.bodyEl) p.bodyEl.style.transform = `rotate(${(p.rot + flipRot).toFixed(1)}deg) scale(${sx.toFixed(2)}, ${sy.toFixed(2)})`;
    }

    raf = requestAnimationFrame(step);
  }

  function attach() {
    syncPets();
    const B = homeBox();
    pets.forEach(p => { if (!ZeroG.on && p.state !== 'fling' && p.state !== 'fly') p.y = B.floorY; });
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); }
  }

  return { attach, say: (msg, ms) => say(pets[0], msg, ms), tossSnack };
})();
