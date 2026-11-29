/* 추가 미니게임: 두더지 잡기, 과녁 맞히기 (픽셀 스타일) */
(() => {
  const INK = '#1a1a1a';

  /* ---------- 두더지 잡기: 30초 동안 튀어나온 두더지를 탭 ---------- */
  Mini.register({
    id: 'mole', order: 60, name: '두더지 잡기', how: '튀어나온 두더지를 탭 (30초)<br>금색은 +3, 폭탄은 -3', unit: '점', medals: [20, 32, 45], color: '#c98b4f',
    icon: ['........', '..XXXX..', '.XoXXoX.', '.XXXXXX.', '.XXwwXX.', 'XXXXXXXX', 'X......X', 'XXXXXXXX'].map(r => r.replace(/[ow]/g, '.')),
    create(a) {
      const W = a.W, H = a.H, T = 30, HW = 40;
      const gapX = (W - 3 * HW) / 4, top = H * 0.3, rowH = (H * 0.84 - top) / 3;
      const holes = [...Array(9)].map((_, i) => ({ x: gapX + (i % 3) * (HW + gapX), y: Math.round(top + Math.floor(i / 3) * rowH + rowH * 0.7), m: null }));
      let time = T, score = 0, next = 0.5, pops = [], flash = 0, fever = 0, rings = [];
      const fx = a.fx;
      const rise = (m) => Math.min(1, m.t / 0.1, (m.life - m.t) / 0.1);
      return {
        down(x, y) {
          if (x === undefined) return;
          rings.push({ x, y, t: 0 });   // 망치 자국
          for (const h of holes) {
            if (!h.m || rise(h.m) < 0.4) continue;
            if (x > h.x - 3 && x < h.x + HW + 3 && y > h.y - 34 && y < h.y + 6) {
              if (h.m.type === 'clock') {
                time = Math.min(T, time + 3);
                fx.burst(h.x + HW / 2, h.y - 14, ['#3a9bff', '#ffffff'], 14, 85);
                fx.pop('+3초!', h.x + HW / 2, h.y - 34, '#3a9bff', 14);
                Sound.sfx('coin'); h.m = null; return;
              }
              const base = h.m.type === 'gold' ? 3 : h.m.type === 'bomb' ? -3 : 1;
              let p = base;
              if (base > 0) {
                const n = fx.combo(), mult = n >= 10 ? 3 : n >= 5 ? 2 : 1;
                p = base * mult * (fever > 0 ? 2 : 1);
                if (n === 5) fx.pop('×2 배율!', W / 2, 96, '#ffd60a', 13);
                if (n === 10) { fever = 4.5; fx.banner('피버 ×2!', '#ffd60a'); fx.flash('#ffd60a', 0.25); fx.confetti(40); Sound.sfx('win'); }
                fx.burst(h.x + HW / 2, h.y - 14, base > 1 ? ['#ffc800', '#fff6c2'] : ['#9b6b43', '#ffffff'], 10, 80);
                fx.hitstop(22);
                if (Sound.sfxOn && base === 1) Sound.tone(420 * Math.pow(1.07, Math.min(n, 14)), 0.06);
              } else { fx.comboReset(); fx.shake(4, 0.3); fx.burst(h.x + HW / 2, h.y - 10, ['#2b2b2b', '#ff6b4a', '#ffd60a'], 18, 110); }
              score += p; pops.push({ x: h.x + HW / 2, y: h.y - 34, s: (p > 0 ? '+' : '') + p, t: 0.6 });
              if (p < 0) flash = 0.25;
              if (p < 0 || base > 1) Sound.sfx(p < 0 ? 'bomb' : 'coin');
              h.m = null; return;
            }
          }
          fx.comboReset();   // 빈 곳을 치면 콤보가 끊긴다
        },
        update(dt) {
          time -= dt;
          if (time <= 0) { a.end(Math.max(0, score)); return; }
          const el = T - time;
          next -= dt;
          if (next <= 0) {
            const free = holes.filter(h => !h.m);
            if (free.length) {
              const r = Math.random();
              free[Math.floor(Math.random() * free.length)].m = { type: fever > 0 ? (r < 0.48 ? 'gold' : 'mole') : r < 0.09 && el > 6 ? 'clock' : r < 0.22 ? 'gold' : r < 0.31 && el > 4 ? 'bomb' : 'mole', t: 0, life: 0.92 - Math.min(0.4, el * 0.015) };
            }
            next = fever > 0 ? 0.14 + Math.random() * 0.06 : 0.48 - Math.min(0.26, el * 0.01) + Math.random() * 0.14;
          }
          holes.forEach(h => { if (h.m) { h.m.t += dt; if (h.m.t >= h.m.life) h.m = null; } });
          pops.forEach(p => { p.t -= dt; p.y -= 20 * dt; }); pops = pops.filter(p => p.t > 0);
          flash = Math.max(0, flash - dt); fever = Math.max(0, fever - dt);
          rings.forEach(q => { q.t += dt; }); rings = rings.filter(q => q.t < 0.25);
          a.score(`${score}점 · ${Math.ceil(time)}초`);
        },
        draw() {
          a.rect(flash > 0 ? '#ff8a8a' : fever > 0 ? (Math.floor(fever * 6) % 2 ? '#ffe27a' : '#ffd23f') : '#8fd16f', 0, 0, W, H);
          for (let x = 0; x < W; x += 16) for (let y = 70; y < H; y += 18) a.ellipse('#7bbf5c', x + ((y / 18) % 2) * 8, y, 3, 1.2);
          a.rect('#6cc24a', 0, 60, W, 4);
          a.rrect('rgba(255,255,255,.85)', 10, 72, W - 20, 5, 2.5); a.rrect('#ff6b4a', 10, 72, Math.max(5, (W - 20) * (time / T)), 5, 2.5);
          holes.forEach(h => {
            const cx = h.x + HW / 2;
            a.ellipse('#3b2a1a', cx, h.y, HW / 2, 6);
            if (h.m) {
              const up = rise(h.m), my = h.y - 4 - up * 26, m = h.m;
              a.ctx.save(); a.ctx.beginPath(); a.ctx.rect(h.x - 12, 0, HW + 24, h.y + 3); a.ctx.clip();   // 구멍 아래로는 안 보이게
              if (m.type === 'clock') {
                a.circle('#3a9bff', cx, my + 12, 10); a.circle('#ffffff', cx, my + 12, 7.5);
                a.rrect(INK, cx - 0.8, my + 7, 1.6, 5.5, 0.8); a.rrect('#ff5c5c', cx - 0.5, my + 11.5, 4.5, 1.4, 0.7);
              } else if (m.type === 'bomb') {
                a.circle('#2b2b2b', cx, my + 10, 10); a.circle('#555', cx - 3, my + 7, 3);
                a.rrect('#8a6a48', cx - 1, my - 4, 2, 5, 1); a.circle(Math.floor(m.t * 12) % 2 ? '#ffd60a' : '#ff6b4a', cx, my - 5, 2.5);
              } else {
                const c = m.type === 'gold' ? '#ffc800' : '#9b6b43', d = m.type === 'gold' ? '#e0a800' : '#7f5535';
                a.circle(c, cx - 8, my + 2, 3.5); a.circle(c, cx + 8, my + 2, 3.5);           // 귀
                a.rrect(c, cx - 12, my, 24, 30, 11);
                a.rrect(d, cx + 2, my + 2, 10, 26, 8);                                        // 그늘진 면
                a.circle('#ffffff', cx - 5, my + 9, 2.6); a.circle('#ffffff', cx + 5, my + 9, 2.6);
                a.circle(INK, cx - 4.5, my + 9.5, 1.3); a.circle(INK, cx + 5.5, my + 9.5, 1.3);
                a.ellipse('#ff9ec7', cx, my + 15, 3.5, 2.5);
                if (m.type === 'gold') a.circle('#fff6c2', cx - 7, my + 4, 1.6);
              }
              a.ctx.restore();
            }
            a.ellipse('#8fd16f', cx, h.y + 10, HW / 2 + 5, 8);   // 앞쪽 흙둔덕이 두더지 아래를 가린다
            a.ellipse('#6a4a2c', cx, h.y + 3, HW / 2, 2.5);
          });
          pops.forEach(p => a.text(p.s, p.x, p.y, 13, p.s[0] === '-' ? '#e5533c' : INK));
          rings.forEach(q => { a.ctx.strokeStyle = `rgba(255,255,255,${1 - q.t * 4})`; a.ctx.lineWidth = 2; a.ctx.beginPath(); a.ctx.arc(q.x, q.y, 4 + q.t * 50, 0, Math.PI * 2); a.ctx.stroke(); });
          if (fever > 0) a.text(`피버 ${Math.ceil(fever)}`, W / 2, 92, 13, '#b8860b');
          if (T - time < 2.5) a.text('튀어나오면 바로 탭!', W / 2, 52, 11, INK);
        },
      };
    },
  });

  /* ---------- 과녁 맞히기: 조준선이 가운데 올 때 탭 ---------- */
  Mini.register({
    id: 'target', order: 62, name: '과녁 맞히기', how: '좌우로 움직이는 조준선이<br>가운데 올 때 탭 (10발, 점점 빨라져요)', unit: '점', medals: [45, 62, 78], color: '#34c759',
    icon: ['..XXXX..', '.X....X.', 'X..XX..X', 'X.X..X.X', 'X.X..X.X', 'X..XX..X', '.X....X.', '..XXXX..'],
    create(a) {
      const W = a.W, H = a.H, N = 10, R = [5, 12, 20, 29], PTS = [10, 7, 4, 1], RC = ['#ffd60a', '#e5533c', '#3a9bff', '#ffffff'];
      const cx = W / 2, cy = Math.round(H * 0.4);
      let shot = 0, total = 0, x = cx - 36, dir = 1, st = 'aim', t = 0, hits = [], pop = null, focusT = 0;
      const isBonus = () => shot === 4 || shot === 9;
      const speed = () => (86 + shot * 15) * (focusT > 0 ? 0.6 : 1);
      return {
        down() {
          if (st !== 'aim') return;
          const d = Math.abs(x - cx), ring = R.findIndex(r => d <= r), p0 = ring < 0 ? 0 : PTS[ring];
          const mult = isBonus() ? 2 : 1, p = p0 * mult;
          let bonus = 0;
          if (p0 >= 7) {
            const n = a.fx.combo();
            if (n >= 2) bonus = (n - 1) * 2;
            if (n === 3) { focusT = 2; a.fx.banner('집중 슬로우!', '#3a9bff'); }
          } else a.fx.comboReset();
          total += p + bonus; hits.push(x); pop = { s: p ? `+${p}${bonus ? ' +' + bonus : ''}` : '빗나감', t: 0.6 };
          if (p0 === 10) { a.fx.burst(x, cy, ['#ffd60a', '#e5533c', '#ffffff'], 22, 110); a.fx.pop(mult > 1 ? '황금 정중앙!' : '정중앙!', cx, cy - 66, '#ffd60a', 16); a.fx.hitstop(55); if (mult > 1) a.fx.confetti(35); }
          else if (!p) a.fx.shake(1.8, 0.2);
          Sound.sfx(p0 >= 7 ? 'coin' : 'dart');
          shot++; st = 'hit'; t = 0;
          if (focusT > 0) focusT--;
        },
        update(dt) {
          if (st === 'aim') {
            x += dir * speed() * dt;
            if (x > cx + 38) { x = cx + 38; dir = -1; }
            if (x < cx - 38) { x = cx - 38; dir = 1; }
          } else if (st === 'hit') {
            t += dt;
            if (t > 0.28) { if (shot >= N) { st = 'done'; a.end(total); return; } st = 'aim'; }
          }
          if (pop) { pop.t -= dt; if (pop.t <= 0) pop = null; }
          a.score(`${total}점 · ${Math.min(shot + 1, N)}/${N}발`);
        },
        draw() {
          const ctx = a.ctx;
          a.rect('#cdeeff', 0, 0, W, H);
          a.rect('#7fcf6a', 0, H * 0.68, W, H);
          a.rect('#8a6a48', cx - 2, cy + 30, 4, H * 0.68 - cy - 30);
          a.ellipse('rgba(0,0,0,.12)', cx, cy + 33, 30, 3);
          for (let k = R.length - 1; k >= 0; k--) { a.circle('rgba(0,0,0,.12)', cx, cy + 1.5, R[k] + 0.5); a.circle(RC[k], cx, cy, R[k]); }
          hits.forEach(hx => { a.circle(INK, hx, cy, 1.6); a.rrect('#8a6a48', hx - 0.5, cy + 1, 1.4, 11, 0.7); a.poly('#e5533c', [hx - 3, cy + 12, hx + 3, cy + 12, hx, cy + 8]); });
          if (st === 'aim') {
            a.rrect('rgba(28,28,30,.55)', x - 0.6, cy - 40, 1.2, 80, 0.6);
            a.rrect('rgba(28,28,30,.55)', x - 5, cy - 0.6, 10, 1.2, 0.6);
            a.circle('#e5533c', x, cy - 43, 3.2);
          }
          // 활
          ctx.strokeStyle = '#8a6a48'; ctx.lineWidth = 3; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.arc(cx, H * 0.86, 26, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
          ctx.strokeStyle = '#3a3a3c'; ctx.lineWidth = 0.8;
          ctx.beginPath(); ctx.moveTo(cx - 22, H * 0.86 - 12); ctx.lineTo(cx + 22, H * 0.86 - 12); ctx.stroke();
          if (isBonus() && st === 'aim') a.text('★ 보너스 ×2 발! ★', cx, cy - 52, 12, '#e5533c');
          if (pop) a.text(pop.s, cx, cy - 52, 14, pop.s === '빗나감' ? '#e5533c' : INK);
          if (shot === 0 && st === 'aim') a.text('가운데 왔을 때 탭!', cx, H * 0.76, 11);
        },
      };
    },
  });
})();
