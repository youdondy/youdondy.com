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

/* ---------- 기믹 5: 홈 화면 살아있는 인터랙션 펫 (Shimeji · 무중력 물리 · 던지기 · 충돌 아픔 · 쓰다듬기 · 춤 · 졸기) ---------- */
const HomePet = (() => {
  const el = $('homePet');
  if (!el) return { attach() {} };

  const DEFAULT_SVG = `<svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="8.5" fill="#ff6b4a"/><circle cx="14.5" cy="15" r="5" fill="#e5533c"/><circle cx="9.2" cy="11.2" r="2.3" fill="#fff"/><circle cx="14.8" cy="11.2" r="2.3" fill="#fff"/><circle cx="9.7" cy="11.5" r="1.1" fill="#1a1a1a"/><circle cx="15.3" cy="11.5" r="1.1" fill="#1a1a1a"/><ellipse cx="7" cy="14" rx="1.6" ry="1" fill="#ffb3c6"/><ellipse cx="17" cy="14" rx="1.6" ry="1" fill="#ffb3c6"/></svg>`;
  const LINES = ['게임 한 판 할래?', '캡슐 가챠 돌려줘!', '절대색감 도전해볼래?', '무중력 켜고 던져봐!', '날 잡아봐~', '쓰다듬어줘 ♥', '오늘 뭐 먹지?'];
  const HURT_LINES = ['아야! 아파요... 💫', '벽이 너무 딱딱해!', '머리 띵해... 💫', '살살 던져줘요!', '으악! 멍들겠어 >_<'];
  const GRAB_LINES = ['으악! 내려놔!', '어지러워요~', '어디로 던지려고?!', '잡혔다!!', '날아갈 준비 완료!'];
  const PET_LINES = ['기분 좋아~ ♥', '헤헤 더 쓰다듬어줘 ♥', '최고야~ ✨', '간질간질 ♥', '행복해!'];
  const ANGRY_LINES = ['그만 찔러!! 💢', '아 진짜!! 💢', '흥! 삐졌어 💢'];

  const SIZE = 42;
  let x = 36, y = 0, vx = 0, vy = 0, rot = 0, vr = 0, dir = 1;
  let state = 'walk', stateT = 2.5, idleTotal = 0, raf = null, last = 0, bobT = 0;
  let sayTimer = null, hurtT = 0, angryT = 0, flipT = 0, squashT = 0, noteCd = 0;
  let pokeCount = 0, pokeTimer = null, lastTapAt = 0;
  let dragging = false, dragInfo = null;
  let bodyEl, sayEl, fxEl, badgeEl;
  let initedY = false;

  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  function homeBox() {
    const h = $('home');
    const r = h ? h.getBoundingClientRect() : { width: 360, height: 760, left: 0, top: 0 };
    const miniOn = $('phone') && $('phone').classList.contains('yt-mini-home');
    return { w: r.width || 360, h: r.height || 760, left: r.left, top: r.top, floorY: (r.height || 760) - (miniOn ? 210 : 154) };
  }

  function renderSprite() {
    const doll = window.Dolls && Dolls.avatar();
    const svg = doll ? Dolls.svg(doll, true) : DEFAULT_SVG;
    el.innerHTML = `<div class="pet-say" id="petSay"></div><div class="pet-badge" id="petBadge"></div><div class="pet-fx" id="petFx"></div><div class="pet-body">${svg}</div>`;
    bodyEl = el.querySelector('.pet-body');
    sayEl = el.querySelector('.pet-say');
    fxEl = el.querySelector('.pet-fx');
    badgeEl = el.querySelector('.pet-badge');
  }

  function say(msg, ms = 1900) {
    if (!sayEl) return;
    sayEl.textContent = msg;
    sayEl.classList.add('show');
    clearTimeout(sayTimer);
    sayTimer = setTimeout(() => { if (sayEl) sayEl.classList.remove('show'); }, ms);
  }

  function spawnFx(sym, color) {
    if (!fxEl) return;
    const sp = document.createElement('span');
    sp.className = 'pet-p';
    sp.textContent = sym;
    if (color) sp.style.color = color;
    sp.style.left = (12 + Math.random() * 18) + 'px';
    fxEl.appendChild(sp);
    setTimeout(() => sp.remove(), 950);
  }

  function setBadge(txt) {
    if (!badgeEl) return;
    badgeEl.textContent = txt || '';
    badgeEl.classList.toggle('show', !!txt);
  }

  function triggerHurt(msg) {
    if (hurtT > 0.4) return;
    hurtT = 1.25;
    squashT = 0.25;
    idleTotal = 0;
    angryT = 0;
    Sound.sfx('hit');
    spawnFx('💫');
    spawnFx('✦', '#ffd60a');
    setBadge('>_< 💫');
    say(msg || pick(HURT_LINES), 1900);
  }

  function triggerPetLove() {
    idleTotal = 0;
    angryT = 0;
    hurtT = 0;
    setBadge('♥');
    Sound.sfx('coin');
    spawnFx('♥', '#ff5c8a');
    spawnFx('✨', '#ffd60a');
    say(pick(PET_LINES), 1700);
    setTimeout(() => { if (hurtT <= 0 && angryT <= 0 && state !== 'sleep') setBadge(''); }, 1200);
  }

  function triggerFlip() {
    idleTotal = 0;
    angryT = 0;
    hurtT = 0;
    flipT = 0.62;
    if (!ZeroG.on) vy = -290;
    else { vy -= 140; vr = 640 * dir; }
    Sound.sfx('jump');
    spawnFx('✨', '#ffd60a');
    spawnFx('★', '#38bdf8');
    say('짜잔! 공중제비 ✨', 1600);
  }

  function tapPet() {
    idleTotal = 0;
    const now = performance.now();
    if (state === 'sleep') {
      state = 'idle'; stateT = 1.6;
      if (!ZeroG.on) vy = -210;
      setBadge('!');
      Sound.sfx('pop');
      say('으앗! 안 잤어!!', 1600);
      setTimeout(() => { if (hurtT <= 0 && angryT <= 0) setBadge(''); }, 900);
      lastTapAt = now;
      return;
    }
    if (now - lastTapAt < 310) {
      lastTapAt = 0;
      pokeCount = 0;
      triggerFlip();
      return;
    }
    lastTapAt = now;
    pokeCount++;
    clearTimeout(pokeTimer);
    pokeTimer = setTimeout(() => { pokeCount = 0; }, 2600);

    if (pokeCount >= 5) {
      pokeCount = 0;
      angryT = 3.2;
      setBadge('💢');
      Sound.sfx('hit');
      spawnFx('💢');
      say(pick(ANGRY_LINES), 2100);
      return;
    }

    Sound.sfx('pop');
    if (!ZeroG.on) vy = Math.min(vy, -170);
    else { vx += (Math.random() - 0.5) * 180; vy -= 130; vr = (Math.random() - 0.5) * 240; }
    const doll = window.Dolls && Dolls.avatar();
    let msg;
    if (typeof Battery !== 'undefined' && Battery.charging) msg = '충전 중이라 힘난다 ⚡';
    else if (typeof Battery !== 'undefined' && Battery.level <= 25) msg = '배터리 충전해줘 ⚡';
    else if (window.ytIsPlaying) msg = '이 노래 좋다~ ♪';
    else if (doll && doll.wing && Math.random() < 0.35) msg = `나 ${doll.name}! 날 수 있어 🪽`;
    else if (doll && Math.random() < 0.35) msg = `나 ${doll.name}! 잡아 던져봐`;
    else msg = pick(LINES);
    say(msg);
  }

  // 드래그: 잡아서 던지기 / 천천히 문지르면 쓰다듬기 / 짧게 누르면 탭·더블탭
  el.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    idleTotal = 0;
    const B = homeBox();
    dragging = true;
    dragInfo = {
      pid: e.pointerId,
      sx: e.clientX, sy: e.clientY,
      lx: e.clientX, ly: e.clientY, lt: performance.now(),
      ox: e.clientX - B.left - x, oy: e.clientY - B.top - y,
      moved: 0, rubScore: 0, rubFired: false, grabSaid: false, lastDx: 0,
    };
    vx = 0; vy = 0; vr = 0;
    if (state === 'sleep') { state = 'idle'; setBadge(''); }
    try { el.setPointerCapture(e.pointerId); } catch {}
  });

  el.addEventListener('pointermove', (e) => {
    if (!dragging || !dragInfo || e.pointerId !== dragInfo.pid) return;
    const B = homeBox();
    const now = performance.now();
    const dt = Math.max(8, now - dragInfo.lt) / 1000;
    const dx = e.clientX - dragInfo.lx, dy = e.clientY - dragInfo.ly;
    const distFromStart = Math.hypot(e.clientX - dragInfo.sx, e.clientY - dragInfo.sy);
    dragInfo.moved += Math.hypot(dx, dy);

    // 제자리 근처에서 좌우로 살살 문지르면 '쓰다듬기' 판정!
    if (distFromStart < 28 && Math.abs(dx) > 1.2 && Math.abs(dy) < 12) {
      if (dragInfo.lastDx && Math.sign(dx) !== Math.sign(dragInfo.lastDx)) dragInfo.rubScore += 1;
      dragInfo.lastDx = dx;
      if (dragInfo.rubScore >= 3 && !dragInfo.rubFired) {
        dragInfo.rubFired = true;
        triggerPetLove();
      }
    }

    // 일정 거리 이상 끌면 완전히 들어올려서 이동!
    if (distFromStart >= 14 && !dragInfo.rubFired) {
      x = Math.max(4, Math.min(B.w - SIZE - 4, e.clientX - B.left - dragInfo.ox));
      y = Math.max(36, Math.min(B.h - SIZE - 16, e.clientY - B.top - dragInfo.oy));
      vx = dx / dt;
      vy = dy / dt;
      rot = Math.max(-28, Math.min(28, dx * 2.4));
      if (!dragInfo.grabSaid) {
        dragInfo.grabSaid = true;
        state = 'grab';
        Sound.sfx('grab');
        say(pick(GRAB_LINES), 1500);
      }
    }
    dragInfo.lx = e.clientX; dragInfo.ly = e.clientY; dragInfo.lt = now;
  });

  function endDrag(e) {
    if (!dragging || !dragInfo || (e && e.pointerId !== dragInfo.pid)) return;
    const info = dragInfo;
    dragging = false; dragInfo = null;
    try { el.releasePointerCapture(info.pid); } catch {}
    if (info.rubFired) { rot = 0; state = 'idle'; stateT = 1.8; return; }
    if (info.moved < 10) { rot = 0; tapPet(); return; }
    // 휙 던지기!
    vx = Math.max(-1350, Math.min(1350, vx));
    vy = Math.max(-1350, Math.min(1350, vy));
    vr = Math.max(-520, Math.min(520, vx * 0.45));
    state = 'fling';
    if (Math.hypot(vx, vy) > 360) {
      Sound.sfx('flip');
      say('으아아아~!!', 1200);
    }
  }
  el.addEventListener('pointerup', endDrag);
  el.addEventListener('pointercancel', endDrag);
  el.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tapPet(); } };

  function step(now) {
    if (current !== 'home') { cancelAnimationFrame(raf); raf = null; return; }
    const dt = Math.min(0.045, (now - last) / 1000); last = now;
    const B = homeBox();
    if (!initedY) { y = B.floorY; initedY = true; }
    const doll = window.Dolls && Dolls.avatar();
    const isZero = ZeroG.on;

    if (hurtT > 0) { hurtT = Math.max(0, hurtT - dt); if (hurtT === 0 && angryT <= 0 && state !== 'sleep') setBadge(''); }
    if (angryT > 0) { angryT = Math.max(0, angryT - dt); if (angryT === 0 && hurtT <= 0 && state !== 'sleep') setBadge(''); }
    if (squashT > 0) squashT = Math.max(0, squashT - dt);
    if (flipT > 0) flipT = Math.max(0, flipT - dt);

    if (!dragging) {
      if (isZero) {
        // ===== 무중력 모드: 우주 유영 + 벽/아이콘 물리 충돌 =====
        idleTotal = 0;
        if (state === 'sleep') { state = 'walk'; setBadge(''); }
        if (Math.hypot(vx, vy) < 22) {
          vx += (Math.random() - 0.5) * 45 * dt;
          vy += (Math.random() - 0.5) * 45 * dt;
        }
        x += vx * dt; y += vy * dt; rot += vr * dt;
        vx *= Math.pow(0.86, dt); vy *= Math.pow(0.86, dt); vr *= Math.pow(0.75, dt);
        // 벽 충돌
        if (x < 4) { const imp = Math.abs(vx); x = 4; vx = imp * 0.82; vr = -vr * 0.7; if (imp > 250) triggerHurt(); }
        if (x > B.w - SIZE - 4) { const imp = Math.abs(vx); x = B.w - SIZE - 4; vx = -imp * 0.82; vr = -vr * 0.7; if (imp > 250) triggerHurt(); }
        if (y < 36) { const imp = Math.abs(vy); y = 36; vy = imp * 0.82; if (imp > 250) triggerHurt(); }
        if (y > B.h - SIZE - 16) { const imp = Math.abs(vy); y = B.h - SIZE - 16; vy = -imp * 0.82; if (imp > 250) triggerHurt(); }
        // 무중력 아이콘들과 실제 탄성 충돌!
        const icons = ZeroG.bodies || [];
        const pcx = x + SIZE / 2, pcy = y + SIZE / 2;
        for (let i = 0; i < icons.length; i++) {
          const ic = icons[i];
          const dx = pcx - (ic.x + ic.w / 2), dy = pcy - (ic.y + ic.h / 2);
          const d = Math.hypot(dx, dy) || 1, minD = 42;
          if (d < minD) {
            const nx = dx / d, ny = dy / d, push = minD - d;
            x += nx * push * 0.6; y += ny * push * 0.6;
            ic.x -= nx * push * 0.4; ic.y -= ny * push * 0.4;
            const rv = (vx - ic.vx) * nx + (vy - ic.vy) * ny;
            if (rv < 0) {
              const imp = -rv;
              vx -= rv * nx * 1.15; vy -= rv * ny * 1.15;
              ic.vx += rv * nx * 0.75; ic.vy += rv * ny * 0.75;
              vr = (Math.random() - 0.5) * 320;
              if (imp > 230) triggerHurt('으악! 아이콘에 맞았어 💫');
            }
          }
        }
        if (Math.abs(vx) > 20) dir = vx >= 0 ? 1 : -1;
      } else {
        // ===== 일반 중력 모드: 던지기/튕김 · 걷기 · 날개 비행 · 음악 춤 · 졸기 =====
        const onFloor = y >= B.floorY - 1 && Math.abs(vy) < 15 && state !== 'fly';
        if (state === 'fling' || !onFloor && state !== 'fly') {
          vy += 980 * dt;
          x += vx * dt; y += vy * dt; rot += vr * dt;
          vx *= Math.pow(0.7, dt);
          if (x < 6) { const imp = Math.abs(vx); x = 6; vx = imp * 0.65; vr = -vr * 0.6; if (imp > 260) triggerHurt(); }
          if (x > B.w - SIZE - 6) { const imp = Math.abs(vx); x = B.w - SIZE - 6; vx = -imp * 0.65; vr = -vr * 0.6; if (imp > 260) triggerHurt(); }
          if (y < 38) { const imp = Math.abs(vy); y = 38; vy = imp * 0.55; if (imp > 280) triggerHurt('천장에 쿵! 💫'); }
          if (y >= B.floorY) {
            const imp = Math.abs(vy);
            y = B.floorY;
            if (imp > 360) {
              vy = -imp * 0.36; vx *= 0.65; vr *= 0.5;
              triggerHurt('아야! 엉덩이 아파 💫');
            } else if (imp > 140) {
              vy = -imp * 0.22; vx *= 0.6; squashT = 0.16; Sound.sfx('thud');
            } else {
              vy = 0; vx = 0; vr = 0; rot = 0;
              state = 'idle'; stateT = 1.2 + Math.random() * 1.5;
            }
          }
        } else if (window.ytIsPlaying && hurtT <= 0 && angryT <= 0) {
          // 음악 재생 중이면 비트에 맞춰 둠칫둠칫 춤추기!
          y = B.floorY; rot = Math.sin(now * 0.011) * 11;
          bobT += dt * 12;
          noteCd -= dt;
          if (noteCd <= 0) { noteCd = 1.6; spawnFx(Math.random() < 0.5 ? '♪' : '♫', '#ff5c8a'); }
          idleTotal = 0;
        } else if (state === 'fly' && doll && doll.wing) {
          // 날개 캐릭터 전용 공중 부유 비행!
          stateT -= dt;
          bobT += dt * 9;
          x += dir * 42 * dt;
          y = B.floorY - 46 + Math.sin(bobT) * 12;
          rot = dir * 8;
          if (x < 16) { x = 16; dir = 1; }
          if (x > B.w - SIZE - 16) { x = B.w - SIZE - 16; dir = -1; }
          if (stateT <= 0) { state = 'fling'; vy = 0; rot = 0; }
        } else {
          y = B.floorY; rot *= Math.pow(0.02, dt);
          idleTotal += dt;
          stateT -= dt;
          if (idleTotal > 14 && state !== 'sleep' && hurtT <= 0 && angryT <= 0) {
            state = 'sleep'; setBadge('Zzz');
          } else if (state === 'walk') {
            x += dir * 30 * dt;
            bobT += dt * 11;
            if (x <= 14) { x = 14; dir = 1; }
            else if (x >= B.w - SIZE - 14) { x = B.w - SIZE - 14; dir = -1; }
            if (stateT <= 0) {
              if (doll && doll.wing && Math.random() < 0.32) {
                state = 'fly'; stateT = 3.2; say('날개 펼쳐서 슝~ 🪽', 1400);
              } else {
                state = 'idle'; stateT = 1.5 + Math.random() * 2.2;
              }
            }
          } else if (state === 'idle' && stateT <= 0) {
            state = 'walk';
            if (Math.random() < 0.45) dir *= -1;
            stateT = 2.0 + Math.random() * 3.0;
          }
        }
      }
    }

    // 시각적 표현 (걷기 바운스 · 공중제비 360도 · 찌그러짐 스쿼시 · 삐짐 부르르 · 졸기 호흡)
    const walkBounce = (!isZero && !dragging && state === 'walk') ? -Math.abs(Math.sin(bobT)) * 4.5 : 0;
    const danceBounce = (!isZero && !dragging && window.ytIsPlaying && y >= B.floorY - 1) ? -Math.abs(Math.sin(bobT)) * 6 : 0;
    const flipRot = flipT > 0 ? (1 - flipT / 0.62) * 360 * dir : 0;
    const angryJitter = angryT > 0 ? Math.sin(now * 0.055) * 2.5 : 0;
    const sx = (dir < 0 ? -1 : 1) * (squashT > 0 ? 1.24 : state === 'sleep' ? 1.06 : 1);
    const sy = squashT > 0 ? 0.74 : state === 'sleep' ? (0.9 + Math.sin(now * 0.004) * 0.04) : 1;

    el.classList.toggle('is-hurt', hurtT > 0);
    el.classList.toggle('is-grab', dragging && dragInfo && dragInfo.grabSaid);
    el.style.transform = `translate3d(${(x + angryJitter).toFixed(1)}px, ${(y + walkBounce + danceBounce).toFixed(1)}px, 0)`;
    if (bodyEl) bodyEl.style.transform = `rotate(${(rot + flipRot).toFixed(1)}deg) scale(${sx.toFixed(2)}, ${sy.toFixed(2)})`;
    raf = requestAnimationFrame(step);
  }

  function attach() {
    renderSprite();
    const B = homeBox();
    if (!initedY || !ZeroG.on) { y = B.floorY; initedY = true; }
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); }
  }

  return { attach, say };
})();
