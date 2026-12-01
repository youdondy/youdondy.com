/* 8848: 탭 한 번으로 점프해서 해발 0m부터 에베레스트 정상까지 오르는 게임 */
const Climb = (() => {
  const W = 180;                           // 내부 해상도 가로 (세로는 화면비에 맞춤)
  const TOP = 8848, BASECAMP = 5364;       // m (실제 공식 높이는 8,848.86m)
  const LENGTH = 9500;                     // 정상까지 거리 (게임 픽셀), 약 65초
  const GRAVITY = 1050, JUMP_V = 290;      // 점프 높이 약 40px, 체공 약 0.55초
  const AIR = 2 * JUMP_V / GRAVITY;
  const SPEED_MIN = 110, SPEED_MAX = 190;
  const UNLOCK = { gap: 1500, fall: 3500, ice: 6000 };  // 장애물이 나오기 시작하는 고도
  const MILESTONES = [
    [2500, '바위 지대 2,500m'],
    [BASECAMP, '베이스캠프 5,364m'],
    [8000, '데스존 8,000m'],
  ];
  const INK = '#1a1a1a';

  let canvas, ctx, H, groundY, raf, last;
  let state, player, obs, parts, clouds, flakes, dist, startDist, nextSpawn, nextType, speed, onEnd;
  let cpReached = false, banner = null, msIndex = 0, shake = 0;
  // 아이템: 산소통(한 번 막아 줌), 깃털(공중 2단 점프), 로켓(2.5초 무적 부스터)
  let items = [], nextItem = 0, shield = false, featherT = 0, rocketT = 0, usedDouble = false, invuln = 0, pops = [], collected = 0;

  const altAt = (d) => Math.round(TOP * Math.min(d / LENGTH, 1));
  const altitude = () => altAt(dist || 0);

  function setup(cv) {
    canvas = cv;
    ctx = canvas.getContext('2d');
    rrect._ctx = ctx;
    canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); tryJump(); });
    window.addEventListener('keydown', (e) => {
      if (state === 'run' && (e.code === 'Space' || e.code === 'ArrowUp')) { e.preventDefault(); tryJump(); }
    });
  }

  // 게임 계산은 가로 180 단위 그대로 두고, 그림만 화면 실제 해상도로 그린다 (배터리를 위해 최대 2배)
  let scale = 1;
  function resize() {
    const r = canvas.getBoundingClientRect();
    H = Math.round(W * (r.height / r.width)) || 390;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    scale = (r.width || W) * dpr / W;
    canvas.width = Math.round(W * scale); canvas.height = Math.round(H * scale);
    groundY = Math.round(H * 0.74);
  }

  function start(cb, opts) {
    onEnd = cb;
    resize();
    const fromCp = opts && opts.fromCheckpoint && cpReached;
    dist = startDist = fromCp ? LENGTH * BASECAMP / TOP : 0;
    player = { x: 36, y: groundY, vy: 0, w: 9, h: 14, onGround: true, coyote: 0, buffer: 0, frame: 0 };
    obs = []; parts = []; items = []; pops = []; shield = false; featherT = 0; rocketT = 0; usedDouble = false; invuln = 0; collected = 0;
    nextItem = dist + 500 + Math.random() * 300;
    clouds = Array.from({ length: 5 }, (_, i) => ({ x: i * 50 + Math.random() * 30, y: 20 + Math.random() * 80, w: 16 + Math.random() * 14 }));
    flakes = Array.from({ length: 40 }, () => ({ x: Math.random() * W, y: Math.random() * H, s: 15 + Math.random() * 25 }));
    nextType = 'rock'; nextSpawn = dist + 170;
    msIndex = MILESTONES.findIndex(m => m[0] > altitude());
    if (msIndex < 0) msIndex = MILESTONES.length;
    banner = { text: fromCp ? '베이스캠프에서 다시 출발' : '해발 0m 출발', t: 1.8 };
    shake = 0;
    state = 'run';
    last = performance.now();
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(loop);
  }

  function stop() { state = 'stop'; cancelAnimationFrame(raf); }

  function doJump() {
    Sound.sfx('jump');
    player.vy = -JUMP_V; player.onGround = false; player.coyote = 0; player.buffer = 0;
  }
  function tryJump() {
    if (state !== 'run') return;
    if (player.onGround || player.coyote > 0) doJump();
    else if (featherT > 0 && !usedDouble) { usedDouble = true; doJump(); burst(player.x + 4, player.y, '#ffffff', 6); pop('더블!', '#ffffff'); }
    else player.buffer = 0.12;  // 착지 직전에 누른 것도 착지하자마자 점프
  }

  /* ---------- 장애물 ---------- */
  function pickType() {
    const a = altitude(), t = ['rock', 'rock'];
    if (a >= UNLOCK.gap) t.push('gap', 'gap');
    if (a >= UNLOCK.fall) t.push('fall', 'fall');
    if (a >= UNLOCK.ice) t.push('ice', 'ice');
    return t[Math.floor(Math.random() * t.length)];
  }
  function spawn() {
    const x = W + 10;
    if (nextType === 'rock') {
      const big = Math.random() < 0.35;
      obs.push({ type: 'rock', x, w: big ? 12 : 8, h: big ? 13 : 8 });
    } else if (nextType === 'gap') {
      obs.push({ type: 'gap', x, w: 18 + speed * 0.07 + Math.random() * 10 });
    } else if (nextType === 'fall') {
      // 화면 오른쪽 위에서 경고(!) 후 떨어져서, 착지하면 굴러온다
      obs.push({ type: 'fall', x: W + 60, y: -14, vy: 280, w: 10, h: 10, warn: true, landed: false, roll: 30, spin: 0 });
    } else {
      obs.push({ type: 'ice', x, y: groundY - 28, w: 12, h: 6, extra: 35 });
    }
    nextType = pickType();
    // 빠르게 다가오는 장애물(낙석, 얼음) 앞에는 여유를 더 둔다
    const extra = nextType === 'fall' || nextType === 'ice' ? 75 : 0;
    nextSpawn = dist + speed * AIR + 45 + extra + Math.random() * 90;
  }

  // 발 가운데 부분이 크레바스 안에 완전히 들어가면 떨어진다 (가장자리는 너그럽게)
  function overGap(px) {
    return obs.some(o => o.type === 'gap' && px + 3 >= o.x && px + player.w - 3 <= o.x + o.w);
  }

  function pop(text, color) { pops.push({ text, c: color, t: 0 }); }
  function burst(x, y, color, n) {
    for (let i = 0; i < n; i++) parts.push({ x, y, vx: (Math.random() - 0.5) * 80, vy: -Math.random() * 70, t: 0.4, c: color });
  }

  /* ---------- 갱신 ---------- */
  function update(dt) {
    const p = Math.min(dist / LENGTH, 1);
    speed = (SPEED_MIN + (SPEED_MAX - SPEED_MIN) * p) * (rocketT > 0 ? 1.85 : 1);
    const dx = speed * dt;
    dist += dx;
    if (rocketT > 0) {
      rocketT = Math.max(0, rocketT - dt);
      invuln = Math.max(invuln, 0.35);
      player.y = Math.min(player.y, groundY - 12); player.vy = 0;
      if (Math.random() < 0.7) burst(player.x - 2, player.y - 6, Math.random() < 0.5 ? '#ff5c5c' : '#ffd60a', 1);
    }

    if (dist >= nextSpawn && dist < LENGTH - 350) spawn();

    for (const o of obs) {
      o.x -= dx;
      if (o.type === 'ice') o.x -= o.extra * dt;
      if (o.type === 'fall') {
        if (o.warn) { if (o.x < W - 4) o.warn = false; }
        else if (!o.landed) {
          o.vy += 1200 * dt; o.y += o.vy * dt;
          if (o.y >= groundY - o.h) { o.y = groundY - o.h; o.landed = true; burst(o.x + 5, groundY, '#8a8178', 6); shake = 0.12; Sound.sfx('thud'); }
        } else { o.x -= o.roll * dt; o.spin += dt * 12; }
      }
    }
    obs = obs.filter(o => o.x + o.w > -30);

    // 등반가 물리
    const prevY = player.y;
    player.vy += GRAVITY * dt;
    player.y += player.vy * dt;
    player.buffer = Math.max(0, player.buffer - dt);
    if (!overGap(player.x) && player.vy >= 0 && prevY <= groundY + 0.5 && player.y >= groundY) {
      player.y = groundY; player.vy = 0;
      if (!player.onGround) {
        player.onGround = true; usedDouble = false;
        burst(player.x + 4, groundY, '#ffffff', 3);
        if (player.buffer > 0) doJump();
      }
      if (player.onGround) player.coyote = 0.08;
    } else if (player.onGround) {
      player.onGround = false; player.coyote = 0.08;
    } else {
      player.coyote = Math.max(0, player.coyote - dt);
    }
    if (player.onGround) player.frame += dt * speed / 9;

    // 충돌 (판정은 2px 너그럽게)
    const L = player.x + 2, R = player.x + player.w - 2, T = player.y - player.h + 2, B = player.y;
    for (const o of obs) {
      let ox, oy, ow, oh;
      if (o.type === 'rock') { ox = o.x; oy = groundY - o.h; ow = o.w; oh = o.h; }
      else if (o.type === 'fall' && !o.warn) { ox = o.x + 1; oy = o.y + 1; ow = o.w - 2; oh = o.h - 2; }
      else if (o.type === 'ice') { ox = o.x; oy = o.y; ow = o.w; oh = o.h; }
      else continue;
      if (R > ox && L < ox + ow && B > oy && T < oy + oh) {
        if (rocketT > 0) { o.gone = true; burst(ox + ow / 2, oy + oh / 2, '#ffd60a', 12); shake = 0.14; Sound.sfx('bomb'); continue; }
        if (invuln > 0) continue;
        if (shield) { shield = false; invuln = 0.9; o.gone = true; burst(ox + ow / 2, oy + oh / 2, '#8a8178', 12); burst(player.x + 4, player.y - 8, '#7cc8ff', 10); shake = 0.2; pop('막았다!', '#7cc8ff'); Sound.sfx('bomb'); continue; }
        return end('fail', o.type === 'fall' ? 'falling' : o.type);
      }
    }
    obs = obs.filter(o => !o.gone);
    // 크레바스에 빠져도 산소통이 있으면 한 번 튀어 오른다
    if (player.y > groundY + 18 && shield) { shield = false; invuln = 0.9; player.y = groundY + 10; player.vy = -JUMP_V * 1.15; burst(player.x + 4, groundY, '#7cc8ff', 12); pop('구조!', '#7cc8ff'); Sound.sfx('jump'); }
    if (player.y > H + 20) return end('fail', 'hole');
    // 아이템 줍기 (산소통 / 깃털 / 로켓 부스터)
    if (dist >= nextItem && dist < LENGTH - 400) {
      const r = Math.random();
      const type = r < 0.42 ? 'shield' : r < 0.78 ? 'feather' : 'rocket';
      items.push({ type, x: W + 10, y: groundY - (Math.random() < 0.5 ? 12 : 30), t: 0 });
      nextItem = dist + 600 + Math.random() * 420;
    }
    items.forEach(it => { it.x -= speed * dt; it.t += dt; });
    items = items.filter(it => {
      if (Math.abs(it.x - (player.x + 4)) < 9 && Math.abs(it.y - (player.y - 7)) < 12) {
        if (it.type === 'shield') { shield = true; pop('산소통! 한 번 막아 줘요', '#7cc8ff'); }
        else if (it.type === 'feather') { featherT = 8; pop('깃털! 공중에서 한 번 더', '#ffffff'); }
        else { rocketT = 2.5; shake = 0.25; pop('로켓 부스터!!', '#ffd60a'); Sound.sfx('win'); }
        collected++; burst(it.x, it.y, it.type === 'rocket' ? '#ffd60a' : it.type === 'shield' ? '#7cc8ff' : '#ffffff', 12); Sound.sfx('coin');
        return false;
      }
      return it.x > -10;
    });
    featherT = Math.max(0, featherT - dt); invuln = Math.max(0, invuln - dt);
    pops.forEach(q => { q.t += dt; }); pops = pops.filter(q => q.t < 1.2);

    // 이정표와 체크포인트
    if (!cpReached && altitude() >= BASECAMP) cpReached = true;
    while (msIndex < MILESTONES.length && altitude() >= MILESTONES[msIndex][0]) {
      banner = { text: MILESTONES[msIndex][1] + (MILESTONES[msIndex][0] === BASECAMP ? ' · 이어하기 저장' : ''), t: 2 };
      msIndex++;
    }
    if (banner) { banner.t -= dt; if (banner.t <= 0) banner = null; }

    if (dist >= LENGTH) { cpReached = false; return end('win'); }

    clouds.forEach(c => { c.x -= dx * 0.15; if (c.x + c.w < 0) { c.x = W + Math.random() * 40; c.y = 20 + Math.random() * 80; } });
    flakes.forEach(f => {
      f.y += f.s * dt; f.x -= (speed * 0.35 + f.s) * dt;
      if (f.y > H) f.y = -2; if (f.x < 0) f.x = W;
    });
    parts.forEach(q => { q.x += q.vx * dt - dx; q.y += q.vy * dt; q.vy += 300 * dt; q.t -= dt; });
    parts = parts.filter(q => q.t > 0);
    shake = Math.max(0, shake - dt);
  }

  function end(result, cause) {
    state = 'end';
    if (result === 'fail') shake = 0.25;
    Sound.sfx(result === 'fail' ? 'hit' : 'win');
    draw();
    setTimeout(() => onEnd && onEnd(result, altitude(), cause), 350);
  }

  /* ---------- 그리기 (플랫 일러스트: 단색 면 + 그늘진 면 한 톤 어둡게) ---------- */
  const hex = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`; };
  function rect(c, x, y, w, h) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }
  function poly(c, pts) { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.closePath(); ctx.fill(); }
  function circle(c, x, y, r) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
  function rrect(c, x, y, w, h, r) { ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); ctx.fill(); }
  function ellipse(c, x, y, rx, ry) { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); }

  // 고도별 땅 색: 풀밭 → 바위 지대 → 눈밭 (top 윗면, body 몸통, hill 언덕, hillS 언덕 그늘)
  function zone(a) {
    if (a < 2500) return { top: '#6cc24a', body: '#a07850', line: '#8a6440', hill: '#8fd16f', hillS: '#7bbf5c' };
    if (a < BASECAMP) return { top: '#b5aca2', body: '#8a8076', line: '#766c62', hill: '#c2bab0', hillS: '#aaa196' };
    return { top: '#ffffff', body: '#dbe8f5', line: '#c3d4e8', hill: '#eef4fb', hillS: '#dce7f3' };
  }
  function drawRock(x, y, w, h) {
    ellipse('rgba(0,0,0,.12)', x + w / 2, y + h, w * 0.6, 1.5);
    poly('#8c8f98', [x, y + h, x + w * 0.15, y + h * 0.3, x + w * 0.5, y, x + w * 0.85, y + h * 0.25, x + w, y + h]);
    poly('#74777f', [x + w * 0.5, y, x + w * 0.85, y + h * 0.25, x + w, y + h, x + w * 0.55, y + h]);
  }
  function cloud(x, y, s) {
    circle('#ffffff', x, y, 6 * s); circle('#ffffff', x + 7 * s, y - 3 * s, 7 * s); circle('#ffffff', x + 15 * s, y, 5.5 * s);
    rect('#ffffff', x, y, 15 * s, 5.5 * s);
  }
  // 기본 등반가 (모자, 얼굴, 재킷, 배낭, 바지, 피켈). x는 몸 왼쪽, foot은 발 위치
  function climber(x, foot, step, air) {
    ellipse('rgba(0,0,0,.15)', x + 5, groundY + 0.5, 7, 1.4);
    const lift = air ? 1.5 : 0;
    rrect('#f2b632', x - 3.5, foot - 13.5, 4, 7, 1.2);                         // 배낭
    const lx = step === 1 ? -1 : step === 0 ? 1 : 0;
    rrect('#2b2d42', x + 1 + lx, foot - 4 - lift, 2.6, 4, 0.8);                 // 다리
    rrect('#3a3d58', x + 5 - lx, foot - 4 - lift, 2.6, 4, 0.8);
    rrect('#e5533c', x, foot - 14, 9, 10, 2.5);                                 // 재킷
    rrect('#b83a26', x + 5, foot - 14, 4, 10, 2);                               // 재킷 그늘
    circle('#f5c9a0', x + 4.8, foot - 17, 3.4);                                 // 얼굴
    ctx.fillStyle = '#e5533c'; ctx.beginPath(); ctx.arc(x + 4.8, foot - 17.6, 3.7, Math.PI, 0); ctx.fill();   // 모자
    circle('#ffffff', x + 4.8, foot - 21.6, 1.1);
    circle('#1c1c1e', x + 6.4, foot - 16.8, 0.6);                                // 눈
    ctx.strokeStyle = '#555'; ctx.lineWidth = 1; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x + 9.5, foot - 12); ctx.lineTo(x + 12, foot - 2); ctx.moveTo(x + 10.5, foot - 12.5); ctx.lineTo(x + 13.5, foot - 12.5); ctx.stroke();   // 피켈
  }

  function draw() {
    const p = Math.min(dist / LENGTH, 1), a = altitude(), z = zone(a);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.save();
    if (shake > 0) ctx.translate((Math.random() - 0.5) * 4, (Math.random() - 0.5) * 4);

    // 하늘: 높이 올라갈수록 짙어진다
    const sky = ctx.createLinearGradient(0, 0, 0, groundY);
    sky.addColorStop(0, mix('#7cc8ff', '#1d3d8f', p));
    sky.addColorStop(1, mix('#e8f7ff', '#9fc2f0', p));
    ctx.fillStyle = sky; ctx.fillRect(-4, -4, W + 8, groundY + 4);
    circle(mix('#ffd23f', '#fff3c4', p), W - 34, 46, 11);                      // 해 (높이 올라가면 하얗게)

    clouds.forEach(c => cloud(c.x, c.y, c.w / 26));

    // 먼 산과 에베레스트: 밝은 면과 그늘진 면 두 톤
    const peakX = W - 46 - p * 26, peakH = 70 + p * 110, base = groundY + 2;
    poly('#a9bddd', [0, base - 40, 30, base - 74, 62, base - 50, peakX, base - peakH, W, base - peakH * 0.42, W, base, 0, base]);
    poly('#93aacd', [peakX, base - peakH, W, base - peakH * 0.42, W, base, peakX, base]);
    poly('#93aacd', [30, base - 74, 62, base - 50, 30, base - 40]);
    poly('#ffffff', [peakX - 13, base - peakH + 22, peakX, base - peakH, peakX + 14, base - peakH + 20, peakX + 6, base - peakH + 15, peakX - 3, base - peakH + 23]);

    // 가까운 언덕 (패럴랙스)
    const off = (dist * 0.4) % 70;
    for (let i = -1; i < W / 70 + 2; i++) {
      const bx = i * 70 - off;
      poly(z.hill, [bx, groundY, bx + 35, groundY - 24, bx + 70, groundY]);
      poly(z.hillS, [bx + 35, groundY - 24, bx + 70, groundY, bx + 35, groundY]);
    }

    // 땅
    rect(z.body, -4, groundY, W + 8, H - groundY + 4);
    rect(z.top, -4, groundY, W + 8, 4);
    const goff = dist % 26;
    for (let x = -goff; x < W + 10; x += 26) rrect(z.line, x, groundY + 11, 8, 1.6, 0.8);
    for (let x = -((dist * 1.0) % 37); x < W + 10; x += 37) rrect(z.line, x + 12, groundY + 22, 6, 1.6, 0.8);

    // 크레바스: 어두운 틈 + 얼음 벽
    for (const o of obs) {
      if (o.type !== 'gap') continue;
      rect('#1d3557', o.x, groundY, o.w, H - groundY);
      poly('#9fd8ff', [o.x, groundY, o.x + 4, groundY + 26, o.x, groundY + 60]);
      poly('#7cc0f0', [o.x + o.w, groundY, o.x + o.w - 4, groundY + 34, o.x + o.w, groundY + 64]);
      rrect(z.top, o.x - 2, groundY, 4, 3, 1.5); rrect(z.top, o.x + o.w - 2, groundY, 4, 3, 1.5);
    }

    // 낙석, 날아오는 얼음
    for (const o of obs) {
      if (o.type === 'rock') drawRock(o.x, groundY - o.h, o.w, o.h);
      else if (o.type === 'fall') {
        if (o.warn) {
          if (Math.floor(performance.now() / 140) % 2) { rrect('#e5533c', W - 15, 32, 11, 16, 3); rect('#ffffff', W - 10.6, 35, 2.2, 6.5); circle('#ffffff', W - 9.5, 44, 1.2); }
        } else {
          if (!o.landed) {
            const s = Math.max(3, 7 - (groundY - o.y) / 40);
            ellipse('rgba(0,0,0,.18)', o.x + 5, groundY, s, 1.4);                 // 떨어질 자리 그림자
            ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(o.x + 4, o.y - 16); ctx.lineTo(o.x + 5, o.y - 2); ctx.stroke();
          }
          const cx = o.x + 5, cy = o.y + 5;
          ctx.save(); ctx.translate(cx, cy); ctx.rotate(o.landed ? o.spin : 0);
          circle('#9b8574', 0, 0, 5.5);
          ctx.fillStyle = '#7f6b5c'; ctx.beginPath(); ctx.moveTo(0, -5.5); ctx.arc(0, 0, 5.5, -Math.PI / 2, 0); ctx.closePath(); ctx.fill();
          ctx.restore();
        }
      } else if (o.type === 'ice') {
        ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.2; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(o.x + o.w + 3, o.y + 1.5); ctx.lineTo(o.x + o.w + 12, o.y + 1.5); ctx.moveTo(o.x + o.w + 5, o.y + 4.5); ctx.lineTo(o.x + o.w + 11, o.y + 4.5); ctx.stroke();
        poly('#bfe9ff', [o.x, o.y + o.h / 2, o.x + o.w * 0.35, o.y, o.x + o.w, o.y + o.h / 2, o.x + o.w * 0.35, o.y + o.h]);
        poly('#8fd0f5', [o.x + o.w * 0.35, o.y + o.h / 2, o.x + o.w, o.y + o.h / 2, o.x + o.w * 0.35, o.y + o.h]);
      }
    }

    // 정상 깃발
    const flagX = player.x + (LENGTH - dist) + player.w;
    if (flagX < W + 20) {
      rect('#555', flagX, groundY - 34, 1.6, 34);
      poly('#e5533c', [flagX + 1.6, groundY - 34, flagX + 16, groundY - 29.5, flagX + 1.6, groundY - 25]);
    }

    // 등반가 (인형뽑기에서 고른 캐릭터가 있으면 그 인형)
    const px = player.x, foot = player.y;
    const doll = window.Dolls && Dolls.avatar();
    if (doll) {
      const tNow = performance.now() / 1000;
      const bob = player.onGround && Math.floor(player.frame) % 2 ? 1 : 0;
      const fy = doll.fx === 'ghost' ? Math.sin(tNow * 5) * 1.6 : 0;
      ellipse('rgba(0,0,0,.15)', px + 4, groundY + 0.5, 7, 1.4);
      if (Dolls.drawFx) Dolls.drawFx(ctx, doll, px + 4, foot - 8 - bob + fy, 16, tNow);
      ctx.save();
      if (doll.fx === 'ghost') ctx.globalAlpha = 0.78 + 0.1 * Math.sin(tNow * 6);
      Dolls.draw(rrect, doll, px - 4, foot - 16 - bob + fy, 2);
      ctx.restore();
    } else climber(px, foot, player.onGround ? Math.floor(player.frame) % 2 : 2, !player.onGround);

    // 아이템 (위아래로 둥실)
    items.forEach(it => {
      const y = it.y + Math.sin(it.t * 5) * 2;
      circle('rgba(255,255,255,.35)', it.x, y, 7.5);
      if (it.type === 'shield') { rrect('#3a9bff', it.x - 3.2, y - 5, 6.4, 10, 2.5); rrect('#cfe8ff', it.x - 1.6, y - 6.8, 3.2, 2.2, 1); rrect('rgba(255,255,255,.6)', it.x - 2, y - 3, 1.3, 5, 0.6); }
      else if (it.type === 'rocket') { rrect('#ff5c5c', it.x - 3, y - 5, 6, 9, 2); poly('#ffd60a', [it.x - 3, y + 4, it.x + 3, y + 4, it.x, y + 8]); circle('#ffffff', it.x, y - 1, 1.5); }
      else { ctx.save(); ctx.translate(it.x, y); ctx.rotate(-0.5); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(0, 0, 2.6, 6, 0, 0, Math.PI * 2); ctx.fill(); rect('#c7c7cc', -0.3, -6, 0.6, 12); ctx.restore(); }
    });
    // 산소통 방울, 깃털 날개
    if (shield || invuln > 0) { ctx.globalAlpha = invuln > 0 ? 0.3 + 0.3 * Math.sin(performance.now() / 50) : 0.35 + 0.1 * Math.sin(performance.now() / 200); circle('#7cc8ff', player.x + 4.5, player.y - 9, 13); ctx.globalAlpha = 1; }
    if (featherT > 0 && !usedDouble) { ctx.globalAlpha = featherT < 2 ? 0.5 + 0.5 * Math.sin(performance.now() / 60) : 1; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(player.x - 3, player.y - 12, 2.5, 5, -0.8, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; }
    // 먼지·눈 파편
    parts.forEach(q => circle(q.c, q.x, q.y, 1.2));

    // 눈발 (바위 지대부터, 높을수록 많이)
    if (a >= 2500) {
      const n = Math.round(flakes.length * Math.min(1, (a - 2500) / 4000));
      for (let i = 0; i < n; i++) circle('rgba(255,255,255,.9)', flakes[i].x, flakes[i].y, 0.9);
    }
    ctx.restore();

    // 안내 문구와 이정표 배너
    ctx.font = '600 10px Pretendard, -apple-system, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (dist - startDist < 260 && state === 'run') {
      rrect('rgba(28,28,30,.7)', W / 2 - 46, groundY - 76, 92, 18, 9);
      ctx.fillStyle = '#fff'; ctx.fillText('화면을 탭하면 점프!', W / 2, groundY - 67);
    }
    pops.forEach((q, i) => {
      const k = q.t < 0.15 ? q.t / 0.15 : 1, al = 1 - Math.max(0, (q.t - 0.8) / 0.4);
      ctx.globalAlpha = al; ctx.font = `800 ${10 + 2 * k}px Pretendard, -apple-system, sans-serif`;
      ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.strokeText(q.text, W / 2, groundY - 92 - q.t * 18 - i * 14);
      ctx.fillStyle = q.c; ctx.fillText(q.text, W / 2, groundY - 92 - q.t * 18 - i * 14); ctx.globalAlpha = 1;
    });
    // 지금 가진 아이템 표시 (오른쪽 위)
    if (shield) { rrect('rgba(255,255,255,.85)', W - 26, 110, 18, 18, 6); rrect('#3a9bff', W - 19.6, 113, 4.4, 12, 2); }
    if (featherT > 0) { rrect('rgba(255,255,255,.85)', W - 26, 132, 18, 18, 6); ctx.fillStyle = '#8e8e93'; ctx.beginPath(); ctx.ellipse(W - 17, 141, 2.2, 6, -0.5, 0, Math.PI * 2); ctx.fill(); rrect('#ff9f0a', W - 25, 148, 16 * featherT / 8, 1.6, 0.8); }
    if (banner) {
      const tw = Math.min(W - 16, ctx.measureText(banner.text).width + 20);
      rrect('rgba(255,255,255,.95)', (W - tw) / 2, 82, tw, 20, 10);
      ctx.fillStyle = '#1c1c1e'; ctx.fillText(banner.text, W / 2, 92.5);
    }
    ctx.textBaseline = 'alphabetic';
  }

  function loop(t) {
    if (state !== 'run') return;
    const dt = Math.max(0, Math.min((t - last) / 1000, 0.05));
    last = t;
    update(dt);
    if (state === 'run') { draw(); raf = requestAnimationFrame(loop); }
  }

  return {
    setup, start, stop, altitude,
    hasCheckpoint: () => cpReached,
    resetCheckpoint: () => { cpReached = false; },
  };
})();
