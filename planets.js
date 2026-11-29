/* 행성 합치기 (수박게임): 위에서 떨어뜨린 행성이 같은 행성과 닿으면 다음 크기로 합쳐진다. 목표는 태양.
   크기 순서는 실제와 같다 (명왕성 < 달 < 수성 < 화성 < 금성 < 지구 < 해왕성 < 천왕성 < 토성 < 목성 < 태양).
   고감도 물리·즉각 조준·자석 합체 판정 + 연쇄 피버 오라 + 아이템 3종(블랙홀·흔들기·진화 광선) */
(() => {
  const P = [
    { n: '명왕성', r: 6, c: '#d9c6a5', d: '#bfa682' },
    { n: '달', r: 8, c: '#c9c9cf', d: '#a3a3ad' },
    { n: '수성', r: 10.5, c: '#a39a90', d: '#857a6f' },
    { n: '화성', r: 13, c: '#e2673b', d: '#b8492a' },
    { n: '금성', r: 16, c: '#f0c97a', d: '#dba955' },
    { n: '지구', r: 19.5, c: '#3a8de0', d: '#4cbf5a' },
    { n: '해왕성', r: 23, c: '#4466d8', d: '#3350b8' },
    { n: '천왕성', r: 27, c: '#86dbe2', d: '#6cc5cf' },
    { n: '토성', r: 32, c: '#e8c27a', d: '#d1a45a' },
    { n: '목성', r: 38, c: '#dcae7c', d: '#c48a52' },
    { n: '태양', r: 45, c: '#ffcc33', d: '#ffb000' },
  ];
  const PTS = [0, 1, 3, 6, 10, 15, 21, 28, 36, 45, 55];
  const SUB = 8, G = 920, E_BALL = 0.28, E_WALL = 0.22, MU = 0.14, ITEM_EVERY = 320;

  function drawPlanet(a, lv, x, y, r, ang, sq, sqA) {
    const ctx = a.ctx, p = P[lv];
    ctx.save(); ctx.translate(x, y);
    if (sq) { ctx.rotate(sqA); ctx.scale(1 - sq, 1 + sq * 0.65); ctx.rotate(-sqA); }
    if (lv === 10) {
      const pl = 1 + Math.sin(performance.now() / 260) * 0.05;
      a.circle('rgba(255,214,10,.22)', 0, 0, r * 1.34 * pl);
      a.circle('rgba(255,214,10,.36)', 0, 0, r * 1.14 * pl);
    }
    const ring = (front) => {
      ctx.save(); ctx.rotate(lv === 7 ? 1.2 : -0.25);
      ctx.strokeStyle = lv === 7 ? 'rgba(200,240,245,.85)' : 'rgba(214,180,110,1)';
      ctx.lineWidth = r * 0.18; ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.55, r * 0.42, 0, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2);
      ctx.stroke(); ctx.restore();
    };
    if (lv === 7 || lv === 8) ring(false);
    a.circle(p.c, 0, 0, r);
    ctx.save(); ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.clip();
    ctx.save(); ctx.rotate(ang);
    const C = (c, cx, cy, rr) => a.circle(c, cx * r, cy * r, rr * r);
    const band = (c, y0, h) => a.rect(c, -r, y0 * r, 2 * r, h * r);
    if (lv === 0) { C(p.d, -0.3, 0.2, 0.35); C('#f1e6d0', 0.25, 0.1, 0.32); C('#f1e6d0', 0.42, -0.1, 0.22); }
    else if (lv === 1 || lv === 2) { C(p.d, -0.35, -0.3, 0.22); C(p.d, 0.3, 0.25, 0.28); C(p.d, 0.4, -0.35, 0.12); C(p.d, -0.2, 0.45, 0.14); }
    else if (lv === 3) { C(p.d, -0.3, 0.1, 0.35); C(p.d, 0.35, 0.35, 0.25); band('#fff1ea', -1, 0.22); }
    else if (lv === 4) { band(p.d, -0.45, 0.18); band(p.d, 0.05, 0.22); band('#f7dda6', 0.45, 0.15); }
    else if (lv === 5) { C(p.d, -0.35, -0.2, 0.38); C(p.d, 0.3, 0.35, 0.3); C(p.d, 0.45, -0.4, 0.18); a.rrect('rgba(255,255,255,.75)', -0.6 * r, 0.02 * r, 0.7 * r, 0.12 * r, 0.06 * r); }
    else if (lv === 6) { band(p.d, -0.2, 0.2); band(p.d, 0.4, 0.14); C('#22379a', 0.3, -0.25, 0.16); }
    else if (lv === 7) { band(p.d, -0.15, 0.3); }
    else if (lv === 8) { band(p.d, -0.5, 0.16); band(p.d, -0.05, 0.12); band('#f3d9a3', 0.3, 0.2); }
    else if (lv === 9) { band(p.d, -0.6, 0.18); band('#efcfa6', -0.3, 0.16); band(p.d, 0.05, 0.2); band('#efcfa6', 0.4, 0.14); a.ellipse('#c8553d', 0.3 * r, 0.22 * r, 0.22 * r, 0.13 * r); }
    else if (lv === 10) { C(p.d, -0.3, -0.25, 0.18); C(p.d, 0.35, 0.3, 0.14); C('#fff3b0', -0.35, -0.4, 0.12); }
    ctx.restore();
    a.circle('rgba(0,0,0,.13)', r * 0.35, r * 0.35, r);
    a.circle('rgba(255,255,255,.24)', -r * 0.35, -r * 0.4, r * 0.33);
    ctx.restore();
    if (lv === 7 || lv === 8) ring(true);
    ctx.restore();
  }

  function drawItem(a, kind, x, y, s) {
    if (kind === 'hole') {
      a.circle('#1a1033', x, y, s); a.circle('#7c4dff', x, y, s * 0.7);
      a.circle('#120a24', x, y, s * 0.45); a.circle('rgba(255,255,255,.7)', x - s * 0.35, y - s * 0.35, s * 0.15);
    } else if (kind === 'shake') {
      a.rrect('#ff9f0a', x - s * 0.8, y - s * 0.55, s * 1.6, s * 1.1, s * 0.3);
      a.rrect('#fff', x - s * 0.55, y - s * 0.15, s * 1.1, s * 0.3, s * 0.15);
      a.rrect('#fff', x - s * 0.15, y - s * 0.55 - 2, s * 0.3, 2, 1);
    } else {
      // 진화 광선 (업그레이드 별)
      a.circle('#ffd60a', x, y, s * 0.85);
      a.poly('#ffffff', [x, y - s * 0.7, x + s * 0.22, y - s * 0.2, x + s * 0.7, y, x + s * 0.22, y + s * 0.2, x, y + s * 0.7, x - s * 0.22, y + s * 0.2, x - s * 0.7, y, x - s * 0.22, y - s * 0.2]);
    }
  }

  Mini.register({
    id: 'planet', order: 2, name: '행성 합치기', how: '좌우로 움직여 떨어뜨리기<br>같은 행성끼리 닿으면 다음 행성으로', unit: '점', medals: [3000, 6500, 11000], color: '#3a6bd8',
    icon: ['..XXXX..', '.XXXXXX.', 'XXXXXXXX', 'XXXXXXXX', 'XXXXXXXX', 'XXXXXXXX', '.XXXXXX.', '..XXXX..'],
    create(a) {
      const W = a.W, H = a.H, L = 12, R = W - 12, F = H - 40, DANGER = 104, DROP_Y = 80, fx = a.fx;
      const BTN = [
        { kind: 'hole', x: L + 13, y: 69 },
        { kind: 'shake', x: L + 41, y: 69 },
        { kind: 'evo', x: L + 69, y: 69 },
      ];
      let grace = 0, itemPress = false, bodies = [], rings = [], holes = [], beams = [], score = 0, aimX = W / 2, holding = false, cool = 0, over = 0, danger = 0, best = 4, t = 0, nextItem = ITEM_EVERY, fever = 0;
      const inv = { hole: 1, shake: 1, evo: 1 };
      const pick = () => [0, 0, 1, 1, 2, 2, 3, 4][Math.floor(Math.random() * 8)];
      let cur = pick(), next = pick(), aimDisp = W / 2;
      const keys = {};
      const clampAim = (x) => Math.max(L + P[cur].r, Math.min(R - P[cur].r, x));
      const kick = (b, v, ang) => { b.sq = Math.min(0.28, Math.max(b.sq || 0, v / 520)); b.sqA = ang; };

      function drop() {
        if (cool > 0 || over) return;
        const lv = cur;
        const x = clampAim(aimX);
        bodies.push({ x, y: DROP_Y, vx: 0, vy: 130, r: P[lv].r, tr: P[lv].r, lv, ang: Math.random() * 6, av: 0, age: 0, dead: false, sq: 0.14, sqA: Math.PI / 2 });
        cur = next; next = pick(); cool = 0.18; // 더 민감하고 빠른 연속 드롭
        Sound.sfx('tap');
      }

      function addScore(n, x, y, color) {
        const multFever = fever > 0 ? 2 : 1;
        const gain = Math.round(n * multFever);
        score += gain;
        fx.pop(`+${gain}`, x, y, fever > 0 ? '#ffd60a' : (color || '#fff'), 12 + Math.min(11, gain / 5));
        if (score >= nextItem) {
          nextItem += ITEM_EVERY;
          const ks = ['hole', 'shake', 'evo'];
          const k = ks[Math.floor(Math.random() * ks.length)];
          if (inv[k] < 3) {
            inv[k]++;
            const idx = ks.indexOf(k);
            const label = k === 'hole' ? '블랙홀 +1' : k === 'shake' ? '흔들기 +1' : '진화 +1';
            fx.pop(label, BTN[idx].x + 8, 92, '#ffd60a', 11);
            Sound.sfx('coin');
          }
        }
      }

      function merge(A, B) {
        A.dead = B.dead = true;
        const m1 = A.r * A.r, m2 = B.r * B.r, lv = A.lv + 1;
        const x = (A.x * m1 + B.x * m2) / (m1 + m2), y = (A.y * m1 + B.y * m2) / (m1 + m2);
        const combo = fx.combo(), mult = 1 + (combo - 1) * 0.55;
        rings.push({ x, y, r: A.r, t: 0.4, c: P[Math.min(lv, 10)].c });
        rings.push({ x, y, r: A.r * 0.6, t: 0.3, c: '#ffffff' });
        fx.burst(x, y, [P[Math.min(lv, 10)].c, '#ffffff', '#ffd60a', P[A.lv].d], 12 + lv * 3, 75 + lv * 14);
        if (Sound.sfxOn) Sound.tone(392 * Math.pow(1.122, Math.min(combo, 14) - 1 + A.lv * 0.5), 0.1);
        if (combo >= 3) {
          fever = Math.max(fever, 4.5);
          if (combo === 3) { fx.banner('연쇄 피버 ×2!', '#ffd60a'); fx.flash('#ffd60a', 0.25); fx.confetti(35); Sound.sfx('win'); }
          else fx.pop(`${combo}연쇄!`, x, y - P[Math.min(lv, 10)].r - 12, '#ff5c8a', 15);
        }
        if (A.lv === 10) {
          addScore(Math.round(240 * mult), x, y, '#ffd60a');
          fx.flash('#fff3b0', 0.55); fx.shake(6, 0.65); fx.hitstop(130); fx.banner('초신성 폭발!', '#ffd60a'); fx.confetti(120); Sound.sfx('win');
          return;
        }
        addScore(Math.round(PTS[lv] * mult), x, y - P[lv].r, combo >= 3 ? '#ffd60a' : '#fff');
        if (lv >= 5) { fx.shake(1.2 + (lv - 5) * 0.85, 0.22 + (lv - 5) * 0.05); fx.hitstop(28 + (lv - 5) * 14); }
        if (lv > best) {
          best = lv; fx.banner(`${P[lv].n} 탄생!`, P[lv].c === '#ffcc33' ? '#ffd60a' : '#ffffff'); Sound.sfx('win');
          if (lv >= 7) { fx.confetti(lv >= 9 ? 120 : 65); fx.flash(P[lv].c, 0.38); }
        }
        const nb = { x, y, vx: (A.vx * m1 + B.vx * m2) / (m1 + m2), vy: (A.vy * m1 + B.vy * m2) / (m1 + m2) - 42, r: Math.max(A.r, B.r) * 0.92, tr: P[lv].r, lv, ang: A.ang, av: (Math.random() - 0.5) * 3, age: 1, dead: false, sq: 0.26, sqA: 0 };
        bodies.push(nb);
      }

      function useItem(kind) {
        const idx = BTN.findIndex(b => b.kind === kind);
        if (inv[kind] <= 0 || over) { fx.pop('없어요', BTN[idx].x, 92, '#ff8a8a', 10); return; }
        if (kind === 'evo' && !bodies.some(b => !b.dead && b.lv < 9 && b.suck === undefined)) { fx.pop('대상 없음', BTN[idx].x, 92, '#ff8a8a', 10); return; }
        inv[kind]--;
        if (kind === 'shake') {
          bodies.forEach(b => { b.vy -= 140 + Math.random() * 120; b.vx += (Math.random() - 0.5) * 170; kick(b, 160, Math.random() * 6); });
          grace = 2.4;
          fx.shake(4.5, 0.5); fx.flash('#ffb340', 0.18); Sound.sfx('thud'); fx.banner('대지진!', '#ffb340');
        } else if (kind === 'hole') {
          const lvls = [...new Set(bodies.map(b => b.lv))].sort((p, q) => p - q).slice(0, 2);
          const hx = (L + R) / 2, hy = (DANGER + F) / 2;
          holes.push({ x: hx, y: hy, t: 0, lvls });
          bodies.forEach(b => { if (lvls.includes(b.lv)) b.suck = 0; });
          fx.shake(2.5, 0.35); Sound.sfx('flip'); fx.banner('블랙홀!', '#b79cff');
        } else {
          // 진화 광선: 화면 행성 중 진화 시 연쇄 가능성이 높은(같은 레벨+1이 존재하는) 행성을 우선 진화
          const cands = bodies.filter(b => !b.dead && b.lv < 9 && b.suck === undefined);
          let target = cands.find(b => bodies.some(o => o !== b && o.lv === b.lv + 1)) || cands.sort((a1, b1) => b1.lv - a1.lv)[0];
          if (target) {
            target.lv++;
            target.tr = P[target.lv].r;
            target.sq = 0.28; target.vy -= 55;
            beams.push({ x: target.x, y: target.y, t: 0.45, c: P[target.lv].c });
            rings.push({ x: target.x, y: target.y, r: target.r, t: 0.4, c: '#ffd60a' });
            fx.burst(target.x, target.y, ['#ffd60a', '#ffffff', P[target.lv].c], 22, 110);
            fx.flash('#fff3b0', 0.25); fx.shake(3, 0.28); fx.hitstop(45);
            fx.banner(`${P[target.lv].n} 진화!`, '#ffd60a'); Sound.sfx('win');
          }
        }
      }

      function step(h) {
        for (const b of bodies) {
          if (b.suck !== undefined) continue;
          if (b.r < b.tr) b.r = Math.min(b.tr, b.r + (b.tr - P[Math.max(0, b.lv - 1)].r + 3) * h / 0.09);
          b.vy += G * h;
          b.vx *= 1 - 0.06 * h; b.vy *= 1 - 0.02 * h;
          b.x += b.vx * h; b.y += b.vy * h;
          if (b.x - b.r < L) { b.x = L + b.r; if (b.vx < -35) kick(b, -b.vx, 0); if (b.vx < 0) b.vx = -b.vx * E_WALL; b.vy *= 1 - 1.5 * h; }
          if (b.x + b.r > R) { b.x = R - b.r; if (b.vx > 35) kick(b, b.vx, 0); if (b.vx > 0) b.vx = -b.vx * E_WALL; b.vy *= 1 - 1.5 * h; }
          if (b.y + b.r > F) { b.y = F - b.r; if (b.vy > 50) kick(b, b.vy, Math.PI / 2); if (b.vy > 0) b.vy = -b.vy * E_WALL; b.vx *= 1 - 2.2 * h; }
        }
        for (let i = 0; i < bodies.length; i++) {
          const A = bodies[i]; if (A.dead || A.suck !== undefined) continue;
          for (let j = i + 1; j < bodies.length; j++) {
            const B = bodies[j]; if (B.dead || B.suck !== undefined) continue;
            const dx = B.x - A.x, dy = B.y - A.y, rr = A.r + B.r, d2 = dx * dx + dy * dy;
            // 같은 행성은 1.4px 스치기만 해도 즉각 민감하게 합체
            if (A.lv === B.lv && d2 <= (rr + 1.4) * (rr + 1.4) && A.r >= A.tr * 0.55 && B.r >= B.tr * 0.55) { merge(A, B); break; }
            if (d2 >= rr * rr) continue;
            const d = Math.sqrt(d2) || 0.001, nx = dx / d, ny = dy / d, pen = rr - d;
            const ia = 1 / (A.r * A.r), ib = 1 / (B.r * B.r), corr = Math.max(0, pen - 0.01) / (ia + ib) * 0.88;
            A.x -= nx * corr * ia; A.y -= ny * corr * ia; B.x += nx * corr * ib; B.y += ny * corr * ib;
            const rvx = B.vx - A.vx, rvy = B.vy - A.vy, vn = rvx * nx + rvy * ny;
            if (vn < 0) {
              const jn = -(1 + E_BALL) * vn / (ia + ib);
              A.vx -= jn * nx * ia; A.vy -= jn * ny * ia; B.vx += jn * nx * ib; B.vy += jn * ny * ib;
              const tx = -ny, ty = nx, vt = rvx * tx + rvy * ty, jt = Math.max(-MU * jn, Math.min(MU * jn, -vt / (ia + ib)));
              A.vx -= jt * tx * ia; A.vy -= jt * ty * ia; B.vx += jt * tx * ib; B.vy += jt * ty * ib;
              A.av -= jt * ia * 0.7 / A.r; B.av -= jt * ib * 0.7 / B.r;
              if (-vn > 40) { const ang = Math.atan2(ny, nx); kick(A, -vn * ib / (ia + ib), ang); kick(B, -vn * ia / (ia + ib), ang); }
            }
          }
        }
        bodies = bodies.filter(b => !b.dead);
        for (const b of bodies) {
          b.av += (b.vx / b.r - b.av) * Math.min(1, 8 * h);
          b.ang += b.av * h;
          if (Math.abs(b.vx) < 1.2 && Math.abs(b.vy) < 1.2) b.vx *= 0.92;
        }
      }

      return {
        key(code, down) { keys[code] = down; },
        move(x, y, pressed) {
          if (x !== undefined) {
            aimX = clampAim(x);
            aimDisp = aimX; // 마우스/터치 즉각 반응
          }
          if (!pressed) holding = false; else if (!itemPress) holding = true;
        },
        down(x, y) {
          if (x !== undefined) {
            const btn = BTN.find(b => Math.hypot(x - b.x, y - b.y) < 13);
            if (btn) { itemPress = true; holding = false; useItem(btn.kind); return; }
            aimX = clampAim(x);
            aimDisp = aimX;
          }
          holding = true;
        },
        up() { if (holding && !itemPress) drop(); holding = false; itemPress = false; },
        update(dt) {
          t += dt;
          if (over) { over += dt; if (over > 0.9) a.end(score); return; }
          if (keys.ArrowLeft) aimX -= 220 * dt;
          if (keys.ArrowRight) aimX += 220 * dt;
          aimX = clampAim(aimX);
          aimDisp += (aimX - aimDisp) * Math.min(1, dt * 45);
          cool = Math.max(0, cool - dt);
          fever = Math.max(0, fever - dt);
          const h = Math.min(dt, 1 / 30) / SUB;
          for (let s = 0; s < SUB; s++) step(h);
          bodies.forEach(b => { b.age += dt; b.sq = Math.max(0, (b.sq || 0) - dt * 2.6); });
          holes.forEach(hl => {
            hl.t += dt;
            bodies.forEach(b => { if (b.suck === undefined) return; b.suck += dt; const k = Math.min(1, dt * 7); b.x += (hl.x - b.x) * k; b.y += (hl.y - b.y) * k; b.r *= 1 - dt * 3.2; b.ang += dt * 14; });
          });
          bodies = bodies.filter(b => { if (b.suck !== undefined && b.suck > 0.42) { addScore(PTS[b.lv] + 2, b.x, b.y, '#b79cff'); return false; } return true; });
          holes = holes.filter(hl => hl.t < 0.8);
          beams.forEach(bm => { bm.t -= dt; }); beams = beams.filter(bm => bm.t > 0);
          grace = Math.max(0, grace - dt);
          const high = !grace && bodies.some(b => b.age > 1.1 && b.suck === undefined && b.y - b.r < DANGER);
          danger = high ? danger + dt : Math.max(0, danger - dt * 2.2);
          if (danger > 1.6) { over = 0.01; Sound.sfx('hit'); fx.shake(4.5, 0.45); }
          rings.forEach(q => { q.t -= dt; q.r += 85 * dt; }); rings = rings.filter(q => q.t > 0);
          a.score(`${score}점${fever > 0 ? ' 🔥×2' : ''}`);
        },
        draw() {
          const ctx = a.ctx;
          const g = ctx.createLinearGradient(0, 0, 0, H);
          g.addColorStop(0, fever > 0 ? '#24184a' : '#0f1530'); g.addColorStop(1, fever > 0 ? '#3a246b' : '#22305e');
          ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
          for (let k = 0; k < 34; k++) a.circle(`rgba(255,255,255,${0.3 + 0.4 * Math.abs(Math.sin(t * 2 + k))})`, (k * 53) % W, (k * 97) % H, k % 3 ? 0.5 : 0.9);
          if (fever > 0) {
            const al = 0.22 * (0.6 + 0.4 * Math.sin(t * 10));
            const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.2, W / 2, H / 2, H * 0.7);
            vg.addColorStop(0, 'rgba(255,214,10,0)'); vg.addColorStop(1, `rgba(255,214,10,${al})`);
            ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
          }
          if (danger > 0) {
            const al = Math.min(0.45, danger / 1.6 * 0.45) * (0.6 + 0.4 * Math.sin(t * 14));
            const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, H * 0.7);
            vg.addColorStop(0, 'rgba(255,40,40,0)'); vg.addColorStop(1, `rgba(255,40,40,${al})`);
            ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
          }
          a.rrect('rgba(255,255,255,.06)', L, DANGER - 6, R - L, F - DANGER + 6, 6);
          a.rrect(fever > 0 ? '#ffd60a' : '#3a4a86', L - 4, F, R - L + 8, 6, 3);
          a.rrect(fever > 0 ? '#ffd60a' : '#3a4a86', L - 4, DANGER - 6, 4, F - DANGER + 12, 2);
          a.rrect(fever > 0 ? '#ffd60a' : '#3a4a86', R, DANGER - 6, 4, F - DANGER + 12, 2);
          const blink = danger > 0 && Math.floor(t * 8) % 2;
          for (let x = L; x < R; x += 8) a.rrect(blink ? '#ff5c5c' : 'rgba(255,255,255,.25)', x, DANGER, 4, 1.2, 0.6);
          holes.forEach(hl => { const k = Math.sin(Math.min(1, hl.t / 0.8) * Math.PI); for (let i = 3; i > 0; i--) a.circle(`rgba(124,77,255,${0.15 * i * k})`, hl.x, hl.y, (8 + i * 8) * k); a.circle('#05030c', hl.x, hl.y, 9 * k); });
          beams.forEach(bm => { ctx.globalAlpha = bm.t * 2; a.rect('#fff3b0', bm.x - 10 * bm.t, 0, 20 * bm.t, bm.y); ctx.globalAlpha = 1; });
          if (!over) {
            const x = Math.max(L + P[cur].r, Math.min(R - P[cur].r, aimDisp));
            for (let y = DROP_Y + P[cur].r + 4; y < F; y += 7) a.rrect('rgba(255,255,255,.25)', x - 0.6, y, 1.2, 3.5, 0.6);
            ctx.globalAlpha = cool > 0 ? 0.35 : 1;
            drawPlanet(a, cur, x, DROP_Y + Math.sin(t * 5) * 1.2, P[cur].r, t * 0.8, 0, 0);
            ctx.globalAlpha = 1;
          }
          bodies.forEach(b => drawPlanet(a, b.lv, b.x, b.y, b.r, b.ang, b.sq, b.sqA));
          rings.forEach(q => { ctx.strokeStyle = q.c; ctx.globalAlpha = Math.min(1, q.t * 2.5); ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1; });
          BTN.forEach(b => {
            a.circle('rgba(255,255,255,.12)', b.x, b.y, 11.5);
            ctx.globalAlpha = inv[b.kind] ? 1 : 0.3;
            drawItem(a, b.kind, b.x, b.y, 6.5);
            ctx.globalAlpha = 1;
            a.circle('#ff5c8a', b.x + 8.5, b.y - 8.5, 4);
            a.text(String(inv[b.kind]), b.x + 8.5, b.y - 5.5, 7, '#fff');
          });
          a.text('다음', R - 14, 58, 9, 'rgba(255,255,255,.65)');
          drawPlanet(a, next, R - 14, 75, Math.min(9, P[next].r), t, 0, 0);
          let x = L + 2;
          P.forEach((p, i) => { const rr = 2.2 + i * 0.45; ctx.globalAlpha = i <= best ? 1 : 0.28; drawPlanet(a, i, x + rr, H - 16, rr, 0, 0, 0); x += rr * 2 + 3.2; });
          ctx.globalAlpha = 1;
          if (t < 3 && !bodies.length) a.text('좌우로 움직이고 떼면 떨어져요', W / 2, DANGER + 40, 11, '#fff');
        },
      };
    },
  });
})();
