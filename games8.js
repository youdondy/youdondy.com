/* 인지·두뇌 미니게임 4종: 절대색감, 절대음감, 색글자 낚시, 순간암산 */
(() => {
  const INK = '#1a1a1a';
  // 절대음감 PC 건반 입력용 단일 전역 훅 (중복 등록·누수 방지)
  let pitchKeyHandler = null, pitchAliveAt = 0;
  window.addEventListener('keydown', (e) => {
    if (!pitchKeyHandler || performance.now() - pitchAliveAt > 250) return;
    pitchKeyHandler(e);
  });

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

  /* ---------- 2. 절대음감 (피아노 음정 맞히기 — 단계별 명확한 템포) ---------- */
  Mini.register({
    id: 'pitch', order: 4, name: '절대음감', how: '들리는 피아노 음을 건반에서 맞히세요!<br>위 카드를 탭하면 문제 음을 다시 들을 수 있어요', unit: '점', medals: [5, 12, 20], color: '#6366f1',
    icon: ['XXXXXXXX', 'XwwXwwXX', 'XwwXwwXX', 'XwwXwwXX', 'XwwwwwwX', 'XwwwwwwX', 'XXXXXXXX', '........'],
    create(a) {
      const W = a.W, H = a.H, ctx = a.ctx, fx = a.fx;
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

      // 상태 머신: intro -> listen -> (ok | wrong_wait -> wrong_show) -> prep -> listen
      let score = 0, lives = 3, round = 0, target = NOTES[0], prevK = -1;
      let st = 'intro', stT = 0.22, stMax = 0.22;
      let waveT = 0, pressedK = -1, pressT = 0, okK = -1, errK = -1;
      let badge = '🎵 준비', badgeCol = '#818cf8', statusMsg = '첫 문제 음이 곧 울려요', subMsg = '잘 들어보세요 ♪';

      const poolFor = (sc) => sc < 4 ? [0, 4, 7, 11] : sc < 10 ? [0, 2, 4, 5, 7, 9, 11] : NOTES.map(n => n.k);
      const levelLabel = () => (score < 4 ? 'Lv.1 기초 4음' : score < 10 ? 'Lv.2 흰건반 7음' : 'Lv.3 반음(#) 12음');
      const playNote = (note, dur) => {
        if (Sound.piano) Sound.piano(note.f, dur || 0.78);
        else Sound.tone(note.f, Math.min(0.5, dur || 0.45));
      };
      const setState = (next, dur) => { st = next; stT = stMax = dur || 0; };

      function playTarget(dur) {
        waveT = dur || 0.85;
        playNote(target, dur || 0.82);
      }
      function startNextRound() {
        round++;
        const pool = poolFor(score);
        const cands = pool.length > 1 ? pool.filter(k => k !== prevK) : pool;
        target = NOTES[cands[Math.floor(Math.random() * cands.length)]];
        prevK = target.k;
        okK = -1; errK = -1;
        setState('listen', 0);
        badge = `🔔 새 문제 #${round}`;
        badgeCol = '#ffd60a';
        statusMsg = '방금 울린 음은 무엇일까요?';
        subMsg = '🔊 위 카드를 탭하면 다시 들을 수 있어요';
        playTarget(0.85);
      }

      const kbGeom = () => {
        const pad = 8, kbW = W - pad * 2, kbH = 114;
        const kbY = H - kbH - 28;
        const ww = kbW / 7, bw = ww * 0.62, bh = kbH * 0.6;
        return { x: pad, y: kbY, w: kbW, h: kbH, ww, bw, bh };
      };
      const cardGeom = () => ({ x: 14, y: 88, w: W - 28, h: 108 });

      function choose(note) {
        if (st !== 'listen') return;
        const sharpsOn = score >= 10;
        if (note.black && !sharpsOn) return;
        pressedK = note.k; pressT = 0.25;
        if (note.k === target.k) {
          playNote(note, 0.55);
          score++;
          okK = note.k; errK = -1;
          fx.combo();
          badge = '✓ 정답!'; badgeCol = '#4ade80';
          statusMsg = `${note.name} (${note.en}) 맞았어요!`;
          subMsg = '잠시 후 다음 문제가 나와요';
          fx.burst(W / 2, 142, ['#34c759', '#ffd60a', '#ffffff'], 12, 85);
          fx.pop(`✓ ${note.name}`, W / 2, 124, '#4ade80', 15);
          if (score === 4 || score === 10 || score === 20) {
            fx.confetti(40); fx.banner(score === 4 ? '7음 해금!' : score === 10 ? '반음(#) 해금!' : '절대음감! 👑', '#ffd60a');
            Sound.sfx('win');
          }
          a.score(`${score}점`);
          setState('ok', 0.85);
        } else {
          playNote(note, 0.42);
          lives--;
          errK = note.k; okK = -1;
          fx.comboReset();
          fx.shake(3.4, 0.24);
          fx.flash('#ff3b30', 0.16);
          badge = '✗ 오답'; badgeCol = '#fb7185';
          statusMsg = `누른 음: ${note.name} (${note.en})`;
          subMsg = '곧 정답 음을 들려드릴게요…';
          setState('wrong_wait', 0.72);
        }
      }

      pitchKeyHandler = (e) => {
        if (st !== 'listen') return;
        const n = NOTES.find(x => x.key === e.code);
        if (n) { e.preventDefault(); choose(n); }
      };

      return {
        down(x, y) {
          if (st !== 'listen') return;
          if (x === undefined) { playTarget(0.82); return; }
          const c = cardGeom();
          if (x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h) {
            badge = `🔊 문제 #${round} 다시 듣기`; badgeCol = '#818cf8';
            playTarget(0.85);
            fx.pop('🔊 다시 듣기', W / 2, c.y + 18, '#c7d2fe', 10);
            return;
          }
          const kb = kbGeom();
          if (x >= kb.x && x <= kb.x + kb.w && y >= kb.y && y <= kb.y + kb.h) {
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
          pitchAliveAt = performance.now();
          if (waveT > 0) waveT = Math.max(0, waveT - dt);
          if (pressT > 0) pressT = Math.max(0, pressT - dt);
          if (stT > 0) {
            stT -= dt;
            if (stT <= 0) {
              if (st === 'intro' || st === 'prep') {
                startNextRound();
              } else if (st === 'ok') {
                okK = -1;
                badge = '⏳ 다음 문제 준비'; badgeCol = '#94a3b8';
                statusMsg = '잠시 귀를 비우세요…';
                subMsg = '새 문제 음이 곧 울려요';
                setState('prep', 0.52);
              } else if (st === 'wrong_wait') {
                okK = target.k;
                badge = '🔊 정답 음 확인'; badgeCol = '#4ade80';
                statusMsg = `정답은 ${target.name} (${target.en})!`;
                subMsg = '정답 피아노 음을 잘 들어보세요';
                playTarget(0.95);
                setState('wrong_show', 1.2);
              } else if (st === 'wrong_show') {
                if (lives <= 0) {
                  pitchKeyHandler = null;
                  setState('dead', 0);
                  a.end(score);
                  return;
                }
                okK = -1; errK = -1;
                badge = '⏳ 다음 문제 준비'; badgeCol = '#94a3b8';
                statusMsg = '잠시 귀를 비우세요…';
                subMsg = '새 문제 음이 곧 울려요';
                setState('prep', 0.58);
              }
            }
          }
          a.score(`${score}점`);
        },
        draw() {
          const bg = ctx.createLinearGradient(0, 0, 0, H);
          bg.addColorStop(0, '#17153b'); bg.addColorStop(1, '#0f172a');
          ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

          a.text(levelLabel(), 14, 74, 10, '#a5b4fc', 'left');
          a.text('♥'.repeat(Math.max(0, lives)) + '♡'.repeat(Math.max(0, 3 - lives)), W - 14, 74, 12, '#fb7185', 'right');

          const c = cardGeom();
          a.rrect('rgba(255,255,255,.08)', c.x, c.y, c.w, c.h, 16);
          ctx.strokeStyle = st === 'wrong_wait' ? '#fb7185' : (st === 'ok' || st === 'wrong_show') ? '#4ade80' : waveT > 0 ? '#ffd60a' : 'rgba(255,255,255,.16)';
          ctx.lineWidth = 1.8;
          ctx.strokeRect(c.x + 1, c.y + 1, c.w - 2, c.h - 2);

          // 단계 배지 (지금 어떤 음/단계인지 한눈에 구분)
          a.rrect('rgba(15,23,42,.55)', W / 2 - 58, c.y + 8, 116, 17, 8.5);
          a.text(badge, W / 2, c.y + 20, 9.5, badgeCol);

          // 파형 바
          const bars = 9, bwBar = 5, gapBar = 5, totW = bars * bwBar + (bars - 1) * gapBar;
          const bx0 = W / 2 - totW / 2, byMid = c.y + 46;
          for (let i = 0; i < bars; i++) {
            const dist = Math.abs(i - 4);
            const amp = waveT > 0 ? (6 + (20 - dist * 3.2) * Math.abs(Math.sin(waveT * 18 + i * 0.9))) : (4 + (4 - dist) * 1.2);
            const barCol = st === 'wrong_show' ? '#4ade80' : waveT > 0 ? '#ffd60a' : '#6366f1';
            a.rrect(barCol, bx0 + i * (bwBar + gapBar), byMid - amp / 2, bwBar, amp, 2.5);
          }

          a.text(statusMsg, W / 2, c.y + 74, 10.5, st === 'wrong_wait' ? '#fb7185' : (st === 'ok' || st === 'wrong_show') ? '#4ade80' : '#f8fafc');
          a.text(subMsg, W / 2, c.y + 90, 8.5, '#94a3b8');

          // 대기/확인 단계 진행 바 (다음 음이 언제 나오는지 예고)
          if (st !== 'listen' && stMax > 0) {
            const p = Math.max(0, Math.min(1, stT / stMax));
            a.rrect('rgba(255,255,255,.12)', c.x + 14, c.y + c.h - 7, c.w - 28, 3, 1.5);
            a.rrect(badgeCol, c.x + 14, c.y + c.h - 7, (c.w - 28) * p, 3, 1.5);
          }

          // 하단 피아노 건반
          const kb = kbGeom();
          const sharpsOn = score >= 10;
          const activePool = poolFor(score);
          const locked = st !== 'listen';
          a.rrect('#0b0d14', kb.x - 4, kb.y - 6, kb.w + 8, kb.h + 10, 10);
          WHITES.forEach((n, i) => {
            const kx = kb.x + i * kb.ww;
            const enabled = activePool.includes(n.k);
            let fill = enabled ? (locked ? '#cbd5e1' : '#ffffff') : '#64748b';
            if (n.k === okK) fill = '#4ade80';
            else if (n.k === errK) fill = '#fb7185';
            else if (pressT > 0 && n.k === pressedK) fill = '#e0e7ff';
            a.rrect(fill, kx + 1, kb.y, kb.ww - 2, kb.h, 5);
            a.text(n.name, kx + kb.ww / 2, kb.y + kb.h - 14, 9.5, enabled ? INK : '#334155');
            a.text(n.en, kx + kb.ww / 2, kb.y + kb.h - 4, 7.5, '#64748b');
          });
          BLACKS.forEach(b => {
            const bx = kb.x + (b.afterW + 1) * kb.ww - kb.bw / 2;
            let fill = sharpsOn ? '#1e293b' : '#334155';
            if (b.k === okK) fill = '#22c55e';
            else if (b.k === errK) fill = '#ef4444';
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

  /* ---------- 3. 색글자 낚시 (스트룹 두뇌 반응) ---------- */
  Mini.register({
    id: 'stroop', order: 5, name: '색글자 낚시', how: '글자 뜻과 글자 색이 같으면 ○ 일치,<br>다르면 ✕ 다름! (키보드 ← / →)', unit: '점', medals: [12, 24, 38], color: '#f97316',
    icon: ['XXXXXXXX', 'XrrXXbbX', 'XrrXXbbX', 'XXXXXXXX', 'XggXXyyX', 'XggXXyyX', 'XXXXXXXX', '........'],
    create(a) {
      const W = a.W, H = a.H, ctx = a.ctx, fx = a.fx;
      const COLS = [
        { name: '빨강', hex: '#ff4d5e' },
        { name: '파랑', hex: '#3b82f6' },
        { name: '초록', hex: '#22c55e' },
        { name: '노랑', hex: '#facc15' },
        { name: '보라', hex: '#c084fc' },
        { name: '주황', hex: '#fb923c' },
      ];
      let score = 0, timeLeft = 35, maxTime = 35, dead = 0;
      let wIdx = 0, cIdx = 0, borderCol = '', pressSide = 0, pressT = 0, popT = 0;

      function nextQ() {
        const prev = wIdx * 10 + cIdx;
        for (let tries = 0; tries < 6; tries++) {
          wIdx = Math.floor(Math.random() * COLS.length);
          const same = Math.random() < 0.48;
          cIdx = same ? wIdx : (wIdx + 1 + Math.floor(Math.random() * (COLS.length - 1))) % COLS.length;
          if (wIdx * 10 + cIdx !== prev) break;
        }
        // 12점 이상이면 헷갈리는 제3의 테두리 색 추가
        const bIdx = (cIdx + 1 + Math.floor(Math.random() * (COLS.length - 1))) % COLS.length;
        borderCol = score >= 12 ? COLS[bIdx].hex : 'rgba(255,255,255,.16)';
        popT = 0.14;
      }
      nextQ();

      const btnRects = () => {
        const y = H - 104, h = 68, gap = 10, bw = (W - 28 - gap) / 2;
        return {
          no: { x: 14, y, w: bw, h },
          yes: { x: 14 + bw + gap, y, w: bw, h },
        };
      };

      function answer(saySame) {
        if (dead) return;
        pressSide = saySame ? 1 : -1; pressT = 0.16;
        const ok = (wIdx === cIdx) === saySame;
        if (ok) {
          score++;
          const bonus = Math.max(0.45, 0.9 - score * 0.012);
          timeLeft = Math.min(maxTime, timeLeft + bonus);
          const cn = fx.combo();
          Sound.tone(440 * Math.pow(1.05, Math.min(cn, 14)), 0.065);
          fx.burst(saySame ? W * 0.72 : W * 0.28, H - 70, [COLS[cIdx].hex, '#ffffff', '#ffd60a'], 9, 80);
          fx.pop(`+${bonus.toFixed(1)}s`, W / 2, 128, '#4ade80', 11);
          if (score === 12 || score === 24 || score === 38) {
            fx.confetti(40); fx.banner(score === 38 ? '낚시 불가! 👑' : `${score}콤보 돌파!`, '#ffd60a'); Sound.sfx('win');
          }
          nextQ();
        } else {
          timeLeft = Math.max(0, timeLeft - 2.5);
          fx.comboReset();
          fx.shake(3.8, 0.24);
          fx.flash('#ff3b30', 0.18);
          fx.pop('낚였다! -2.5s', W / 2, 134, '#fb7185', 12);
          Sound.sfx('hit');
          if (timeLeft <= 0) dead = 0.01;
          else nextQ();
        }
        a.score(`${score}점`);
      }

      return {
        down(x, y) {
          if (dead || x === undefined) return;
          const b = btnRects();
          if (y >= b.no.y && y <= b.no.y + b.no.h) {
            if (x < W / 2) answer(false);
            else answer(true);
          }
        },
        key(code, isDown) {
          if (!isDown || dead) return;
          if (code === 'ArrowLeft') answer(false);
          else if (code === 'ArrowRight') answer(true);
        },
        update(dt) {
          if (pressT > 0) pressT = Math.max(0, pressT - dt);
          if (popT > 0) popT = Math.max(0, popT - dt);
          if (dead) { dead += dt; if (dead > 0.5) a.end(score); return; }
          if (score > 0) {
            timeLeft -= dt;
            if (timeLeft <= 0) { timeLeft = 0; dead = 0.01; fx.shake(3, 0.25); Sound.sfx('hit'); }
          }
          a.score(`${score}점`);
        },
        draw() {
          a.rect('#121622', 0, 0, W, H);
          // 상단 시간 바
          const pct = Math.max(0, Math.min(1, timeLeft / maxTime));
          a.text(score >= 12 ? '🔥 낚시 강화 모드' : '뜻 = 색 일치?', 14, 74, 10, score >= 12 ? '#fb923c' : '#94a3b8', 'left');
          a.text(`${timeLeft.toFixed(1)}초`, W - 14, 74, 10, pct < 0.25 ? '#ff6b6b' : '#cbd5e1', 'right');
          a.rrect('rgba(255,255,255,.14)', 14, 84, W - 28, 9, 4.5);
          a.rrect(pct < 0.25 ? '#ff453a' : pct < 0.5 ? '#ff9f0a' : '#34c759', 14, 84, (W - 28) * pct, 9, 4.5);

          // 중앙 문제 카드
          const cy = 112, ch = Math.max(118, H - 242);
          a.rrect('#1c2233', 16, cy, W - 32, ch, 18);
          ctx.strokeStyle = borderCol; ctx.lineWidth = score >= 12 ? 2.4 : 1.5;
          ctx.strokeRect(17, cy + 1, W - 34, ch - 2);
          a.text('글자 뜻과 글자 색이 같은가요?', W / 2, cy + 24, 9.5, '#94a3b8');

          const sc = 1 + (popT / 0.14) * 0.14;
          ctx.save();
          ctx.translate(W / 2, cy + ch * 0.58);
          ctx.scale(sc, sc);
          ctx.font = '800 34px Pretendard, -apple-system, sans-serif';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillStyle = COLS[cIdx].hex;
          ctx.fillText(COLS[wIdx].name, 0, 0);
          ctx.restore();
          ctx.textBaseline = 'alphabetic';

          // 하단 X / O 버튼
          const b = btnRects();
          a.rrect(pressT > 0 && pressSide < 0 ? '#dc2626' : '#ef4444', b.no.x, b.no.y, b.no.w, b.no.h, 14);
          a.text('✕', b.no.x + b.no.w / 2, b.no.y + 34, 22, '#ffffff');
          a.text('다름 (←)', b.no.x + b.no.w / 2, b.no.y + 54, 10, '#fee2e2');

          a.rrect(pressT > 0 && pressSide > 0 ? '#16a34a' : '#22c55e', b.yes.x, b.yes.y, b.yes.w, b.yes.h, 14);
          a.text('○', b.yes.x + b.yes.w / 2, b.yes.y + 34, 22, '#ffffff');
          a.text('일치 (→)', b.yes.x + b.yes.w / 2, b.yes.y + 54, 10, '#dcfce7');
        },
      };
    },
  });

  /* ---------- 4. 순간암산 (스피드 2지선다 암산) ---------- */
  Mini.register({
    id: 'math', order: 6, name: '순간암산', how: '계산식의 정답을 빠르게 고르세요!<br>단계가 오르면 곱셈·빈칸이 나와요 (←/→)', unit: '점', medals: [10, 22, 35], color: '#0ea5e9',
    icon: ['XXXXXXXX', 'X..XX..X', 'X.XXXX.X', 'X..XX..X', 'XXXXXXXX', 'X.XXXX.X', 'XXXXXXXX', '........'],
    create(a) {
      const W = a.W, H = a.H, ctx = a.ctx, fx = a.fx;
      let score = 0, timeLeft = 35, maxTime = 35, dead = 0;
      let expr = '', ans = 0, opts = [0, 0], okSide = 0, pressSide = -1, pressT = 0, popT = 0;
      const ri = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
      const lvName = () => score < 6 ? 'Lv.1 덧셈' : score < 14 ? 'Lv.2 덧셈·뺄셈' : score < 23 ? 'Lv.3 곱셈 해금' : 'Lv.4 빈칸 추론';

      function nextQ() {
        let a1, b1, fake;
        const roll = Math.random();
        if (score >= 23 && roll < 0.45) {
          // 빈칸 추론
          if (Math.random() < 0.5) {
            a1 = ri(6, 25); ans = ri(4, 19);
            expr = `${a1} + □ = ${a1 + ans}`;
          } else {
            b1 = ri(3, 9); ans = ri(3, 9);
            expr = `□ × ${b1} = ${ans * b1}`;
          }
          fake = ans + (Math.random() < 0.5 ? 1 : -1) * (Math.random() < 0.65 ? 1 : 2);
        } else if (score >= 14 && roll < 0.55) {
          // 곱셈
          a1 = ri(3, 9); b1 = ri(3, 9); ans = a1 * b1;
          expr = `${a1} × ${b1}`;
          const mode = Math.random();
          fake = mode < 0.45 ? ans + (Math.random() < 0.5 ? a1 : -a1) : mode < 0.8 ? ans + (Math.random() < 0.5 ? 2 : -2) : ans + (Math.random() < 0.5 ? 10 : -10);
        } else if (score >= 6 && roll < 0.5) {
          // 뺄셈
          a1 = ri(15, 45); b1 = ri(5, a1 - 3); ans = a1 - b1;
          expr = `${a1} − ${b1}`;
          fake = ans + (Math.random() < 0.5 ? 1 : -1) * (ans >= 12 && Math.random() < 0.35 ? 10 : ri(1, 2));
        } else {
          // 덧셈
          a1 = ri(4, score < 4 ? 14 : 29); b1 = ri(3, score < 4 ? 12 : 24); ans = a1 + b1;
          expr = `${a1} + ${b1}`;
          fake = ans + (Math.random() < 0.5 ? 1 : -1) * (ans >= 14 && Math.random() < 0.35 ? 10 : ri(1, 2));
        }
        if (fake < 1 || fake === ans) fake = ans + (ans > 3 ? -1 : 2);
        okSide = Math.random() < 0.5 ? 0 : 1;
        opts = okSide === 0 ? [ans, fake] : [fake, ans];
        popT = 0.14;
      }
      nextQ();

      const btnRects = () => {
        const y = H - 104, h = 68, gap = 10, bw = (W - 28 - gap) / 2;
        return [
          { x: 14, y, w: bw, h },
          { x: 14 + bw + gap, y, w: bw, h },
        ];
      };

      function pick(side) {
        if (dead) return;
        pressSide = side; pressT = 0.16;
        if (side === okSide) {
          score++;
          const bonus = Math.max(0.5, 1.0 - score * 0.013);
          timeLeft = Math.min(maxTime, timeLeft + bonus);
          const cn = fx.combo();
          Sound.tone(480 * Math.pow(1.05, Math.min(cn, 14)), 0.065);
          fx.burst(side === 0 ? W * 0.28 : W * 0.72, H - 70, ['#38bdf8', '#ffd60a', '#ffffff'], 9, 80);
          fx.pop(`+${bonus.toFixed(1)}s`, W / 2, 128, '#38bdf8', 11);
          if (score === 10 || score === 22 || score === 35) {
            fx.confetti(40); fx.banner(score === 35 ? '인간 계산기! 👑' : lvName(), '#ffd60a'); Sound.sfx('win');
          }
          nextQ();
        } else {
          timeLeft = Math.max(0, timeLeft - 2.5);
          fx.comboReset();
          fx.shake(3.8, 0.24);
          fx.flash('#ff3b30', 0.18);
          fx.pop(`정답 ${ans}! -2.5s`, W / 2, 134, '#fb7185', 11.5);
          Sound.sfx('hit');
          if (timeLeft <= 0) dead = 0.01;
          else nextQ();
        }
        a.score(`${score}점`);
      }

      return {
        down(x, y) {
          if (dead || x === undefined) return;
          const bs = btnRects();
          if (y >= bs[0].y && y <= bs[0].y + bs[0].h) pick(x < W / 2 ? 0 : 1);
        },
        key(code, isDown) {
          if (!isDown || dead) return;
          if (code === 'ArrowLeft') pick(0);
          else if (code === 'ArrowRight') pick(1);
        },
        update(dt) {
          if (pressT > 0) pressT = Math.max(0, pressT - dt);
          if (popT > 0) popT = Math.max(0, popT - dt);
          if (dead) { dead += dt; if (dead > 0.5) a.end(score); return; }
          if (score > 0) {
            timeLeft -= dt;
            if (timeLeft <= 0) { timeLeft = 0; dead = 0.01; fx.shake(3, 0.25); Sound.sfx('hit'); }
          }
          a.score(`${score}점`);
        },
        draw() {
          a.rect('#0f172a', 0, 0, W, H);
          const pct = Math.max(0, Math.min(1, timeLeft / maxTime));
          a.text(lvName(), 14, 74, 10, '#38bdf8', 'left');
          a.text(`${timeLeft.toFixed(1)}초`, W - 14, 74, 10, pct < 0.25 ? '#ff6b6b' : '#cbd5e1', 'right');
          a.rrect('rgba(255,255,255,.14)', 14, 84, W - 28, 9, 4.5);
          a.rrect(pct < 0.25 ? '#ff453a' : pct < 0.5 ? '#ff9f0a' : '#38bdf8', 14, 84, (W - 28) * pct, 9, 4.5);

          const cy = 112, ch = Math.max(118, H - 242);
          a.rrect('#1e293b', 16, cy, W - 32, ch, 18);
          ctx.strokeStyle = 'rgba(56,189,248,.32)'; ctx.lineWidth = 1.6;
          ctx.strokeRect(17, cy + 1, W - 34, ch - 2);
          a.text('정답을 빠르게 고르세요!', W / 2, cy + 24, 9.5, '#94a3b8');

          const sc = 1 + (popT / 0.14) * 0.12;
          ctx.save();
          ctx.translate(W / 2, cy + ch * 0.58);
          ctx.scale(sc, sc);
          ctx.font = `800 ${expr.length > 9 ? 21 : 28}px Pretendard, -apple-system, sans-serif`;
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillStyle = '#f8fafc';
          ctx.fillText(expr, 0, 0);
          ctx.restore();
          ctx.textBaseline = 'alphabetic';

          const bs = btnRects();
          bs.forEach((b, i) => {
            const active = pressT > 0 && pressSide === i;
            a.rrect(active ? '#0284c7' : '#0ea5e9', b.x, b.y, b.w, b.h, 14);
            a.text(String(opts[i]), b.x + b.w / 2, b.y + 40, 24, '#ffffff');
            a.text(i === 0 ? '← 왼쪽' : '오른쪽 →', b.x + b.w / 2, b.y + 57, 9, '#e0f2fe');
          });
        },
      };
    },
  });
})();
