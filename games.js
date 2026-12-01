/* 미니게임 모음: 공통 실행기(준비 → 플레이 → 결과) + 게임 4종. 8848은 climb.js, 나머지는 games2.js, games3.js, crane.js */
const Mini = (() => {
  const W = 180, INK = '#1a1a1a';
  const $ = (id) => document.getElementById(id);
  let canvas, ctx, H, game, def, raf, last, phase = 'off', onExit, overlayTimer = null;

  /* ---------- 기록과 메달 ---------- */
  const bestKey = (id) => 'yd.best.' + id;
  function best(id) { try { const v = localStorage.getItem(bestKey(id)); return v === null ? null : Number(v); } catch { return null; } }
  function record(id, score) {
    const d = GAMES.find(g => g.id === id), b = best(id);
    const better = b === null || (d.lower ? score < b : score > b);
    if (better) { try { localStorage.setItem(bestKey(id), score); } catch {} }
    return better;
  }
  // 0 = 없음, 1 = 동, 2 = 은, 3 = 금
  function medal(id, score) {
    const d = GAMES.find(g => g.id === id);
    if (score === null || score === undefined) return 0;
    return d.medals.filter(m => d.lower ? score <= m : score >= m).length;
  }
  const totalMedals = () => GAMES.reduce((n, g) => n + (g.hidden ? 0 : medal(g.id, best(g.id))), 0);

  /* ---------- 코인: 인형뽑기에 쓴다. 매일 3개 + 다른 게임에서 메달을 따면 그만큼 ---------- */
  const DAILY = 3;
  const ls = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
  function coins() {
    const today = new Date().toDateString();
    let c = Number(ls.get('yd.coins') || 0);
    if (ls.get('yd.coinDay') !== today) { c = Math.max(c, DAILY); ls.set('yd.coinDay', today); ls.set('yd.coins', c); }
    return c;
  }
  function addCoins(n) { const c = coins() + n; ls.set('yd.coins', c); return c; }
  function spend(n) { const c = coins(); if (c < n) return false; ls.set('yd.coins', c - n); return true; }

  /* ---------- 그리기 도구 ---------- */
  /* 플랫 일러스트 도구: 단색 면, 둥근 모서리, 바닥에 옅은 그림자 */
  function rect(c, x, y, w, h) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }
  function rrect(c, x, y, w, h, r) { ctx.fillStyle = c; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2))); else ctx.rect(x, y, w, h); ctx.fill(); }
  function box(c, x, y, w, h) { rrect('rgba(0,0,0,.14)', x, y + 1.5, w, h, Math.min(4, w / 3, h / 3)); rrect(c, x, y, w, h, Math.min(4, w / 3, h / 3)); }
  function circle(c, x, y, r) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), 0, Math.PI * 2); ctx.fill(); }
  function ellipse(c, x, y, rx, ry) { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), 0, 0, Math.PI * 2); ctx.fill(); }
  function poly(c, pts) { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.closePath(); ctx.fill(); }
  function text(s, x, y, size, color, align) {
    ctx.font = `600 ${size || 11}px Pretendard, -apple-system, sans-serif`;
    ctx.fillStyle = color || INK; ctx.textAlign = align || 'center';
    ctx.fillText(s, Math.round(x), Math.round(y));
  }
  // 공용 캐릭터 그리기: 인형뽑기에서 장착한 인형(또는 지정 인형)과 고유 시각 효과를 모든 게임에 통일 적용
  let lastHeroPos = null, trailCd = 0;
  function hero(x, y, opt) {
    const o = opt || {};
    const isPlayer = o.doll === undefined;
    const t = performance.now() / 1000;
    const doll = isPlayer ? (window.Dolls && Dolls.avatar()) : o.doll;
    const sz = o.size || 16;
    let sx = (o.sx || 1) * (o.flipX ? -1 : 1), sy = (o.sy || 1) * (o.flipY ? -1 : 1);
    let dy = 0;
    if (isPlayer && doll) {
      if (doll.fx === 'ghost') dy = Math.sin(t * 5) * 1.4;
      else if (doll.fx === 'jelly') { const j = Math.sin(t * 8) * 0.06; sx *= (1 + j); sy *= (1 - j); }
      // 장착 캐릭터 고유 오라 & 이동 잔상 파티클 (희귀/전설은 더 화려하게)
      if (Dolls.drawFx) Dolls.drawFx(ctx, doll, x, y + dy, sz, t);
      if (phase === 'run' && o.trail !== false) {
        const moved = lastHeroPos ? Math.hypot(x - lastHeroPos.x, y - lastHeroPos.y) : 0;
        lastHeroPos = { x, y };
        const now = performance.now();
        const interval = doll.r >= 4 ? 55 : doll.r === 3 ? 72 : doll.r === 2 ? 95 : 150;
        if (moved > 1.2 && now - trailCd > interval && FX.parts.length < 70) {
          trailCd = now;
          FX.parts.push({
            x: x + (Math.random() - 0.5) * 4, y: y + (Math.random() - 0.5) * 4,
            vx: (Math.random() - 0.5) * 14, vy: -8 - Math.random() * 12,
            t: doll.r >= 3 ? 0.42 : 0.3,
            c: doll.r >= 4 && Math.random() < 0.4 ? '#ffffff' : (doll.trail || doll.c),
            r: doll.r >= 3 ? 1.8 : 1.3,
          });
        }
      }
    }
    if (o.shadow !== false) ellipse('rgba(0,0,0,.16)', x, y + sz * 0.5, sz * 0.36 * (o.sx || 1), sz * 0.11);
    ctx.save();
    ctx.translate(x, y + dy);
    if (o.rot) ctx.rotate(o.rot);
    ctx.scale(sx, sy);
    if (isPlayer && doll && doll.fx === 'ghost') ctx.globalAlpha = 0.78 + 0.1 * Math.sin(t * 6);
    if (doll && window.Dolls) {
      Dolls.draw(rrect, doll, -sz / 2, -sz / 2, sz / 8);
    } else {
      const r = sz * 0.46;
      circle(o.tint || '#ff6b4a', 0, 0, r);
      circle(o.shade || '#e5533c', r * 0.3, r * 0.26, r * 0.58);
      circle('#ffffff', -r * 0.32, -r * 0.22, r * 0.3);
      circle('#ffffff', r * 0.32, -r * 0.22, r * 0.3);
      circle(INK, -r * 0.24, -r * 0.18, r * 0.14);
      circle(INK, r * 0.4, -r * 0.18, r * 0.14);
      ellipse('rgba(255,190,200,.7)', -r * 0.55, r * 0.12, r * 0.16, r * 0.1);
      ellipse('rgba(255,190,200,.7)', r * 0.55, r * 0.12, r * 0.16, r * 0.1);
    }
    ctx.restore();
  }
  const heroNote = () => {
    const d = window.Dolls && Dolls.avatar();
    return d ? `내 캐릭터: ${d.name} (${d.fxName || '효과 적용'})` : '인형뽑기에서 뽑은 인형으로 플레이할 수 있어요';
  };

  /* ---------- 실행기 ---------- */
  function setup() {
    canvas = $('miniCanvas'); ctx = canvas.getContext('2d');
    rrect._ctx = ctx;
    canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (phase !== 'run' || !game.down) return;
      const r = canvas.getBoundingClientRect();
      game.down((e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height);
    });
    const pos = (e) => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
    let pressed = false;
    canvas.addEventListener('pointerdown', (e) => { pressed = true; if (phase === 'run' && game.move) game.move(...pos(e), true); });
    canvas.addEventListener('pointermove', (e) => { if (phase === 'run' && game.move) game.move(...pos(e), pressed); });
    window.addEventListener('pointerup', (e) => { pressed = false; if (phase === 'run' && game.up) game.up(...pos(e)); });
    // 방향키 (기울기 게임, 화살표 게임)
    const ARROWS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];
    window.addEventListener('keydown', (e) => { if (phase === 'run' && game.key && ARROWS.includes(e.code)) { e.preventDefault(); if (!e.repeat) game.key(e.code, true); } });
    window.addEventListener('keyup', (e) => { if (phase === 'run' && game.key && ARROWS.includes(e.code)) game.key(e.code, false); });
    // 폰 기울기
    window.addEventListener('deviceorientation', (e) => { if (phase === 'run' && game.tilt && e.gamma !== null) game.tilt(e.gamma, e.beta); });
    window.addEventListener('keydown', (e) => {
      if (phase === 'off' || (e.code !== 'Space' && e.code !== 'Enter')) return;
      e.preventDefault();
      if (e.repeat) return;
      if (phase === 'ready' || phase === 'over') begin();
      else if (phase === 'run' && game.down) game.down();
    });
    window.addEventListener('keyup', (e) => { if (phase === 'run' && e.code === 'Space' && game.up) game.up(); });
    $('miniQuit').onclick = exit;
  }

  // 계산은 가로 180 단위, 그림은 화면 실제 해상도(최대 2배)로
  let scale = 1;
  function resize() {
    const r = canvas.getBoundingClientRect();
    H = Math.round(W * (r.height / r.width)) || 390;
    scale = (r.width || W) * Math.min(2, window.devicePixelRatio || 1) / W;
    canvas.width = Math.round(W * scale); canvas.height = Math.round(H * scale);
  }
  /* ---------- 연출 도구 (모든 미니게임 공용) ----------
     pop: 떠오르는 글자, burst: 파편, shake: 화면 흔들림, flash: 번쩍, hitstop: 맞는 순간 잠깐 멈춤,
     slowmo: 느린 화면, confetti: 꽃가루, banner: 가운데 큰 글자, combo: 연속 성공 세기 */
  const CONF = ['#ff5c8a', '#ffd60a', '#34c759', '#3a9bff', '#af52de', '#ff9f0a'];
  let FX;
  function fxReset() { lastHeroPos = null; FX = { parts: [], pops: [], conf: [], shakeT: 0, shakeA: 0, flashT: 0, flashD: 1, flashC: '#fff', stop: 0, slow: 1, slowT: 0, banner: null, combo: { n: 0, t: 0, b: 0 } }; }
  fxReset();
  const fx = {
    pop(text, x, y, color, size) { FX.pops.push({ text, x, y, c: color || '#fff', s: size || 12, t: 0 }); },
    burst(x, y, color, n, sp) { for (let k = 0; k < (n || 10); k++) { const an = Math.random() * Math.PI * 2, v = (sp || 80) * (0.4 + Math.random() * 0.8); FX.parts.push({ x, y, vx: Math.cos(an) * v, vy: Math.sin(an) * v - 20, t: 0.5 + Math.random() * 0.3, c: Array.isArray(color) ? color[k % color.length] : color, r: 1 + Math.random() * 1.6 }); } },
    shake(a, d) { FX.shakeA = Math.max(FX.shakeA, a); FX.shakeT = Math.max(FX.shakeT, d || 0.25); },
    flash(c, d) { FX.flashC = c || '#fff'; FX.flashT = FX.flashD = d || 0.15; },
    hitstop(ms) { FX.stop = Math.max(FX.stop, ms / 1000); },
    slowmo(f, d) { FX.slow = f; FX.slowT = d; },
    confetti(n) { for (let k = 0; k < (n || 60); k++) FX.conf.push({ x: Math.random() * W, y: -Math.random() * H * 0.6, vx: (Math.random() - 0.5) * 40, vy: 50 + Math.random() * 70, w: 2 + Math.random() * 2.5, h: 1.2 + Math.random() * 1.5, c: CONF[k % CONF.length], rot: Math.random() * 6, vr: (Math.random() - 0.5) * 10, t: 3.5 }); },
    banner(text, color) { FX.banner = { text, c: color || '#fff', t: 0 }; },
    combo() { const c = FX.combo; c.n = c.t > 0 ? c.n + 1 : 1; c.t = 1.5; c.b = 1; return c.n; },
    comboReset() { FX.combo.n = 0; FX.combo.t = 0; },
    get comboN() { return FX.combo.t > 0 ? FX.combo.n : 0; },
  };
  function fxUpdate(dt) {
    FX.shakeT = Math.max(0, FX.shakeT - dt); if (!FX.shakeT) FX.shakeA = 0;
    FX.flashT = Math.max(0, FX.flashT - dt);
    FX.slowT = Math.max(0, FX.slowT - dt);
    FX.parts.forEach(q => { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 160 * dt; q.vx *= 1 - 1.5 * dt; q.t -= dt; }); FX.parts = FX.parts.filter(q => q.t > 0);
    FX.pops.forEach(q => { q.t += dt; q.y -= 24 * dt; }); FX.pops = FX.pops.filter(q => q.t < 0.9);
    FX.conf.forEach(q => { q.x += q.vx * dt; q.y += q.vy * dt; q.rot += q.vr * dt; q.vx += Math.sin(q.rot) * 20 * dt; q.t -= dt; }); FX.conf = FX.conf.filter(q => q.t > 0 && q.y < H + 10);
    if (FX.banner) { FX.banner.t += dt; if (FX.banner.t > 1.4) FX.banner = null; }
    FX.combo.t = Math.max(0, FX.combo.t - dt); FX.combo.b = Math.max(0, FX.combo.b - dt * 4);
  }
  function fxText(t, x, y, size, color, alpha) {
    ctx.globalAlpha = alpha; ctx.font = `800 ${size}px Pretendard, -apple-system, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round'; ctx.lineWidth = size * 0.3; ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.strokeText(t, x, y);
    ctx.fillStyle = color; ctx.fillText(t, x, y); ctx.globalAlpha = 1; ctx.textBaseline = 'alphabetic';
  }
  function fxDraw() {
    FX.parts.forEach(q => circle(q.c, q.x, q.y, q.r * Math.min(1, q.t * 3)));
    FX.conf.forEach(q => { ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.rot); ctx.fillStyle = q.c; ctx.fillRect(-q.w / 2, -q.h / 2, q.w, q.h * Math.abs(Math.cos(q.rot * 1.3))); ctx.restore(); });
    FX.pops.forEach(q => { const s = q.t < 0.12 ? 0.5 + q.t / 0.12 * 0.7 : Math.max(1, 1.2 - (q.t - 0.12) * 1.5); fxText(q.text, q.x, q.y, q.s * s, q.c, 1 - Math.max(0, (q.t - 0.6) / 0.3)); });
    if (FX.combo.t > 0 && FX.combo.n >= 2) { const b = 1 + FX.combo.b * 0.4; fxText(`콤보 ×${FX.combo.n}`, W / 2, 68, 14 * b, FX.combo.n >= 10 ? '#ff5c8a' : FX.combo.n >= 5 ? '#ffd60a' : '#ffffff', Math.min(1, FX.combo.t * 2)); }
    if (FX.banner) { const t = FX.banner.t, s = t < 0.18 ? 0.4 + t / 0.18 * 0.8 : t < 0.3 ? 1.2 - (t - 0.18) / 0.12 * 0.2 : 1; fxText(FX.banner.text, W / 2, H * 0.4, 22 * s, FX.banner.c, Math.min(1, (1.4 - t) * 3)); }
    if (FX.flashT > 0) { ctx.globalAlpha = FX.flashT / FX.flashD * 0.6; rect(FX.flashC, 0, 0, W, H); ctx.globalAlpha = 1; }
  }
  function paint() {
    const sx = FX.shakeA ? (Math.random() - 0.5) * 2 * FX.shakeA : 0, sy = FX.shakeA ? (Math.random() - 0.5) * 2 * FX.shakeA : 0;
    ctx.setTransform(scale, 0, 0, scale, sx * scale, sy * scale);
    ctx.globalAlpha = 1;
    game.draw();
    ctx.globalAlpha = 1;
    fxDraw();
  }
  // 끝난 뒤에도 꽃가루·파편은 마저 움직이게
  function afterglow(t) {
    if (phase !== 'over') return;
    const dt = Math.max(0, Math.min((t - last) / 1000, 0.05)); last = t;
    fxUpdate(dt); paint();
    if (FX.conf.length || FX.parts.length || FX.pops.length || FX.banner) raf = requestAnimationFrame(afterglow);
  }

  function overlay(html, buttons) {
    const o = $('miniOverlay');
    o.innerHTML = html;
    buttons.forEach(([label, fn, sub]) => {
      const b = document.createElement('button');
      b.textContent = label; if (sub) b.className = 'sub';
      b.onclick = fn; o.appendChild(b);
    });
    o.classList.remove('hidden');
  }
  const medalHtml = (n) => `<div class="medals big">${[1, 2, 3].map(i => `<i class="m${i}${n >= i ? ' on' : ''}"></i>`).join('')}</div>`;
  const fmt = (d, s) => s === null ? '-' : `${s.toLocaleString()}${d.unit}`;

  // 게임 화면을 열고 조작법을 먼저 보여준다
  function open(id, exitCb) {
    clearTimeout(overlayTimer); overlayTimer = null;
    def = GAMES.find(g => g.id === id);
    onExit = exitCb;
    phase = 'ready';
    $('miniScore').textContent = def.name;
    requestAnimationFrame(() => {
      resize();
      game = def.create(api); paint();
      readyScreen();
    });
  }
  function readyScreen() {
    clearTimeout(overlayTimer); overlayTimer = null;
    phase = 'ready';
    const b = best(def.id);
    const extra = def.readyHtml ? def.readyHtml(api) : '';
    const btns = [[def.cost ? `시작 (코인 ${def.cost}개)` : '시작 (Space)', begin]];
    (def.readyButtons ? def.readyButtons(api) : []).forEach(x => btns.push(x));
    btns.push(['게임 목록으로', exit, true]);
    overlay(`<h2>${def.name}</h2><p class="how">${def.how}</p>${extra}<p>최고 기록 ${fmt(def, b)}</p>${medalHtml(medal(def.id, b))}
      <p class="muted-l">메달 기준: 동 ${def.medals[0]} · 은 ${def.medals[1]} · 금 ${def.medals[2]}${def.unit}</p>`, btns);
  }
  const BGM_GROUP = {
    climb: 'heaven', orbit: 'heaven', stairs: 'heaven', bounce: 'heaven', chop: 'heaven', rope: 'heaven', snake: 'heaven', drill: 'heaven', curl: 'heaven', hop: 'heaven', flip: 'heaven',
    dodge: 'action', bullet: 'action', math: 'action', stars: 'action', mole: 'action', target: 'action', arrow: 'action', react: 'action', brick: 'action',
    crane: 'puzzle', gacha: 'puzzle', color: 'puzzle', stroop: 'puzzle', planet: 'puzzle', bubble: 'puzzle', stack: 'puzzle', match: 'puzzle', memory: 'puzzle', maze: 'puzzle',
    beat: null, pitch: null, // 리듬·절대음감은 자체 사운드 유지
  };
  let runT = 0;
  function begin() {
    clearTimeout(overlayTimer); overlayTimer = null;
    if (def.cost && !spend(def.cost)) {
      overlay(`<h2>코인이 없어요</h2><p>코인은 매일 ${DAILY}개씩 들어오고,<br>다른 게임에서 메달을 따면 그만큼 받아요.<br>(동 1 · 은 2 · 금 3)</p>`, [['게임 목록으로', exit], ['돌아가기', readyScreen, true]]);
      phase = 'over';
      return;
    }
    $('miniOverlay').classList.add('hidden');
    // iPhone은 기울기를 쓰려면 버튼을 누른 순간에 권한을 물어야 한다
    if (def.tilt && window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === 'function') DeviceOrientationEvent.requestPermission().catch(() => {});
    resize();
    fxReset();
    runT = 0;
    game = def.create(api);
    phase = 'run';
    const th = def.id in BGM_GROUP ? BGM_GROUP[def.id] : 'action';
    if (th && typeof Sound !== 'undefined' && Sound.bgmStart) Sound.bgmStart(th);
    last = performance.now();
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(loop);
  }
  function loop(t) {
    if (phase !== 'run') return;
    const dt = Math.max(0, Math.min((t - last) / 1000, 0.05)); last = t;
    runT += dt;
    if (typeof Sound !== 'undefined' && Sound.bgmIntensity) {
      const inten = Math.min(1, (runT / 35) * 0.65 + Math.min(1, FX.combo.n / 8) * 0.55);
      Sound.bgmIntensity(inten);
    }
    // 맞는 순간 잠깐 멈춤 / 느린 화면
    if (FX.stop > 0) FX.stop -= dt;
    else game.update(dt * (FX.slowT > 0 ? FX.slow : 1));
    fxUpdate(dt);
    paint();
    if (phase === 'run') raf = requestAnimationFrame(loop);
    else { last = performance.now(); raf = requestAnimationFrame(afterglow); }
  }
  function finish(score) {
    if (phase !== 'run') return;
    phase = 'over';
    if (typeof Sound !== 'undefined' && Sound.bgmStop) Sound.bgmStop(true);
    const b0 = best(def.id), isNew = record(def.id, score), m = medal(def.id, score);
    const line = taunt(def.id, score, b0, isNew);
    if (m) addCoins(m);
    Sound.sfx(isNew && b0 !== null ? 'win' : 'hit');
    if (isNew && b0 !== null) { fx.confetti(90); fx.banner('최고 기록!', '#ffd60a'); }
    else if (m) fx.confetti(30);
    clearTimeout(overlayTimer);
    overlayTimer = setTimeout(() => {
      if (phase !== 'over') return;
      overlay(
        `<h2>${isNew && b0 !== null ? '최고 기록!' : '끝!'}</h2>${tauntHtml(line)}<div class="code small">${fmt(def, score)}</div>${medalHtml(m)}
         <p>최고 기록 ${fmt(def, best(def.id))}</p>${m ? `<p class="coin-get">+${m} 코인 (인형뽑기용)</p>` : ''}`,
        [['다시 하기 (Space)', begin], ['게임 목록으로', exit, true]]);
    }, 450);
  }
  /* ---------- 죽을 때 멘트 ----------
     문구는 youdondy-pixel-os/lock_everest.js(안티그래비티 버전)에서 그대로 가져왔다.
     최고 기록·첫 판·반응 속도 문구만 사용자가 따로 정했다.
     우선순위: 최고 기록 > 첫 판 > 죽은 원인(구멍·낙석) > 연속 사망 > 반응 속도 > 진행도(초반·중반·후반) */
  const TAUNTS = {
    early: ['ㅋ', '벌써?', '?', '아직 동네 뒷산인데', '손가락 미끄러졌어?', '이게 어려워?'],
    mid: ['오 좀 가나 싶었는데 ㅋ', '아쉽네 ㅋㅋ', '방심했지', '태초마을 뷰 좋네요', '여기서 죽는 사람이 있네', '집중 안 하지'],
    late: ['다 와서 이걸...', '눈앞이었는데 ㅋㅋㅋ', '와 그걸 못 피하네', '어우 아까워라 ㅋㅋ', '거의 다 왔었는데'],
    streak: ['재능이 없진 않은데...', '비밀번호 알려줄까? ㅋㅋ', '손 풀렸지? 이제 진짜 해', '포기하는 것도 용기야'],
    hole: ['구멍을 못 보네 ㅋ', '어디로 떨어지는 거야'],
    falling: ['머리 조심하라고 ㅋㅋ', '정통으로 맞았네 ㅋ'],
  };
  const NEW_BEST = '오 좀 치네 ㅋ', FIRST = '첫 판이니 그럴 수 있지';
  const PER_GAME = { react: ['거북이도 이거보단 빠름'] };
  const CLIMB_ONLY = ['아직 동네 뒷산인데', '태초마을 뷰 좋네요', '비밀번호 알려줄까? ㅋㅋ'];
  const LOCK_ONLY = ['비밀번호 알려줄까? ㅋㅋ'];
  const streak = {};
  let lastTaunt = '';
  function taunt(id, score, prevBest, isNew, opts) {
    opts = opts || {};
    const d = GAMES.find(g => g.id === id);
    streak[id] = isNew ? 0 : (streak[id] || 0) + 1;
    if (isNew && prevBest !== null) return NEW_BEST;
    if (prevBest === null) return FIRST;
    const gold = d.medals[2];
    const prog = d.lower ? gold / Math.max(score, 1) : score / gold;   // 금메달 기준 진행도
    let pool;
    if (opts.cause === 'hole' && Math.random() < 0.55) pool = TAUNTS.hole;
    else if (opts.cause === 'falling' && Math.random() < 0.55) pool = TAUNTS.falling;
    else if (streak[id] >= 4 && Math.random() < 0.38) pool = TAUNTS.streak;
    else if (PER_GAME[id] && Math.random() < 0.5) pool = PER_GAME[id];
    else pool = prog >= 0.68 ? TAUNTS.late : prog >= 0.28 ? TAUNTS.mid : TAUNTS.early;
    let cand = pool.filter(t => t !== lastTaunt && (id === 'climb' || !CLIMB_ONLY.includes(t)) && (opts.lock || !LOCK_ONLY.includes(t)));
    if (!cand.length) cand = TAUNTS.early.filter(t => t !== lastTaunt && !CLIMB_ONLY.includes(t));
    lastTaunt = cand[Math.floor(Math.random() * cand.length)];
    return lastTaunt;
  }
  const tauntHtml = (s) => `<p class="taunt">${s}</p>`;

  function exit() { clearTimeout(overlayTimer); overlayTimer = null; phase = 'off'; cancelAnimationFrame(raf); if (typeof Sound !== 'undefined' && Sound.bgmStop) Sound.bgmStop(false); onExit && onExit(); }

  const api = {
    get W() { return W; }, get H() { return H; },
    get ctx() { return ctx; }, fx,
    rect, rrect, box, circle, ellipse, poly, text, hero, heroNote, end: finish,
    score: (s) => { $('miniScore').textContent = s; },
    // 결과 화면을 게임이 직접 그릴 때 (인형뽑기)
    popup: (html, buttons) => { phase = 'over'; if (typeof Sound !== 'undefined' && Sound.bgmStop) Sound.bgmStop(true); clearTimeout(overlayTimer); overlayTimer = setTimeout(() => { if (phase === 'over') overlay(html, buttons); }, 350); },
    again: () => begin(), ready: () => readyScreen(), exit: () => exit(),
    coins, addCoins, record: (sc) => record(def.id, sc), taunt, tauntHtml: (t) => tauntHtml(t), medalHtml,
  };

  /* ---------- 게임 1: 탑 쌓기 ---------- */
  const stack = {
    id: 'stack', name: '탑 쌓기', how: '탭: 움직이는 블록을 내려놓기<br>어긋난 만큼 잘려 나가요', unit: '층', medals: [10, 20, 35], color: '#ff9f0a',
    icon: ['........', '..XXXX..', '..XXXX..', '.XXXXX..', '.XXXXX..', 'XXXXXXX.', 'XXXXXXX.', '........'],
    create(a) {
      const BH = 10, baseY = a.H - 50;
      const blocks = [{ x: a.W / 2 - 40, w: 80 }];
      let mover, speed, cam = 0, falling = [], flash = 0, dead = 0, streak = 0;
      const fx = a.fx;
      const col = (i) => `hsl(${(i * 23) % 360} 75% 62%)`;
      function next() {
        const top = blocks[blocks.length - 1];
        const left = Math.random() < 0.5;
        mover = { x: left ? 0 : a.W - top.w, w: top.w, dir: left ? 1 : -1 };
        speed = Math.min(220, 92 + blocks.length * 4.8);
      }
      next();
      return {
        down() {
          if (dead) return;
          const top = blocks[blocks.length - 1], i = blocks.length;
          const L = Math.max(mover.x, top.x), R = Math.min(mover.x + mover.w, top.x + top.w);
          if (R - L <= 0) { falling.push({ x: mover.x, w: mover.w, y: 0, vy: 0, i }); dead = 0.01; fx.shake(3, 0.3); return; }
          const yy = baseY - i * BH + cam;
          if (Math.abs(mover.x - top.x) < 2.5) {
            streak++; const cn = fx.combo();
            let w = top.w;
            if (streak % 3 === 0) { w = Math.min(80, w + 9); fx.pop('블록 확장!', a.W / 2, yy - 18, '#34c759', 15); fx.flash('#ffffff', 0.16); fx.confetti(25); fx.hitstop(35); }
            blocks.push({ x: Math.max(0, Math.min(a.W - w, top.x - (w - top.w) / 2)), w }); flash = 0.6;
            if (Sound.sfxOn) Sound.tone(523 * Math.pow(1.09, Math.min(cn, 12) - 1), 0.12); else Sound.sfx('perfect');
            fx.burst(top.x + top.w / 2, yy + BH / 2, ['#ffffff', '#ffd60a', col(i)], 14, 80); fx.pop(cn >= 3 ? `완벽 ×${cn}!` : '완벽!', a.W / 2, yy - 6, '#ffd60a', 13);
          }
          else {
            Sound.sfx('tap'); streak = 0; fx.comboReset(); fx.shake(0.8, 0.12);
            blocks.push({ x: L, w: R - L });
            const cx = mover.x < top.x ? mover.x : R, cw = mover.w - (R - L);
            falling.push({ x: cx, w: cw, y: 0, vy: 0, i });
          }
          a.score(`${blocks.length - 1}층`);
          if ((blocks.length - 1) % 10 === 0) { fx.banner(`${blocks.length - 1}층!`, '#ffd60a'); fx.confetti(40); Sound.sfx('win'); }
          next();
        },
        update(dt) {
          if (dead) { dead += dt; if (dead > 0.38) a.end(blocks.length - 1); }
          else {
            mover.x += mover.dir * speed * dt;
            if (mover.x < 0) { mover.x = 0; mover.dir = 1; }
            if (mover.x + mover.w > a.W) { mover.x = a.W - mover.w; mover.dir = -1; }
          }
          const target = Math.max(0, (blocks.length - 14) * BH);
          cam += (target - cam) * Math.min(1, dt * 9);
          falling.forEach(f => { f.vy += 600 * dt; f.y += f.vy * dt; });
          flash = Math.max(0, flash - dt);
        },
        draw() {
          const g = ctx.createLinearGradient(0, 0, 0, a.H);
          g.addColorStop(0, '#fff6d6'); g.addColorStop(1, '#ffe08a');
          ctx.fillStyle = g; ctx.fillRect(0, 0, a.W, a.H);
          const y = (i) => baseY - i * BH + cam;
          rect('#a07850', 0, baseY + BH + cam, a.W, a.H);
          rect('#6cc24a', 0, baseY + BH + cam, a.W, 4);
          const blk = (c, x, yy, w) => { box(c, x, yy, w, BH - 1); rrect('rgba(255,255,255,.35)', x + 1.5, yy + 1, w - 3, 2, 1); };
          blocks.forEach((b, i) => blk(col(i), b.x, y(i), b.w));
          falling.forEach(f => blk(col(f.i), f.x, y(f.i) + f.y, f.w));
          if (!dead) blk(col(blocks.length), mover.x, y(blocks.length), mover.w);
          if (flash > 0) text('완벽!', a.W / 2, y(blocks.length) - 14, 14);
          if (blocks.length === 1 && !dead) text('탭해서 내려놓기', a.W / 2, baseY + BH + 26 + cam, 11, '#fff');
        },
      };
    },
  };

  /* ---------- 게임 2: 중력 반전 ---------- */
  const flip = {
    id: 'flip', name: '중력 반전', how: '탭: 바닥 ↔ 천장으로 뒤집기<br>가시를 피하세요', unit: 'm', medals: [150, 350, 700], color: '#8f7cf7',
    icon: ['XXXXXXXX', '.X..X...', '........', '...XX...', '...XX...', '........', '..X..X..', 'XXXXXXXX'],
    readyHtml: (a) => `<p class="muted-l">${a.heroNote()}</p>`,
    create(a) {
      const top = Math.round(a.H * 0.3), bot = Math.round(a.H * 0.7), S = 9;
      const p = { x: 40, y: bot - S, vy: 0, g: 1, on: true };
      let spikes = [], dist = 0, speed = 95, next = 160, dead = 0, trail = [], coins = [], bonus = 0, nextCoin = 300, shield = false, shields = [], nextShield = 650, fever = 0;
      const fx = a.fx, total = () => Math.floor(dist / 10) + bonus;
      return {
        down() { if (!dead && p.on) { p.g *= -1; p.on = false; fx.burst(p.x + S / 2, p.g < 0 ? bot : top, '#c9c0ff', 5, 50); Sound.sfx('flip'); } },
        update(dt) {
          if (dead) { dead += dt; if (dead > 0.38) a.end(total()); return; }
          fever = Math.max(0, fever - dt);
          speed = Math.min(235, (118 + dist * 0.032) * (fever > 0 ? 1.35 : 1));
          const dx = speed * dt; dist += dx;
          if (dist >= next) {
            spikes.push({ x: a.W + 5, w: 10 + Math.random() * 18, side: Math.random() < 0.5 ? 'top' : 'bot' });
            next = dist + 62 + speed * 0.44 + Math.random() * 58;
          }
          spikes.forEach(s => { s.x -= dx; });
          spikes = spikes.filter(s => s.x + s.w > -5 && !s.gone);
          p.vy += 1450 * p.g * dt; p.y += p.vy * dt;
          if (p.g > 0 && p.y >= bot - S) { if (!p.on) fx.burst(p.x + S / 2, bot, '#c9c0ff', 4, 40); p.y = bot - S; p.vy = 0; p.on = true; }
          if (p.g < 0 && p.y <= top) { if (!p.on) fx.burst(p.x + S / 2, top, '#c9c0ff', 4, 40); p.y = top; p.vy = 0; p.on = true; }
          trail.push({ x: p.x, y: p.y }); if (trail.length > 8) trail.shift();
          trail.forEach(t => { t.x -= dx; });
          for (const s of spikes) {
            const sy = s.side === 'bot' ? bot - 7 : top, sh = 7;
            if (p.x + S - 2 > s.x + 2 && p.x + 2 < s.x + s.w - 2 && p.y + S - 1 > sy && p.y + 1 < sy + sh) {
              if (fever > 0 || shield) {
                if (fever <= 0) shield = false;
                s.gone = true; bonus += 4;
                fx.hitstop(45); fx.shake(3.5, 0.25); fx.burst(s.x + s.w / 2, sy + 4, ['#ff5c8a', '#7cc8ff', '#ffd60a'], 16, 110);
                fx.pop(fever > 0 ? '분쇄! +4m' : '실드 방어!', p.x + 14, p.y - 8, '#7cc8ff', 13); Sound.sfx('bomb'); continue;
              }
              dead = 0.01; fx.shake(3.5, 0.35); fx.flash('#ff5c8a', 0.2); fx.burst(p.x + S / 2, p.y + S / 2, ['#ffcc00', '#ff5c8a'], 18, 95); break;
            }
            if (!s.near && s.x + s.w < p.x && s.x + s.w > p.x - 6 && ((s.side === 'bot' && p.y + S > bot - 16) || (s.side === 'top' && p.y < top + 16))) { s.near = true; bonus += 2; fx.pop('아슬! +2m', p.x + 20, p.y, '#ff8aa8', 11); }
          }
          if (dist >= nextCoin) { nextCoin = dist + 150 + Math.random() * 180; const side = Math.random() < 0.5; coins.push({ x: a.W + 5, y: side ? bot - 16 : top + 10, t: 0 }); }
          if (dist >= nextShield) { nextShield = dist + 680 + Math.random() * 400; shields.push({ x: a.W + 5, y: (top + bot) / 2, t: 0 }); }
          coins.forEach(c => { c.x -= dx; c.t += dt; });
          coins = coins.filter(c => {
            if (Math.abs(c.x - (p.x + S / 2)) < 8 && Math.abs(c.y - (p.y + S / 2)) < 10) {
              bonus += 5; const n = fx.combo();
              fx.pop(`+5m${n > 1 ? ' ×' + n : ''}`, c.x, c.y - 6, '#ffd60a', 12); fx.burst(c.x, c.y, '#ffd60a', 10, 70); Sound.sfx('coin');
              if (n === 5) { fever = 3.5; fx.banner('무적 피버!', '#ffd60a'); fx.flash('#ffd60a', 0.22); Sound.sfx('win'); }
              return false;
            }
            return c.x > -10;
          });
          shields.forEach(sh => { sh.x -= dx; sh.t += dt; });
          shields = shields.filter(sh => {
            if (Math.hypot(sh.x - (p.x + S / 2), sh.y - (p.y + S / 2)) < 12) {
              shield = true; fx.pop('실드 장착!', sh.x, sh.y - 10, '#7cc8ff', 13); fx.burst(sh.x, sh.y, '#7cc8ff', 12, 80); Sound.sfx('coin'); return false;
            }
            return sh.x > -10;
          });
          a.score(`${total()}m${fever > 0 ? ' 🔥' : ''}`);
        },
        draw() {
          rect(fever > 0 ? '#38225c' : '#241d3f', 0, 0, a.W, a.H);
          rect(fever > 0 ? '#513182' : '#3a2f66', 0, top, a.W, bot - top);
          for (let x = -(dist * 0.5 % 20); x < a.W; x += 20) { rrect('#4a3d80', x, top + 8, 2, bot - top - 16, 1); }
          rect(fever > 0 ? '#ffd60a' : '#c9c0ff', 0, top - 3, a.W, 3); rect(fever > 0 ? '#ffd60a' : '#c9c0ff', 0, bot, a.W, 3);
          spikes.forEach(s => {
            ctx.fillStyle = '#ff5c8a'; ctx.beginPath();
            for (let x = s.x; x < s.x + s.w - 1; x += 6) {
              if (s.side === 'bot') { ctx.moveTo(x, bot); ctx.lineTo(x + 3, bot - 8); ctx.lineTo(x + 6, bot); }
              else { ctx.moveTo(x, top); ctx.lineTo(x + 3, top + 8); ctx.lineTo(x + 6, top); }
            }
            ctx.fill();
          });
          coins.forEach(c => { const w = Math.abs(Math.cos(c.t * 5)) * 4 + 0.6; ellipse('#ffd60a', c.x, c.y, w, 4.5); ellipse('#fff3b0', c.x - w * 0.3, c.y - 1.2, w * 0.35, 1.4); });
          shields.forEach(sh => { const sy = sh.y + Math.sin(sh.t * 6) * 2; circle('rgba(124,200,255,.3)', sh.x, sy, 8); circle('#3a9bff', sh.x, sy, 5); circle('#fff', sh.x - 1.5, sy - 1.5, 1.5); });
          trail.forEach((t, i) => circle(fever > 0 ? `rgba(255,214,10,${i / 9})` : `rgba(255,204,0,${i / 14})`, t.x + S / 2, t.y + S / 2, S / 2 - 1));
          if (shield || fever > 0) { circle(fever > 0 ? 'rgba(255,214,10,.32)' : 'rgba(124,200,255,.35)', p.x + S / 2, p.y + S / 2, 10); }
          a.hero(p.x + S / 2, p.y + S / 2, { size: 12, flipY: p.g < 0, shadow: false, tint: dead ? '#ff5c8a' : fever > 0 ? '#ffd60a' : '#ffcc00', shade: dead ? '#c93a64' : '#e0a800' });
          if (dist < 200) text('탭하면 위아래가 뒤집혀요', a.W / 2, top - 16, 11, '#fff');
        },
      };
    },
  };

  /* ---------- 게임 3: 반응 속도 ---------- */
  const react = {
    id: 'react', name: '반응 속도', how: '빨간 화면에서 기다리다가<br>초록색이 되는 순간 탭 (5번)', unit: 'ms', lower: true, medals: [350, 290, 240], color: '#4cd964',
    icon: ['...XX...', '..XXXX..', '.X.XX.X.', 'X..XX..X', 'X...XX.X', '.X....X.', '..XXXX..', '........'],
    create(a) {
      const N = 5, times = [];
      let st = 'wait', t = 1 + Math.random() * 2.5, goAt = 0, shown = false, msg = '';
      function nextRound() { st = 'wait'; t = 1 + Math.random() * 2.5; shown = false; }
      return {
        down() {
          if (st === 'wait') { st = 'early'; t = 1.1; Sound.sfx('pop'); a.fx.shake(2, 0.2); a.fx.comboReset(); }
          else if (st === 'go' && shown) {
            const ms = Math.round(performance.now() - goAt);
            times.push(ms); msg = `${ms}ms`; st = 'show'; t = 0.9; Sound.sfx(ms < 250 ? 'coin' : 'tap');
            const word = ms < 200 ? '번개!' : ms < 250 ? '빠름!' : ms < 330 ? '좋아요' : '느림…', col = ms < 250 ? '#34c759' : ms < 330 ? '#ff9f0a' : '#ff5c5c';
            a.fx.pop(word, a.W / 2, a.H / 2 - 34, col, ms < 250 ? 18 : 13); if (ms < 250) { a.fx.burst(a.W / 2, a.H / 2, ['#34c759', '#ffd60a', '#ffffff'], 18, 110); a.fx.combo(); } else a.fx.comboReset();
            a.score(`${times.length}/${N}`);
          }
        },
        update(dt) {
          t -= dt;
          if (st === 'wait' && t <= 0) st = 'go';
          else if (st === 'early' && t <= 0) nextRound();
          else if (st === 'show' && t <= 0) {
            if (times.length >= N) { st = 'done'; a.end(Math.round(times.reduce((s, v) => s + v, 0) / N)); }
            else nextRound();
          }
        },
        draw() {
          const bg = { wait: '#ff6b6b', go: '#4cd964', early: '#ffcc00', show: '#ffffff', done: '#ffffff' }[st];
          rect(bg, 0, 0, a.W, a.H);
          const cy = a.H / 2;
          if (st === 'go' && !shown) { shown = true; goAt = performance.now(); }
          if (st === 'wait') { text('기다리세요…', a.W / 2, cy, 16, '#fff'); text('초록색이 되면 탭', a.W / 2, cy + 22, 11, '#fff'); }
          if (st === 'go') text('지금 탭!', a.W / 2, cy, 22);
          if (st === 'early') { text('너무 빨랐어요', a.W / 2, cy, 16); text('이번 판은 다시 해요', a.W / 2, cy + 22, 11); }
          if (st === 'show' || st === 'done') text(msg, a.W / 2, cy, 24);
          for (let i = 0; i < N; i++) circle(i < times.length ? INK : 'rgba(255,255,255,.85)', a.W / 2 - 30 + i * 15, cy + 54, 4.5);
        },
      };
    },
  };

  /* ---------- 게임 4: 징검다리 ---------- */
  const hop = {
    id: 'hop', name: '징검다리', how: '꾹 누르고 있다가 떼기<br>오래 누를수록 멀리 뛰어요', unit: '칸', medals: [8, 16, 28], color: '#5ac8fa',
    icon: ['........', '........', '.....X..', '....XXX.', '........', '........', 'XXX..XXX', '........'],
    readyHtml: (a) => `<p class="muted-l">${a.heroNote()}</p>`,
    create(a) {
      const wy = Math.round(a.H * 0.66);
      const stones = [{ x: 20, w: 34 }];
      let score = 0, st = 'idle', power = 0, cam = 0, fly = null, px = 32, py = wy - 10, sink = 0, waves = 0;
      const fx = a.fx;
      function addStone() {
        const last = stones[stones.length - 1];
        const gap = 22 + Math.random() * (30 + Math.min(score, 20) * 1.5);
        const w = Math.max(12, 26 - score * 0.5 + Math.random() * 6);
        const r = Math.random();
        stones.push({ x: last.x + last.w + gap, w, gold: r < 0.16, spring: r >= 0.16 && r < 0.28 });
      }
      for (let i = 0; i < 4; i++) addStone();
      return {
        down() { if (st === 'idle') { st = 'charge'; power = 0; } },
        up() {
          if (st !== 'charge') return;
          const d = 10 + power * 110;
          fly = { x0: px, x1: px + d, t: 0 }; st = 'fly'; Sound.sfx('jump');
        },
        update(dt) {
          waves += dt;
          if (st === 'charge') power = Math.min(1, power + dt * 1.25);
          if (st === 'fly') {
            fly.t += dt / 0.33;
            const k = Math.min(1, fly.t);
            px = fly.x0 + (fly.x1 - fly.x0) * k;
            py = wy - 10 - Math.sin(Math.PI * k) * (18 + (fly.x1 - fly.x0) * 0.25);
            if (k >= 1) {
              const on = stones.findIndex(s => px + 3 >= s.x && px - 3 <= s.x + s.w);
              if (on < 0) { st = 'sink'; sink = 0; fx.burst(px - cam, wy, ['#ffffff', '#7cc4f2'], 16, 80); fx.shake(1.5, 0.2); }
              else {
                st = 'idle'; Sound.sfx('tap');
                const passed = stones.slice(0, on).length;
                if (passed > 0) {
                  const s0 = stones[on], center = Math.abs(px - (s0.x + s0.w / 2)) < 3;
                  score += passed;
                  if (s0.gold) { score += 2; fx.pop('황금 돌판! +2', px - cam, py - 32, '#ffd60a', 14); fx.confetti(22); Sound.sfx('win'); }
                  if (center) { score++; const n = fx.combo(); fx.pop(`정중앙! +1${n > 1 ? ' ×' + n : ''}`, px - cam, py - 20, '#ffd60a', 12); fx.burst(px - cam, wy - 2, ['#ffd60a', '#ffffff'], 12, 70); Sound.sfx('perfect'); }
                  else { fx.comboReset(); fx.burst(px - cam, wy, '#c4c4c4', 6, 45); }
                  if (passed > 1) fx.pop(`${passed}칸 점프!`, px - cam, py - 42, '#ffffff', 12);
                  const doSpring = s0.spring;
                  stones.splice(0, passed); a.score(`${score}칸`); while (stones.length < 5) addStone();
                  if (doSpring && stones[2]) {
                    const dst = stones[2].x + stones[2].w / 2;
                    fly = { x0: px, x1: dst, t: 0 }; st = 'fly';
                    fx.banner('슈퍼 점프!', '#ff5c8a'); fx.burst(px - cam, wy, ['#ff5c8a', '#ffd60a'], 16, 90); Sound.sfx('win');
                  }
                }
              }
            }
          }
          if (st === 'sink') { sink += dt; py += 30 * dt; if (sink > 0.6) { st = 'done'; a.end(score); } }
          cam += ((px - 40) - cam) * Math.min(1, dt * 5);
        },
        draw() {
          const g = ctx.createLinearGradient(0, 0, 0, wy);
          g.addColorStop(0, '#bfe9ff'); g.addColorStop(1, '#eaf8ff');
          ctx.fillStyle = g; ctx.fillRect(0, 0, a.W, wy);
          rect('#3a8fd6', 0, wy, a.W, a.H - wy);
          for (let x = -((cam + waves * 12) % 24); x < a.W; x += 24) rrect('#7cc4f2', x, wy + 8 + Math.sin(x + waves) * 1, 10, 2, 1);
          stones.forEach(s => {
            const c1 = s.gold ? '#e0a800' : s.spring ? '#ff5c8a' : '#9a9a9a';
            const c2 = s.gold ? '#ffd60a' : s.spring ? '#ff9ec7' : '#c4c4c4';
            ellipse('rgba(0,0,0,.18)', s.x - cam + s.w / 2, wy + 3, s.w / 2 + 1, 3);
            ellipse(c1, s.x - cam + s.w / 2, wy, s.w / 2, 4.5);
            ellipse(c2, s.x - cam + s.w / 2 - 1, wy - 1.5, s.w / 2 - 3, 2);
          });
          const x = px - cam;
          if (st !== 'sink' && st !== 'done' || sink < 0.3) {
            const sq = st === 'charge' ? power * 0.28 : 0;
            ellipse('rgba(0,0,0,.15)', x, wy - 1, 5.5 + sq * 5, 1.5);
            a.hero(x, py - 5 + sq * 8, { size: 15, sx: 1 + sq, sy: 1 - sq * 0.7, shadow: false, tint: '#34c759', shade: '#2aa84a' });
          } else { ellipse('#ffffff', x, wy, 7, 2); ellipse('#bfe6ff', x, wy, 4, 1.2); }
          if (st === 'charge') {
            rrect('rgba(255,255,255,.9)', x - 15, py - 24, 30, 5, 2.5);
            rrect(power > 0.85 ? '#ff5c8a' : '#4cd964', x - 15, py - 24, Math.max(5, 30 * power), 5, 2.5);
          }
          if (score === 0 && st === 'idle') text('꾹 누르고 떼기', a.W / 2, wy - 60, 11);
        },
      };
    },
  };

  const climb = {
    id: 'climb', name: '8848', how: '탭: 점프<br>해발 0m에서 에베레스트 정상까지', unit: 'm', medals: [3000, 6000, 8848], color: '#4f8ef7', external: true,
    icon: ['....X...', '....XX..', '....X...', '...XX...', '..XXXX..', '.XXXXXX.', 'XXXXXXXX', '........'],
  };

  const GAMES = [climb, stack, flip, react, hop];
  // 다른 파일의 게임을 목록에 넣는다. order가 작을수록 앞
  function register(d) { GAMES.push(d); GAMES.sort((a, b) => (a.order ?? 50) - (b.order ?? 50)); }
  climb.order = 0;
  return { setup, open, exit, GAMES, register, best, record, medal, totalMedals, taunt, tauntHtml, coins, addCoins, get phase() { return phase; } };
})();
