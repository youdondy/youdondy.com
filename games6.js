/* 미니게임천국 스타일 & 중독성 신규 5종: 빙글빙글(원형 점프), 무한의 계단, 구름 점프, 통나무 베기, 인형 줄넘기
   모든 게임은 공용 a.hero()로 장착한 인형 캐릭터와 통일된 플랫 라운드 스타일을 사용한다 */
(() => {
  const INK = '#1a1a1a';
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const pitch = (n, base) => {
    if (Sound.sfxOn) Sound.tone((base || 440) * Math.pow(1.06, Math.min(n, 16)), 0.08);
    else Sound.sfx('tap');
  };

  /* ---------- 1. 빙글빙글 (미니게임천국 원형 행성 점프) ---------- */
  Mini.register({
    id: 'orbit', order: 12, name: '빙글빙글', how: '탭 / Space: 점프 (공중 2단 점프!)<br>별을 모으고 가시를 넘어 행성을 돌아요', unit: '점', medals: [25, 65, 130], color: '#ff6b9d',
    icon: ['..XXXX..', '.X....X.', 'X..XX..X', 'X.XXXX.X', 'X.XXXX.X', 'X..XX..X', '.X....X.', '..XXXX..'],
    readyHtml: (a) => `<p class="muted-l">${a.heroNote()}</p>`,
    create(a) {
      const W = a.W, H = a.H, ctx = a.ctx, fx = a.fx;
      const cx = W / 2, cy = H * 0.56, R = 48;
      const THEMES = [
        ['#dff6ff', '#b9e8ff', '#57cc99', '#38a3a5'],
        ['#fff0e6', '#ffd6ba', '#ff9f68', '#ff6b6b'],
        ['#efe8ff', '#d8c7ff', '#9b72f2', '#6c5ce7'],
        ['#181c36', '#2b2d5c', '#ffd60a', '#f59e0b'],
      ];
      let ang = -Math.PI / 2, h = 0, vh = 0, jumps = 0, spin = 0;
      let speed = 1.72, dist = 0, bonus = 0, fever = 0, dead = 0, t = 0;
      let spikes = [], stars = [], trail = [];
      let nextSpike = 1.25, nextStar = 0.7;
      const score = () => Math.floor(dist * 3) + bonus;
      const bgStars = Array.from({ length: 24 }, () => ({ x: Math.random() * W, y: Math.random() * H, r: 0.7 + Math.random() * 1.1, ph: Math.random() * 6 }));
      // 행성 위 월드 각도를 화면 좌표(캐릭터 항상 12시)로 변환
      const toScr = (worldA, alt) => {
        const sa = worldA - ang - Math.PI / 2;
        return [cx + Math.cos(sa) * (R + alt), cy + Math.sin(sa) * (R + alt), sa];
      };

      function jump() {
        if (dead || jumps >= 2) return;
        vh = jumps === 0 ? 168 : 148;
        if (jumps === 1) spin = Math.PI * 2;
        jumps++;
        fx.burst(cx, cy - R - h - 4, jumps === 2 ? ['#ffd60a', '#ffffff'] : '#ffffff', jumps === 2 ? 10 : 6, 55);
        Sound.sfx(jumps === 2 ? 'flip' : 'jump');
      }
      function spawnAhead() {
        while (nextSpike < dist + 5.2) {
          const twin = dist > 4 && Math.random() < 0.35;
          spikes.push({ a: -Math.PI / 2 + nextSpike, h: twin ? 11 : 9, w: twin ? 0.16 : 0.11, twin, gone: false });
          nextSpike += clamp(1.35 - dist * 0.015, 0.72, 1.35) + Math.random() * 0.65;
        }
        while (nextStar < dist + 5.2) {
          const isFever = Math.random() < 0.12;
          stars.push({ a: -Math.PI / 2 + nextStar, alt: isFever ? 26 : (12 + Math.random() * 18), fever: isFever, got: false });
          nextStar += 0.65 + Math.random() * 0.75;
        }
      }
      spawnAhead();

      return {
        down() { jump(); },
        key(code, d) { if (d && (code === 'ArrowUp' || code === 'ArrowRight')) jump(); },
        update(dt) {
          t += dt;
          if (dead) { dead += dt; if (dead > 0.55) a.end(score()); return; }
          fever = Math.max(0, fever - dt);
          speed = Math.min(3.15, (1.72 + dist * 0.032) * (fever > 0 ? 1.28 : 1));
          const da = speed * dt;
          ang += da; dist += da;
          if (h > 0 || vh !== 0) {
            vh -= 520 * dt; h += vh * dt;
            if (h <= 0) { h = 0; vh = 0; jumps = 0; spin = 0; }
          }
          if (spin > 0) spin = Math.max(0, spin - dt * 15);
          spawnAhead();
          trail.push({ a: ang, h }); if (trail.length > 8) trail.shift();

          for (const st of stars) {
            if (st.got) continue;
            if (Math.abs(st.a - ang) < 0.16 && Math.abs((R + st.alt) - (R + h + 7)) < 13) {
              st.got = true;
              const [sx, sy] = toScr(st.a, st.alt);
              if (st.fever) {
                fever = 4.2; bonus += 5;
                fx.banner('무적 피버!', '#ffd60a'); fx.flash('#ffd60a', 0.25); fx.confetti(40); Sound.sfx('win');
              } else {
                bonus += 2; const cn = fx.combo();
                fx.pop(`+2${cn > 2 ? ' ×' + cn : ''}`, sx, sy - 6, '#ffd60a', 12);
                fx.burst(sx, sy, ['#ffd60a', '#ffffff'], 9, 65); pitch(cn, 520);
              }
            }
          }
          for (const sp of spikes) {
            if (sp.gone) continue;
            if (Math.abs(sp.a - ang) < sp.w * 0.72 && h < sp.h - 1.5) {
              const [sx, sy] = toScr(sp.a, 4);
              if (fever > 0) {
                sp.gone = true; bonus += 3;
                fx.hitstop(35); fx.shake(2.8, 0.2); fx.burst(sx, sy, ['#ff5c8a', '#ffd60a', '#fff'], 14, 95);
                fx.pop('분쇄! +3', sx, sy - 10, '#ffd60a', 12); Sound.sfx('bomb');
              } else {
                dead = 0.01; fx.shake(3.8, 0.35); fx.flash('#ff5c8a', 0.22);
                fx.burst(cx, cy - R - h - 7, ['#ff5c8a', '#ffd60a', '#fff'], 20, 100); break;
              }
            }
          }
          spikes = spikes.filter(s => !s.gone && s.a > ang - 2.6);
          stars = stars.filter(s => !s.got && s.a > ang - 2.6);
          a.score(`${score()}점${fever > 0 ? ' 🔥' : ''}`);
        },
        draw() {
          const lap = Math.max(0, Math.floor(dist / (Math.PI * 2)));
          const th = THEMES[lap % THEMES.length];
          const g = ctx.createLinearGradient(0, 0, 0, H);
          g.addColorStop(0, th[0]); g.addColorStop(1, th[1]);
          ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
          bgStars.forEach(s => a.circle(lap % THEMES.length === 3 ? 'rgba(255,255,255,.75)' : 'rgba(255,255,255,.5)', s.x, s.y, s.r * (0.7 + 0.3 * Math.sin(t * 3 + s.ph))));

          // 행성 외곽 광채 & 본체 (캐릭터가 화면 위쪽 고정, 행성이 반시계로 회전하는 연출)
          a.circle(fever > 0 ? 'rgba(255,214,10,.26)' : 'rgba(255,255,255,.28)', cx, cy, R + 9);
          a.circle(th[3], cx, cy + 2, R);
          a.circle(th[2], cx, cy, R - 1);
          // 회전하는 행성 무늬
          for (let i = 0; i < 6; i++) {
            const ma = i * Math.PI / 3 - ang;
            a.circle('rgba(255,255,255,.16)', cx + Math.cos(ma) * (R * 0.56), cy + Math.sin(ma) * (R * 0.56), 5 + (i % 2) * 3);
          }
          a.text(`${lap + 1}바퀴`, cx, cy + 4, 12, 'rgba(255,255,255,.9)');

          // 잔상
          trail.forEach((tr, i) => {
            const [tx, ty] = toScr(tr.a, tr.h + 7);
            a.circle(fever > 0 ? `rgba(255,214,10,${i / 10})` : `rgba(255,255,255,${i / 18})`, tx, ty, 2 + i * 0.35);
          });

          // 가시
          spikes.forEach(sp => {
            const [sx, sy, sa] = toScr(sp.a, 0);
            ctx.save(); ctx.translate(sx, sy); ctx.rotate(sa + Math.PI / 2);
            const drawTri = (ox, hh) => a.poly('#ff4d6d', [ox - 4.5, 2, ox, -hh, ox + 4.5, 2]);
            if (sp.twin) { drawTri(-4, sp.h); drawTri(4, sp.h - 1); }
            else drawTri(0, sp.h);
            ctx.restore();
          });

          // 별 & 피버 별
          stars.forEach(st => {
            const [sx, sy] = toScr(st.a, st.alt);
            const pulse = 1 + Math.sin(t * 8 + st.a) * 0.14;
            if (st.fever) {
              a.circle('rgba(255,214,10,.35)', sx, sy, 8 * pulse);
              a.circle('#ff5c8a', sx, sy, 4.8 * pulse);
              a.circle('#ffd60a', sx, sy, 2.8 * pulse);
            } else {
              a.circle('rgba(255,214,10,.3)', sx, sy, 6 * pulse);
              a.circle('#ffd60a', sx, sy, 3.6 * pulse);
              a.circle('#fff', sx - 1, sy - 1, 1.2);
            }
          });

          // 플레이어 (항상 12시 방향)
          const px = cx, py = cy - R - h - 7;
          if (fever > 0) a.circle('rgba(255,214,10,.35)', px, py, 13);
          const bob = h === 0 ? Math.sin(t * 16) * 0.08 : 0;
          a.hero(px, py, { size: 16, rot: spin, sx: 1 + bob, sy: 1 - bob, shadow: h < 22 });
          if (dist < 1.2) a.text('탭: 점프 · 공중에서 한 번 더!', cx, 88, 10, lap % 4 === 3 ? '#fff' : INK);
        },
      };
    },
  });

  /* ---------- 2. 무한의 계단 (방향전환 / 오르기 2버튼 초중독 게임) ---------- */
  Mini.register({
    id: 'stairs', order: 13, name: '무한의 계단', how: '왼쪽 탭(←): 방향전환 + 오르기<br>오른쪽 탭(→/Space): 그대로 오르기', unit: '계단', medals: [40, 100, 200], color: '#ff9500',
    icon: ['......XX', '....XXXX', '....XX..', '..XXXX..', '..XX....', 'XXXX....', 'XX......', '........'],
    readyHtml: (a) => `<p class="muted-l">${a.heroNote()}</p>`,
    create(a) {
      const W = a.W, H = a.H, ctx = a.ctx, fx = a.fx;
      const SX = 18, SY = 14;
      const stairs = [{ x: 0, y: 0, dir: 1, item: null }];
      let genX = 0, genY = 0, genDir = 1, runLen = 2;
      function addStair() {
        runLen--;
        if (runLen <= 0) { genDir *= -1; runLen = 1 + Math.floor(Math.random() * 4); }
        genX += genDir * SX; genY += SY;
        const r = Math.random();
        const item = r < 0.1 ? 'coin' : r < 0.135 ? 'clock' : null;
        stairs.push({ x: genX, y: genY, dir: genDir, item });
      }
      for (let i = 0; i < 40; i++) addStair();

      let idx = 0, dir = 1, px = 0, py = 0, camX = 0, camY = 0;
      let gauge = 1, score = 0, combo = 0, fever = 0, hopT = 0, btnL = 0, btnR = 0;
      let dead = 0, fallVx = 0, fallVy = 0, fallRot = 0;

      function step(turn) {
        if (dead) return;
        if (turn) { dir *= -1; btnL = 0.14; } else { btnR = 0.14; }
        const next = stairs[idx + 1];
        const nx = px + dir * SX, ny = py + SY;
        if (!next || Math.abs(next.x - nx) > 1) {
          dead = 0.01; px = nx; py = ny; fallVx = dir * 55; fallVy = -60;
          fx.shake(3.5, 0.3); fx.flash('#ff5c5c', 0.2); fx.burst(W / 2, H * 0.58, ['#ff5c5c', '#ffd60a'], 16, 85);
          Sound.sfx('hit'); return;
        }
        idx++; px = next.x; py = next.y; hopT = 1;
        combo++;
        const add = fever > 0 ? 2 : 1;
        score += add;
        gauge = Math.min(1, gauge + 0.14);
        pitch(combo, 390);
        if (next.item === 'coin') {
          next.item = null; score += 3;
          fx.pop('+3', W / 2, H * 0.54, '#ffd60a', 13); fx.burst(W / 2, H * 0.58, '#ffd60a', 10, 70); Sound.sfx('coin');
        } else if (next.item === 'clock') {
          next.item = null; gauge = 1;
          fx.pop('게이지 풀!', W / 2, H * 0.52, '#34c759', 12); fx.burst(W / 2, H * 0.58, '#34c759', 10, 70); Sound.sfx('coin');
        }
        if (combo > 0 && combo % 25 === 0) {
          fever = 3.8; fx.banner('피버 ×2!', '#ffd60a'); fx.confetti(40); fx.flash('#ffd60a', 0.22); Sound.sfx('win');
        }
        while (stairs.length - idx < 35) addStair();
        a.score(`${score}계단${fever > 0 ? ' 🔥' : ''}`);
      }

      return {
        down(x) {
          if (x === undefined) step(false);
          else step(x < W / 2);
        },
        key(code, d) {
          if (!d) return;
          if (code === 'ArrowLeft') step(true);
          else if (code === 'ArrowRight' || code === 'ArrowUp') step(false);
        },
        update(dt) {
          btnL = Math.max(0, btnL - dt); btnR = Math.max(0, btnR - dt);
          hopT = Math.max(0, hopT - dt * 11);
          if (dead) {
            dead += dt; fallVy += 480 * dt; px += fallVx * dt; py -= fallVy * dt; fallRot += dir * 12 * dt;
            if (dead > 0.5) a.end(score);
            return;
          }
          fever = Math.max(0, fever - dt);
          if (idx > 0) {
            const drain = (0.16 + Math.min(0.46, score * 0.0024)) * (fever > 0 ? 0.42 : 1);
            gauge -= drain * dt;
            if (gauge <= 0) {
              gauge = 0; dead = 0.01; fallVx = 0; fallVy = -40;
              fx.shake(3, 0.25); fx.flash('#ff5c5c', 0.18); Sound.sfx('hit'); return;
            }
          }
          camX += (px - camX) * Math.min(1, dt * 16);
          camY += (py - camY) * Math.min(1, dt * 16);
        },
        draw() {
          const sky = clamp(score / 180, 0, 1);
          const g = ctx.createLinearGradient(0, 0, 0, H);
          if (fever > 0) { g.addColorStop(0, '#fff3b0'); g.addColorStop(1, '#ffd166'); }
          else if (sky < 0.5) { g.addColorStop(0, '#cfe8ff'); g.addColorStop(1, '#f4f9ff'); }
          else { g.addColorStop(0, '#2a2252'); g.addColorStop(1, '#6c4f99'); }
          ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

          const ox = W / 2 - camX, oy = H * 0.62 + camY;
          const start = Math.max(0, idx - 8), end = Math.min(stairs.length, idx + 22);
          for (let i = start; i < end; i++) {
            const s = stairs[i];
            const sx = ox + s.x, sy = oy - s.y;
            const past = i < idx;
            const col = fever > 0 ? '#ffd60a' : past ? '#d8dce6' : i === idx ? '#ff9500' : '#ffffff';
            const side = fever > 0 ? '#e0a800' : past ? '#b8beca' : i === idx ? '#cc7700' : '#d2d8e6';
            a.rrect(side, sx - 13, sy + 2, 26, 8, 3);
            a.rrect(col, sx - 13, sy - 2, 26, 7, 3);
            if (s.item === 'coin') { a.circle('#ffd60a', sx, sy - 9, 4); a.circle('#fff5b8', sx - 1, sy - 10, 1.3); }
            else if (s.item === 'clock') { a.circle('#34c759', sx, sy - 9, 4.2); a.text('+', sx, sy - 6.5, 7, '#fff'); }
          }

          // 캐릭터
          const hx = ox + px, hy = oy - py - 10 - Math.sin(hopT * Math.PI) * 5;
          if (fever > 0) a.circle('rgba(255,214,10,.38)', hx, hy, 13);
          a.hero(hx, hy, { size: 17, flipX: dir < 0, rot: fallRot, sx: 1 - hopT * 0.12, sy: 1 + hopT * 0.16, shadow: !dead });

          // 게이지 바
          a.rrect('rgba(0,0,0,.15)', 22, 58, W - 44, 6, 3);
          a.rrect(gauge < 0.28 ? '#ff4d4f' : fever > 0 ? '#ffd60a' : '#34c759', 22, 58, Math.max(4, (W - 44) * gauge), 6, 3);

          // 하단 2버튼 직관 가이드 (누를 때 눌림 효과)
          const by = H - 54;
          a.rrect(btnL > 0 ? '#ff6b4a' : 'rgba(255,255,255,.88)', 10, by + (btnL > 0 ? 2 : 0), W / 2 - 14, 38, 12);
          a.text('↺ 방향전환', 10 + (W / 2 - 14) / 2, by + 23 + (btnL > 0 ? 2 : 0), 11, btnL > 0 ? '#fff' : INK);
          a.rrect(btnR > 0 ? '#3a9bff' : 'rgba(255,255,255,.88)', W / 2 + 4, by + (btnR > 0 ? 2 : 0), W / 2 - 14, 38, 12);
          a.text('▲ 오르기', W / 2 + 4 + (W / 2 - 14) / 2, by + 23 + (btnR > 0 ? 2 : 0), 11, btnR > 0 ? '#fff' : INK);
        },
      };
    },
  });

  /* ---------- 3. 구름 점프 (미니게임천국 '뛰어뛰어' 무한 상승) ---------- */
  Mini.register({
    id: 'bounce', order: 14, name: '구름 점프', how: '좌우 끌기 · ← → 키 · 폰 기울이기<br>구름·스프링·제트팩으로 끝없이 올라가요', unit: 'm', medals: [200, 500, 1000], color: '#38bdf8', tilt: true,
    icon: ['...XX...', '..XXXX..', '...XX...', '........', '.XXXXXX.', 'XXXXXXXX', '........', '........'],
    readyHtml: (a) => `<p class="muted-l">${a.heroNote()}</p>`,
    create(a) {
      const W = a.W, H = a.H, ctx = a.ctx, fx = a.fx;
      const p = { x: W / 2, y: H - 54, vx: 0, vy: -240, dir: 1, sq: 0 };
      let camY = 0, maxH = 0, bonus = 0, jet = 0, dead = 0;
      let keys = {}, dragX = null, tiltX = null;
      const plats = [{ x: W / 2 - 22, y: H - 34, w: 44, type: 'norm', vx: 0, broken: false, item: null }];
      let topY = H - 34;

      function addPlats() {
        while (topY > camY - 120) {
          const alt = Math.max(0, Math.floor(-topY / 8));
          const gap = 24 + Math.random() * Math.min(26, 12 + alt * 0.03);
          topY -= gap;
          const w = clamp(38 - alt * 0.012, 24, 38);
          const r = Math.random();
          const type = r < Math.min(0.28, alt * 0.0012) ? 'move' : r < Math.min(0.45, 0.1 + alt * 0.001) ? 'frag' : 'norm';
          const ir = Math.random();
          const item = type !== 'frag' && ir < 0.14 ? 'spring' : type !== 'frag' && ir < 0.19 ? 'jet' : ir < 0.3 ? 'star' : null;
          plats.push({ x: 8 + Math.random() * (W - w - 16), y: topY, w, type, vx: type === 'move' ? (Math.random() < 0.5 ? 1 : -1) * (35 + Math.random() * 35) : 0, broken: false, item });
        }
      }
      addPlats();
      const score = () => Math.floor(maxH / 4) + bonus;

      return {
        key(code, d) { keys[code] = d; },
        tilt(g) { tiltX = clamp(g / 20, -1, 1); },
        move(x, y, pressed) { dragX = pressed ? x : null; },
        up() { dragX = null; },
        update(dt) {
          if (dead) { dead += dt; if (dead > 0.45) a.end(score()); return; }
          p.sq = Math.max(0, p.sq - dt * 6);
          let ix = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0);
          if (!ix && dragX !== null) ix = clamp((dragX - p.x) / 16, -1, 1);
          if (!ix && tiltX !== null) ix = tiltX;
          p.vx = ix * 195;
          if (Math.abs(p.vx) > 8) p.dir = p.vx > 0 ? 1 : -1;
          p.x += p.vx * dt;
          if (p.x < -6) p.x = W + 6;
          if (p.x > W + 6) p.x = -6;

          if (jet > 0) {
            jet -= dt; p.vy = -380;
            if (Math.random() < 0.65) fx.burst(p.x, p.y - camY + 8, ['#ffd60a', '#ff6b4a', '#fff'], 2, 45);
          } else {
            p.vy += 690 * dt;
          }
          const prevY = p.y;
          p.y += p.vy * dt;

          plats.forEach(pl => {
            if (pl.vx) {
              pl.x += pl.vx * dt;
              if (pl.x < 4) { pl.x = 4; pl.vx *= -1; }
              if (pl.x + pl.w > W - 4) { pl.x = W - 4 - pl.w; pl.vx *= -1; }
            }
            if (pl.item === 'star' && Math.hypot(p.x - (pl.x + pl.w / 2), p.y - (pl.y - 12)) < 14) {
              pl.item = null; bonus += 15; const cn = fx.combo();
              fx.pop('+15m', pl.x + pl.w / 2, pl.y - camY - 14, '#ffd60a', 12);
              fx.burst(pl.x + pl.w / 2, pl.y - camY - 10, '#ffd60a', 10, 70); pitch(cn, 560);
            }
          });

          // 하강 시 발판 착지 판정
          if (p.vy > 0 && jet <= 0) {
            for (const pl of plats) {
              if (pl.broken) continue;
              if (p.x + 6 > pl.x && p.x - 6 < pl.x + pl.w && prevY + 7 <= pl.y + 4 && p.y + 7 >= pl.y - 2) {
                p.y = pl.y - 7; p.sq = 1;
                if (pl.item === 'jet') {
                  pl.item = null; jet = 2.6;
                  fx.banner('제트팩!', '#ff6b4a'); fx.flash('#ffd60a', 0.2); fx.confetti(30); Sound.sfx('win');
                } else if (pl.item === 'spring') {
                  p.vy = -450;
                  fx.pop('슈퍼 점프!', p.x, p.y - camY - 12, '#ff5c8a', 13);
                  fx.burst(p.x, pl.y - camY, ['#ff5c8a', '#ffd60a'], 16, 95); fx.confetti(22); fx.shake(1.8, 0.16); Sound.sfx('win');
                } else {
                  p.vy = -285;
                  fx.burst(p.x, pl.y - camY, '#ffffff', 5, 45); Sound.sfx('jump');
                }
                if (pl.type === 'frag') {
                  pl.broken = true; fx.burst(pl.x + pl.w / 2, pl.y - camY, '#ffb3c6', 10, 65); Sound.sfx('pop');
                }
                break;
              }
            }
          }

          const targetCam = p.y - H * 0.45;
          if (targetCam < camY) camY = targetCam;
          maxH = Math.max(maxH, -camY);
          addPlats();
          while (plats.length && plats[0].y > camY + H + 30) plats.shift();

          if (p.y - camY > H + 18) {
            dead = 0.01; fx.shake(2.5, 0.25); Sound.sfx('hit');
          }
          a.score(`${score()}m${jet > 0 ? ' 🚀' : ''}`);
        },
        draw() {
          const alt = score();
          const g = ctx.createLinearGradient(0, 0, 0, H);
          if (alt < 250) { g.addColorStop(0, '#9ad9ff'); g.addColorStop(1, '#eaf7ff'); }
          else if (alt < 550) { g.addColorStop(0, '#ff9a8b'); g.addColorStop(1, '#ffd6a5'); }
          else { g.addColorStop(0, '#141838'); g.addColorStop(1, '#3b2e6e'); }
          ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

          plats.forEach(pl => {
            if (pl.broken) return;
            const sy = pl.y - camY;
            if (sy < -16 || sy > H + 16) return;
            const col = pl.type === 'move' ? '#7dd3fc' : pl.type === 'frag' ? '#fda4af' : '#ffffff';
            const sh = pl.type === 'move' ? '#38bdf8' : pl.type === 'frag' ? '#fb7185' : '#d8e4f0';
            a.rrect(sh, pl.x, sy + 2, pl.w, 7, 4);
            a.rrect(col, pl.x, sy, pl.w, 6.5, 4);
            const mx = pl.x + pl.w / 2;
            if (pl.item === 'spring') { a.rrect('#ff5c8a', mx - 6, sy - 4, 12, 4, 2); a.rrect('#ffd60a', mx - 4, sy - 6, 8, 2.5, 1); }
            else if (pl.item === 'jet') { a.rrect('#ff6b4a', mx - 4, sy - 11, 8, 10, 3); a.circle('#ffd60a', mx, sy - 1, 2.5); }
            else if (pl.item === 'star') { a.circle('rgba(255,214,10,.3)', mx, sy - 12, 6); a.circle('#ffd60a', mx, sy - 12, 3.6); }
          });

          const py = p.y - camY;
          if (jet > 0) a.circle('rgba(255,140,60,.35)', p.x, py + 4, 13);
          const stretch = p.sq > 0 ? -p.sq * 0.22 : clamp(-p.vy / 900, -0.14, 0.22);
          a.hero(p.x, py, { size: 17, flipX: p.dir < 0, sx: 1 - stretch, sy: 1 + stretch, shadow: false });
          if (alt < 12) a.text('좌우로 움직여 구름을 밟아요', W / 2, H - 14, 10, INK);
        },
      };
    },
  });

  /* ---------- 4. 통나무 베기 (좌우 고속 리듬 콤보 · 황금 열매 피버) ---------- */
  Mini.register({
    id: 'chop', order: 15, name: '통나무 베기', how: '왼쪽/오른쪽 탭 (← → 키)<br>나뭇가지를 피해 빠르게 베세요!', unit: '번', medals: [35, 85, 160], color: '#34c759',
    icon: ['...XX...', '..XXXX..', '.XX..XX.', '...XX...', '...XX...', '...XX...', '..XXXX..', '........'],
    readyHtml: (a) => `<p class="muted-l">${a.heroNote()}</p>`,
    create(a) {
      const W = a.W, H = a.H, ctx = a.ctx, fx = a.fx;
      const baseY = H - 64, SEG = 20, TW = 32;
      const segs = [];
      let lastBranch = 0;
      function makeSeg(safe) {
        let br = 0;
        if (!safe) {
          const r = Math.random();
          if (lastBranch === 0) br = r < 0.38 ? -1 : r < 0.76 ? 1 : 0;
          else br = r < 0.5 ? lastBranch : 0; // 반대편 바로 붙는 불공정 배치 방지
        }
        lastBranch = br;
        const gold = !safe && br === 0 && Math.random() < 0.08;
        return { br, gold, shade: (segs.length % 2) === 0 };
      }
      for (let i = 0; i < 16; i++) segs.push(makeSeg(i < 3));

      let side = -1, score = 0, gauge = 1, fever = 0, swing = 0, dead = 0;
      let chips = [];

      function hit(s) {
        if (dead) return;
        side = s; swing = 1;
        if (fever <= 0 && segs[0].br === side) {
          dead = 0.01; fx.shake(4, 0.35); fx.flash('#ff4d4f', 0.22); Sound.sfx('hit'); return;
        }
        const cut = segs.shift();
        segs.push(makeSeg(fever > 0));
        chips.push({ x: W / 2, y: baseY - SEG / 2, vx: -side * (160 + Math.random() * 60), vy: -60 - Math.random() * 40, rot: 0, vr: -side * 12, gold: cut.gold || fever > 0 });
        const add = fever > 0 ? 2 : 1;
        score += add;
        gauge = Math.min(1, gauge + 0.085);
        const cn = fx.combo();
        pitch(cn, 330);
        fx.burst(W / 2 + side * 10, baseY - 10, cut.gold || fever > 0 ? ['#ffd60a', '#fff'] : ['#d9a066', '#b87d4b'], 7, 75);
        if (cut.gold) {
          fever = 3.6; segs.forEach(x => { x.br = 0; });
          fx.banner('황금 피버 ×2!', '#ffd60a'); fx.flash('#ffd60a', 0.22); fx.confetti(40); Sound.sfx('win');
        } else if (cn > 0 && cn % 25 === 0) {
          fx.confetti(30); fx.pop(`${cn}연속 베기!`, W / 2, baseY - 56, '#ffd60a', 14); Sound.sfx('win');
        }
        // 새로 내려온 조각이 바로 머리 위 가지면 충돌
        if (fever <= 0 && segs[0].br === side) {
          dead = 0.01; fx.shake(4, 0.35); fx.flash('#ff4d4f', 0.22); Sound.sfx('hit'); return;
        }
        a.score(`${score}번${fever > 0 ? ' 🔥' : ''}`);
      }

      return {
        down(x) {
          if (x === undefined) hit(side);
          else hit(x < W / 2 ? -1 : 1);
        },
        key(code, d) {
          if (!d) return;
          if (code === 'ArrowLeft') hit(-1);
          else if (code === 'ArrowRight') hit(1);
        },
        update(dt) {
          swing = Math.max(0, swing - dt * 10);
          chips.forEach(c => { c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 420 * dt; c.rot += c.vr * dt; });
          chips = chips.filter(c => c.y < H + 30);
          if (dead) { dead += dt; if (dead > 0.55) a.end(score); return; }
          fever = Math.max(0, fever - dt);
          if (score > 0) {
            const drain = (0.16 + Math.min(0.45, score * 0.0028)) * (fever > 0 ? 0.4 : 1);
            gauge -= drain * dt;
            if (gauge <= 0) { dead = 0.01; fx.shake(3, 0.25); Sound.sfx('hit'); }
          }
        },
        draw() {
          const g = ctx.createLinearGradient(0, 0, 0, H);
          g.addColorStop(0, fever > 0 ? '#fff5c2' : '#c8f0ff');
          g.addColorStop(1, fever > 0 ? '#ffd166' : '#e6f9e8');
          ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
          // 언덕과 잔디
          a.ellipse('#8be28b', W / 2, baseY + 26, W * 0.72, 34);
          a.rect('#6cc24a', 0, baseY + 4, W, H - baseY);
          // 그루터기
          a.rrect('#8d5b34', W / 2 - TW / 2 - 4, baseY, TW + 8, 12, 4);

          // 나무 기둥 & 가지
          for (let i = 0; i < 14; i++) {
            const s = segs[i], y = baseY - (i + 1) * SEG;
            const c1 = fever > 0 || s.gold ? '#ffd60a' : (s.shade ? '#c68b59' : '#b57b4a');
            const c2 = fever > 0 || s.gold ? '#e6ac00' : '#9c6638';
            a.rrect(c2, W / 2 - TW / 2, y, TW, SEG, 3);
            a.rrect(c1, W / 2 - TW / 2, y, TW - 5, SEG - 1, 3);
            if (s.gold) { a.circle('#fff', W / 2, y + SEG / 2, 4); a.text('★', W / 2, y + SEG / 2 + 2.5, 7, '#e6ac00'); }
            if (s.br !== 0) {
              const bx = s.br < 0 ? W / 2 - TW / 2 - 36 : W / 2 + TW / 2;
              a.rrect('#8d5b34', bx, y + 6, 36, 7, 3);
              a.circle('#4cd964', s.br < 0 ? bx + 6 : bx + 30, y + 7, 8);
              a.circle('#34c759', s.br < 0 ? bx + 14 : bx + 22, y + 4, 6);
            }
          }

          // 날아가는 나무 조각
          chips.forEach(c => {
            ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.rot);
            a.rrect(c.gold ? '#ffd60a' : '#c68b59', -TW / 2, -SEG / 2, TW, SEG - 2, 3);
            ctx.restore();
          });

          // 캐릭터
          const hx = W / 2 + side * (TW / 2 + 22 - swing * 6);
          const hy = baseY - 10;
          if (fever > 0) a.circle('rgba(255,214,10,.35)', hx, hy, 14);
          a.hero(hx, hy, { size: 18, flipX: side > 0, rot: -side * swing * 0.35, sx: 1 + swing * 0.18, sy: 1 - swing * 0.12 });

          // 게이지
          a.rrect('rgba(0,0,0,.15)', 22, 58, W - 44, 6, 3);
          a.rrect(gauge < 0.28 ? '#ff4d4f' : fever > 0 ? '#ffd60a' : '#34c759', 22, 58, Math.max(4, (W - 44) * gauge), 6, 3);
          if (score === 0) a.text('← 왼쪽 · 오른쪽 → 탭!', W / 2, H - 18, 11, '#fff');
        },
      };
    },
  });

  /* ---------- 5. 인형 줄넘기 (인형 친구들이 돌려주는 리듬 점프!) ---------- */
  Mini.register({
    id: 'rope', order: 16, name: '인형 줄넘기', how: '탭 / Space: 점프!<br>인형 친구들이 돌리는 줄을 타이밍 맞춰 넘어요', unit: '회', medals: [15, 35, 65], color: '#af52de',
    icon: ['..XXXX..', '.X....X.', 'X..XX..X', 'X..XX..X', 'X......X', '.X....X.', '..XXXX..', '........'],
    readyHtml: (a) => `<p class="muted-l">${a.heroNote()}</p>`,
    create(a) {
      const W = a.W, H = a.H, ctx = a.ctx, fx = a.fx;
      const groundY = Math.round(H * 0.68);
      // 인형 도감 캐릭터 중 내 캐릭터를 제외하고 좌우 줄 돌리는 친구 2명 + 응원단 배치
      const allDolls = (window.Dolls ? Dolls.list : []).slice();
      const myDoll = window.Dolls && Dolls.avatar();
      const pool = allDolls.filter(d => !myDoll || d.id !== myDoll.id).sort(() => Math.random() - 0.5);
      const leftDoll = pool[0] || null, rightDoll = pool[1] || null;
      const owned = window.Dolls ? Dolls.owned() : {};
      const crowd = pool.slice(2).filter(d => owned[d.id]).slice(0, 4);

      let ang = -Math.PI * 0.35, dir = 1, spd = 3.7, targetSpd = 3.7;
      let h = 0, vh = 0, score = 0, dead = 0, cheerT = 0, cool = 0, nextTrick = 5, goldRope = false, warn = '';
      let prevSin = Math.sin(ang);

      function jump() {
        if (dead || h > 1.5) return;
        vh = 232; Sound.sfx('jump');
        fx.burst(W / 2, groundY, '#ffffff', 6, 45);
      }

      return {
        down() { jump(); },
        key(code, d) { if (d && (code === 'ArrowUp' || code === 'ArrowRight')) jump(); },
        update(dt) {
          cheerT = Math.max(0, cheerT - dt);
          cool = Math.max(0, cool - dt);
          if (dead) { dead += dt; if (dead > 0.48) a.end(score); return; }
          if (h > 0 || vh !== 0) {
            vh -= 790 * dt; h += vh * dt;
            if (h <= 0) { h = 0; vh = 0; }
          }
          spd += (targetSpd - spd) * Math.min(1, dt * 4);
          prevSin = Math.sin(ang);
          ang += dir * spd * dt;
          const curSin = Math.sin(ang);

          // 줄이 바닥 최하점(sin >= 0.92)에 닿는 순간 1회 판정
          const crossedBottom = cool <= 0 && prevSin < 0.92 && curSin >= 0.92;
          if (crossedBottom) {
            cool = 0.24;
            if (h < 9) {
              dead = 0.01; fx.shake(4, 0.35); fx.flash('#ff5c8a', 0.22);
              fx.burst(W / 2, groundY - 6, ['#ff5c8a', '#ffd60a'], 18, 95); Sound.sfx('hit'); return;
            }
            const perfect = h >= 10 && h <= 24;
            const add = (goldRope ? 2 : 1) + (perfect ? 1 : 0);
            score += add;
            const cn = perfect ? fx.combo() : (fx.comboReset(), 0);
            if (perfect) {
              cheerT = 0.7; pitch(cn, 520);
              fx.pop(goldRope ? `황금 퍼펙트 +${add}!` : `퍼펙트! +${add}`, W / 2, groundY - h - 24, '#ffd60a', 13);
              fx.burst(W / 2, groundY - 2, ['#ffd60a', '#ff5c8a', '#fff'], 14, 80);
              if (cn % 5 === 0) { fx.confetti(35); fx.banner(`${cn}연속 퍼펙트!`, '#ffd60a'); Sound.sfx('win'); }
            } else {
              Sound.sfx('tap');
              fx.pop(`+${add}`, W / 2, groundY - h - 20, '#ffffff', 11);
            }
            goldRope = false;
            targetSpd = Math.min(7.2, 3.7 + score * 0.06);
            if (score >= nextTrick) {
              nextTrick = score + 4 + Math.floor(Math.random() * 4);
              const roll = Math.random();
              if (roll < 0.35) { dir *= -1; warn = '↺ 역회전!'; fx.banner('↺ 역회전!', '#af52de'); Sound.sfx('flip'); }
              else if (roll < 0.7) { targetSpd = Math.min(7.5, targetSpd + 1.0); warn = '⚡ 스피드 업!'; fx.banner('⚡ 스피드 업!', '#ff6b4a'); Sound.sfx('coin'); }
              else { goldRope = true; warn = '★ 황금 줄 ×2!'; fx.banner('★ 황금 줄 ×2!', '#ffd60a'); Sound.sfx('win'); }
            }
            a.score(`${score}회`);
          }
        },
        draw() {
          const g = ctx.createLinearGradient(0, 0, 0, groundY);
          g.addColorStop(0, '#ffe6f2'); g.addColorStop(1, '#fff8e8');
          ctx.fillStyle = g; ctx.fillRect(0, 0, W, groundY);
          a.rect('#8ee08e', 0, groundY - 4, W, H - groundY + 4);
          a.rrect('#76cf76', 0, groundY - 4, W, 6, 3);

          // 모은 인형 응원단 (배경)
          crowd.forEach((d, i) => {
            const cx = 44 + i * 30, hop = cheerT > 0 ? Math.abs(Math.sin(cheerT * 14 + i)) * 8 : Math.sin(ang + i) * 1.5;
            a.hero(cx, groundY - 28 - hop, { size: 12, doll: d, shadow: false });
          });

          const lx = 22, rx = W - 22, handY = groundY - 12;
          const ropeY = handY + Math.sin(ang) * 58;
          const inFront = Math.cos(ang) * dir >= 0; // 바닥으로 내려올 때 캐릭터 앞

          const drawRope = () => {
            // 바닥에 가까울수록 짙어지는 줄 그림자 (타이밍 가이드)
            const near = clamp((Math.sin(ang) + 0.2) / 1.2, 0, 1);
            a.ellipse(`rgba(0,0,0,${0.06 + near * 0.22})`, W / 2, groundY + 2, 54, 2 + near * 2);
            ctx.strokeStyle = goldRope ? '#ffd60a' : near > 0.78 ? '#ff4d6d' : '#ff85b3';
            ctx.lineWidth = goldRope ? 3 : 2.2;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(lx + 7, handY);
            ctx.quadraticCurveTo(W / 2, ropeY, rx - 7, handY);
            ctx.stroke();
          };

          // 줄 돌리는 인형 친구 2명
          const bob = Math.sin(ang) * 2.5;
          a.hero(lx, groundY - 10 + bob, { size: 16, doll: leftDoll });
          a.hero(rx, groundY - 10 + bob, { size: 16, flipX: true, doll: rightDoll });

          if (!inFront) drawRope();
          // 중앙 내 캐릭터
          const stretch = h > 0 ? clamp(vh / 900, -0.15, 0.2) : 0;
          a.hero(W / 2, groundY - 10 - h, { size: 18, sx: 1 - stretch, sy: 1 + stretch, shadow: h < 28 });
          if (inFront) drawRope();

          if (score === 0) a.text('줄이 바닥에 닿기 직전에 탭!', W / 2, groundY + 34, 11, '#2a6b2a');
          else if (warn && cheerT > 0) a.text(warn, W / 2, groundY + 34, 10, '#7c3aed');
        },
      };
    },
  });
})();
