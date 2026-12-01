/* 폰 껍데기: 잠금화면, 비밀번호, 화면 전환, 홈, 등반 게임 연결. 앱 내용은 apps.js */
const EMAIL = 'hello@youdondy.com';
const PASSWORD = '8848';  // 2020년 재측정(8,848.86m) 전까지 쓰던 에베레스트 공식 높이
const KEY_UNLOCKED = 'yd.unlocked';
const KEY_FAILS = 'yd.fails';
const KEY_FONT = 'yd.font';
const SKIP_AFTER = 3;     // 이 횟수만큼 실패하면 건너뛰기 버튼을 보여준다

const $ = (id) => document.getElementById(id);
const screens = ['lock', 'pin', 'game', 'mini', 'home', 'app'];
let current = 'lock';
let gameMode = 'lock';    // 'lock': 잠금 해제용, 'app': 게임 목록에서 실행
function show(name) {
  screens.forEach(s => $(s).classList.toggle('hidden', s !== name));
  current = name;
  $('homeBar').classList.toggle('hidden', name === 'lock' || name === 'pin' || (name === 'game' && gameMode === 'lock'));
  if (name === 'lock') renderLock();
  if (name === 'home') { renderHome(); if (window.onHomeShown) onHomeShown(); }
  if (window.syncYtPlayer) syncYtPlayer();
}

const store = {
  get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch {} },
  del: (k) => { try { localStorage.removeItem(k); } catch {} },
};
const isPixel = () => store.get(KEY_FONT) === 'pixel';  // 기본은 깔끔한 글꼴
function setPixel(on) { if (on) store.set(KEY_FONT, 'pixel'); else store.del(KEY_FONT); document.body.classList.toggle('pixel', on); }
setPixel(isPixel());
const isUnlocked = () => store.get(KEY_UNLOCKED) === '1';
function unlock() { store.set(KEY_UNLOCKED, '1'); store.del(KEY_FAILS); renderLock(); show('home'); }

let toastTimer;
function toast(msg) {
  const t = $('toast');
  t.textContent = msg; t.classList.remove('hidden');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.add('hidden'), 1800);
}

