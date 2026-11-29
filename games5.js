/* 미니게임 4종 (도파민 연출 + 아이템 강화): 벽돌 깨기(멀티볼·와이드·파이어볼), 뱀(황금피버·슬로우), 짝 맞추기(콤보시간단축·투시), 미로 탈출(시간추가·부스터) */
(() => {
  const INK = '#1a1a1a';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---------- 벽돌 깨기 ---------- */
  Mini.register({
    id: 'brick', order: 74, name: '벽돌 깨기', how: '받침대를 끌거나 ← → 키, 폰 기울이기로 움직여<br>공을 튕겨 벽돌을 깨세요 (멀티볼·파이어볼 아이템!)', unit: '개', medals: [25, 60, 110], color: '#ff7a45', tilt: true,
    icon: ['XX.XX.XX', 'XX.XX.XX', '........', 'XX.XX...', '........', '....X...', '........', '..XXXX..'],
    create(a) {
      const W = a.W, H = a.H, BASE_PW = 34, PY = H - 46, BR = 3, COLS = 7, BW = (W - 20 - (COLS - 1) * 3) / COLS, BH = 8;
      const COLORS = ['#ff5c5c', '#ff9f0a', '#ffd60a', '#34c759', '#3a9bff', '#af52de'];
      const fx = a.fx;
      let px = W / 2, balls = [], bricks = [], drops = [], broke = 0, level = 0, keys = {}, tiltX = null, dead = 0, target = null, wideT = 0, fireT = 0;
      const curPW = () => wideT > 0 ? BASE_PW * 1.55 : BASE_PW;
      function build() {
        bricks = []; drops = [];
        const rows = Math.min(6, 4 + level);
        for (let r = 0; r < rows; r++) for (let c = 0; c < COLS; c++) bricks.push({ x: 10 + c * (BW + 3), y: 80 + r * (BH + 3), c: COLORS[(r + level) % COLORS.length], hp: r < level ? 2 : 1 });
        balls = [{ x: px, y: PY - BR - 1, vx: 0, vy: 0, stuck: true, tr: [] }];
      }
      build();
      const launch = () => {
        balls.forEach(ball => {
          if (ball.stuck) {
            const sp = 185 + level * 18;
            ball.vx = (Math.random() - 0.5) * 95; ball.vy = -sp; ball.stuck = false;
            Sound.sfx('tap');
          }
        });
      };
      return {
        key(code, down) { keys[code] = down; if (down && code === 'ArrowUp') launch(); },
        tilt(g) { tiltX = clamp(g / 20, -1, 1); },
        move(x, y, pressed) { if (pressed) target = x; },
        down(x) { if (x !== undefined) target = x; launch(); },
        up() { target = null; },
        update(dt) {
          if (dead) { dead += dt; if (dead > 0.7) a.end(broke); return; }
          wideT = Math.max(0, wideT - dt); fireT = Math.max(0, fireT - dt);
          const pw = curPW();
          const kx = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0);
          if (target !== null) px += clamp(target - px, -340 * dt, 340 * dt);
          else if (kx) px += kx * 225 * dt;
          else if (tiltX !== null) px += tiltX * 225 * dt;
          px = clamp(px, pw / 2 + 4, W - pw / 2 - 4);
          const steps = 3;
          for (let s = 0; s < steps; s++) {
            const h = dt / steps;
            for (const ball of balls) {
              if (ball.stuck) { ball.x = px; ball.y = PY - BR - 1; continue; }
              ball.x += ball.vx * h; ball.y += ball.vy * h;
              if (ball.x < BR + 4) { ball.x = BR + 4; ball.vx = Math.abs(ball.vx); }
              if (ball.x > W - BR - 4) { ball.x = W - BR - 4; ball.vx = -Math.abs(ball.vx); }
              if (ball.y < 64 + BR) { ball.y = 64 + BR; ball.vy = Math.abs(ball.vy); }
              if (ball.vy > 0 && ball.y + BR >= PY && ball.y + BR <= PY + 6 && Math.abs(ball.x - px) <= pw / 2 + BR) {
                const off = (ball.x - px) / (pw / 2), sp = Math.min(260, Math.hypot(ball.vx, ball.vy) * 1.015);
                const ang = off * 1.1;
                ball.vx = Math.sin(ang) * sp; ball.vy = -Math.cos(ang) * sp; ball.y = PY - BR;
                fx.comboReset(); fx.burst(ball.x, PY, '#ffffff', 5, 50); Sound.sfx('tap');
              }
              for (const b of bricks) {
                if (b.hp <= 0) continue;
                const cx = clamp(ball.x, b.x, b.x + BW), cy = clamp(ball.y, b.y, b.y + BH);
                const dx = ball.x - cx, dy = ball.y - cy;
                if (dx * dx + dy * dy <= BR * BR) {
                  if (fireT <= 0) {
                    if (Math.abs(dx) > Math.abs(dy)) ball.vx = dx > 0 ? Math.abs(ball.vx) : -Math.abs(ball.vx);
                    else ball.vy = dy > 0 ? Math.abs(ball.vy) : -Math.abs(ball.vy);
                  }
                  b.hp -= fireT > 0 ? 2 : 1;
                  if (b.hp <= 0) {
                    broke++;
                    const n = fx.combo();
                    fx.burst(b.x + BW / 2, b.y + BH / 2, [b.c, '#ffffff', '#ffd60a'], 9, 85);
                    if (Sound.sfxOn) Sound.tone(420 * Math.pow(1.06, Math.min(n, 16)), 0.06);
                    if (n >= 5 && n % 5 === 0) { fx.pop(`${n}연쇄!`, b.x + BW / 2, b.y, '#ffd60a', 13); fx.shake(1.8, 0.16); }
                    if (Math.random() < 0.24) {
                      const kinds = ['multi', 'wide', 'fire'];
                      drops.push({ type: kinds[Math.floor(Math.random() * kinds.length)], x: b.x + BW / 2, y: b.y + BH / 2, t: 0 });
                    }
                  } else { Sound.sfx('tap'); fx.burst(b.x + BW / 2, b.y + BH / 2, '#ffffff', 4, 45); }
                  if (fireT <= 0) break;
                }
              }
            }
          }
          balls.forEach(ball => {
            if (!ball.stuck) { ball.tr.push({ x: ball.x, y: ball.y }); if (ball.tr.length > 6) ball.tr.shift(); }
          });
          balls = balls.filter(ball => ball.y <= H + 12);
          if (!balls.length) { dead = 0.01; fx.shake(4, 0.35); fx.flash('#ff5c5c', 0.2); Sound.sfx('hit'); }
          // 아이템 먹기
          drops.forEach(d => { d.y += 68 * dt; d.t += dt; });
          drops = drops.filter(d => {
            if (Math.abs(d.x - px) <= pw / 2 + 6 && Math.abs(d.y - PY) <= 10) {
              if (d.type === 'multi') {
                const src = balls[0] || { x: px, y: PY - 6, vx: 60, vy: -150 };
                const sp = Math.max(155, Math.hypot(src.vx, src.vy));
                [-0.45, 0.45].forEach(ang => { if (balls.length < 7) balls.push({ x: src.x, y: src.y, vx: Math.sin(ang) * sp, vy: -Math.cos(ang) * sp, stuck: false, tr: [] }); });
                fx.banner('멀티볼 ×3!', '#3a9bff'); fx.flash('#3a9bff', 0.18);
              } else if (d.type === 'wide') {
                wideT = 8; fx.pop('와이드 패들!', px, PY - 16, '#34c759', 13);
              } else {
                fireT = 6; fx.banner('파이어볼!', '#ff5c5c'); fx.flash('#ff9f0a', 0.22); fx.shake(2.5, 0.25);
              }
              fx.burst(d.x, PY, '#ffd60a', 12, 80); Sound.sfx('win');
              return false;
            }
            return d.y < H + 12;
          });
          if (bricks.every(b => b.hp <= 0)) {
            level++; fx.confetti(65); fx.flash('#ffd60a', 0.25); fx.banner(`${level + 1}단계 돌파!`, '#ffd60a'); fx.hitstop(70); Sound.sfx('win');
            build();
          }
          a.score(`${broke}개`);
        },
        draw() {
          const g = a.ctx.createLinearGradient(0, 0, 0, H);
          g.addColorStop(0, fireT > 0 ? '#361626' : '#1d2340'); g.addColorStop(1, fireT > 0 ? '#522230' : '#2d3766');
          a.ctx.fillStyle = g; a.ctx.fillRect(0, 0, W, H);
          a.rrect('rgba(255,255,255,.06)', 4, 64, W - 8, H - 70, 6);
          bricks.forEach(b => {
            if (b.hp > 0) {
              a.box(b.c, b.x, b.y, BW, BH);
              a.rrect('rgba(255,255,255,.35)', b.x + 2, b.y + 1.5, BW - 4, 1.6, 0.8);
              if (b.hp > 1) a.rrect('rgba(0,0,0,.28)', b.x + BW / 2 - 4, b.y + BH / 2 - 0.8, 8, 1.6, 0.8);
            }
          });
          drops.forEach(d => {
            const col = d.type === 'multi' ? '#3a9bff' : d.type === 'wide' ? '#34c759' : '#ff5c5c';
            const lbl = d.type === 'multi' ? '×3' : d.type === 'wide' ? '↔' : '🔥';
            a.circle('rgba(255,255,255,.22)', d.x, d.y, 7.5);
            a.circle(col, d.x, d.y, 5.8);
            a.text(lbl, d.x, d.y + 2.5, 6.5, '#fff');
          });
          const pw = curPW();
          a.rrect('rgba(0,0,0,.25)', px - pw / 2, PY + 2, pw, 5, 2.5);
          a.rrect(wideT > 0 ? '#34c759' : '#f2f2f7', px - pw / 2, PY, pw, 5, 2.5);
          balls.forEach(ball => {
            ball.tr.forEach((p, i) => a.circle(fireT > 0 ? `rgba(255,159,10,${i / 9})` : `rgba(255,255,255,${i / 14})`, p.x, p.y, BR * (0.5 + i / 12)));
            a.circle(fireT > 0 ? '#ff5c5c' : '#ffffff', ball.x, ball.y, BR + (fireT > 0 ? 0.6 : 0));
            if (fireT > 0) a.circle('#ffd60a', ball.x, ball.y, BR * 0.55);
          });
          if (balls.length && balls[0].stuck) a.text(level ? `${level + 1}단계 · 탭해서 발사` : '탭해서 발사', W / 2, PY - 30, 11, '#fff');
        },
      };
    },
  });

  /* ---------- 인형 기차 (미니게임천국 '줄줄이' 스타일 뱀 리메이크) ---------- */
  Mini.register({
    id: 'snake', order: 17, name: '인형 기차', how: '스와이프 · 방향키로 인형 친구를 줄줄이 모아요<br>황금 친구(피버: 꼬리 통과 무적 ×2!) · 시계(슬로우)', unit: '명', medals: [12, 26, 45], color: '#2fb35f',
    icon: ['........', '.XX.XX..', '.XX.XX..', '....XX..', '.XX.XX..', '.XXXXX..', '........', '........'],
    readyHtml: (a) => `<p class="muted-l">${a.heroNote()}</p>`,
    create(a) {
      const W = a.W, H = a.H, C = 12, COLS = Math.floor((W - 12) / C), ROWS = Math.floor((H - 88) / C), ox = (W - COLS * C) / 2, oy = 70;
      const fx = a.fx;
      const allDolls = window.Dolls ? Dolls.list : [];
      const pickDoll = () => allDolls.length ? allDolls[Math.floor(Math.random() * allDolls.length)] : null;
      const midY = Math.floor(ROWS / 2);
      // 0번은 내 캐릭터(리더), 1번부터는 데려온 인형 친구들이 줄줄이 따라온다
      let body = [
        { x: 4, y: midY, doll: null },
        { x: 3, y: midY, doll: pickDoll() },
        { x: 2, y: midY, doll: pickDoll() },
      ];
      let dir = { x: 1, y: 0 }, queue = [], friends = [], slowItem = null;
      let acc = 0, speed = 0.125, dead = 0, start = null, prev = body.map(p => ({ ...p })), eaten = 0, fever = 0, slowT = 0, nextSlow = 10, t = 0;

      const free = () => {
        let p, tries = 0;
        do { p = { x: Math.floor(Math.random() * COLS), y: Math.floor(Math.random() * ROWS) }; tries++; }
        while (tries < 60 && (body.some(b => b.x === p.x && b.y === p.y) || friends.some(f => f.x === p.x && f.y === p.y)));
        return p;
      };
      const spawnFriend = (forceGold) => {
        const p = free();
        p.gold = forceGold || Math.random() < 0.24;
        p.doll = pickDoll();
        p.ph = Math.random() * 6;
        friends.push(p);
      };
      spawnFriend(false);
      spawnFriend(false); // 2마리 동시 배치로 동선 선택과 스피드감 극대화

      const turn = (x, y) => {
        const last = queue.length ? queue[queue.length - 1] : dir;
        if (last.x === -x && last.y === -y) return;
        if (last.x === x && last.y === y) return;
        if (queue.length < 3) queue.push({ x, y });
      };

      return {
        key(code, down) { if (!down) return; ({ ArrowUp: () => turn(0, -1), ArrowDown: () => turn(0, 1), ArrowLeft: () => turn(-1, 0), ArrowRight: () => turn(1, 0) })[code]?.(); },
        down(x, y) { start = x === undefined ? null : { x, y }; },
        up(x, y) {
          if (!start) return;
          const dx = x - start.x, dy = y - start.y; start = null;
          if (Math.hypot(dx, dy) < 7) return;
          if (Math.abs(dx) > Math.abs(dy)) turn(Math.sign(dx), 0); else turn(0, Math.sign(dy));
        },
        update(dt) {
          t += dt;
          if (dead) { dead += dt; if (dead > 0.55) a.end(body.length); return; }
          fever = Math.max(0, fever - dt); slowT = Math.max(0, slowT - dt);
          nextSlow -= dt;
          if (nextSlow <= 0 && !slowItem) { slowItem = { ...free(), t: 0 }; nextSlow = 12; }
          if (slowItem) { slowItem.t += dt; if (slowItem.t > 7.5) slowItem = null; }

          const curSpeed = slowT > 0 ? speed * 1.42 : fever > 0 ? Math.max(0.064, speed * 0.9) : speed;
          acc += dt;
          if (acc >= curSpeed) {
            acc -= curSpeed;
            if (queue.length) dir = queue.shift();
            prev = body.map(p => ({ ...p }));
            const head = { x: body[0].x + dir.x, y: body[0].y + dir.y, doll: null };
            const hitWall = head.x < 0 || head.y < 0 || head.x >= COLS || head.y >= ROWS;
            const hitSelf = fever <= 0 && body.slice(0, -1).some(b => b.x === head.x && b.y === head.y);
            if (hitWall || hitSelf) {
              dead = 0.01; fx.shake(4, 0.32); fx.flash('#ff5c5c', 0.2);
              fx.burst(ox + body[0].x * C + C / 2, oy + body[0].y * C + C / 2, ['#ff5c5c', '#ffd60a', '#2fb35f'], 18, 95);
              Sound.sfx('hit'); return;
            }
            // 각 꼬리가 앞 칸의 좌표를 따라오도록 (인형 종류는 유지!)
            const tailPos = { x: body[body.length - 1].x, y: body[body.length - 1].y };
            for (let i = body.length - 1; i >= 1; i--) { body[i].x = body[i - 1].x; body[i].y = body[i - 1].y; }
            body[0].x = head.x; body[0].y = head.y;

            const hx = ox + head.x * C + C / 2, hy = oy + head.y * C + C / 2;
            const fi = friends.findIndex(f => f.x === head.x && f.y === head.y);
            if (fi >= 0) {
              const f = friends.splice(fi, 1)[0];
              eaten++;
              const n = fx.combo();
              const grow = (f.gold ? 2 : 1) + (fever > 0 ? 1 : 0);
              for (let g = 0; g < grow; g++) {
                body.push({ x: tailPos.x, y: tailPos.y, doll: g === 0 ? f.doll : pickDoll() });
                prev.push({ x: tailPos.x, y: tailPos.y, doll: f.doll });
              }
              speed = Math.max(0.064, speed - 0.0026);
              fx.burst(hx, hy, f.gold ? ['#ffd60a', '#ffffff', '#ff6fb5'] : ['#ff9ec7', '#ffd60a', '#ffffff'], f.gold ? 18 : 11, 85);
              fx.pop(f.gold ? `황금 합류! +${grow}` : `${f.doll ? f.doll.name : '친구'} +${grow}`, hx, hy - 10, f.gold ? '#ffd60a' : '#2f7a45', f.gold ? 13 : 11);
              if (Sound.sfxOn) Sound.tone(440 * Math.pow(1.07, Math.min(n, 14)), 0.075);
              if (f.gold) { fever = 4.8; fx.banner('무지개 피버! 꼬리 무적', '#ffd60a'); fx.flash('#fff3b0', 0.22); fx.confetti(35); Sound.sfx('win'); }
              if (body.length % 10 === 0) { fx.confetti(40); fx.banner(`${body.length}명 대행진!`, '#2fb35f'); Sound.sfx('win'); }
              while (friends.length < 2) spawnFriend(false);
            }
            if (slowItem && head.x === slowItem.x && head.y === slowItem.y) {
              slowItem = null; slowT = 4.5;
              spawnFriend(true);
              fx.banner('슬로우 + 황금 친구!', '#3a9bff'); fx.burst(hx, hy, ['#3a9bff', '#ffd60a', '#ffffff'], 16, 85); Sound.sfx('coin');
            }
          }
          a.score(`${body.length}명${fever > 0 ? ' 🔥' : ''}`);
        },
        draw() {
          a.rect(fever > 0 ? '#fff7cf' : slowT > 0 ? '#e3f2ff' : '#e8f8e5', 0, 0, W, H);
          a.rrect(fever > 0 ? '#ffe58f' : slowT > 0 ? '#c8e4ff' : '#cef0c7', ox - 3, oy - 3, COLS * C + 6, ROWS * C + 6, 9);
          for (let y = 0; y < ROWS; y++) for (let x = (y % 2); x < COLS; x += 2) a.rect('rgba(255,255,255,.38)', ox + x * C, oy + y * C, C, C);

          // 들판에서 기다리는 인형 친구들
          friends.forEach(f => {
            const fx0 = ox + f.x * C + C / 2, fy0 = oy + f.y * C + C / 2;
            const hop = Math.abs(Math.sin(t * 7 + f.ph)) * 2.5;
            if (f.gold) {
              a.circle('rgba(255,214,10,.42)', fx0, fy0, C * 0.72 + Math.sin(t * 10) * 1.2);
              a.circle('#ffd60a', fx0, fy0 - C * 0.72 - hop, 2.2);
            } else {
              a.circle('rgba(255,111,181,.22)', fx0, fy0, C * 0.58);
            }
            a.hero(fx0, fy0 - hop, { size: C * 1.15, doll: f.doll, shadow: true });
          });

          // 시계 아이템
          if (slowItem) {
            const sx = ox + slowItem.x * C + C / 2, sy = oy + slowItem.y * C + C / 2;
            a.circle('rgba(58,155,255,.28)', sx, sy, 7.5);
            a.circle('#3a9bff', sx, sy, 5.2);
            a.rrect('#fff', sx - 0.5, sy - 3, 1, 3, 0.5); a.rrect('#fff', sx - 0.5, sy - 0.5, 2.5, 1, 0.5);
          }

          // 부드럽게 보간된 인형 기차 위치
          const curSpeed = slowT > 0 ? speed * 1.42 : fever > 0 ? Math.max(0.064, speed * 0.9) : speed;
          const k = dead ? 1 : Math.min(1, acc / curSpeed);
          const pos = body.map((b, i) => {
            const p = prev[i] || b;
            return { x: ox + (p.x + (b.x - p.x) * k) * C + C / 2, y: oy + (p.y + (b.y - p.y) * k) * C + C / 2, doll: b.doll };
          });

          // 기차 연결 리본
          a.ctx.strokeStyle = fever > 0 ? `hsl(${(t * 240) % 360} 90% 58%)` : 'rgba(255,255,255,.78)';
          a.ctx.lineWidth = fever > 0 ? 4.5 : 3; a.ctx.lineCap = 'round'; a.ctx.lineJoin = 'round';
          a.ctx.beginPath(); pos.forEach((p, i) => i ? a.ctx.lineTo(p.x, p.y) : a.ctx.moveTo(p.x, p.y)); a.ctx.stroke();

          // 뒤에서부터 그려서 리더가 항상 맨 앞에
          for (let i = pos.length - 1; i >= 1; i--) {
            const p = pos[i], hop = Math.abs(Math.sin(t * 11 - i * 0.65)) * 2.2;
            const prevP = pos[i - 1];
            a.hero(p.x, p.y - hop, { size: C * 1.12, doll: p.doll, flipX: prevP.x < p.x - 0.5, shadow: false });
          }
          // 리더 (내 장착 캐릭터!)
          const h = pos[0], hHop = Math.abs(Math.sin(t * 11)) * 2.6;
          if (fever > 0) a.circle('rgba(255,214,10,.38)', h.x, h.y - hHop, C * 0.85);
          a.hero(h.x, h.y - hHop, { size: C * 1.32, flipX: dir.x < 0, shadow: true });

          if (eaten === 0 && !dead) a.text('스와이프 · 방향키로 친구를 데려와요!', W / 2, oy - 14, 10, '#2f7a45');
        },
      };
    },
  });

  /* ---------- 짝 맞추기: 연속 콤보(-2초 보너스) + 투시 안경 아이템 ---------- */
  Mini.register({
    id: 'match', order: 76, name: '짝 맞추기', how: '카드를 두 장씩 뒤집어 같은 인형 찾기<br>연속 성공 시 -2초 보너스! 투시 아이템 1회', unit: '초', lower: true, medals: [70, 45, 32], color: '#ff5c8a',
    icon: ['XXX.XXX.', 'X.X.X.X.', 'XXX.XXX.', '........', 'XXX.XXX.', 'X.X.XXX.', 'XXX.XXX.', '........'],
    create(a) {
      const W = a.W, H = a.H, COLS = 4, ROWS = 4, GAP = 6, CW = (W - 20 - GAP * (COLS - 1)) / COLS, CH = CW * 1.25, oy = 94;
      const fx = a.fx, HINT_BTN = { x: W - 26, y: 74 };
      const dolls = (window.Dolls ? Dolls.list : []).slice().sort(() => Math.random() - 0.5).slice(0, 8);
      const cards = dolls.concat(dolls).sort(() => Math.random() - 0.5).map((d, i) => ({ d, i, x: 10 + (i % COLS) * (CW + GAP), y: oy + Math.floor(i / COLS) * (CH + GAP), open: 0, target: 0, done: false }));
      let picked = [], lock = 0, time = 0, pairs = 0, finished = 0, peek = 1.2, hintLeft = 1;
      return {
        down(x, y) {
          if (x === undefined || lock > 0 || peek > 0 || finished) return;
          if (hintLeft > 0 && Math.hypot(x - HINT_BTN.x, y - HINT_BTN.y) < 16) {
            hintLeft--; peek = 1.35; picked.forEach(p => { p.target = 0; }); picked = [];
            fx.flash('#ffd60a', 0.2); fx.banner('투시!', '#ff5c8a'); Sound.sfx('win');
            return;
          }
          const c = cards.find(c => !c.done && c.target === 0 && x > c.x && x < c.x + CW && y > c.y && y < c.y + CH);
          if (!c || picked.length >= 2) return;
          c.target = 1; picked.push(c); Sound.sfx('flip');
          if (picked.length === 2) {
            if (picked[0].d.id === picked[1].d.id) {
              const mx = (picked[0].x + picked[1].x + CW) / 2, my = (picked[0].y + picked[1].y + CH) / 2;
              picked.forEach(p => { p.done = true; }); picked = []; pairs++;
              const n = fx.combo();
              fx.burst(mx, my, ['#ff5c8a', '#ffd60a', '#34c759', '#ffffff'], 16, 90);
              if (n >= 2) { time = Math.max(0, time - 2); fx.pop(`연속 ×${n}! -2초`, mx, my - 8, '#34c759', 14); fx.hitstop(35); }
              else fx.pop('짝!', mx, my - 8, '#ff5c8a', 13);
              if (Sound.sfxOn) Sound.tone(480 * Math.pow(1.12, n - 1), 0.12);
              if (pairs === 8) { finished = 0.01; fx.confetti(95); fx.banner('완벽 클리어!', '#ff5c8a'); fx.flash('#fff', 0.25); Sound.sfx('win'); }
            } else {
              lock = 0.65; fx.comboReset(); fx.shake(1.6, 0.18);
            }
          }
        },
        update(dt) {
          if (finished) { finished += dt; if (finished > 0.9) a.end(Math.round(time)); return; }
          if (peek > 0) { peek -= dt; cards.forEach(c => { if (!c.done) c.target = peek > 0 ? 1 : 0; }); }
          else time += dt;
          if (lock > 0) { lock -= dt; if (lock <= 0) { picked.forEach(p => { p.target = 0; }); picked = []; Sound.sfx('pop'); } }
          cards.forEach(c => { c.open += (c.target - c.open) * Math.min(1, dt * 15); });
          a.score(`${Math.floor(time)}초 · ${pairs}/8`);
        },
        draw() {
          a.rect('#fff0f5', 0, 0, W, H);
          // 투시 안경 버튼
          a.rrect(hintLeft ? '#ff5c8a' : 'rgba(0,0,0,.12)', HINT_BTN.x - 18, HINT_BTN.y - 10, 36, 20, 10);
          a.text(hintLeft ? '👁 투시' : '사용됨', HINT_BTN.x, HINT_BTN.y + 3, 8.5, hintLeft ? '#fff' : '#888');
          cards.forEach(c => {
            const k = Math.abs(Math.cos(c.open * Math.PI)), showFront = c.open > 0.5, cx = c.x + CW / 2, w = CW * Math.max(0.04, k);
            a.rrect('rgba(0,0,0,.1)', cx - w / 2, c.y + 2, w, CH, 6);
            if (showFront) {
              a.rrect(c.done ? '#e8fff0' : '#ffffff', cx - w / 2, c.y, w, CH, 6);
              if (k > 0.3) a.ctx.save(), a.ctx.translate(cx, c.y + CH / 2), a.ctx.scale(k, 1), Dolls.draw(a.rrect, c.d, -8, -8, 2), a.ctx.restore();
              if (c.done) a.circle('#34c759', cx + w / 2 - 5, c.y + 5, 2.5);
            } else {
              a.rrect('#ff5c8a', cx - w / 2, c.y, w, CH, 6);
              if (k > 0.3) { a.circle('rgba(255,255,255,.35)', cx, c.y + CH / 2, 6 * k); a.text('?', cx, c.y + CH / 2 + 4, 11, '#fff'); }
            }
          });
          if (peek > 0) a.text('잘 기억하세요!', W / 2 - 14, oy - 16, 12, '#c2185b');
        },
      };
    },
  });

  /* ---------- 미로 탈출: 모래시계(+5초) · 부스터 · 잔상 연출 ---------- */
  Mini.register({
    id: 'maze', order: 77, name: '미로 탈출', how: '폰을 기울이거나 방향키, 끌기로 이동해<br>60초 안에 미로 탈출 (모래시계 +5초 · 부스터!)', unit: '개', medals: [2, 4, 7], color: '#8e6bdc', tilt: true,
    icon: ['XXXXXXXX', 'X.....X.', 'X.XXX.X.', 'X.X...X.', 'X.X.XXX.', 'X.X....X', 'X.XXXX.X', 'XXXXXXXX'],
    readyHtml: (a) => `<p class="muted-l">${a.heroNote()}</p>`,
    create(a) {
      const W = a.W, H = a.H, fx = a.fx;
      let cols, rows, cell, ox, oy, walls, ball, goal, items = [], trail = [], solved = 0, time = 60, keys = {}, tilt = null, drag = null, flash = 0, boostT = 0;
      function build() {
        cols = 5 + Math.min(4, solved); rows = Math.round(cols * 1.5);
        cell = Math.min((W - 16) / cols, (H - 110) / rows); ox = (W - cols * cell) / 2; oy = 74;
        const v = Array.from({ length: rows }, () => Array(cols).fill(false));
        const right = Array.from({ length: rows }, () => Array(cols).fill(true)), down = Array.from({ length: rows }, () => Array(cols).fill(true));
        const stack = [[0, 0]]; v[0][0] = true;
        while (stack.length) {
          const [r, c] = stack[stack.length - 1];
          const n = [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].filter(([y, x]) => y >= 0 && x >= 0 && y < rows && x < cols && !v[y][x]);
          if (!n.length) { stack.pop(); continue; }
          const [y, x] = n[Math.floor(Math.random() * n.length)];
          if (y === r) right[r][Math.min(c, x)] = false; else down[Math.min(r, y)][c] = false;
          v[y][x] = true; stack.push([y, x]);
        }
        walls = [];
        const T = 2;
        walls.push([ox - T / 2, oy - T / 2, cols * cell + T, T], [ox - T / 2, oy + rows * cell - T / 2, cols * cell + T, T], [ox - T / 2, oy - T / 2, T, rows * cell + T], [ox + cols * cell - T / 2, oy - T / 2, T, rows * cell + T]);
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
          if (right[r][c] && c < cols - 1) walls.push([ox + (c + 1) * cell - T / 2, oy + r * cell - T / 2, T, cell + T]);
          if (down[r][c] && r < rows - 1) walls.push([ox + c * cell - T / 2, oy + (r + 1) * cell - T / 2, cell + T, T]);
        }
        ball = { x: ox + cell / 2, y: oy + cell / 2, vx: 0, vy: 0, r: cell * 0.28 };
        goal = { x: ox + (cols - 0.5) * cell, y: oy + (rows - 0.5) * cell };
        trail = [];
        // 미로 중간에 모래시계(+5초) 또는 부스터 아이템 2개 배치
        items = ['time', 'boost'].map(type => {
          const r = 1 + Math.floor(Math.random() * (rows - 2));
          const c = 1 + Math.floor(Math.random() * (cols - 2));
          return { type, x: ox + (c + 0.5) * cell, y: oy + (r + 0.5) * cell };
        });
      }
      build();
      return {
        key(code, d) { keys[code] = d; },
        tilt(g, b) { tilt = [clamp(g / 18, -1, 1), clamp((b - 35) / 18, -1, 1)]; },
        move(x, y, pressed) { drag = pressed ? { x, y } : null; },
        up() { drag = null; },
        update(dt) {
          time -= dt; flash = Math.max(0, flash - dt); boostT = Math.max(0, boostT - dt);
          if (time <= 0) { a.end(solved); return; }
          let ix = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0), iy = (keys.ArrowDown ? 1 : 0) - (keys.ArrowUp ? 1 : 0);
          if (!ix && !iy && drag) { ix = clamp((drag.x - ball.x) / 14, -1, 1); iy = clamp((drag.y - ball.y) / 14, -1, 1); }
          if (!ix && !iy && tilt) [ix, iy] = tilt;
          const acc = boostT > 0 ? 820 : 540;
          const steps = 4;
          for (let s = 0; s < steps; s++) {
            const h = dt / steps;
            ball.vx += ix * acc * h; ball.vy += iy * acc * h;
            ball.vx *= Math.pow(0.1, h); ball.vy *= Math.pow(0.1, h);
            ball.x += ball.vx * h; ball.y += ball.vy * h;
            for (const [x, y, w, hh] of walls) {
              const cx = clamp(ball.x, x, x + w), cy = clamp(ball.y, y, y + hh), dx = ball.x - cx, dy = ball.y - cy, d2 = dx * dx + dy * dy;
              if (d2 < ball.r * ball.r) {
                const d = Math.sqrt(d2) || 0.001, nx = d2 ? dx / d : (Math.abs(ball.vx) > Math.abs(ball.vy) ? -Math.sign(ball.vx) : 0), ny = d2 ? dy / d : (nx ? 0 : -Math.sign(ball.vy));
                ball.x += nx * (ball.r - d); ball.y += ny * (ball.r - d);
                const vn = ball.vx * nx + ball.vy * ny;
                if (vn < 0) { ball.vx -= 1.3 * vn * nx; ball.vy -= 1.3 * vn * ny; }
              }
            }
          }
          trail.push({ x: ball.x, y: ball.y }); if (trail.length > 7) trail.shift();
          items = items.filter(it => {
            if (Math.hypot(ball.x - it.x, ball.y - it.y) < cell * 0.42) {
              if (it.type === 'time') { time = Math.min(60, time + 5); fx.pop('+5초!', it.x, it.y - 8, '#3a9bff', 13); }
              else { boostT = 4.5; fx.pop('부스터!', it.x, it.y - 8, '#ffd60a', 13); }
              fx.burst(it.x, it.y, it.type === 'time' ? '#3a9bff' : '#ffd60a', 12, 70); Sound.sfx('coin');
              return false;
            }
            return true;
          });
          if (Math.hypot(ball.x - goal.x, ball.y - goal.y) < cell * 0.38) {
            solved++; flash = 0.4; fx.combo(); fx.confetti(45); fx.flash('#34c759', 0.2); fx.banner(`${solved}단계 탈출!`, '#34c759'); Sound.sfx('win');
            build();
          }
          a.score(`${solved}개 · ${Math.ceil(time)}초`);
        },
        draw() {
          a.rect(flash > 0 ? '#e8fff0' : '#f3efff', 0, 0, W, H);
          a.rrect('#ffffff', ox - 4, oy - 4, cols * cell + 8, rows * cell + 8, 8);
          a.rrect('rgba(52,199,89,.22)', goal.x - cell * 0.42, goal.y - cell * 0.42, cell * 0.84, cell * 0.84, 4);
          a.rrect('#555', goal.x - cell * 0.12, goal.y - cell * 0.3, 1.2, cell * 0.55, 0.6);
          a.poly('#34c759', [goal.x - cell * 0.12 + 1.2, goal.y - cell * 0.3, goal.x + cell * 0.25, goal.y - cell * 0.18, goal.x - cell * 0.12 + 1.2, goal.y - cell * 0.06]);
          walls.forEach(([x, y, w, h]) => a.rrect('#5b45a8', x, y, w, h, 1));
          items.forEach(it => {
            a.circle(it.type === 'time' ? '#3a9bff' : '#ffd60a', it.x, it.y, cell * 0.24);
            a.text(it.type === 'time' ? '+5' : '⚡', it.x, it.y + 2.5, 6.5, it.type === 'time' ? '#fff' : INK);
          });
          trail.forEach((p, i) => a.circle(boostT > 0 ? `rgba(255,214,10,${i / 10})` : `rgba(255,107,74,${i / 16})`, p.x, p.y, ball.r * (0.4 + i / 14)));
          if (boostT > 0) a.circle('rgba(255,214,10,.32)', ball.x, ball.y, ball.r * 1.45);
          a.hero(ball.x, ball.y, { size: ball.r * 2.35, flipX: ball.vx < -10, shadow: true, tint: boostT > 0 ? '#ffd60a' : '#ff6b4a' });
          a.rrect('rgba(91,69,168,.15)', 10, 60, W - 20, 4, 2); a.rrect('#8e6bdc', 10, 60, Math.max(4, (W - 20) * time / 60), 4, 2);
          if (solved === 0 && time > 56) a.text('기울이기 · 방향키 · 끌기', W / 2, H - 18, 10, '#5b45a8');
        },
      };
    },
  });
})();
