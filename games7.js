/* 신규 중독성 게임 4종: 뚫어뚫어(땅파기), 인형 컬링(슬링샷), 버블 팡팡(인형 퍼즐), 리듬 톡톡(8비트 3레인)
   모든 게임은 공용 a.hero() 및 Dolls와 유기적으로 연결되고 스피디한 도파민 템포로 동작한다 */
(() => {
  const INK = '#1a1a1a';
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const pitch = (n, base) => {
    if (Sound.sfxOn) Sound.tone((base || 420) * Math.pow(1.065, Math.min(n, 16)), 0.075);
    else Sound.sfx('tap');
  };

  /* ---------- 1. 뚫어뚫어 (미니게임천국 땅파기 러시) ---------- */
  Mini.register({
    id: 'drill', order: 18, name: '뚫어뚫어', how: '왼쪽/가운데/오른쪽 탭 (← ↓ → 키)<br>바위를 피해 땅속 깊이 파고 내려가요!', unit: 'm', medals: [35, 80, 150], color: '#d97706',
    icon: ['..XXXX..', '.XXXXXX.', '..XXXX..', '...XX...', '..XXXX..', '.XXXXXX.', '...XX...', '........'],
    readyHtml: (a) => `<p class="muted-l">${a.heroNote()}</p>`,
    create(a) {
      const W = a.W, H = a.H, ctx = a.ctx, fx = a.fx;
      const COLS = 5, CW = Math.floor((W - 16) / COLS), CH = 24, ox = (W - COLS * CW) / 2;
      // 셀 타입: 0=흙, 1=바위(뚫기 불가), 2=보석(+3m), 3=황금드릴(6층 무적 관통!), 4=시간(+게이지)
      const rows = [];
      let genDepth = 0;
      function makeRow() {
        genDepth++;
        const r = Array(COLS).fill(0);
        if (genDepth > 2) {
          const rockCnt = genDepth > 40 ? 2 : 1;
          for (let k = 0; k < rockCnt; k++) r[Math.floor(Math.random() * COLS)] = 1;
          // 최소 2칸은 항상 열려 있게 보장
          if (r.filter(x => x === 0).length < 2) r[Math.floor(Math.random() * COLS)] = 0;
          const open = r.map((v, i) => v === 0 ? i : -1).filter(i => i >= 0);
          const pick = open[Math.floor(Math.random() * open.length)];
          const roll = Math.random();
          if (roll < 0.07) r[pick] = 3;      // 황금 드릴
          else if (roll < 0.13) r[pick] = 4; // 산소/시간
          else if (roll < 0.34) r[pick] = 2; // 보석
        }
        return { cells: r, d: genDepth };
      }
      for (let i = 0; i < 16; i++) rows.push(makeRow());

      let col = 2, depth = 0, bonus = 0, camY = 0, gauge = 1, drillT = 0, dead = 0, digAnim = 0, faceDir = 1;
      const score = () => depth + bonus;

      function dig(dc) {
        if (dead) return;
        const nc = clamp(col + dc, 0, COLS - 1);
        if (dc) faceDir = dc;
        const nextRow = rows[1];
        if (!nextRow) return;
        const cell = nextRow.cells[nc];
        if (cell === 1 && drillT <= 0) {
          // 바위에 쾅! 막힘 (즉사 대신 흔들림+게이지 소폭 감소로 리듬 유지)
          fx.shake(2.8, 0.18); fx.pop('단단해!', ox + nc * CW + CW / 2, 118, '#ff6b4a', 11);
          gauge = Math.max(0.05, gauge - 0.12); Sound.sfx('hit'); return;
        }
        col = nc; depth++; digAnim = 1;
        rows.shift(); rows.push(makeRow());
        gauge = Math.min(1, gauge + 0.11);
        const px = ox + col * CW + CW / 2, py = 128;
        const cn = fx.combo();
        pitch(cn, 320);
        fx.burst(px, py + 8, cell === 1 ? ['#94a3b8', '#ffd60a'] : ['#c88a55', '#a86b3a'], 8, 70);
        if (cell === 1 && drillT > 0) {
          bonus += 2; fx.hitstop(25); fx.shake(2.2, 0.15); fx.pop('바위 분쇄! +2', px, py - 14, '#ffd60a', 12); Sound.sfx('bomb');
        } else if (cell === 2) {
          bonus += 3; fx.pop('보석 +3m!', px, py - 14, '#38bdf8', 13); fx.burst(px, py, ['#38bdf8', '#ffffff'], 12, 85); Sound.sfx('coin');
        } else if (cell === 4) {
          gauge = 1; fx.pop('에너지 풀!', px, py - 14, '#34c759', 12); fx.burst(px, py, '#34c759', 10, 70); Sound.sfx('coin');
        } else if (cell === 3) {
          drillT = 3.2; fx.banner('황금 드릴!', '#ffd60a'); fx.flash('#ffd60a', 0.22); fx.confetti(35); Sound.sfx('win');
          // 보너스로 3층 즉시 돌파
          for (let k = 0; k < 3; k++) { depth++; rows.shift(); rows.push(makeRow()); }
        }
        if (depth % 30 === 0) { fx.confetti(35); fx.banner(`${depth}m 돌파!`, '#ffd60a'); Sound.sfx('win'); }
        a.score(`${score()}m${drillT > 0 ? ' ⚡' : ''}`);
      }

      return {
        down(x) {
          if (x === undefined) dig(0);
          else if (x < W * 0.35) dig(-1);
          else if (x > W * 0.65) dig(1);
          else dig(0);
        },
        key(code, d) {
          if (!d) return;
          if (code === 'ArrowLeft') dig(-1);
          else if (code === 'ArrowRight') dig(1);
          else if (code === 'ArrowDown' || code === 'ArrowUp') dig(0);
        },
        update(dt) {
          digAnim = Math.max(0, digAnim - dt * 10);
          if (dead) { dead += dt; if (dead > 0.45) a.end(score()); return; }
          drillT = Math.max(0, drillT - dt);
          if (depth > 0) {
            const drain = (0.14 + Math.min(0.42, depth * 0.0025)) * (drillT > 0 ? 0.35 : 1);
            gauge -= drain * dt;
            if (gauge <= 0) { dead = 0.01; fx.shake(3.5, 0.3); fx.flash('#ff5c5c', 0.2); Sound.sfx('hit'); }
          }
          camY += (0 - camY) * Math.min(1, dt * 14);
        },
        draw() {
          const deep = clamp(depth / 140, 0, 1);
          a.rect(drillT > 0 ? '#3b2608' : deep > 0.5 ? '#26182c' : '#3a2618', 0, 0, W, H);
          // 흙 블록 층
          const topY = 112;
          rows.forEach((row, ri) => {
            const y = topY + (ri - 1) * CH;
            if (y < 60 || y > H) return;
            row.cells.forEach((cell, ci) => {
              if (ri === 0 && ci === col) return; // 현재 캐릭터가 판 공간
              const x = ox + ci * CW;
              const earth = (row.d + ci) % 2 ? (deep > 0.5 ? '#5b3f6b' : '#b87d4b') : (deep > 0.5 ? '#4c345a' : '#a66d3e');
              const shade = deep > 0.5 ? '#392545' : '#85532c';
              a.rrect(shade, x + 1, y + 1, CW - 2, CH - 2, 5);
              a.rrect(cell === 1 ? '#64748b' : earth, x + 1, y + 1, CW - 2, CH - 4, 5);
              const cx = x + CW / 2, cy = y + CH / 2;
              if (cell === 1) { a.rrect('#94a3b8', x + 4, y + 4, CW - 8, CH - 10, 4); a.circle('#475569', cx + 4, cy + 2, 2.2); }
              else if (cell === 2) { a.poly('#38bdf8', [cx, cy - 6, cx + 6, cy, cx, cy + 6, cx - 6, cy]); a.circle('#ffffff', cx - 1.5, cy - 2, 1.5); }
              else if (cell === 3) { a.circle('rgba(255,214,10,.35)', cx, cy, 8); a.poly('#ffd60a', [cx - 5, cy - 4, cx + 5, cy - 4, cx, cy + 6]); }
              else if (cell === 4) { a.circle('#34c759', cx, cy, 5.5); a.text('+', cx, cy + 3, 9, '#fff'); }
            });
          });
          // 캐릭터
          const hx = ox + col * CW + CW / 2, hy = topY - CH / 2 + digAnim * 4;
          if (drillT > 0) a.circle('rgba(255,214,10,.38)', hx, hy, 14);
          a.hero(hx, hy, { size: 19, flipX: faceDir < 0, sx: 1 + digAnim * 0.16, sy: 1 - digAnim * 0.16, shadow: false });
          // 드릴 끝
          a.poly(drillT > 0 ? '#ffd60a' : '#cbd5e1', [hx - 5, hy + 8, hx + 5, hy + 8, hx, hy + 15 + digAnim * 3]);

          // 게이지 & 하단 3분할 가이드
          a.rrect('rgba(255,255,255,.2)', 18, 58, W - 36, 6, 3);
          a.rrect(gauge < 0.28 ? '#ff4d4f' : drillT > 0 ? '#ffd60a' : '#34c759', 18, 58, Math.max(4, (W - 36) * gauge), 6, 3);
          if (depth < 2) a.text('← 왼쪽 · 아래 · 오른쪽 → 탭!', W / 2, H - 16, 10, '#fff');
        },
      };
    },
  });

  /* ---------- 2. 인형 컬링 (슬링샷 물리 슈팅) ---------- */
  Mini.register({
    id: 'curl', order: 19, name: '인형 컬링', how: '인형을 뒤로 당겼다 놓아 발사!<br>빙판 과녁 정중앙에 멈추면 퍼펙트 (6라운드)', unit: '점', medals: [60, 110, 160], color: '#0ea5e9',
    icon: ['..XXXX..', '.X....X.', 'X..XX..X', 'X..XX..X', '.X....X.', '..XXXX..', '...XX...', '..XXXX..'],
    readyHtml: (a) => `<p class="muted-l">${a.heroNote()}</p>`,
    create(a) {
      const W = a.W, H = a.H, ctx = a.ctx, fx = a.fx;
      const MAX_R = 6, startX = W / 2, startY = H - 72;
      const tx = W / 2, ty = 132, TR = [10, 23, 38, 54], PTS = [35, 22, 12, 5];
      let round = 1, total = 0, st = 'aim', drag = null, p = { x: startX, y: startY, vx: 0, vy: 0 };
      let bumps = [], coins = [], trail = [], waitT = 0;

      function setupRound() {
        st = 'aim'; drag = null; trail = [];
        p = { x: startX, y: startY, vx: 0, vy: 0 };
        bumps = [];
        const cnt = Math.min(3, Math.floor((round + 1) / 2));
        for (let i = 0; i < cnt; i++) {
          bumps.push({ x: 34 + (i + 0.5) * ((W - 68) / cnt) + (Math.random() - 0.5) * 18, y: 205 + (i % 2) * 34, r: 9 });
        }
        coins = [{ x: 38 + Math.random() * (W - 76), y: 175 + Math.random() * 70, got: false }];
      }
      setupRound();

      return {
        down(x, y) {
          if (st !== 'aim' || x === undefined) return;
          drag = { x0: x, y0: y, x, y };
        },
        move(x, y, pressed) {
          if (st === 'aim' && pressed && drag) { drag.x = x; drag.y = y; }
        },
        up() {
          if (st !== 'aim' || !drag) return;
          const dx = drag.x0 - drag.x, dy = drag.y0 - drag.y;
          drag = null;
          const dist = Math.hypot(dx, dy);
          if (dist < 8) return;
          const pow = Math.min(82, dist) * 5.6;
          p.vx = (dx / dist) * pow; p.vy = (dy / dist) * pow;
          st = 'slide'; Sound.sfx('jump');
          fx.burst(p.x, p.y, ['#7dd3fc', '#ffffff'], 10, 70);
        },
        update(dt) {
          if (st === 'slide') {
            p.x += p.vx * dt; p.y += p.vy * dt;
            const fr = Math.pow(0.18, dt); // 매끄러운 빙판 감속
            p.vx *= fr; p.vy *= fr;
            if (p.x < 12) { p.x = 12; p.vx = Math.abs(p.vx) * 0.8; Sound.sfx('tap'); fx.burst(12, p.y, '#bae6fd', 5, 45); }
            if (p.x > W - 12) { p.x = W - 12; p.vx = -Math.abs(p.vx) * 0.8; Sound.sfx('tap'); fx.burst(W - 12, p.y, '#bae6fd', 5, 45); }
            if (p.y < 68) { p.y = 68; p.vy = Math.abs(p.vy) * 0.8; Sound.sfx('tap'); }
            if (p.y > H - 24) { p.y = H - 24; p.vy = -Math.abs(p.vy) * 0.8; Sound.sfx('tap'); }
            for (const b of bumps) {
              const dx = p.x - b.x, dy = p.y - b.y, d = Math.hypot(dx, dy) || 1;
              if (d < b.r + 9) {
                const nx = dx / d, ny = dy / d;
                p.x = b.x + nx * (b.r + 9); p.y = b.y + ny * (b.r + 9);
                const vn = p.vx * nx + p.vy * ny;
                if (vn < 0) { p.vx -= 1.85 * vn * nx; p.vy -= 1.85 * vn * ny; }
                fx.shake(2, 0.14); fx.burst(b.x + nx * b.r, b.y + ny * b.r, ['#ff6fb5', '#fff'], 10, 80); Sound.sfx('pop');
              }
            }
            for (const c of coins) {
              if (!c.got && Math.hypot(p.x - c.x, p.y - c.y) < 15) {
                c.got = true; total += 10;
                fx.pop('+10!', c.x, c.y - 10, '#ffd60a', 13); fx.burst(c.x, c.y, '#ffd60a', 12, 80); Sound.sfx('coin');
              }
            }
            trail.push({ x: p.x, y: p.y }); if (trail.length > 12) trail.shift();
            if (Math.hypot(p.vx, p.vy) < 9) {
              st = 'score'; waitT = 0.72;
              const d = Math.hypot(p.x - tx, p.y - ty);
              const idx = TR.findIndex(r => d <= r);
              const pts = idx < 0 ? 0 : PTS[idx];
              total += pts;
              if (idx === 0) {
                fx.banner('퍼펙트 샷! +35', '#ffd60a'); fx.confetti(55); fx.flash('#ffd60a', 0.22); fx.hitstop(45); Sound.sfx('win');
              } else if (pts > 0) {
                fx.pop(`+${pts}점!`, p.x, p.y - 16, '#0284c7', 14); fx.burst(p.x, p.y, ['#38bdf8', '#ffd60a'], 12, 75); Sound.sfx('coin');
              } else {
                fx.pop('빗나감', p.x, p.y - 14, '#ff5c5c', 12); Sound.sfx('pop');
              }
            }
          } else if (st === 'score') {
            waitT -= dt;
            if (waitT <= 0) {
              if (round >= MAX_R) { st = 'done'; a.end(total); return; }
              round++; setupRound();
            }
          }
          a.score(`${total}점 · ${round}/${MAX_R}회`);
        },
        draw() {
          const g = ctx.createLinearGradient(0, 0, 0, H);
          g.addColorStop(0, '#e0f2fe'); g.addColorStop(1, '#f0f9ff');
          ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
          // 빙판 라인 & 과녁 링
          a.rrect('#bae6fd', 8, 62, W - 16, H - 82, 16);
          a.rrect('#f0f9ff', 11, 65, W - 22, H - 88, 14);
          const RC = ['#ffd60a', '#ff5c5c', '#ffffff', '#38bdf8'];
          for (let i = TR.length - 1; i >= 0; i--) a.circle(RC[i], tx, ty, TR[i]);
          a.rect('rgba(56,189,248,.28)', 14, startY - 22, W - 28, 1.5);

          // 범퍼 & 보너스 별
          bumps.forEach(b => { a.circle('#ff6fb5', b.x, b.y, b.r); a.circle('#ffb3d9', b.x - 2, b.y - 2, b.r * 0.45); });
          coins.forEach(c => { if (!c.got) { a.circle('rgba(255,214,10,.32)', c.x, c.y, 8); a.circle('#ffd60a', c.x, c.y, 4.5); a.circle('#fff', c.x - 1, c.y - 1, 1.4); } });

          // 조준 점선 가이드
          if (st === 'aim' && drag) {
            const dx = drag.x0 - drag.x, dy = drag.y0 - drag.y, dist = Math.hypot(dx, dy);
            if (dist >= 8) {
              const len = Math.min(82, dist);
              for (let i = 1; i <= 6; i++) {
                const k = i / 6;
                a.circle(`rgba(14,165,233,${0.85 - k * 0.6})`, p.x + (dx / dist) * len * k * 1.4, p.y + (dy / dist) * len * k * 1.4, 3 - k * 1.4);
              }
            }
          }

          trail.forEach((tr, i) => a.circle(`rgba(56,189,248,${i / 20})`, tr.x, tr.y, 3 + i * 0.35));
          a.hero(p.x, p.y, { size: 19, rot: st === 'slide' ? (p.vx * 0.002) : 0 });
          if (round === 1 && st === 'aim') a.text('뒤로 당겼다 놓아 빙판 위로!', W / 2, H - 16, 10, '#0369a1');
        },
      };
    },
  });

  /* ---------- 3. 버블 팡팡 (인형 구슬 슈터) ---------- */
  Mini.register({
    id: 'bubble', order: 20, name: '버블 팡팡', how: '조준해서 인형 구슬 발사!<br>같은 인형 3개 이상 뭉치면 연쇄 팡!', unit: '점', medals: [60, 150, 280], color: '#ec4899',
    icon: ['..XXXX..', '.X.XX.X.', 'XXXXXXXX', '.XXXXXX.', '..X..X..', '.XX..XX.', '..XXXX..', '........'],
    create(a) {
      const W = a.W, H = a.H, ctx = a.ctx, fx = a.fx;
      const R = 9.5, COLS = 8, DX = R * 2, DY = R * 1.78, topY = 74, dangerY = H - 72;
      const ox = (W - COLS * DX) / 2 + R;
      const dolls = (window.Dolls ? Dolls.list : []).slice(0, 5);
      const COLS_C = ['#ff7eb6', '#60a5fa', '#4ade80', '#facc15', '#c084fc'];
      const grid = [];
      const cellPos = (r, c) => [ox + c * DX + (r % 2 ? R * 0.5 : -R * 0.5), topY + r * DY];
      const makeRow = () => Array.from({ length: COLS }, () => Math.floor(Math.random() * 5));
      for (let r = 0; r < 4; r++) grid.push(makeRow());

      let aim = -Math.PI / 2, cur = Math.floor(Math.random() * 5), nxt = Math.floor(Math.random() * 5);
      let shot = null, shots = 0, score = 0, dead = 0;
      const sy = H - 42, sx = W / 2;

      function nextOrb() {
        cur = nxt;
        nxt = Math.random() < 0.12 ? 99 : Math.floor(Math.random() * 5); // 99 = 무지개 폭탄 구슬!
      }
      function fire() {
        if (dead || shot) return;
        const sp = 340;
        shot = { x: sx, y: sy, vx: Math.cos(aim) * sp, vy: Math.sin(aim) * sp, type: cur };
        Sound.sfx('jump');
      }
      function neighbors(r, c) {
        const odd = r % 2 === 1;
        const d = odd ? [[-1, 0], [-1, 1], [0, -1], [0, 1], [1, 0], [1, 1]] : [[-1, -1], [-1, 0], [0, -1], [0, 1], [1, -1], [1, 0]];
        return d.map(([dr, dc]) => [r + dr, c + dc]).filter(([nr, nc]) => nr >= 0 && nr < grid.length && nc >= 0 && nc < COLS);
      }
      function snapShot() {
        let bestR = 0, bestC = 0, bestD = 1e9;
        for (let r = 0; r <= grid.length; r++) {
          for (let c = 0; c < COLS; c++) {
            if (r < grid.length && grid[r][c] >= 0) continue;
            const [cx, cy] = cellPos(r, c);
            const d = Math.hypot(shot.x - cx, shot.y - cy);
            if (d < bestD) { bestD = d; bestR = r; bestC = c; }
          }
        }
        while (grid.length <= bestR) grid.push(Array(COLS).fill(-1));
        const type = shot.type;
        grid[bestR][bestC] = type;
        const [px, py] = cellPos(bestR, bestC);
        shot = null; shots++;

        // 무지개 폭탄 구슬은 주변 6칸 즉시 폭발!
        if (type === 99) {
          let popped = 1; grid[bestR][bestC] = -1;
          neighbors(bestR, bestC).forEach(([nr, nc]) => {
            if (grid[nr][nc] >= 0) { grid[nr][nc] = -1; popped++; }
          });
          score += popped * 6;
          fx.banner('무지개 팡!', '#ffd60a'); fx.confetti(35); fx.shake(3, 0.25); fx.burst(px, py, COLS_C, 20, 110); Sound.sfx('bomb');
        } else {
          // BFS로 같은 색 3개 이상 매칭
          const q = [[bestR, bestC]], vis = new Set([`${bestR},${bestC}`]), group = [];
          while (q.length) {
            const [r, c] = q.shift(); group.push([r, c]);
            for (const [nr, nc] of neighbors(r, c)) {
              const key = `${nr},${nc}`;
              if (!vis.has(key) && grid[nr][nc] === type) { vis.add(key); q.push([nr, nc]); }
            }
          }
          if (group.length >= 3) {
            group.forEach(([r, c]) => {
              const [gx, gy] = cellPos(r, c);
              fx.burst(gx, gy, [COLS_C[type], '#fff'], 6, 75);
              grid[r][c] = -1;
            });
            const cn = fx.combo();
            const pts = group.length * 4 + (cn > 1 ? cn * 3 : 0);
            score += pts; pitch(cn, 460);
            fx.pop(`+${pts}${cn > 1 ? ' ×' + cn : ''}`, px, py - 8, '#ffd60a', 13);
            if (group.length >= 5) { fx.confetti(25); fx.shake(2, 0.16); }
          } else { fx.comboReset(); Sound.sfx('tap'); }
        }
        // 천장에 안 붙어 있는 떠있는 구슬 전부 떨어뜨려 보너스!
        const reach = new Set(), rq = [];
        for (let c = 0; c < COLS; c++) if (grid[0] && grid[0][c] >= 0) { reach.add(`0,${c}`); rq.push([0, c]); }
        while (rq.length) {
          const [r, c] = rq.shift();
          for (const [nr, nc] of neighbors(r, c)) {
            const key = `${nr},${nc}`;
            if (!reach.has(key) && grid[nr][nc] >= 0) { reach.add(key); rq.push([nr, nc]); }
          }
        }
        let dropped = 0;
        for (let r = 0; r < grid.length; r++) for (let c = 0; c < COLS; c++) {
          if (grid[r][c] >= 0 && !reach.has(`${r},${c}`)) {
            const [gx, gy] = cellPos(r, c);
            fx.burst(gx, gy, ['#ffd60a', '#ffffff'], 5, 70);
            grid[r][c] = -1; dropped++;
          }
        }
        if (dropped > 0) { score += dropped * 6; fx.pop(`와르르 +${dropped * 6}!`, W / 2, H * 0.45, '#ffd60a', 14); Sound.sfx('coin'); }
        // 빈 끝줄 정리 + 5발마다 위에서 새 줄 내려오기
        while (grid.length && grid[grid.length - 1].every(v => v < 0)) grid.pop();
        if (shots % 5 === 0) grid.unshift(makeRow());
        if (grid.length && cellPos(grid.length - 1, 0)[1] >= dangerY) {
          dead = 0.01; fx.shake(3.5, 0.3); fx.flash('#ff5c5c', 0.2); Sound.sfx('hit');
        }
        nextOrb();
        a.score(`${score}점`);
      }

      const aimAt = (x, y) => {
        if (x === undefined) return;
        aim = clamp(Math.atan2(y - sy, x - sx), -Math.PI + 0.18, -0.18);
      };
      return {
        move(x, y, pressed) { if (pressed) aimAt(x, y); },
        down(x, y) { if (x !== undefined) { aimAt(x, y); fire(); } else fire(); },
        key(code, d) {
          if (!d) return;
          if (code === 'ArrowLeft') aim = clamp(aim - 0.16, -Math.PI + 0.18, -0.18);
          else if (code === 'ArrowRight') aim = clamp(aim + 0.16, -Math.PI + 0.18, -0.18);
          else if (code === 'ArrowUp') fire();
        },
        update(dt) {
          if (dead) { dead += dt; if (dead > 0.5) a.end(score); return; }
          if (shot) {
            const steps = 3;
            for (let k = 0; k < steps && shot; k++) {
              const h = dt / steps;
              shot.x += shot.vx * h; shot.y += shot.vy * h;
              if (shot.x < R + 4) { shot.x = R + 4; shot.vx = Math.abs(shot.vx); Sound.sfx('tap'); }
              if (shot.x > W - R - 4) { shot.x = W - R - 4; shot.vx = -Math.abs(shot.vx); Sound.sfx('tap'); }
              let hit = shot.y <= topY;
              if (!hit) {
                outer: for (let r = 0; r < grid.length; r++) for (let c = 0; c < COLS; c++) {
                  if (grid[r][c] < 0) continue;
                  const [cx, cy] = cellPos(r, c);
                  if (Math.hypot(shot.x - cx, shot.y - cy) < R * 1.82) { hit = true; break outer; }
                }
              }
              if (hit) snapShot();
            }
          }
        },
        draw() {
          const g = ctx.createLinearGradient(0, 0, 0, H);
          g.addColorStop(0, '#fdf2f8'); g.addColorStop(1, '#ede9fe');
          ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
          a.rect('rgba(236,72,153,.22)', 8, dangerY, W - 16, 1.5);

          const drawOrb = (x, y, type) => {
            if (type === 99) {
              a.circle(`hsl(${(performance.now() / 4) % 360} 90% 60%)`, x, y, R - 0.5);
              a.text('★', x, y + 3.5, 10, '#fff');
              return;
            }
            a.circle(COLS_C[type], x, y, R - 0.5);
            a.circle('rgba(255,255,255,.35)', x - 2.5, y - 2.5, R * 0.35);
            if (dolls[type]) a.hero(x, y, { size: R * 1.55, doll: dolls[type], shadow: false });
          };

          for (let r = 0; r < grid.length; r++) for (let c = 0; c < COLS; c++) {
            if (grid[r][c] >= 0) { const [cx, cy] = cellPos(r, c); drawOrb(cx, cy, grid[r][c]); }
          }
          // 조준선
          if (!shot) {
            for (let i = 1; i <= 5; i++) a.circle('rgba(236,72,153,.45)', sx + Math.cos(aim) * i * 16, sy + Math.sin(aim) * i * 16, 2);
            drawOrb(sx, sy, cur);
          } else drawOrb(shot.x, shot.y, shot.type);
          // 다음 구슬 미리보기
          a.text('NEXT', W - 26, sy - 12, 8, '#94a3b8');
          drawOrb(W - 26, sy + 2, nxt);
          if (shots === 0) a.text('원하는 방향을 탭해서 발사!', W / 2, H - 14, 10, '#be185d');
        },
      };
    },
  });

  /* ---------- 4. 리듬 톡톡 (8비트 3레인 초스피드 리듬 게임) ---------- */
  Mini.register({
    id: 'beat', order: 21, name: '리듬 톡톡', how: '내려오는 음표가 판정선에 닿을 때<br>좌 · 중 · 우 탭 (← ↓ → 키)', unit: '점', medals: [60, 140, 250], color: '#7c3aed',
    icon: ['....XXX.', '....X.X.', '....X...', '..XXX...', '.XXXX...', '.XXXX...', '..XX....', '........'],
    readyHtml: (a) => `<p class="muted-l">${a.heroNote()}</p>`,
    create(a) {
      const W = a.W, H = a.H, ctx = a.ctx, fx = a.fx;
      const LANES = 3, LW = 46, ox = (W - LANES * LW) / 2, hitY = H - 72;
      const LCOL = ['#ff5c8a', '#38bdf8', '#ffd60a'];
      const MELODY = [523, 659, 784, 659, 880, 784, 659, 587, 523, 587, 659, 784, 1046, 880, 784, 659];
      let notes = [], score = 0, life = 5, t = 0, nextNote = 0.4, mi = 0, fever = 0, dead = 0;
      const flashL = [0, 0, 0];
      let heroLane = 1, heroHop = 0;

      function hitLane(lane) {
        if (dead) return;
        flashL[lane] = 0.16; heroLane = lane; heroHop = 1;
        const idx = notes.findIndex(n => n.lane === lane && !n.done && Math.abs(n.y - hitY) < 28);
        const cx = ox + lane * LW + LW / 2;
        if (idx < 0) {
          fx.comboReset(); fx.shake(1.5, 0.12); fx.pop('MISS', cx, hitY - 16, '#ff5c5c', 11); Sound.sfx('pop'); return;
        }
        const n = notes[idx]; n.done = true;
        const d = Math.abs(n.y - hitY);
        const perf = d < 13;
        const cn = fx.combo();
        const mult = fever > 0 ? 2 : 1;
        const pts = (perf ? 4 : 2) * mult;
        score += pts;
        if (Sound.sfxOn) Sound.tone(n.freq, 0.09); else Sound.sfx('tap');
        fx.burst(cx, hitY, [LCOL[lane], '#ffffff'], perf ? 14 : 7, 85);
        fx.pop(perf ? `PERFECT +${pts}` : `GOOD +${pts}`, cx, hitY - 20, perf ? '#ffd60a' : '#fff', perf ? 12 : 10);
        if (cn > 0 && cn % 15 === 0) {
          fever = 4.2; fx.banner('피버 ×2!', '#ffd60a'); fx.confetti(35); fx.flash('#ffd60a', 0.2); Sound.sfx('win');
        }
        a.score(`${score}점${fever > 0 ? ' 🔥' : ''}`);
      }

      return {
        down(x) {
          if (x === undefined) hitLane(1);
          else if (x < W / 3) hitLane(0);
          else if (x > W * 2 / 3) hitLane(2);
          else hitLane(1);
        },
        key(code, d) {
          if (!d) return;
          if (code === 'ArrowLeft') hitLane(0);
          else if (code === 'ArrowDown' || code === 'ArrowUp') hitLane(1);
          else if (code === 'ArrowRight') hitLane(2);
        },
        update(dt) {
          t += dt; heroHop = Math.max(0, heroHop - dt * 9);
          for (let i = 0; i < 3; i++) flashL[i] = Math.max(0, flashL[i] - dt);
          if (dead) { dead += dt; if (dead > 0.5) a.end(score); return; }
          fever = Math.max(0, fever - dt);
          nextNote -= dt;
          if (nextNote <= 0) {
            const lane = Math.floor(Math.random() * 3);
            const freq = MELODY[mi++ % MELODY.length];
            notes.push({ lane, y: 54, freq, done: false });
            nextNote = Math.max(0.22, 0.48 - t * 0.0045) * (Math.random() < 0.22 ? 0.65 : 1);
          }
          const spd = Math.min(265, 165 + t * 2.4);
          notes.forEach(n => { n.y += spd * dt; });
          notes = notes.filter(n => {
            if (n.done) return false;
            if (n.y > hitY + 30) {
              life--; fx.comboReset(); fx.shake(2.5, 0.2);
              fx.pop('놓침!', ox + n.lane * LW + LW / 2, hitY - 12, '#ff5c5c', 11);
              if (life <= 0) { dead = 0.01; fx.flash('#ff5c5c', 0.22); Sound.sfx('hit'); }
              return false;
            }
            return true;
          });
        },
        draw() {
          a.rect(fever > 0 ? '#2b1654' : '#16132b', 0, 0, W, H);
          // 3레인 배경 + 눌림 광채
          for (let i = 0; i < LANES; i++) {
            const lx = ox + i * LW;
            a.rrect(flashL[i] > 0 ? 'rgba(255,255,255,.16)' : 'rgba(255,255,255,.05)', lx + 2, 54, LW - 4, H - 68, 10);
            a.circle(flashL[i] > 0 ? LCOL[i] : 'rgba(255,255,255,.22)', lx + LW / 2, hitY, 13);
            a.circle('#16132b', lx + LW / 2, hitY, 8);
          }
          // 판정선
          a.rrect(fever > 0 ? '#ffd60a' : 'rgba(255,255,255,.45)', ox + 4, hitY - 1.5, LANES * LW - 8, 3, 1.5);
          // 음표
          notes.forEach(n => {
            const cx = ox + n.lane * LW + LW / 2;
            a.circle('rgba(255,255,255,.25)', cx, n.y, 12);
            a.circle(LCOL[n.lane], cx, n.y, 9);
            a.circle('#ffffff', cx - 2.5, n.y - 2.5, 2.6);
          });
          // 리듬에 맞춰 이동·점프하는 내 캐릭터
          const hx = ox + heroLane * LW + LW / 2;
          a.hero(hx, hitY + 34 - heroHop * 9, { size: 18, sx: 1 + heroHop * 0.14, sy: 1 - heroHop * 0.14 });
          // 하트 라이프
          for (let i = 0; i < 5; i++) a.circle(i < life ? '#ff5c8a' : 'rgba(255,255,255,.18)', W / 2 - 24 + i * 12, 62, 3.6);
          if (t < 2.2) a.text('← 좌 · 중(↓) · 우 → 탭!', W / 2, H - 10, 10, '#fff');
        },
      };
    },
  });

  /* ---------- 5. 총알 피하기 (휴리스틱 상대 드래그 탄막 닷지) ---------- */
  Mini.register({
    id: 'bullet', order: 2, name: '총알 피하기',
    how: '아무 곳이나 드래그(방향키)로 이동!<br>가운데 작은 점만 안 맞으면 OK · 스치면 EMP 충전!',
    unit: '초', medals: [15, 30, 50], color: '#1e1b4b',
    icon: ['..X..X..', '........', 'X..XX..X', '..XXXX..', '..XXXX..', 'X..XX..X', '........', '..X..X..'],
    readyHtml: (a) => `<p class="muted-l">${a.heroNote()} · 손가락이 캐릭터를 안 가리게 상대 드래그!</p>`,
    create(a) {
      const W = a.W, H = a.H, ctx = a.ctx, fx = a.fx;
      const TOP = 56, BOT = H - 18, PAD = 10;
      const CORE_R = 2.7;          // 실제 피격 코어(관대한 탄막 히트박스)
      const GRAZE_R = 13.5;        // 아슬아슬 스치기(그레이즈) 판정 반경
      const GRAZE_MAX = 10;        // 10회 스치면 EMP 충격파 자동 발동

      let px = W / 2, py = H * 0.62;
      let dragging = false, lastX = 0, lastY = 0;
      const keys = { l: false, r: false, u: false, d: false };
      let t = 0, dead = 0, invuln = 1.0, shield = 0;
      let graze = 0, grazeTotal = 0;
      let bullets = [], lasers = [], items = [], waves = [];
      let spawnCd = 0.45, patternCd = 5.5, itemCd = 9.0, waveIdx = 0;
      // 배경 별
      const stars = Array.from({ length: 28 }, () => ({
        x: Math.random() * W, y: TOP + Math.random() * (BOT - TOP),
        s: 0.5 + Math.random() * 1.1, v: 6 + Math.random() * 14,
      }));

      // 플레이어 근처 억까 스폰 방지용 안전한 가장자리 좌표 생성
      function safeEdge() {
        for (let tries = 0; tries < 10; tries++) {
          const side = Math.floor(Math.random() * 4);
          let x, y;
          if (side === 0) { x = Math.random() * W; y = TOP - 6; }
          else if (side === 1) { x = Math.random() * W; y = BOT + 6; }
          else if (side === 2) { x = -6; y = TOP + Math.random() * (BOT - TOP); }
          else { x = W + 6; y = TOP + Math.random() * (BOT - TOP); }
          if (Math.hypot(x - px, y - py) > 48) return { x, y, side };
        }
        return { x: px < W / 2 ? W + 6 : -6, y: TOP - 6, side: 0 };
      }

      function addBullet(x, y, vx, vy, r, c) {
        bullets.push({ x, y, vx, vy, r: r || 2.8, c: c || '#fde047', grazed: false });
      }

      // EMP 충격파: 주변 총알을 싹 지우고 도파민 연출
      function triggerEmp(cx, cy, radius, label, color) {
        waves.push({ x: cx, y: cy, r: 6, max: radius, c: color || '#38bdf8', t: 0 });
        let cleared = 0;
        bullets = bullets.filter(b => {
          if (Math.hypot(b.x - cx, b.y - cy) <= radius) {
            cleared++;
            fx.burst(b.x, b.y, [b.c, '#ffffff'], 4, 48);
            return false;
          }
          return true;
        });
        fx.hitstop(28); fx.shake(2.6, 0.22); fx.flash(color || '#38bdf8', 0.16);
        fx.pop(cleared > 0 ? `${label} ×${cleared}` : label, cx, Math.max(TOP + 18, cy - 16), color || '#38bdf8', 12);
        Sound.sfx('win');
      }

      function spawnBasic() {
        const e = safeEdge();
        const diff = Math.min(1, t / 55);
        const spd = 46 + diff * 54 + Math.random() * 20;
        // 45% 확률로 플레이어 근처를 향해 조준(살짝 오차), 나머지는 랜덤 가로지르기
        const aimed = Math.random() < (0.35 + diff * 0.3);
        const tx = aimed ? px + (Math.random() - 0.5) * 26 : 16 + Math.random() * (W - 32);
        const ty = aimed ? py + (Math.random() - 0.5) * 26 : TOP + 20 + Math.random() * (BOT - TOP - 40);
        const ang = Math.atan2(ty - e.y, tx - e.x);
        addBullet(e.x, e.y, Math.cos(ang) * spd, Math.sin(ang) * spd, aimed ? 3.0 : 2.6, aimed ? '#fb7185' : '#fde047');
      }

      function spawnPattern() {
        waveIdx++;
        const diff = Math.min(1, t / 50);
        const roll = t < 12 ? 0 : t < 24 ? (waveIdx % 2) : (waveIdx % 3);
        if (roll === 0) {
          // 부채꼴 3~5발 산탄
          const e = safeEdge();
          const base = Math.atan2(py - e.y, px - e.x);
          const cnt = t > 25 ? 5 : 3;
          const spd = 56 + diff * 36;
          for (let i = 0; i < cnt; i++) {
            const off = (i - (cnt - 1) / 2) * 0.22;
            addBullet(e.x, e.y, Math.cos(base + off) * spd, Math.sin(base + off) * spd, 2.9, '#c084fc');
          }
          Sound.sfx('pop');
        } else if (roll === 1) {
          // 코너 원형 링 탄막 (충분한 간격으로 읽고 피하기 좋게)
          const cx = px < W / 2 ? W - 22 : 22;
          const cy = py < (TOP + BOT) / 2 ? BOT - 24 : TOP + 24;
          const n = t > 35 ? 10 : 8;
          const spd = 44 + diff * 30;
          const rot = Math.random() * Math.PI;
          for (let i = 0; i < n; i++) {
            const ang = rot + (Math.PI * 2 * i) / n;
            addBullet(cx, cy, Math.cos(ang) * spd, Math.sin(ang) * spd, 2.7, '#38bdf8');
          }
          fx.burst(cx, cy, '#38bdf8', 8, 40);
          Sound.sfx('pop');
        } else {
          // 예고선 레이저 (0.85초 경고 점선 후 발사 — 읽고 피하는 쾌감)
          const horiz = Math.random() < 0.55;
          const pos = horiz
            ? clamp(py + (Math.random() - 0.5) * 44, TOP + 24, BOT - 24)
            : clamp(px + (Math.random() - 0.5) * 44, 24, W - 24);
          lasers.push({ horiz, pos, warn: 0.85, fire: 0.28, hit: false });
          Sound.sfx('tap');
        }
      }

      return {
        down(x, y) {
          if (x === undefined || y === undefined) return;
          dragging = true; lastX = x; lastY = y;
        },
        move(x, y, pressed) {
          if (!pressed) { dragging = false; return; }
          if (!dragging) { dragging = true; lastX = x; lastY = y; return; }
          // 휴리스틱 상대 이동(1.22x 감도 + 가장자리 즉시 재정렬로 데드존 제거)
          const dx = (x - lastX) * 1.22, dy = (y - lastY) * 1.22;
          lastX = x; lastY = y;
          if (!dead) {
            px = clamp(px + dx, PAD, W - PAD);
            py = clamp(py + dy, TOP + PAD, BOT - PAD);
          }
        },
        up() { dragging = false; },
        key(code, d) {
          if (code === 'ArrowLeft') keys.l = d;
          else if (code === 'ArrowRight') keys.r = d;
          else if (code === 'ArrowUp') keys.u = d;
          else if (code === 'ArrowDown') keys.d = d;
        },
        update(dt) {
          stars.forEach(s => { s.y += s.v * dt; if (s.y > BOT) { s.y = TOP; s.x = Math.random() * W; } });
          waves.forEach(w => { w.t += dt; w.r = 6 + (w.max - 6) * Math.min(1, w.t / 0.32); });
          waves = waves.filter(w => w.t < 0.36);

          if (dead) {
            dead += dt;
            if (dead > 0.55) a.end(Number(t.toFixed(1)));
            return;
          }

          t += dt;
          invuln = Math.max(0, invuln - dt);

          // 키보드 이동 (대각선 속도 정규화)
          let kx = (keys.r ? 1 : 0) - (keys.l ? 1 : 0);
          let ky = (keys.d ? 1 : 0) - (keys.u ? 1 : 0);
          if (kx || ky) {
            const len = Math.hypot(kx, ky);
            const kspd = 128;
            px = clamp(px + (kx / len) * kspd * dt, PAD, W - PAD);
            py = clamp(py + (ky / len) * kspd * dt, TOP + PAD, BOT - PAD);
          }

          // 스폰 템포: 초반 여유롭고 갈수록 촘촘
          const maxBullets = Math.min(72, 16 + Math.floor(t * 1.25));
          spawnCd -= dt;
          if (spawnCd <= 0 && bullets.length < maxBullets) {
            spawnBasic();
            if (t > 22 && Math.random() < 0.35) spawnBasic();
            spawnCd = Math.max(0.11, 0.42 - t * 0.0055);
          }
          patternCd -= dt;
          if (patternCd <= 0) {
            spawnPattern();
            patternCd = Math.max(2.1, 5.2 - t * 0.055);
          }
          // 아이템 (황금 EMP 별 / 시안 실드)
          itemCd -= dt;
          if (itemCd <= 0 && items.length < 2) {
            const kind = shield === 0 && Math.random() < 0.45 ? 'shield' : 'star';
            items.push({
              x: 24 + Math.random() * (W - 48),
              y: TOP + 28 + Math.random() * (BOT - TOP - 56),
              kind, life: 8.5,
            });
            itemCd = 8.5 + Math.random() * 4;
          }

          // 아이템 충돌
          items = items.filter(it => {
            it.life -= dt;
            if (Math.hypot(it.x - px, it.y - py) < 14) {
              if (it.kind === 'shield') {
                shield = 1;
                fx.pop('실드 ON!', it.x, it.y - 10, '#38bdf8', 12);
                fx.burst(it.x, it.y, '#38bdf8', 12, 65);
                Sound.sfx('coin');
              } else {
                triggerEmp(it.x, it.y, 76, '별 EMP!', '#ffd60a');
              }
              return false;
            }
            return it.life > 0;
          });

          // 총알 이동 + 그레이즈 + 피격 판정
          let hitNow = false;
          bullets = bullets.filter(b => {
            b.x += b.vx * dt; b.y += b.vy * dt;
            if (b.x < -14 || b.x > W + 14 || b.y < TOP - 14 || b.y > BOT + 14) return false;
            const d = Math.hypot(b.x - px, b.y - py);
            const hitR = CORE_R + b.r * 0.72;
            if (invuln <= 0 && d < hitR) { hitNow = true; return false; }
            if (!b.grazed && d < GRAZE_R) {
              b.grazed = true;
              graze++; grazeTotal++;
              pitch(graze, 660);
              fx.burst((px + b.x) / 2, (py + b.y) / 2, ['#ffffff', '#38bdf8'], 4, 42);
              if (graze >= GRAZE_MAX) {
                graze = 0;
                triggerEmp(px, py, 74, 'EMP 충격파!', '#38bdf8');
              }
            }
            return true;
          });

          // 레이저 업데이트
          lasers = lasers.filter(l => {
            if (l.warn > 0) {
              l.warn -= dt;
              if (l.warn <= 0) { fx.shake(1.8, 0.14); Sound.sfx('bomb'); }
              return true;
            }
            l.fire -= dt;
            if (invuln <= 0) {
              const dist = l.horiz ? Math.abs(py - l.pos) : Math.abs(px - l.pos);
              if (dist < CORE_R + 3.2) hitNow = true;
            }
            return l.fire > 0;
          });

          if (hitNow) {
            if (shield > 0) {
              shield = 0; invuln = 1.3;
              triggerEmp(px, py, 82, '실드 방어!', '#38bdf8');
            } else {
              dead = 0.01;
              fx.hitstop(50); fx.shake(4.2, 0.35); fx.flash('#ff5c5c', 0.25);
              fx.burst(px, py, ['#ff5c5c', '#ffd60a', '#ffffff'], 22, 110);
              Sound.sfx('hit');
            }
          }

          a.score(`${t.toFixed(1)}초${shield ? ' 🛡️' : ''}`);
        },
        draw() {
          // 딥 스페이스 아레나 배경
          a.rect('#0f1026', 0, 0, W, H);
          stars.forEach(s => a.circle('rgba(255,255,255,.32)', s.x, s.y, s.s));
          // 아레나 경계
          ctx.strokeStyle = 'rgba(129,140,248,.28)';
          ctx.lineWidth = 1;
          ctx.strokeRect(2.5, TOP, W - 5, BOT - TOP);

          // 상단 그레이즈 EMP 게이지 바
          const gw = W - 28, gx = 14, gy = TOP + 5;
          a.rrect('rgba(255,255,255,.12)', gx, gy, gw, 4, 2);
          if (graze > 0) a.rrect('#38bdf8', gx, gy, gw * (graze / GRAZE_MAX), 4, 2);

          // EMP 파동 링
          waves.forEach(w => {
            ctx.save();
            ctx.globalAlpha = Math.max(0, 1 - w.t / 0.36);
            ctx.strokeStyle = w.c;
            ctx.lineWidth = 2.6;
            ctx.beginPath(); ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2); ctx.stroke();
            ctx.restore();
          });

          // 레이저 (예고 점선 → 네온 빔)
          lasers.forEach(l => {
            ctx.save();
            if (l.warn > 0) {
              ctx.strokeStyle = Math.floor(l.warn * 18) % 2 ? 'rgba(251,113,133,.85)' : 'rgba(255,255,255,.35)';
              ctx.lineWidth = 1.2;
              ctx.setLineDash([4, 4]);
              ctx.beginPath();
              if (l.horiz) { ctx.moveTo(3, l.pos); ctx.lineTo(W - 3, l.pos); }
              else { ctx.moveTo(l.pos, TOP); ctx.lineTo(l.pos, BOT); }
              ctx.stroke();
            } else {
              const aBeam = Math.min(1, l.fire / 0.14);
              ctx.globalAlpha = aBeam;
              if (l.horiz) {
                a.rect('rgba(251,113,133,.45)', 3, l.pos - 5.5, W - 6, 11);
                a.rect('#ffffff', 3, l.pos - 2.2, W - 6, 4.4);
              } else {
                a.rect('rgba(251,113,133,.45)', l.pos - 5.5, TOP, 11, BOT - TOP);
                a.rect('#ffffff', l.pos - 2.2, TOP, 4.4, BOT - TOP);
              }
            }
            ctx.restore();
          });

          // 아이템
          items.forEach(it => {
            const pulse = 1 + Math.sin(t * 9) * 0.14;
            if (it.kind === 'shield') {
              a.circle('rgba(56,189,248,.28)', it.x, it.y, 9 * pulse);
              a.circle('#38bdf8', it.x, it.y, 5.5);
              a.circle('#ffffff', it.x - 1.4, it.y - 1.4, 1.8);
            } else {
              a.circle('rgba(255,214,10,.28)', it.x, it.y, 9 * pulse);
              a.poly('#ffd60a', [it.x, it.y - 6, it.x + 2, it.y - 2, it.x + 6, it.y, it.x + 2, it.y + 2, it.x, it.y + 6, it.x - 2, it.y + 2, it.x - 6, it.y, it.x - 2, it.y - 2]);
            }
          });

          // 총알 (외곽 글로우 + 하얀 코어)
          bullets.forEach(b => {
            a.circle(b.c, b.x, b.y, b.r + 0.9);
            a.circle('#ffffff', b.x, b.y, b.r * 0.55);
          });

          // 플레이어 캐릭터 + 관대한 중심 코어 표시 + 실드 링
          if (!dead) {
            if (invuln <= 0 || Math.floor(invuln * 18) % 2 === 0) {
              a.hero(px, py, { size: 15, shadow: false });
              // 그레이즈 범위 은은한 링
              ctx.save();
              ctx.strokeStyle = 'rgba(56,189,248,.16)';
              ctx.lineWidth = 0.8;
              ctx.beginPath(); ctx.arc(px, py, GRAZE_R, 0, Math.PI * 2); ctx.stroke();
              if (shield > 0) {
                ctx.strokeStyle = '#38bdf8';
                ctx.lineWidth = 1.8;
                ctx.beginPath(); ctx.arc(px, py, 10.5 + Math.sin(t * 8) * 0.8, 0, Math.PI * 2); ctx.stroke();
              }
              ctx.restore();
              // 실제 피격 코어 점 (직관적 휴리스틱 가시성)
              a.circle('rgba(56,189,248,.5)', px, py, CORE_R + 1.1);
              a.circle('#ffffff', px, py, CORE_R * 0.72);
            }
          }

          if (t < 2.6) a.text('아무 곳이나 드래그해서 피하세요!', W / 2, H - 6, 9.5, 'rgba(255,255,255,.85)');
          else if (grazeTotal > 0) a.text(`그레이즈 ${grazeTotal} · EMP ${graze}/${GRAZE_MAX}`, W / 2, H - 6, 8.5, 'rgba(148,163,184,.85)');
        },
      };
    },
  });
})();
