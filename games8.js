/* 인지 감각 미니게임 2종: 절대색감(다른 색 1칸 찾기), 절대음감(피아노 음정 맞히기) */
(() => {
  const INK = '#1a1a1a';

  /* ---------- 1. 절대색감 (Odd-One-Out 색감 타임어택) ---------- */
  Mini.register({
    id: 'color', order: 3, name: '절대색감', how: '미묘하게 다른 색 1칸을 찾으세요!<br>단계가 오를수록 색 차이가 좁아져요', unit: '단계', medals: [10, 20, 32], color: '#ec4899',
    icon: ['XXXXXXXX', 'X..XX..X', 'X..XX..X', 'XXXXXXXX', 'X..XXwwX', 'X..XXwwX', 'XXXXXXXX', '........'],
    create(a) {
      const W = a.W, H = a.H, ctx = a.ctx, fx = a.fx;
      let lv = 0, timeLeft = 30, maxTime = 30, dead = 0;
      let n = 2, oddIdx = 0, baseCol = '', oddCol = '', wrongIdx = -1, wrongT = 0, revealT = 0;
      const gridSize = () => (lv < 2 ? 2 : lv < 6 ? 3 : lv < 13 ? 4 : lv < 23 ? 5 : 6);
      const tier = (v) => v >= 32 ? '절대색감 👑' : v >= 22 ? '매의 눈 🦅' : v >= 14 ? '디자이너 🎨' : v >= 7 ? '센스 있음 ✨' : '입문 👀';

      function nextBoard() {
        n = gridSize();
        oddIdx = Math.floor(Math.random() * n * n);
        const h = Math.floor(Math.random() * 360);
        const s = 48 + Math.floor(Math.random() * 36);
        const l = 38 + Math.floor(Math.random() * 26);
        // 단계별 색차 곡선: 초반 18% → 중반 8% → 극후반 3.4%
        const diffL = Math.max(3.4, 18.5 * Math.pow(0.925, lv));
        const diffH = Math.max(4, 16 * Math.pow(0.93, lv));
        const signL = l > 52 ? -1 : 1;
        const shiftHue = lv >= 4 && Math.random() < 0.45;
        const oh = shiftHue ? (h + (Math.random() < 0.5 ? diffH : -diffH) + 360) % 360 : h;
        const ol = Math.max(16, Math.min(84, l + signL * (shiftHue ? diffL * 0.65 : diffL)));
        baseCol = `hsl(${h}, ${s}%, ${l}%)`;
        oddCol = `hsl(${Math.round(oh)}, ${s}%, ${ol.toFixed(1)}%)`;
        wrongIdx = -1;
      }
      nextBoard();

      const boardRect = () => {
        const pad = 12, size = W - pad * 2;
        return { x: pad, y: Math.max(106, Math.round((H - size) / 2) + 8), size };
      };

      return {
        down(x, y) {
          if (dead || x === undefined) return;
          const b = boardRect();
          if (x < b.x || x > b.x + b.size || y < b.y || y > b.y + b.size) return;
          const cell = b.size / n;
          const c = Math.min(n - 1, Math.floor((x - b.x) / cell));
          const r = Math.min(n - 1, Math.floor((y - b.y) / cell));
          const idx = r * n + c;
          const cx = b.x + (c + 0.5) * cell, cy = b.y + (r + 0.5) * cell;
          if (idx === oddIdx) {
            lv++;
            const bonus = Math.max(0.55, 1.35 - lv * 0.02);
            timeLeft = Math.min(maxTime, timeLeft + bonus);
            const cn = fx.combo();
            Sound.tone(440 * Math.pow(1.055, Math.min(cn, 14)), 0.07);
            fx.burst(cx, cy, [oddCol, '#ffffff', '#ffd60a'], 10, 80);
            fx.pop(`+${bonus.toFixed(1)}s`, cx, cy - 10, '#ffffff', 11);
            if (lv === 10 || lv === 20 || lv === 32) { fx.confetti(40); fx.banner(tier(lv), '#ffd60a'); Sound.sfx('win'); }
            nextBoard();
          } else {
            wrongIdx = idx; wrongT = 0.35; revealT = 0.45;
            timeLeft = Math.max(0, timeLeft - 2.5);
            fx.comboReset();
            fx.shake(3.5, 0.22);
            fx.flash('#ff3b30', 0.16);
            fx.pop('-2.5s', cx, cy - 8, '#ff5c5c', 13);
            Sound.sfx('hit');
            if (timeLeft <= 0) dead = 0.01;
          }
          a.score(`${lv}단계`);
        },
        update(dt) {
          if (wrongT > 0) wrongT -= dt;
          if (revealT > 0) revealT -= dt;
          if (dead) { dead += dt; if (dead > 0.55) a.end(lv); return; }
          if (lv > 0) {
            timeLeft -= dt;
            if (timeLeft <= 0) {
              timeLeft = 0; dead = 0.01; revealT = 0.6;
              fx.shake(3, 0.25); Sound.sfx('hit');
            }
          }
          a.score(`${lv}단계`);
        },
        draw() {
          a.rect('#14161f', 0, 0, W, H);
          // 상단 티어 & 시간 바
          a.text(tier(lv), W / 2, 74, 12, '#ffd60a');
          const pct = Math.max(0, Math.min(1, timeLeft / maxTime));
          a.rrect('rgba(255,255,255,.14)', 14, 84, W - 28, 9, 4.5);
          a.rrect(pct < 0.25 ? '#ff453a' : pct < 0.5 ? '#ff9f0a' : '#34c759', 14, 84, (W - 28) * pct, 9, 4.5);
          a.text(`${timeLeft.toFixed(1)}초`, W - 14, 74, 10, pct < 0.25 ? '#ff6b6b' : '#cbd5e1', 'right');

          // 컬러 그리드
          const b = boardRect();
          const gap = n >= 5 ? 3 : 4;
          const cell = (b.size - gap * (n - 1)) / n;
          a.rrect('#1e2230', b.x - 5, b.y - 5, b.size + 10, b.size + 10, 12);
          for (let r = 0; r < n; r++) {
            for (let c = 0; c < n; c++) {
              const idx = r * n + c;
              const x = b.x + c * (cell + gap), y = b.y + r * (cell + gap);
              a.rrect(idx === oddIdx ? oddCol : baseCol, x, y, cell, cell, n >= 5 ? 4 : 7);
              if (idx === wrongIdx && wrongT > 0) {
                ctx.strokeStyle = '#ff3b30'; ctx.lineWidth = 2.5;
                ctx.strokeRect(x + 1, y + 1, cell - 2, cell - 2);
              }
              if (idx === oddIdx && (revealT > 0 || dead > 0)) {
                ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.6;
                ctx.strokeRect(x + 1, y + 1, cell - 2, cell - 2);
              }
            }
          }
          if (lv === 0) a.text('다른 색 1칸을 탭하세요!', W / 2, b.y + b.size + 24, 11, '#94a3b8');
          else a.text(`${n} × ${n} 그리드`, W / 2, b.y + b.size + 24, 10, '#64748b');
        },
      };
    },
  });

  /* ---------- 2. 절대음감 (피아노 음정 맞히기) ---------- */
  Mini.register({
    id: 'pitch', order: 4, name: '절대음감', how: '들리는 피아노 음을 건반에서 맞히세요!<br>위 카드를 탭하면 다시 들을 수 있어요', unit: '점', medals: [5, 12, 20], color: '#6366f1',
    icon: ['XXXXXXXX', 'XwwXwwXX', 'XwwXwwXX', 'XwwXwwXX', 'XwwwwwwX', 'XwwwwwwX', 'XXXXXXXX', '........'],
    create(a) {
      const W = a.W, H = a.H, ctx = a.ctx, fx = a.fx;
      // C4 ~ B4 12반음 (흰건반 7 + 검은건반 5)
      const NOTES = [
        { k: 0, name: '도', en: 'C', f: 261.63, black: false, wIdx: 0, key: 'KeyA' },
        { k: 1, name: '도#', en: 'C#', f: 277.18, black: true, afterW: 0, key: 'KeyW' },
        { k: 2, name: '레', en: 'D', f: 293.66, black: false, wIdx: 1, key: 'KeyS' },
        { k: 3, name: '레#', en: 'D#', f: 311.13, black: true, afterW: 1, key: 'KeyE' },
        { k: 4, name: '미', en: 'E', f: 329.63, black: false, wIdx: 2, key: 'KeyD' },
        { k: 5, name: '파', en: 'F', f: 349.23, black: false, wIdx: 3, key: 'KeyF' },
        { k: 6, name: '파#', en: 'F#', f: 369.99, black: true, afterW: 3, key: 'KeyT' },
        { k: 7, name: '솔', en: 'G', f: 392.00, black: false, wIdx: 4, key: 'KeyG' },
        { k: 8, name: '솔#', en: 'G#', f: 415.30, black: true, afterW: 4, key: 'KeyY' },
        { k: 9, name: '라', en: 'A', f: 440.00, black: false, wIdx: 5, key: 'KeyH' },
        { k: 10, name: '라#', en: 'A#', f: 466.16, black: true, afterW: 5, key: 'KeyU' },
        { k: 11, name: '시', en: 'B', f: 493.88, black: false, wIdx: 6, key: 'KeyJ' },
      ];
      const WHITES = NOTES.filter(n => !n.black);
      const BLACKS = NOTES.filter(n => n.black);

      let score = 0, lives = 3, target = NOTES[0], dead = 0;
      let waveT = 0, lockT = 0, pressedK = -1, pressT = 0, okK = -1, errK = -1, fbT = 0;
      let statusMsg = '잘 들어보세요 ♪';

      const poolFor = (sc) => {
        if (sc < 4) return [0, 4, 7, 11];            // 기초 4음 (도·미·솔·시)
        if (sc < 10) return [0, 2, 4, 5, 7, 9, 11];  // 흰건반 7음 전체
        return NOTES.map(n => n.k);                   // 검은건반 포함 12반음!
      };
      const levelLabel = () => (score < 4 ? 'Lv.1 기초 4음' : score < 10 ? 'Lv.2 흰건반 7음' : 'Lv.3 반음(#) 포함 12음');
      const playNote = (note) => {
        if (Sound.piano) Sound.piano(note.f, 0.78);
        else Sound.tone(note.f, 0.45);
      };
      function playTarget() {
        waveT = 0.85;
        playNote(target);
      }
      function pickNext(prevK) {
        const pool = poolFor(score);
        const cands = pool.length > 1 ? pool.filter(k => k !== prevK) : pool;
        target = NOTES[cands[Math.floor(Math.random() * cands.length)]];
        statusMsg = '무슨 음일까요?';
        setTimeout(() => { if (!dead) playTarget(); }, 180);
      }
      pickNext(-1);

      const kbGeom = () => {
        const pad = 8, kbW = W - pad * 2, kbH = 114;
        const kbY = H - kbH - 28;
        const ww = kbW / 7, bw = ww * 0.62, bh = kbH * 0.6;
        return { x: pad, y: kbY, w: kbW, h: kbH, ww, bw, bh };
      };
      const cardGeom = () => ({ x: 18, y: 92, w: W - 36, h: 96 });

      function choose(note) {
        if (dead || lockT > 0) return;
        const sharpsOn = score >= 10;
        if (note.black && !sharpsOn) return;
        pressedK = note.k; pressT = 0.22;
        playNote(note);
        if (note.k === target.k) {
          score++;
          okK = note.k; errK = -1; fbT = 0.55; lockT = 0.58;
          const cn = fx.combo();
          statusMsg = `정답! ${note.name} (${note.en})`;
          fx.burst(W / 2, 140, ['#34c759', '#ffd60a', '#ffffff'], 12, 85);
          fx.pop(`✓ ${note.name}`, W / 2, 126, '#4ade80', 15);
          if (score === 4 || score === 10 || score === 20) {
            fx.confetti(40); fx.banner(score === 4 ? '7음 해금!' : score === 10 ? '반음(#) 해금!' : '절대음감! 👑', '#ffd60a');
            Sound.sfx('win');
          }
          a.score(`${score}점`);
          setTimeout(() => { if (!dead) { okK = -1; pickNext(note.k); } }, 580);
        } else {
          lives--;
          errK = note.k; okK = target.k; fbT = 0.95; lockT = 1.05;
          fx.comboReset();
          fx.shake(3.4, 0.24);
          fx.flash('#ff3b30', 0.16);
          statusMsg = `아쉬워요! 정답은 ${target.name} (${target.en})`;
          // 0.3초 뒤 정답 음을 들려줘 귀에 익게 함
          setTimeout(() => { if (!dead) playTarget(); }, 300);
          if (lives <= 0) {
            dead = 0.01;
          } else {
            setTimeout(() => { if (!dead) { okK = -1; errK = -1; pickNext(target.k); } }, 1050);
          }
        }
      }

      const onKey = (e) => {
        if (dead || $('mini').classList.contains('hidden')) return;
        const n = NOTES.find(x => x.key === e.code);
        if (n) { e.preventDefault(); choose(n); }
      };
      window.addEventListener('keydown', onKey);

      return {
        down(x, y) {
          if (dead) return;
          if (x === undefined) { playTarget(); return; }
          const c = cardGeom();
          if (x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h) {
            playTarget();
            fx.pop('🔊 다시 듣기', W / 2, c.y + 18, '#c7d2fe', 10);
            return;
          }
          const kb = kbGeom();
          if (x >= kb.x && x <= kb.x + kb.w && y >= kb.y && y <= kb.y + kb.h) {
            // 검은건반 먼저 히트 체크
            if (score >= 10 && y <= kb.y + kb.bh) {
              for (const b of BLACKS) {
                const bx = kb.x + (b.afterW + 1) * kb.ww - kb.bw / 2;
                if (x >= bx && x <= bx + kb.bw) { choose(b); return; }
              }
            }
            const wi = Math.min(6, Math.max(0, Math.floor((x - kb.x) / kb.ww)));
            choose(WHITES[wi]);
          }
        },
        update(dt) {
          if (waveT > 0) waveT = Math.max(0, waveT - dt);
          if (lockT > 0) lockT = Math.max(0, lockT - dt);
          if (pressT > 0) pressT = Math.max(0, pressT - dt);
          if (fbT > 0) fbT = Math.max(0, fbT - dt);
          if (dead) {
            dead += dt;
            if (dead > 0.9) { window.removeEventListener('keydown', onKey); a.end(score); }
          }
          a.score(`${score}점`);
        },
        draw() {
          // 딥 인디고 스튜디오 배경
          const bg = ctx.createLinearGradient(0, 0, 0, H);
          bg.addColorStop(0, '#17153b'); bg.addColorStop(1, '#0f172a');
          ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

          // 상단 레벨 + 라이프
          a.text(levelLabel(), 14, 74, 10, '#a5b4fc', 'left');
          a.text('♥'.repeat(Math.max(0, lives)) + '♡'.repeat(Math.max(0, 3 - lives)), W - 14, 74, 12, '#fb7185', 'right');

          // 중앙 사운드 카드 (다시 듣기)
          const c = cardGeom();
          a.rrect('rgba(255,255,255,.08)', c.x, c.y, c.w, c.h, 16);
          ctx.strokeStyle = waveT > 0 ? '#818cf8' : 'rgba(255,255,255,.16)';
          ctx.lineWidth = 1.6;
          ctx.strokeRect(c.x + 1, c.y + 1, c.w - 2, c.h - 2);
          // 파형 바 애니메이션
          const bars = 9, bwBar = 5, gapBar = 5, totW = bars * bwBar + (bars - 1) * gapBar;
          const bx0 = W / 2 - totW / 2, byMid = c.y + 38;
          for (let i = 0; i < bars; i++) {
            const dist = Math.abs(i - 4);
            const amp = waveT > 0 ? (6 + (22 - dist * 3.5) * Math.abs(Math.sin(waveT * 18 + i * 0.9))) : (5 + (4 - dist) * 1.4);
            a.rrect(waveT > 0 ? '#ffd60a' : '#6366f1', bx0 + i * (bwBar + gapBar), byMid - amp / 2, bwBar, amp, 2.5);
          }
          a.text(statusMsg, W / 2, c.y + 68, 11, okK >= 0 && errK < 0 ? '#4ade80' : errK >= 0 ? '#fb7185' : '#f8fafc');
          a.text('🔊 탭해서 다시 듣기', W / 2, c.y + 84, 9, '#94a3b8');

          // 하단 피아노 건반
          const kb = kbGeom();
          const sharpsOn = score >= 10;
          const activePool = poolFor(score);
          a.rrect('#0b0d14', kb.x - 4, kb.y - 6, kb.w + 8, kb.h + 10, 10);
          WHITES.forEach((n, i) => {
            const kx = kb.x + i * kb.ww;
            const enabled = activePool.includes(n.k);
            let fill = enabled ? '#ffffff' : '#94a3b8';
            if (fbT > 0 && n.k === okK) fill = '#4ade80';
            else if (fbT > 0 && n.k === errK) fill = '#fb7185';
            else if (pressT > 0 && n.k === pressedK) fill = '#e0e7ff';
            a.rrect(fill, kx + 1, kb.y, kb.ww - 2, kb.h, 5);
            a.text(n.name, kx + kb.ww / 2, kb.y + kb.h - 14, 9.5, enabled ? INK : '#475569');
            a.text(n.en, kx + kb.ww / 2, kb.y + kb.h - 4, 7.5, '#64748b');
          });
          BLACKS.forEach(b => {
            const bx = kb.x + (b.afterW + 1) * kb.ww - kb.bw / 2;
            let fill = sharpsOn ? '#1e293b' : '#334155';
            if (fbT > 0 && b.k === okK) fill = '#22c55e';
            else if (fbT > 0 && b.k === errK) fill = '#ef4444';
            else if (pressT > 0 && b.k === pressedK) fill = '#6366f1';
            ctx.globalAlpha = sharpsOn ? 1 : 0.4;
            a.rrect(fill, bx, kb.y, kb.bw, kb.bh, 4);
            if (sharpsOn) a.text('#', bx + kb.bw / 2, kb.y + kb.bh - 8, 8, '#e2e8f0');
            ctx.globalAlpha = 1;
          });
        },
      };
    },
  });
})();