/* ---------- 시계 ---------- */
const hm = (d) => `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
function tick() {
  const d = new Date();
  $('lockTime').textContent = hm(d);
  document.querySelectorAll('.status-time').forEach(e => { e.textContent = hm(d); });
  $('lockDate').textContent = d.toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'long' });
}
tick(); setInterval(tick, 10000);

/* ---------- 잠금화면 ---------- */
function renderLock() {
  const open = isUnlocked();
  $('lockStart').textContent = open ? '▲ 탭해서 열기' : '▲ 에베레스트 올라서 잠금 풀기';
  const art = $('lockArt');
  if (!art) return;
  const doll = window.Dolls && Dolls.avatar();
  const petSvg = doll
    ? Dolls.svg(doll, true)
    : `<svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="8.5" fill="#ff6b4a"/><circle cx="14.5" cy="15" r="5" fill="#e5533c"/><circle cx="9.2" cy="11.2" r="2.3" fill="#fff"/><circle cx="14.8" cy="11.2" r="2.3" fill="#fff"/><circle cx="9.7" cy="11.5" r="1.1" fill="#1a1a1a"/><circle cx="15.3" cy="11.5" r="1.1" fill="#1a1a1a"/></svg>`;
  art.innerHTML = `<svg class="lock-scene" viewBox="0 0 320 260" fill="none">
    <circle class="ls-sun" cx="252" cy="48" r="22"/>
    <g class="ls-stars" fill="#fff"><circle cx="54" cy="36" r="1.6"/><circle cx="110" cy="22" r="1.2"/><circle cx="196" cy="30" r="1.8"/><circle cx="278" cy="84" r="1.3"/><circle cx="38" cy="88" r="1.4"/></g>
    <g class="ls-cloud c1"><rect x="26" y="64" width="56" height="16" rx="8"/><circle cx="44" cy="64" r="11"/><circle cx="62" cy="66" r="9"/></g>
    <g class="ls-cloud c2"><rect x="218" y="96" width="64" height="16" rx="8"/><circle cx="238" cy="96" r="11"/><circle cx="258" cy="98" r="9"/></g>
    <path class="ls-far" d="M-10 260 L58 148 L124 202 L208 134 L330 260 Z"/>
    <path class="ls-mid" d="M-10 260 L92 162 L160 214 L256 146 L330 260 Z"/>
    <path class="ls-peak" d="M24 260 L160 88 L296 260 Z"/>
    <path class="ls-shade" d="M160 88 L206 260 L296 260 Z"/>
    <path class="ls-snow" d="M160 88 L126 131 L143 125 L154 137 L168 124 L182 135 L194 131 Z"/>
    <line x1="160" y1="88" x2="160" y2="62" stroke="#475569" stroke-width="2.4" stroke-linecap="round"/>
    <path class="ls-flag" d="M161 63 L182 69 L161 75 Z" fill="#e5533c"/>
    <ellipse class="ls-hill" cx="160" cy="264" rx="185" ry="38"/>
  </svg>
  <div class="lock-pet ${open ? 'summit' : 'base'}" id="lockPet">${petSvg}</div>`;
  const lp = $('lockPet');
  if (lp) lp.onclick = () => { Sound.sfx('pop'); lp.classList.remove('pop'); void lp.offsetWidth; lp.classList.add('pop'); };
}
$('lockStart').onclick = () => { if (isUnlocked()) show('home'); else startClimb('lock'); };
$('lockPinBtn').onclick = () => { pin = ''; drawPin(); $('pinMsg').textContent = '에베레스트 정상(8,848m)에서 받은 번호를 입력하세요'; show('pin'); };

/* ---------- 비밀번호 ---------- */
let pin = '';
function drawPin() { [...$('pinDots').children].forEach((d, i) => d.classList.toggle('on', i < pin.length)); }
function pressPin(k) {
  Sound.sfx('tap');
  if (k === '⌫') pin = pin.slice(0, -1);
  else if (pin.length < 4) pin += k;
  drawPin();
  if (pin.length === 4) setTimeout(checkPin, 120);
}
['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'].forEach(k => {
  const b = document.createElement('button');
  b.textContent = k;
  if (k === '' || k === '⌫') b.className = 'ghost';
  if (k === '') b.disabled = true;
  if (k === '⌫') b.title = '지우기';
  b.onclick = () => pressPin(k);
  $('pinPad').appendChild(b);
});
function checkPin() {
  if (pin === PASSWORD) { unlock(); return; }
  pin = ''; drawPin(); Sound.sfx('hit');
  $('pinMsg').textContent = '번호가 달라요. 에베레스트 정상에 도착하면 알려줘요.';
  $('pinDots').classList.remove('shake'); void $('pinDots').offsetWidth; $('pinDots').classList.add('shake');
}
$('pinBack').onclick = () => show('lock');

/* ---------- 등반 게임 (8848) ---------- */
Climb.setup($('climb'));
Mini.setup();
function startClimb(mode, fromCheckpoint) {
  gameMode = mode;
  $('gameOverlay').classList.add('hidden');
  show('game');
  if (typeof Sound !== 'undefined' && Sound.bgmStart) Sound.bgmStart('heaven');
  requestAnimationFrame(() => Climb.start(onClimbEnd, { fromCheckpoint }));
  altLoop();
}
function altLoop() {
  if (current !== 'game') return;
  const a = Climb.altitude();
  $('gameAlt').textContent = a.toLocaleString() + 'm';
  $('gameProg').style.height = (a / 8848 * 100) + '%';
  if (typeof Sound !== 'undefined' && Sound.bgmIntensity) Sound.bgmIntensity(Math.min(1, a / 7200));
  requestAnimationFrame(altLoop);
}
function climbOverlay(html, buttons) {
  const o = $('gameOverlay');
  o.innerHTML = html;
  buttons.forEach(([label, fn, sub]) => {
    const b = document.createElement('button');
    b.textContent = label; if (sub) b.className = 'sub';
    b.onclick = fn; o.appendChild(b);
  });
  o.classList.remove('hidden');
}
function onClimbEnd(result, alt, cause) {
  if (typeof Sound !== 'undefined' && Sound.bgmStop) Sound.bgmStop(true);
  const prevBest = Mini.best('climb'), isNew = Mini.record('climb', alt);
  const coinsGot = Mini.medal('climb', alt);
  if (coinsGot) Mini.addCoins(coinsGot);
  const coinHtml = coinsGot ? `<p class="coin-get">+${coinsGot} 코인 (인형뽑기용)</p>` : '';
  if (result === 'win') {
    store.del(KEY_FAILS);
    climbOverlay(`<h2>정상 도착!</h2><p>8,848m 에베레스트</p><p>다음부터는 이 번호로 바로 열 수 있어요</p><div class="code">${PASSWORD}</div>${coinHtml}`,
      gameMode === 'lock' ? [['폰 열기', unlock]] : [['한 번 더', () => startClimb('app')], ['게임 목록으로', () => leaveClimb('games'), true]]);
    return;
  }
  const fails = Number(store.get(KEY_FAILS) || 0) + 1;
  if (gameMode === 'lock') store.set(KEY_FAILS, fails);
  const btns = Climb.hasCheckpoint()
    ? [['베이스캠프에서 다시', () => startClimb(gameMode, true)], ['처음부터', () => { Climb.resetCheckpoint(); startClimb(gameMode); }, true]]
    : [['다시 오르기', () => startClimb(gameMode)]];
  if (gameMode === 'lock' && fails >= SKIP_AFTER) btns.push(['헬기 타고 올라가기 (건너뛰기)', () => { Climb.resetCheckpoint(); unlock(); }, true]);
  btns.push(gameMode === 'lock' ? ['잠금화면으로', () => leaveClimb('lock'), true] : ['게임 목록으로', () => leaveClimb('games'), true]);
  const left = gameMode === 'lock' && fails < SKIP_AFTER ? `<p class="muted-l">${SKIP_AFTER - fails}번 더 떨어지면 건너뛸 수 있어요</p>` : '';
  const line = Mini.taunt('climb', alt, prevBest, isNew, { cause, lock: gameMode === 'lock' });
  climbOverlay(`<h2>추락!</h2>${Mini.tauntHtml(line)}<p>${alt.toLocaleString()}m 에서 멈췄어요</p>${left}${coinHtml}`, btns);
}
function leaveClimb(to) { if (typeof Sound !== 'undefined' && Sound.bgmStop) Sound.bgmStop(false); Climb.stop(); Climb.resetCheckpoint(); if (to === 'games') openApp('game'); else show(to); }
$('gameQuit').onclick = () => leaveClimb(gameMode === 'lock' ? 'lock' : 'games');

// 게임 상단 BGM 음소거 토글 버튼 동기화
function syncBgmBtns() {
  const on = typeof Sound !== 'undefined' && Sound.bgmOn;
  ['gameBgm', 'miniBgm'].forEach(id => {
    const el = $(id);
    if (!el) return;
    el.textContent = on ? '♪' : '♪×';
    el.classList.toggle('off', !on);
    el.setAttribute('aria-pressed', String(on));
  });
}
['gameBgm', 'miniBgm'].forEach(id => {
  const el = $(id);
  if (el) el.onclick = () => {
    if (window.ytIsPlaying && typeof window.stopYtSong === 'function') {
      window.stopYtSong();
      Sound.setBgm(true);
      syncBgmBtns();
      toast('유튜브 정지 · 게임 BGM ON');
      return;
    }
    Sound.setBgm(!Sound.bgmOn);
    syncBgmBtns();
    toast(Sound.bgmOn ? 'BGM ON' : 'BGM OFF');
  };
});
if (typeof Sound !== 'undefined' && Sound.onBgmChange) Sound.onBgmChange(syncBgmBtns);
syncBgmBtns();

// 게임 목록에서 고른 게임 실행
function playGame(id) {
  if (id === 'climb') return startClimb('app');
  show('mini');
  Mini.open(id, () => openApp('game'));
}

/* ---------- 아이콘: 앱은 깔끔한 선 그림, 게임은 8x8 픽셀 ---------- */
function appIcon(a) {
  const svg = typeof a.svg === 'function' ? a.svg() : a.svg;
  if (svg.startsWith('<svg')) return svg;   // 배경까지 그린 컬러 아이콘 (icons.js)
  return svg.startsWith('<div') ? svg : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${svg}</svg>`;
}
function icon(rows) {
  let r = '';
  rows.forEach((row, y) => [...row].forEach((c, x) => { if (c === 'X') r += `<rect x="${x - 0.05}" y="${y - 0.05}" width="1.1" height="1.1" rx="0.4"/>`; }));
  return `<svg viewBox="-0.2 -0.2 8.4 8.4" fill="#ffffff">${r}</svg>`;
}

