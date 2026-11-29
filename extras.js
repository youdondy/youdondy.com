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
    const dt = Math.min(0.04, (t - last) / 1000); last = t;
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
  return { attach, set, get on() { return on; } };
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
  return { get level() { return pct; }, charge: startCharge };
})();

/* ---------- 기믹 5: 홈 화면 돌아다니는 인형 펫 ---------- */
const HomePet = (() => {
  const el = $('homePet');
  if (!el) return { attach() {} };

  const DEFAULT_SVG = `<svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="8.5" fill="#ff6b4a"/><circle cx="14.5" cy="15" r="5" fill="#e5533c"/><circle cx="9.2" cy="11.2" r="2.3" fill="#fff"/><circle cx="14.8" cy="11.2" r="2.3" fill="#fff"/><circle cx="9.7" cy="11.5" r="1.1" fill="#1a1a1a"/><circle cx="15.3" cy="11.5" r="1.1" fill="#1a1a1a"/><ellipse cx="7" cy="14" rx="1.6" ry="1" fill="#ffb3c6"/><ellipse cx="17" cy="14" rx="1.6" ry="1" fill="#ffb3c6"/></svg>`;
  const LINES = ['게임 한 판 할래?', '인형 더 뽑아줘!', '오늘 뭐 먹지?', '무중력 켜볼래?', '심심해...', '날씨 어때?', '방명록 봤어?'];

  let x = 28, dir = 1, state = 'walk', timer = 2.5, raf = null, last = 0, bobT = 0, sayTimer = null;
  let bodyEl, sayEl;

  function renderSprite() {
    const doll = window.Dolls && Dolls.avatar();
    const svg = doll ? Dolls.svg(doll, true) : DEFAULT_SVG;
    el.innerHTML = `<div class="pet-say" id="petSay"></div><div class="pet-body">${svg}</div>`;
    bodyEl = el.querySelector('.pet-body');
    sayEl = el.querySelector('.pet-say');
  }

  function say(msg) {
    if (!sayEl) return;
    sayEl.textContent = msg;
    sayEl.classList.add('show');
    clearTimeout(sayTimer);
    sayTimer = setTimeout(() => { if (sayEl) sayEl.classList.remove('show'); }, 1800);
  }

  function tapPet() {
    Sound.sfx('pop');
    el.classList.remove('hop');
    void el.offsetWidth;
    el.classList.add('hop');
    const doll = window.Dolls && Dolls.avatar();
    let msg;
    if (typeof Battery !== 'undefined' && Battery.level <= 25) msg = '배터리 충전해줘 ⚡';
    else if (doll && Math.random() < 0.4) msg = `나 ${doll.name}! 놀아줘`;
    else msg = LINES[Math.floor(Math.random() * LINES.length)];
    say(msg);
  }
  el.onclick = tapPet;
  el.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tapPet(); } };

  function step(now) {
    if (current !== 'home') { cancelAnimationFrame(raf); raf = null; return; }
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const homeW = ($('home') && $('home').clientWidth) || 360;
    const minX = 18, maxX = Math.max(minX + 40, homeW - 56);
    timer -= dt;
    if (state === 'walk') {
      x += dir * 28 * dt;
      bobT += dt * 11;
      if (x <= minX) { x = minX; dir = 1; }
      else if (x >= maxX) { x = maxX; dir = -1; }
      if (timer <= 0) { state = 'idle'; timer = 1.4 + Math.random() * 2.2; }
    } else if (timer <= 0) {
      state = 'walk';
      if (Math.random() < 0.45) dir *= -1;
      timer = 2.0 + Math.random() * 3.0;
    }
    const hopY = state === 'walk' ? -Math.abs(Math.sin(bobT)) * 4 : 0;
    el.style.transform = `translate3d(${Math.round(x)}px, ${hopY.toFixed(1)}px, 0)`;
    if (bodyEl) bodyEl.style.transform = dir < 0 ? 'scaleX(-1)' : 'scaleX(1)';
    raf = requestAnimationFrame(step);
  }

  function attach() {
    renderSprite();
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); }
  }

  return { attach, say };
})();
