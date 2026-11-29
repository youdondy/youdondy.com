/* 조작이 다양한 미니게임: 운석 피하기(기울기·방향키·끌기), 별 모으기(기울기 2방향), 화살표 러시(스와이프·방향키), 순서 기억(탭)
   운석 피하기와 별 모으기는 인형뽑기에서 고른 캐릭터로 플레이한다 */
(() => {
  const INK = '#1a1a1a';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // 기울기·방향키·끌기를 하나로 합친 입력. x, y는 -1 ~ 1
  function makeInput() {
    const keys = {};
    const s = { x: 0, y: 0, tiltX: null, tiltY: null, drag: null };
    s.key = (code, down) => { keys[code] = down; };
    s.tilt = (g, b) => { s.tiltX = clamp(g / 22, -1, 1); s.tiltY = clamp((b - 35) / 22, -1, 1); };
    s.move = (x, y, pressed) => { s.drag = pressed ? { x, y } : null; };
    s.read = (px, py) => {
      const kx = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0), ky = (keys.ArrowDown ? 1 : 0) - (keys.ArrowUp ? 1 : 0);
      if (kx || ky) return [kx, ky];
      if (s.drag) return [clamp((s.drag.x - px) / 12, -1, 1), clamp((s.drag.y - py) / 12, -1, 1)];
      if (s.tiltX !== null) return [s.tiltX, s.tiltY];
      return [0, 0];
    };
    return s;
  }
  // 공용 a.hero()로 통일해 장착 인형 고유 오라·잔상까지 그대로 적용
  const drawHero = (a, x, y) => a.hero(x, y, { size: 16 });
  const heroNote = () => {
    const d = window.Dolls && Dolls.avatar();
    return d ? `내 캐릭터: ${d.name} (${d.fxName || '효과 적용'})` : '인형뽑기에서 뽑은 인형으로도 할 수 있어요';
  };

  /* ---------- 운석 피하기 ---------- */
  Mini.register({
    id: 'dodge', order: 70, name: '운석 피하기', how: '폰을 기울이거나 ← → 키, 또는 손가락으로 끌어서<br>떨어지는 운석을 피하세요', unit: '초', medals: [20, 40, 60], color: '#2b2d42', tilt: true,
    icon: ['......X.', '.....XX.', '....XX..', '..XXX...', '.XXXX...', '.XXX....', '........', '...XX...'],
    readyHtml: () => `<p class="muted-l">${heroNote()}</p>`,
    create(a) {
      const W = a.W, H = a.H, inp = makeInput();
      const p = { x: W / 2, y: H - 70 };
      const fx = a.fx; let picks = [], nextPick = 5, shield = false, inv = 0, bonus = 0;
      let rocks = [], t = 0, next = 0.6, dead = 0, target = null, stars = Array.from({ length: 40 }, () => ({ x: Math.random() * W, y: Math.random() * H, s: 10 + Math.random() * 40 }));
      return {
        key: inp.key, tilt: inp.tilt,
        // 손가락 쪽으로 따라가되, 순간이동은 못 하게 속도를 제한한다
        move(x, y, pressed) { target = pressed ? clamp(x, 10, W - 10) : null; },
        down(x) { if (x !== undefined) target = clamp(x, 10, W - 10); },
        up() { target = null; },
        update(dt) {
          if (dead) { dead += dt; if (dead > 0.6) a.end(Math.floor(t) + bonus); return; }
          t += dt;
          const [ix] = inp.read(p.x, p.y);
          if (target !== null && !ix) p.x += clamp(target - p.x, -210 * dt, 210 * dt);
          else p.x = clamp(p.x + ix * 185 * dt, 10, W - 10);
          next -= dt;
          if (next <= 0) {
            const r = 5 + Math.random() * (6 + Math.min(10, t / 3.5));
            rocks.push({ x: Math.random() * W, y: -20, r, vy: 105 + Math.min(165, t * 3.6) + Math.random() * 45, vx: (Math.random() - 0.5) * 36, spin: 0 });
            next = Math.max(0.13, 0.46 - t * 0.0085) * (0.65 + Math.random() * 0.7);
          }
          rocks.forEach(r => { r.y += r.vy * dt; r.x += r.vx * dt; r.spin += dt; });
          rocks = rocks.filter(r => r.y < H + 30);
          inv = Math.max(0, inv - dt);
          for (const r of rocks) {
            const d = Math.hypot(r.x - p.x, r.y - p.y);
            if (d < r.r + 6) {
              if (inv > 0) continue;
              if (shield) { shield = false; inv = 1; r.y = H + 40; fx.burst(p.x, p.y, ['#7cc8ff', '#8a7a6a', '#ffffff'], 18, 110); fx.shake(3, 0.3); fx.pop('막았다!', p.x, p.y - 20, '#7cc8ff', 13); Sound.sfx('bomb'); continue; }
              dead = 0.01; fx.shake(4, 0.4); fx.burst(p.x, p.y, ['#ff6b4a', '#ffd60a', '#8a7a6a'], 22, 120); break;
            }
            // 스치듯 피하면 보너스 + 콤보 음정 상승
            if (!r.near && r.y > p.y && d < r.r + 16) { r.near = true; bonus++; const n = fx.combo(); fx.pop(`아슬! +1초${n > 1 ? ' ×' + n : ''}`, p.x, p.y - 22, '#ffd60a', 12); if (Sound.sfxOn) Sound.tone(520 * Math.pow(1.07, Math.min(n, 12)), 0.06); }
          }
          // 아이템: 실드(한 번 막아 줌), 슬로우(잠깐 느려짐)
          nextPick -= dt;
          if (nextPick <= 0) { picks.push({ type: Math.random() < 0.5 ? 'shield' : 'slow', x: 16 + Math.random() * (W - 32), y: -10, t: 0 }); nextPick = 6 + Math.random() * 4; }
          picks.forEach(q => { q.y += 60 * dt; q.t += dt; });
          picks = picks.filter(q => {
            if (Math.hypot(q.x - p.x, q.y - p.y) < 12) {
              if (q.type === 'shield') { shield = true; fx.pop('실드!', p.x, p.y - 24, '#7cc8ff', 14); }
              else { fx.slowmo(0.4, 2.5); fx.flash('#a5d8ff', 0.2); fx.banner('슬로우!', '#a5d8ff'); }
              fx.burst(q.x, q.y, '#ffffff', 10, 70); Sound.sfx('coin'); return false;
            }
            return q.y < H + 10;
          });
          stars.forEach(s => { s.y += s.s * dt; if (s.y > H) { s.y = 0; s.x = Math.random() * W; } });
          a.score(`${Math.floor(t) + bonus}초`);
        },
        draw() {
          const ctx = a.ctx;
          a.rect('#0d1026', 0, 0, W, H);
          stars.forEach(s => a.circle(s.s > 35 ? '#fff' : '#6b6f99', s.x, s.y, s.s > 35 ? 0.9 : 0.6));
          rocks.forEach(r => {
            a.poly('rgba(255,159,10,.45)', [r.x - r.r * 0.8, r.y - r.r * 0.3, r.x, r.y - r.r * 3, r.x + r.r * 0.8, r.y - r.r * 0.3]);
            a.poly('rgba(255,214,10,.6)', [r.x - r.r * 0.45, r.y - r.r * 0.5, r.x, r.y - r.r * 2, r.x + r.r * 0.45, r.y - r.r * 0.5]);
            a.circle('#8a7a6a', r.x, r.y, r.r);
            ctx.fillStyle = '#6e6052'; ctx.beginPath(); ctx.arc(r.x, r.y, r.r, -0.3, Math.PI * 0.7); ctx.closePath(); ctx.fill();
            a.circle('#5e5248', r.x - r.r * 0.35, r.y - r.r * 0.25, r.r * 0.22);
          });
          picks.forEach(q => { const y = q.y + Math.sin(q.t * 6) * 1.5; a.circle('rgba(255,255,255,.2)', q.x, y, 9); if (q.type === 'shield') { a.circle('#3a9bff', q.x, y, 6); a.circle('#cfe8ff', q.x - 1.5, y - 1.5, 2); } else { a.circle('#a5d8ff', q.x, y, 6); a.rrect('#1d3a6b', q.x - 0.6, y - 4, 1.2, 4, 0.6); a.rrect('#1d3a6b', q.x - 0.6, y - 0.6, 3, 1.2, 0.6); } });
          if (shield || inv > 0) { a.ctx.globalAlpha = inv > 0 ? 0.25 + 0.25 * Math.sin(performance.now() / 50) : 0.35; a.circle('#7cc8ff', p.x, p.y, 13); a.ctx.globalAlpha = 1; }
          if (!dead || Math.floor(dead * 20) % 2) drawHero(a, p.x, p.y);
          a.ellipse('#3a3f6b', W / 2, H + 60, W, 100); a.ellipse('#4a508a', W * 0.3, H - 30, 14, 4); a.ellipse('#4a508a', W * 0.75, H - 18, 10, 3);
          if (t < 2.5) a.text('기울이기 · ← → · 끌기', W / 2, H - 22, 11, '#fff');
        },
      };
    },
  });

  /* ---------- 별 모으기 ---------- */
  Mini.register({
    id: 'stars', order: 71, name: '별 모으기', how: '폰을 앞뒤좌우로 기울이거나 방향키, 끌기로 움직여<br>30초 동안 별을 모으세요. 가시에 닿으면 끝', unit: '개', medals: [10, 20, 30], color: '#e8a400', tilt: true,
    icon: ['...XX...', '...XX...', 'XXXXXXXX', '.XXXXXX.', '..XXXX..', '.XXXXXX.', '.XX..XX.', 'X......X'],
    readyHtml: () => `<p class="muted-l">${heroNote()}</p>`,
    create(a) {
      const W = a.W, H = a.H, inp = makeInput(), top = 64, bot = H - 20;
      const p = { x: W / 2, y: (top + bot) / 2, vx: 0, vy: 0 };
      let time = 30, got = 0, dead = 0, star = null, spikes = [], nextSpike = 0, sparks = [], magnet = 0, mag = null, nextMag = 8;
      const fx = a.fx;
      const newStar = () => ({ x: 16 + Math.random() * (W - 32), y: top + 16 + Math.random() * (bot - top - 32) });
      star = newStar();
      const addSpike = () => {
        const side = Math.random() < 0.5;
        spikes.push({ x: side ? 10 : W - 10, y: top + 10 + Math.random() * (bot - top - 20), vx: (side ? 1 : -1) * (40 + Math.random() * 30), vy: (Math.random() - 0.5) * 70 });
      };
      addSpike();
      return {
        key: inp.key, tilt: inp.tilt, move: inp.move,
        update(dt) {
          if (dead) { dead += dt; if (dead > 0.6) a.end(got); return; }
          time -= dt;
          if (time <= 0) { a.end(got); return; }
          const [ix, iy] = inp.read(p.x, p.y);
          p.vx += ix * 680 * dt; p.vy += iy * 680 * dt;
          p.vx *= Math.pow(0.03, dt); p.vy *= Math.pow(0.03, dt);   // 민첩한 가속·감속
          p.x += p.vx * dt; p.y += p.vy * dt;
          if (p.x < 8 || p.x > W - 8) { p.x = clamp(p.x, 8, W - 8); p.vx *= -0.5; }
          if (p.y < top + 8 || p.y > bot - 8) { p.y = clamp(p.y, top + 8, bot - 8); p.vy *= -0.5; }
          if (magnet > 0) { star.x += (p.x - star.x) * Math.min(1, dt * 4.5); star.y += (p.y - star.y) * Math.min(1, dt * 4.5); }
          if (Math.hypot(star.x - p.x, star.y - p.y) < 13) {
            const n = fx.combo(), add = (star.gold ? 3 : 1) + (n >= 5 ? 1 : 0);
            got += add;
            if (star.gold) Sound.sfx('perfect'); else if (Sound.sfxOn) Sound.tone(480 * Math.pow(1.07, Math.min(n, 14)), 0.07); else Sound.sfx('coin');
            for (let k = 0; k < 10; k++) sparks.push({ x: star.x, y: star.y, vx: (Math.random() - 0.5) * 140, vy: (Math.random() - 0.5) * 140, t: 0.4 });
            fx.pop(`+${add}`, star.x, star.y - 10, star.gold ? '#ffd60a' : '#ffffff', star.gold ? 15 : 12);
            if (star.gold) { fx.burst(star.x, star.y, ['#ffd60a', '#ffffff'], 18, 110); fx.confetti(22); }
            star = newStar(); if (Math.random() < (n >= 5 ? 0.28 : 0.18)) star.gold = true;
          }
          nextMag -= dt;
          if (nextMag <= 0 && !mag) { mag = { x: 16 + Math.random() * (W - 32), y: top + 16 + Math.random() * (bot - top - 32), t: 0 }; nextMag = 9; }
          if (mag) { mag.t += dt; if (Math.hypot(mag.x - p.x, mag.y - p.y) < 12) { magnet = 5; mag = null; fx.banner('자석!', '#ff5c8a'); Sound.sfx('coin'); } else if (mag.t > 6) mag = null; }
          magnet = Math.max(0, magnet - dt);
          nextSpike -= dt;
          if (nextSpike <= 0 && spikes.length < 7) { addSpike(); nextSpike = 5; }
          spikes.forEach(s => {
            s.x += s.vx * dt; s.y += s.vy * dt;
            if (s.x < 6 || s.x > W - 6) s.vx *= -1;
            if (s.y < top + 6 || s.y > bot - 6) s.vy *= -1;
            if (!dead && Math.hypot(s.x - p.x, s.y - p.y) < 10) { dead = 0.01; fx.shake(3, 0.3); fx.burst(p.x, p.y, ['#ff5c8a', '#ffffff'], 16, 100); }
          });
          sparks.forEach(k => { k.x += k.vx * dt; k.y += k.vy * dt; k.t -= dt; }); sparks = sparks.filter(k => k.t > 0);
          a.score(`${got}개 · ${Math.ceil(time)}초`);
        },
        draw() {
          a.rect('#2b2152', 0, 0, W, H);
          a.rect('#3a2f6e', 4, top, W - 8, bot - top);
          for (let x = 10; x < W; x += 20) for (let y = top + 6; y < bot; y += 20) a.circle('#45397f', x, y, 1);
          const starPts = (cx, cy, R, r) => { const p = []; for (let k = 0; k < 10; k++) { const ang = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r : R; p.push(cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr); } return p; };
          const pulse = 1 + Math.sin(performance.now() / 160) * 0.12;
          a.circle('rgba(255,214,10,.25)', star.x, star.y, 10 * pulse);
          a.poly(star.gold ? '#ffb300' : '#ffd60a', starPts(star.x, star.y, (star.gold ? 9 : 7) * pulse, (star.gold ? 4 : 3.2) * pulse));
          if (star.gold) a.circle('#fff6c2', star.x, star.y, 2);
          if (mag) { const my = mag.y + Math.sin(mag.t * 6) * 1.5; a.circle('rgba(255,255,255,.2)', mag.x, my, 9); a.ctx.strokeStyle = '#ff5c8a'; a.ctx.lineWidth = 3; a.ctx.lineCap = 'butt'; a.ctx.beginPath(); a.ctx.arc(mag.x, my, 4.5, Math.PI, 0, true); a.ctx.stroke(); a.rrect('#ffffff', mag.x - 6, my, 3, 2.5, 0.5); a.rrect('#ffffff', mag.x + 3, my, 3, 2.5, 0.5); }
          if (magnet > 0) { a.ctx.strokeStyle = `rgba(255,92,138,${0.3 + 0.2 * Math.sin(performance.now() / 80)})`; a.ctx.lineWidth = 1.5; a.ctx.beginPath(); a.ctx.arc(p.x, p.y, 16, 0, Math.PI * 2); a.ctx.stroke(); }
          spikes.forEach(s => { a.poly('#ff5c8a', starPts(s.x, s.y, 7.5, 3.5)); a.circle('#ff8aa8', s.x, s.y, 3.2); a.circle('#fff', s.x - 1, s.y - 1, 1); });
          sparks.forEach(k => a.circle('#ffd60a', k.x, k.y, 1.3));
          if (!dead || Math.floor(dead * 20) % 2) drawHero(a, p.x, p.y);
          if (30 - time < 2.5) a.text('기울이기 · 방향키 · 끌기', W / 2, top + 20, 11, '#fff');
        },
      };
    },
  });

  /* ---------- 화살표 러시: 화살표 방향으로 스와이프, 빨간 화살표는 반대로 ---------- */
  Mini.register({
    id: 'arrow', order: 72, name: '화살표 러시', how: '화살표 방향으로 밀기 (방향키도 돼요)<br>빨간 화살표는 반대 방향!', unit: '개', medals: [15, 30, 45], color: '#5e5ce6',
    icon: ['...XX...', '..XXXX..', '.XXXXXX.', 'XX.XX.XX', '...XX...', '...XX...', '...XX...', '........'],
    create(a) {
      const W = a.W, H = a.H, DIRS = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'];
      let score = 0, cur = null, limit = 1.35, left = 1.35, start = null, dead = 0, ok = 0, why = '';
      const next = () => { const red = score >= 4 && Math.random() < 0.3; cur = { d: Math.floor(Math.random() * 4), red, gold: !red && score >= 2 && Math.random() < 0.18 }; limit = Math.max(0.36, 1.35 - score * 0.028); left = limit; };
      next();
      const answer = (d) => {
        if (dead || !cur) return;
        const want = cur.red ? (cur.d + 2) % 4 : cur.d;
        if (d === want) {
          const wasGold = cur.gold, wasRed = cur.red;
          score += wasGold ? 3 : 1; ok = 0.15; next();
          const cn = a.fx.combo();
          if (Sound.sfxOn) Sound.tone(440 * Math.pow(1.07, Math.min(cn, 14)), 0.07); else Sound.sfx('tap');
          a.fx.burst(W / 2, H * 0.48, wasGold ? ['#ffd60a', '#ffffff'] : wasRed ? '#ff3b30' : '#5e5ce6', wasGold ? 16 : 8, wasGold ? 95 : 65);
          if (wasGold) { a.fx.pop('황금 +3!', W / 2, H * 0.48 - 44, '#ffd60a', 14); Sound.sfx('coin'); }
          if (score % 10 === 0) { a.fx.banner(`${score}점 돌파!`, '#5e5ce6'); a.fx.confetti(35); Sound.sfx('win'); }
        }
        else { dead = 0.01; why = '반대!'; a.fx.shake(3.5, 0.3); a.fx.flash('#ff3b30', 0.2); }
      };
      return {
        key(code, down) { if (down) answer(DIRS.indexOf(code)); },
        down(x, y) { start = { x, y }; },
        up(x, y) {
          if (!start) return;
          const dx = x - start.x, dy = y - start.y; start = null;
          if (Math.hypot(dx, dy) < 10) return;
          answer(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0));
        },
        update(dt) {
          if (dead) { dead += dt; if (dead > 0.7) a.end(score); return; }
          left -= dt; ok = Math.max(0, ok - dt);
          if (left <= 0) { dead = 0.01; why = '시간 초과'; }
          a.score(`${score}개`);
        },
        draw() {
          a.rect(dead ? '#ffdddd' : ok > 0 ? '#e6ffe9' : '#f2f2f7', 0, 0, W, H);
          const cx = W / 2, cy = H * 0.48;
          a.rrect('#d1d1d6', 20, 80, W - 40, 6, 3); a.rrect(left / limit < 0.3 ? '#ff3b30' : '#5e5ce6', 20, 80, Math.max(6, (W - 40) * Math.max(0, left / limit)), 6, 3);
          a.circle('rgba(0,0,0,.05)', cx, cy, 52);
          if (cur) {
            const c = cur.gold ? '#ffb300' : cur.red ? '#ff3b30' : '#1c1c1e', ctx = a.ctx;
            if (cur.gold) a.circle('rgba(255,214,10,.3)', cx, cy, 46);
            ctx.save(); ctx.translate(cx, cy); ctx.rotate(cur.d * Math.PI / 2);
            ctx.fillStyle = c; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(-7, -8, 14, 38, 5); else ctx.rect(-7, -8, 14, 38); ctx.fill();
            ctx.beginPath(); ctx.moveTo(-24, -2); ctx.lineTo(0, -34); ctx.lineTo(24, -2); ctx.closePath(); ctx.lineJoin = 'round'; ctx.lineWidth = 4; ctx.strokeStyle = c; ctx.fill(); ctx.stroke();
            ctx.restore();
          }
          if (dead) a.text(why, cx, cy + 70, 16, '#ff3b30');
          else if (score < 2) a.text('화살표 방향으로 밀기', cx, cy + 70, 11);
          else if (cur && cur.red && score < 9) a.text('빨강은 반대로!', cx, cy + 70, 11, '#ff3b30');
        },
      };
    },
  });

  /* ---------- 순서 기억: 불이 들어온 순서대로 누르기 ---------- */
  Mini.register({
    id: 'memory', order: 73, name: '순서 기억', how: '불이 켜진 순서를 기억했다가<br>똑같이 누르세요 (↑ → ↓ ← 키도 돼요)', unit: '단계', medals: [5, 8, 12], color: '#ff2d55',
    icon: ['XXX.XXX.', 'XXX.XXX.', 'XXX.XXX.', '........', 'XXX.XXX.', 'XXX.XXX.', 'XXX.XXX.', '........'],
    create(a) {
      const W = a.W, H = a.H, COL = ['#34c759', '#ff3b30', '#3a9bff', '#ffd60a'], FREQ = [392, 523, 659, 784];
      const size = Math.min(70, (W - 36) / 2), x0 = W / 2 - size - 4, y0 = H * 0.42 - size;
      const pads = [0, 1, 2, 3].map(i => ({ x: x0 + (i % 2) * (size + 8), y: y0 + Math.floor(i / 2) * (size + 8) }));
      const seq = [];
      let st = 'show', idx = 0, t = -0.6, lit = -1, litT = 0, dead = 0;
      const addStep = () => { seq.push(Math.floor(Math.random() * 4)); st = 'show'; idx = 0; t = -0.5; };
      const flash = (i) => { lit = i; litT = 0.25; if (window.Sound) Sound.tone(FREQ[i], 0.18); };
      addStep();
      const press = (i) => {
        if (st !== 'input' || i < 0) return;
        flash(i);
        if (i !== seq[idx]) { st = 'dead'; dead = 0.01; a.fx.shake(3.5, 0.3); a.fx.flash('#ff3b30', 0.2); if (window.Sound) Sound.tone(150, 0.4); return; }
        idx++;
        if (idx >= seq.length) { st = 'wait'; t = 0; a.fx.pop(`${seq.length}단계!`, W / 2, y0 - 40, '#ffd60a', 14); a.fx.burst(W / 2, y0 + size, ['#34c759', '#ff3b30', '#3a9bff', '#ffd60a'], 16, 90); if (seq.length % 5 === 0) { a.fx.confetti(40); a.fx.banner(`${seq.length}단계 돌파!`, '#ffd60a'); } }
      };
      return {
        key(code, down) { if (down) press({ ArrowUp: 0, ArrowRight: 1, ArrowLeft: 2, ArrowDown: 3 }[code] ?? -1); },
        down(x, y) { press(pads.findIndex(p => x > p.x && x < p.x + size && y > p.y && y < p.y + size)); },
        update(dt) {
          litT -= dt; if (litT <= 0) lit = -1;
          if (st === 'dead') { dead += dt; if (dead > 0.8) a.end(seq.length - 1); return; }
          t += dt;
          const gap = Math.max(0.24, 0.44 - seq.length * 0.018);
          if (st === 'show' && t >= 0) { if (idx >= seq.length) { st = 'input'; idx = 0; } else if (t >= gap) { flash(seq[idx]); idx++; t = 0; } }
          if (st === 'wait' && t > 0.32) addStep();
          a.score(`${seq.length - 1}단계`);
        },
        draw() {
          a.rect('#1c1c1e', 0, 0, W, H);
          pads.forEach((p, i) => {
            if (lit === i) a.rrect('rgba(255,255,255,.25)', p.x - 4, p.y - 4, size + 8, size + 8, 18);
            a.rrect('rgba(0,0,0,.35)', p.x, p.y + 4, size, size, 14);
            a.rrect(lit === i ? '#ffffff' : COL[i], p.x, p.y, size, size, 14);
            a.rrect('rgba(255,255,255,.25)', p.x + 8, p.y + 6, size - 16, 6, 3);
          });
          a.text(st === 'show' ? '잘 보세요' : st === 'input' ? '이제 눌러요' : st === 'dead' ? '틀렸어요' : '좋아요!', W / 2, y0 - 22, 14, st === 'dead' ? '#ff3b30' : '#fff');
        },
      };
    },
  });
})();