/* ---------- 홈 ---------- */
function iconEl(id) {
  const a = APPS[id];
  const b = document.createElement('button');
  b.className = 'icon';
  const badge = a.badge && a.badge();
  b.innerHTML = `<div class="ic" style="background:${a.color};color:${a.fg}">${appIcon(a)}${badge ? `<b class="badge">${badge}</b>` : ''}</div><span>${a.name}</span><em class="tip">${a.desc}</em>`;
  b.setAttribute('aria-label', `${a.name}: ${a.desc}`);
  b.onclick = () => openApp(id);
  return b;
}
function renderHome() {
  $('widgets').innerHTML = WIDGETS.map(w => w.html()).join('');
  WIDGETS.forEach(w => w.bind && w.bind());
  $('appGrid').replaceChildren(...GRID.map(iconEl));
  $('dock').replaceChildren(...DOCK.map(iconEl));
  tick();
}

let currentApp = null;
function openApp(id) {
  if (currentApp && currentApp !== id && APPS[currentApp].close) APPS[currentApp].close();
  const a = APPS[id];
  currentApp = id;
  Sound.sfx('open');
  $('appTitle').textContent = a.name;
  $('appBody').scrollTop = 0;
  a.render($('appBody'));
  show('app');
  tick();
}
function closeApp() { if (APPS[currentApp] && APPS[currentApp].close) APPS[currentApp].close(); currentApp = null; show('home'); }
$('appBack').onclick = closeApp;

// 어디서든 같은 방식으로 빠져나가기: 뒤로 버튼, 홈 바, Esc
function goBack() {
  if (current === 'app') closeApp();
  else if (current === 'mini') Mini.exit();
  else if (current === 'game') leaveClimb(gameMode === 'lock' ? 'lock' : 'games');
  else if (current === 'pin') show('lock');
}
$('homeBar').onclick = () => {
  if (current === 'mini') { Mini.exit(); closeApp(); }
  else if (current === 'game') { Climb.stop(); Climb.resetCheckpoint(); closeApp(); }
  else if (current === 'app') closeApp();
};
window.addEventListener('keydown', (e) => {
  if (e.target.matches && e.target.matches('input, textarea')) { if (e.key === 'Escape') e.target.blur(); return; }
  if (e.key === 'Escape') { goBack(); return; }
  if (current === 'pin' && /^[0-9]$/.test(e.key)) pressPin(e.key);
  if (current === 'pin' && e.key === 'Backspace') pressPin('⌫');
  if (current === 'lock' && e.key === 'Enter') $('lockStart').click();
});
