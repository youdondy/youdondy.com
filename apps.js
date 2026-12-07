/* 앱 목록과 각 앱 화면. 홈 위젯도 여기 있다 */
const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const soon = (what) => `<div class="soon"><p>준비 중이에요</p><p class="muted">${what}</p></div>`;

// 두 번 눌러야 실행되는 버튼 (되돌릴 수 없는 동작용)
function confirmBtn(btn, label, fn) {
  let armed = false;
  btn.onclick = () => {
    if (!armed) { armed = true; btn.textContent = '한 번 더 누르면 실행'; btn.classList.add('warn'); setTimeout(() => { armed = false; btn.textContent = label; btn.classList.remove('warn'); }, 2500); return; }
    fn();
  };
}

/* ---------- 날씨 (서울, Open-Meteo, 키 없음) ---------- */
let wxCache = null, wxAt = 0, wxPending = null;
function wxLabel(c) {
  if (c === 0) return '맑음'; if (c <= 3) return '구름'; if (c <= 48) return '안개';
  if (c <= 67) return '비'; if (c <= 77) return '눈'; if (c <= 82) return '소나기'; if (c <= 86) return '눈'; return '뇌우';
}
// 기온별 한마디 (조금 거만한 어르신 말투). 기준은 현재 기온
function wxAdvice(w) {
  const t = w.t;
  const base = t <= -10 ? '얼어 죽기 딱 좋은 날이다. 패딩 없으면 나가지 말거라.'
    : t < 0 ? '영하다. 외투 단단히 여미고 장갑도 챙기거라.'
    : t < 5 ? '춥다. 따뜻하게 외투 챙겨 입고 다니거라.'
    : t < 10 ? '쌀쌀하구나. 얇게 입고 나갔다간 후회한다. 겉옷 하나 걸치거라.'
    : t < 17 ? '선선해서 걷기 좋다. 가디건 하나면 충분하겠구나.'
    : t < 23 ? '딱 좋은 날씨다. 이런 날 집에만 있으면 손해란다.'
    : t < 28 ? '덥다. 물 자주 마시고 그늘로 다니거라.'
    : '푹푹 찐다. 한낮엔 나다니지 말고 시원한 데 있거라.';
  const extra = /비|소나기|뇌우/.test(w.label) ? ' 비 온다. 우산 안 챙기면 쫄딱 젖는다.'
    : w.label === '눈' ? ' 눈까지 온다. 미끄러우니 발밑 조심하거라.'
    : w.hi - w.lo >= 10 ? ` 일교차가 ${w.hi - w.lo}도나 된다. 저녁엔 겉옷 하나 더 챙기거라.` : '';
  return base + extra;
}
function loadWeather() {
  if (wxCache && Date.now() - wxAt < 10 * 60 * 1000) return Promise.resolve(wxCache);
  if (wxPending) return wxPending;
  wxPending = fetch('https://api.open-meteo.com/v1/forecast?latitude=37.5665&longitude=126.978&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min&timezone=Asia%2FSeoul&forecast_days=1')
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(j => {
      wxCache = { t: Math.round(j.current.temperature_2m), label: wxLabel(j.current.weather_code), hi: Math.round(j.daily.temperature_2m_max[0]), lo: Math.round(j.daily.temperature_2m_min[0]) };
      wxAt = Date.now(); return wxCache;
    })
    .finally(() => { wxPending = null; });
  return wxPending;
}

/* ---------- 추천곡 플레이리스트 (YouTube 풀곡 임베드 · 영구 상주 플레이어 · 자동 다음 곡) ---------- */
let songListCache = null, songFetching = false, activeYtSong = null, loadedYtId = '', musicRedraw = null;
let ytPlayerState = -1, ytAutoNextAt = 0;
window.ytIsPlaying = false;
// 본인이 등록한 추천곡의 256비트 소유권 토큰 저장 (이 브라우저에만 보관 · 남의 곡은 토큰이 없어 삭제 불가)
function mySongs() {
  try { const o = JSON.parse(store.get('yd.mySongs') || '{}'); return (o && typeof o === 'object') ? o : {}; } catch { return {}; }
}
function saveMySongs(obj) {
  const keys = Object.keys(obj || {});
  const trimmed = {};
  keys.slice(-50).forEach(k => { trimmed[k] = obj[k]; });
  store.set('yd.mySongs', JSON.stringify(trimmed));
}
function ytSearchUrl(title, artist) {
  return 'https://www.youtube.com/results?search_query=' + encodeURIComponent([title, artist].filter(Boolean).join(' '));
}
function parseYtId(input) {
  const s = String(input || '').trim();
  if (!s) return '';
  if (/^[A-Za-z0-9_-]{11}$/.test(s)) return s;
  try {
    const u = new URL(s.startsWith('http') ? s : 'https://' + s);
    const h = u.hostname.replace(/^www\./, '').toLowerCase();
    let id = '';
    if (h === 'youtu.be') id = u.pathname.slice(1).split('/')[0];
    else if (h === 'youtube.com' || h === 'm.youtube.com' || h === 'music.youtube.com' || h === 'youtube-nocookie.com') {
      if (u.pathname === '/watch') id = u.searchParams.get('v') || '';
      else if (u.pathname.startsWith('/shorts/') || u.pathname.startsWith('/embed/') || u.pathname.startsWith('/live/')) id = u.pathname.split('/')[2] || '';
    }
    return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : '';
  } catch { return ''; }
}
let ytResolvedMap = {};
try { ytResolvedMap = JSON.parse(store.get('yd.ytResolved') || '{}') || {}; } catch { ytResolvedMap = {}; }
const ytResolving = new Set();
function saveYtResolved() { try { store.set('yd.ytResolved', JSON.stringify(ytResolvedMap)); } catch {} }
function applyResolvedToList(arr) {
  if (!Array.isArray(arr)) return [];
  return arr.filter(Boolean).map(s => {
    if (!s || parseYtId(s.videoId)) return s;
    const key = [s.title, s.artist].filter(Boolean).join(' ').trim();
    const hit = key && ytResolvedMap[key];
    if (hit && parseYtId(hit.videoId)) {
      return { ...s, videoId: parseYtId(hit.videoId), artist: s.artist || hit.artist || '' };
    }
    return s;
  });
}
async function resolveYtByQuery(title, artist) {
  const q = [title, artist].filter(Boolean).join(' ').trim();
  if (!q) return null;
  if (ytResolvedMap[q] && parseYtId(ytResolvedMap[q].videoId)) return ytResolvedMap[q];
  try {
    const r = await fetch('/api/ytsearch?q=' + encodeURIComponent(q));
    if (!r.ok) return null;
    const j = await r.json();
    const vid = parseYtId(j && j.videoId);
    if (!vid) return null;
    const hit = { videoId: vid, artist: (j.artist || '').slice(0, 40) };
    ytResolvedMap[q] = hit;
    saveYtResolved();
    return hit;
  } catch { return null; }
}
function hydrateMissingSongs(arr) {
  if (!Array.isArray(arr)) return;
  arr.forEach(s => {
    if (!s || parseYtId(s.videoId) || !s.title) return;
    const q = [s.title, s.artist].filter(Boolean).join(' ').trim();
    if (!q || ytResolving.has(q)) return;
    ytResolving.add(q);
    resolveYtByQuery(s.title, s.artist).then(hit => {
      if (!hit || !hit.videoId) return;
      s.videoId = hit.videoId;
      if (!s.artist && hit.artist) s.artist = hit.artist;
      if (Array.isArray(songListCache)) {
        songListCache = applyResolvedToList(songListCache);
        store.set('yd.songsCache', JSON.stringify(songListCache.slice(0, 40)));
      }
      if (currentApp === 'music' && musicRedraw) musicRedraw();
    }).finally(() => ytResolving.delete(q));
  });
}
function loadCachedSongs() {
  if (Array.isArray(songListCache)) return applyResolvedToList(songListCache);
  try { return applyResolvedToList(JSON.parse(store.get('yd.songsCache') || store.get('yd.songsSent') || '[]')); }
  catch { return []; }
}
function playableSongs() {
  return loadCachedSongs().filter(s => s && parseYtId(s.videoId));
}
function syncYtMeta() {
  const s = activeYtSong;
  if ($('ytDockTitle')) $('ytDockTitle').textContent = s ? (s.title || '') : '';
  if ($('ytDockArtist')) {
    $('ytDockArtist').textContent = s ? (s.artist || '') : '';
    $('ytDockArtist').classList.toggle('hidden', !(s && s.artist));
  }
  if ($('ytMiniTitle')) $('ytMiniTitle').textContent = s ? (s.title || '') : '';
  if ($('ytMiniArtist')) {
    $('ytMiniArtist').textContent = s ? (s.artist || '') : '';
    $('ytMiniArtist').classList.toggle('hidden', !(s && s.artist));
  }
}
function syncYtPlayer() {
  const dock = $('ytDock'), mini = $('ytMini'), phone = $('phone'), body = $('appBody');
  if (!dock || !mini || !phone) return;
  const hasYt = !!(activeYtSong && parseYtId(activeYtSong.videoId));
  const inMusic = hasYt && current === 'app' && currentApp === 'music';
  const showMini = hasYt && (current === 'home' || (current === 'app' && currentApp !== 'music'));

  dock.className = 'yt-dock ' + (!hasYt ? 'off' : (inMusic ? 'show' : 'bg'));
  if (inMusic && body) {
    const top = body.offsetTop;
    const h = dock.offsetHeight;
    if (top > 0) dock.style.top = top + 'px';
    if (h > 0) body.style.paddingTop = (h + 4) + 'px';
    if (!top || !h) requestAnimationFrame(syncYtPlayer);
  } else {
    dock.style.top = '';
    if (body) body.style.paddingTop = '';
  }

  mini.classList.toggle('hidden', !showMini);
  mini.classList.toggle('home-pos', showMini && current === 'home');
  phone.classList.toggle('yt-mini-on', showMini && current === 'app');
  phone.classList.toggle('yt-mini-home', showMini && current === 'home');
}
window.syncYtPlayer = syncYtPlayer;

function attachYtBridge() {
  const fr = $('ytFrame');
  if (!fr || !fr.contentWindow || !loadedYtId) return;
  const target = 'https://www.youtube-nocookie.com';
  try {
    fr.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }), target);
    fr.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'addEventListener', args: ['onStateChange'] }), target);
  } catch {}
}
function syncYtEq() {
  const paused = ytPlayerState === 2 || ytPlayerState === 0;
  document.querySelectorAll('#ytDock .eq, #ytMini .eq').forEach(el => el.classList.toggle('paused', paused));
}
if ($('ytFrame')) {
  $('ytFrame').addEventListener('load', () => {
    if (!loadedYtId) return;
    attachYtBridge();
    setTimeout(attachYtBridge, 450);
    setTimeout(attachYtBridge, 1200);
  });
}
window.addEventListener('message', (e) => {
  if (e.origin !== 'https://www.youtube-nocookie.com' && e.origin !== 'https://www.youtube.com') return;
  let d = e.data;
  if (typeof d === 'string') {
    try { d = JSON.parse(d); } catch { return; }
  }
  if (!d || typeof d !== 'object') return;
  let st = null;
  if (d.event === 'onStateChange' && typeof d.info === 'number') st = d.info;
  else if (d.event === 'infoDelivery' && d.info && typeof d.info.playerState === 'number') st = d.info.playerState;
  if (st === null) return;

  const prev = ytPlayerState;
  ytPlayerState = st;
  window.ytIsPlaying = !!(activeYtSong && (st === 1 || st === 3));
  if (prev !== st) {
    syncYtEq();
    if (typeof Sound !== 'undefined' && Sound.syncBgm) Sound.syncBgm();
  }
  // 곡이 끝나면(state === 0) 자동으로 다음 추천곡 재생
  if (st === 0 && activeYtSong) {
    const now = Date.now();
    if (now - ytAutoNextAt < 1500) return;
    ytAutoNextAt = now;
    const pl = playableSongs();
    if (pl.length > 1) {
      stepYtSong(1);
    } else if (pl.length === 1) {
      const fr = $('ytFrame');
      try { fr.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'playVideo', args: [] }), 'https://www.youtube-nocookie.com'); } catch {}
    }
  }
});

function playYtSong(song) {
  if (!song) return;
  const vid = parseYtId(song.videoId);
  if (!vid) {
    toast('곡을 찾는 중…');
    resolveYtByQuery(song.title, song.artist).then(hit => {
      if (hit && hit.videoId) {
        song.videoId = hit.videoId;
        if (!song.artist && hit.artist) song.artist = hit.artist;
        playYtSong(song);
      } else {
        toast('재생 가능한 영상을 찾지 못해 YouTube 검색으로 열어요');
        window.open(ytSearchUrl(song.title, song.artist), '_blank', 'noopener');
      }
    });
    return;
  }
  Sound.stopNoise();
  activeYtSong = { ...song, videoId: vid };
  window.ytIsPlaying = true;
  ytPlayerState = 3;
  syncYtMeta();
  syncYtEq();
  if (typeof Sound !== 'undefined' && Sound.syncBgm) Sound.syncBgm();
  if (loadedYtId !== vid) {
    loadedYtId = vid;
    const fr = $('ytFrame');
    if (fr) {
      const origin = location.origin && location.origin.startsWith('http') ? '&origin=' + encodeURIComponent(location.origin) : '';
      fr.title = activeYtSong.title || 'YouTube 플레이어';
      fr.src = `https://www.youtube-nocookie.com/embed/${vid}?autoplay=1&rel=0&enablejsapi=1&playsinline=1${origin}`;
    }
  }
  syncYtPlayer();
  if (currentApp === 'music' && musicRedraw) musicRedraw();
}
function stopYtSong() {
  if (!activeYtSong && !loadedYtId) return;
  activeYtSong = null;
  loadedYtId = '';
  ytPlayerState = -1;
  window.ytIsPlaying = false;
  const fr = $('ytFrame');
  if (fr) fr.src = 'about:blank';
  syncYtMeta();
  syncYtEq();
  syncYtPlayer();
  if (typeof Sound !== 'undefined' && Sound.syncBgm) Sound.syncBgm();
  if (currentApp === 'music' && musicRedraw) musicRedraw();
}
window.stopYtSong = stopYtSong;
function playRandomSong() {
  const pl = playableSongs();
  if (!pl.length) return;
  const pool = activeYtSong && pl.length > 1 ? pl.filter(x => x.id !== activeYtSong.id) : pl;
  playYtSong(pool[Math.floor(Math.random() * pool.length)]);
}
function stepYtSong(dir) {
  const pl = playableSongs();
  if (!pl.length) return;
  const curIdx = activeYtSong ? pl.findIndex(x => x.id === activeYtSong.id) : -1;
  const nextIdx = curIdx < 0 ? 0 : (curIdx + dir + pl.length) % pl.length;
  playYtSong(pl[nextIdx]);
}
if ($('ytPrev')) $('ytPrev').onclick = () => stepYtSong(-1);
if ($('ytShuffle')) $('ytShuffle').onclick = () => playRandomSong();
if ($('ytNext')) $('ytNext').onclick = () => stepYtSong(1);
if ($('ytClose')) $('ytClose').onclick = () => stopYtSong();
if ($('ytMiniGo')) $('ytMiniGo').onclick = () => openApp('music');
if ($('ytMiniPrev')) $('ytMiniPrev').onclick = () => stepYtSong(-1);
if ($('ytMiniNext')) $('ytMiniNext').onclick = () => stepYtSong(1);
if ($('ytMiniClose')) $('ytMiniClose').onclick = () => stopYtSong();
window.addEventListener('resize', () => { if (activeYtSong) syncYtPlayer(); });


const APPS = {
  profile: {
    name: '프로필', desc: '포트폴리오', color: '#1c1c1e', fg: '#fff',
    svg: ICONS.profile,
    render(b) {
      // portfolio.js의 PORTFOLIO 데이터를 PC 포트폴리오와 공용으로 렌더링
      const pf = window.PORTFOLIO || { profile: { name: 'youdondy' }, projects: [], experience: [], skills: [], links: [] };
      const p = pf.profile || {};
      const name = p.name || 'youdondy';
      const initial = esc(name.charAt(0).toUpperCase());
      const empty = (hint) => `<div class="placeholder">준비 중<br><small>${hint}</small></div>`;

      const bioHtml = p.bio
        ? `<div class="box"><p style="white-space:pre-line">${esc(p.bio)}</p>${(p.focus || p.now) ? `<p class="muted">${[p.focus && `관심: ${p.focus}`, p.now && `현재: ${p.now}`].filter(Boolean).map(esc).join(' · ')}</p>` : ''}</div>`
        : empty('3줄 이내로 나는 어떤 사람인지');

      const projHtml = pf.projects.length
        ? pf.projects.map(x => `<div class="box"><p class="muted">${esc(x.year || '')}</p><h3>${x.url ? `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.title)} ↗</a>` : esc(x.title)}</h3>${x.summary ? `<p>${esc(x.summary)}</p>` : ''}${x.tags && x.tags.length ? `<p class="muted">${x.tags.map(esc).join(' · ')}</p>` : ''}</div>`).join('')
        : empty('대표작과 한 줄 설명');

      const expHtml = pf.experience.length
        ? `<div class="box">${pf.experience.map(x => `<div class="row"><div><b>${esc(x.role)}</b>${x.org ? `<br><span class="muted">${esc(x.org)}</span>` : ''}${x.detail ? `<br><small class="muted">${esc(x.detail)}</small>` : ''}</div><span class="muted">${esc(x.period || '')}</span></div>`).join('')}</div>`
        : empty('경력, 학력, 대외활동 타임라인');

      const stackHtml = pf.skills.length
        ? `<div class="box">${pf.skills.map(x => `<p><b>${esc(x.group)}</b><br><span class="muted">${(x.items || []).map(esc).join(' · ')}</span></p>`).join('')}</div>`
        : empty('다룰 줄 아는 기술과 도구');

      const linkHtml = pf.links.length
        ? `<div class="box">${pf.links.map(x => `<div class="row"><b>${esc(x.label)}</b><a class="link" href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.handle || '열기 ↗')}</a></div>`).join('')}</div>`
        : empty('GitHub, LinkedIn, 이력서 링크');

      b.innerHTML = `<div class="profile-head"><div class="avatar">${initial}</div><h2>${esc(name)}</h2><p class="muted">${p.role ? esc(p.role) : '한 줄 소개 (준비 중)'}</p>
          <button class="btn" id="pMail">✉ 메일 보내기</button></div>
        <p class="section">소개</p>${bioHtml}
        <p class="section">프로젝트</p>${projHtml}
        <p class="section">경력 · 활동</p>${expHtml}
        <p class="section">기술 · 도구</p>${stackHtml}
        <p class="section">링크</p>${linkHtml}`;
      $('pMail').onclick = () => openApp('mail');
    },
  },

  mail: {
    name: '메일', desc: '나에게 메일 보내기', color: '#1e88ff', fg: '#fff',
    svg: ICONS.mail,
    badge: () => store.get('yd.mailRead') ? '' : '1',
    render(b) {
      const inbox = () => {
        const read = store.get('yd.mailRead');
        b.innerHTML = `<button class="btn" id="compose">✎ 새 메일 쓰기</button>
          <p class="section">받은 메일함</p>
          <button class="mail-row" id="mail1"><i class="${read ? '' : 'dot'}"></i><div><b>youdondy</b><br>어서 오세요!</div><span class="muted">방금</span></button>`;
        $('compose').onclick = compose;
        $('mail1').onclick = () => {
          store.set('yd.mailRead', '1');
          b.innerHTML = `<button class="link" id="toInbox">◀ 받은 메일함</button>
            <div class="box"><p class="muted">보낸 사람: youdondy</p><h3>어서 오세요!</h3>
            <p>정상까지 올라와 주셔서 고마워요. 이 폰은 미니게임을 모아 둔 놀이터예요.</p>
            <p>하고 싶은 말이 있으면 아래 버튼으로 답장을 보내 주세요.</p></div>
            <button class="btn" id="reply">↩ 답장하기</button>`;
          $('toInbox').onclick = inbox; $('reply').onclick = compose;
        };
      };
      const compose = () => {
        b.innerHTML = `<button class="link" id="toInbox">◀ 받은 메일함</button>
          <label class="field">받는 사람<input value="${EMAIL}" disabled></label>
          <label class="field">제목<input id="mSub" maxlength="80" placeholder="제목"></label>
          <label class="field">내용<textarea id="mBody" maxlength="2000" placeholder="내용"></textarea></label>
          <p class="err" id="mErr"></p>
          <button class="btn" id="mSend">보내기</button>`;
        $('toInbox').onclick = inbox;
        $('mSend').onclick = () => {
          const sub = $('mSub').value.trim(), body = $('mBody').value.trim();
          if (!body) { $('mErr').textContent = '내용을 입력해 주세요.'; $('mBody').focus(); return; }
          location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(sub || '[youdondy.com] 메일')}&body=${encodeURIComponent(body)}`;
          b.innerHTML = `<div class="box"><h3>메일 앱 열림</h3><p class="muted">안 열리면 주소를 복사해 보내 주세요.</p></div>
            <button class="btn line" id="copyMail">주소 복사 · ${EMAIL}</button><button class="btn" id="toInbox2">받은 메일함</button>`;
          $('copyMail').onclick = async () => { try { await navigator.clipboard.writeText(EMAIL); toast('복사됨'); } catch { toast(EMAIL); } };
          $('toInbox2').onclick = inbox;
        };
      };
      inbox();
    },
  },

  game: {
    name: '게임', desc: '미니게임 모음', color: '#ff5a36', fg: '#fff',
    svg: ICONS.game,
    render(b) {
      const CATS = [
        ['all', '전체'],
        ['heaven', '천국'],
        ['action', '액션'],
        ['puzzle', '퍼즐·감각'],
      ];
      const GROUP = {
        climb: 'heaven', orbit: 'heaven', stairs: 'heaven', bounce: 'heaven', chop: 'heaven', rope: 'heaven', snake: 'heaven', drill: 'heaven', curl: 'heaven', hop: 'heaven', flip: 'heaven',
        dodge: 'action', bullet: 'action', math: 'action', stars: 'action', mole: 'action', target: 'action', arrow: 'action', react: 'action', brick: 'action', beat: 'action',
        crane: 'puzzle', color: 'puzzle', pitch: 'puzzle', stroop: 'puzzle', planet: 'puzzle', bubble: 'puzzle', stack: 'puzzle', match: 'puzzle', memory: 'puzzle', maze: 'puzzle',
      };
      let tab = this._tab || 'all';
      let avOpen = false;
      const draw = () => {
        this._tab = tab;
        const visibleGames = Mini.GAMES.filter(g => !g.hidden);
        const total = visibleGames.length * 3, got = Mini.totalMedals();
        const list = tab === 'all' ? visibleGames : visibleGames.filter(g => (GROUP[g.id] || 'action') === tab);
        b.innerHTML = `<div class="medal-sum"><span>모은 메달 · 코인 ${Mini.coins()}개</span><b>${got} / ${total}</b><div class="bar"><i style="width:${total ? got / total * 100 : 0}%"></i></div></div>
          ${avatarRow(avOpen)}
          <div class="seg gfilter" id="gFilter">${CATS.map(([k, label]) => {
            const cnt = k === 'all' ? visibleGames.length : visibleGames.filter(g => (GROUP[g.id] || 'action') === k).length;
            return `<button data-cat="${k}" class="${tab === k ? 'on' : ''}">${label} ${cnt}</button>`;
          }).join('')}</div>
          <div class="games">${list.map(g => {
            const best = Mini.best(g.id), m = Mini.medal(g.id, best);
            const icHtml = (typeof GAME_ICONS !== 'undefined' && GAME_ICONS[g.id]) || icon(g.icon);
            return `<button class="game-card" data-id="${g.id}">
              <div class="ic" style="background:${g.color}">${icHtml}</div>
              <b>${g.name}</b>
              <div class="g-meta"><div class="medals">${[1, 2, 3].map(i => `<i class="m${i}${m >= i ? ' on' : ''}"></i>`).join('')}</div>${best !== null ? `<span class="best">${best.toLocaleString()}${g.unit}</span>` : ''}</div>
            </button>`;
          }).join('')}</div>`;
        b.querySelectorAll('#gFilter [data-cat]').forEach(x => { x.onclick = () => { tab = x.dataset.cat; draw(); }; });
        b.querySelectorAll('.game-card').forEach(c => { c.onclick = () => playGame(c.dataset.id); });
        $('avPick').onclick = () => { avOpen = !avOpen; draw(); };
        if ($('avGacha')) $('avGacha').onclick = () => playGame('gacha');
        b.querySelectorAll('#avList [data-av]').forEach(x => { x.onclick = () => { Dolls.setAvatar(x.dataset.av); draw(); }; });
        b.querySelectorAll('#avList [data-pet]').forEach(x => {
          x.onclick = (e) => {
            e.stopPropagation();
            const res = Dolls.toggleHomePet(x.dataset.pet);
            if (res.msg) toast(res.msg);
            else toast(res.added ? '홈 화면에 꺼냈어요!' : '홈 화면에서 넣었어요');
            draw();
          };
        });
        if ($('avGo')) $('avGo').onclick = () => playGame('gacha');
      };
      draw();
    },
  },

  web: {
    name: '브라우저', desc: '검색', color: '#5e5ce6', fg: '#fff',
    svg: ICONS.web,
    render(b) {
      b.innerHTML = `<div class="url">youdondy://start</div>
        <div class="portal"><div class="logo">youdondy</div>
        <form id="searchForm"><input id="q" placeholder="Google 검색" autocomplete="off"></form></div>`;
      $('searchForm').onsubmit = (e) => {
        e.preventDefault();
        const q = $('q').value.trim();
        if (!q) { toast('검색어를 입력해 주세요'); return; }
        window.open('https://www.google.com/search?q=' + encodeURIComponent(q), '_blank', 'noopener');
      };
    },
  },

  settings: {
    name: '설정', desc: '언어 · 글꼴 · 화면 · 잠금', color: '#8e8e93', fg: '#fff',
    svg: ICONS.settings,
    render(b) {
      b.innerHTML = `<div class="row"><div>언어</div>
          <div class="seg" id="langSeg"><button data-l="ko" class="no-i18n">한국어</button><button data-l="en">English</button></div></div>
        <div class="row"><div>글꼴</div>
          <div class="seg"><button id="fPixel">픽셀</button><button id="fClean">깔끔</button></div></div>
        <div class="row"><div>화면 모드</div>
          <div class="seg" id="thSeg"><button data-t="auto">자동</button><button data-t="light">라이트</button><button data-t="dark">다크</button></div></div>
        <div class="row"><div>효과음</div>
          <button class="switch${Sound.sfxOn ? ' on' : ''}" id="sfxSw" role="switch" aria-checked="${Sound.sfxOn}" aria-label="효과음"><i></i></button></div>
        <div class="row"><div>게임 배경음악</div>
          <button class="switch${Sound.bgmOn ? ' on' : ''}" id="bgmSw" role="switch" aria-checked="${Sound.bgmOn}" aria-label="게임 배경음악"><i></i></button></div>
        <div class="row"><div>무중력<br><span class="muted">홈 아이콘 자유 이동</span></div>
          <button class="switch${ZeroG.on ? ' on' : ''}" id="zgSw" role="switch" aria-checked="${ZeroG.on}" aria-label="무중력"><i></i></button></div>
        <div class="row"><div>소리 상태<br><span class="muted" id="sndState">${Sound.status()}</span></div><button id="sndTest">테스트</button></div>
        <div class="row"><div>화면 잠금</div><button id="relock">잠그기</button></div>
        <div class="row"><div>게임 기록 초기화</div><button id="wipe">초기화</button></div>
        <div class="row"><div>문의</div><span class="muted">${EMAIL}</span></div>
        <div class="row"><div>버전</div><span class="muted">1.1</span></div>`;
      // 예전 index.html이 캐시에 남아 i18n.js 없이 열린 경우에도 설정 앱은 열리게 한다
      const lang = typeof LANG === 'undefined' ? null : LANG;
      b.querySelectorAll('#langSeg button').forEach(x => {
        x.classList.toggle('on', x.dataset.l === (lang ? lang.get() : 'ko'));
        x.onclick = () => { if (lang) lang.set(x.dataset.l); };
      });
      const seg = () => { $('fPixel').classList.toggle('on', isPixel()); $('fClean').classList.toggle('on', !isPixel()); };
      $('fPixel').onclick = () => { setPixel(true); seg(); };
      $('fClean').onclick = () => { setPixel(false); seg(); };
      seg();
      const th = () => b.querySelectorAll('#thSeg button').forEach(x => x.classList.toggle('on', x.dataset.t === Theme.get()));
      b.querySelectorAll('#thSeg button').forEach(x => { x.onclick = () => { Theme.set(x.dataset.t); th(); }; });
      th();
      $('sndTest').onclick = () => { Sound.test(); setTimeout(() => { $('sndState').textContent = Sound.status() + (Sound.lastError ? ' · ' + Sound.lastError : ''); }, 400); };
      $('sfxSw').onclick = () => { Sound.setSfx(!Sound.sfxOn); $('sfxSw').classList.toggle('on', Sound.sfxOn); $('sfxSw').setAttribute('aria-checked', Sound.sfxOn); Sound.sfx('coin'); };
      $('bgmSw').onclick = () => { Sound.setBgm(!Sound.bgmOn); $('bgmSw').classList.toggle('on', Sound.bgmOn); $('bgmSw').setAttribute('aria-checked', Sound.bgmOn); Sound.sfx('tap'); };
      $('zgSw').onclick = () => { ZeroG.set(!ZeroG.on); $('zgSw').classList.toggle('on', ZeroG.on); $('zgSw').setAttribute('aria-checked', ZeroG.on); toast(ZeroG.on ? '무중력 ON' : '무중력 OFF'); };
      confirmBtn($('relock'), '잠그기', () => { store.del(KEY_UNLOCKED); store.del(KEY_FAILS); renderLock(); currentApp = null; show('lock'); });
      confirmBtn($('wipe'), '초기화', () => { Mini.GAMES.forEach(g => store.del('yd.best.' + g.id)); toast('초기화됨'); APPS.settings.render(b); });
    },
  },

  photo: {
    name: '사진', desc: '사진첩', color: '#ffffff', fg: '#ff9500',
    svg: ICONS.photo,
    render(b) { b.innerHTML = `<div class="photos">${'<div>?</div>'.repeat(12)}</div><p class="muted center" style="margin-top:12px">준비 중</p>`; },
  },

  memo: {
    name: '메모', desc: '메모', color: '#ffd60a', fg: '#1c1c1e',
    svg: ICONS.memo,
    render(b) {
      const load = () => {
        try { const l = JSON.parse(store.get('yd.memos') || 'null'); if (l) return l; } catch {}
        const old = store.get('yd.memo');   // 예전 한 장짜리 메모를 옮겨 온다
        return old ? [{ text: old, at: Date.now() }] : [];
      };
      const save = (l) => store.set('yd.memos', JSON.stringify(l));
      const draw = () => {
        const list = load();
        b.innerHTML = `<label class="field"><textarea id="mIn" placeholder="메모 입력"></textarea></label>
          <button class="btn" id="mSave">저장</button>
          <p class="section">메모 ${list.length}</p>
          <div class="memos">${list.length ? list.map((m, i) => `<div class="memo-card"><p>${esc(m.text).replace(/\n/g, '<br>')}</p>
            <div class="memo-foot"><span>${new Date(m.at).toLocaleDateString('ko-KR', { month: 'short', day: 'numeric' })}</span><button data-i="${i}" title="찢기">찢기</button></div></div>`).join('')
            : '<p class="muted center">저장한 메모 없음</p>'}</div>`;
        $('mSave').onclick = () => {
          const v = $('mIn').value.trim();
          if (!v) { toast('내용을 적어 주세요'); $('mIn').focus(); return; }
          const l = load(); l.unshift({ text: v, at: Date.now() }); save(l); draw(); toast('저장했어요');
        };
        b.querySelectorAll('.memo-foot button').forEach(btn => { btn.onclick = () => tear(btn.closest('.memo-card'), Number(btn.dataset.i)); });
      };
      // 종이를 반으로 찢어 양쪽으로 떨어뜨린다
      const tear = (card, i) => {
        Sound.tear();
        const r = card.getBoundingClientRect(), host = $('phone').getBoundingClientRect();
        ['left', 'right'].forEach(side => {
          const c = card.cloneNode(true);
          c.classList.add('torn', side);
          Object.assign(c.style, { left: (r.left - host.left - 10) + 'px', top: (r.top - host.top - 10) + 'px', width: r.width + 'px', height: r.height + 'px' });
          $('phone').appendChild(c);
          setTimeout(() => c.remove(), 950);
        });
        card.style.visibility = 'hidden';
        const l = load(); l.splice(i, 1); save(l);
        setTimeout(draw, 500);
      };
      draw();
    },
  },

  cal: {
    name: '캘린더', desc: '이번 달 달력', color: '#ffffff', fg: '#1c1c1e',
    svg: () => { const d = new Date(); return `<div class="cal-ic"><b>${'일월화수목금토'[d.getDay()]}요일</b><span>${d.getDate()}</span></div>`; },
    render(b) {
      const now = new Date(); let y = now.getFullYear(), m = now.getMonth();
      const draw = () => {
        const first = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate();
        const cells = Array(first).fill('').concat([...Array(days)].map((_, i) => i + 1));
        const isToday = (d) => d && y === now.getFullYear() && m === now.getMonth() && d === now.getDate();
        b.innerHTML = `<div class="cal-head"><button id="cPrev" title="이전 달">◀</button><b>${y}년 ${m + 1}월</b><button id="cNext" title="다음 달">▶</button></div>
          <div class="cal">${['일', '월', '화', '수', '목', '금', '토'].map((d, i) => `<span class="wd${i === 0 ? ' sun' : ''}">${d}</span>`).join('')}
          ${cells.map((d, i) => `<span class="${isToday(d) ? 'today' : ''}${i % 7 === 0 ? ' sun' : ''}">${d}</span>`).join('')}</div>
          <button class="btn line" id="cToday">오늘로</button>`;
        $('cPrev').onclick = () => { m--; if (m < 0) { m = 11; y--; } draw(); };
        $('cNext').onclick = () => { m++; if (m > 11) { m = 0; y++; } draw(); };
        $('cToday').onclick = () => { y = now.getFullYear(); m = now.getMonth(); draw(); };
      };
      draw();
    },
  },

  calc: {
    name: '계산기', desc: '사칙연산', color: '#ff9f0a', fg: '#fff',
    svg: ICONS.calc,
    render(b) {
      let cur = '0', acc = null, op = null, fresh = true;
      const keys = ['C', '⌫', '÷', '×', '7', '8', '9', '−', '4', '5', '6', '+', '1', '2', '3', '=', '0', '.'];
      b.innerHTML = `<div class="calc-out"><span id="cOp"></span><b id="cOut">0</b></div><div class="calc">${keys.map(k => `<button class="${/[÷×−+=]/.test(k) ? 'op' : ''}${k === '0' ? ' wide' : ''}${k === '=' ? ' tall' : ''}">${k}</button>`).join('')}</div>`;
      const apply = (a, o, c) => ({ '+': a + c, '−': a - c, '×': a * c, '÷': c === 0 ? NaN : a / c }[o]);
      const out = () => {
        const n = Number(cur);
        $('cOut').textContent = cur === 'err' ? '0으로 나눌 수 없어요' : (cur === '8884' || cur === '8848') ? 'Chovy' : cur === '1557' ? '티~원' : (cur.endsWith('.') ? cur : String(Math.round(n * 1e9) / 1e9));
        $('cOp').textContent = acc !== null && op ? `${Math.round(acc * 1e9) / 1e9} ${op}` : '';
      };
      b.querySelectorAll('.calc button').forEach(btn => {
        btn.onclick = () => {
          Sound.sfx('tap');
          const k = btn.textContent;
          if (cur === 'err') { cur = '0'; acc = null; op = null; fresh = true; }
          if (/[0-9]/.test(k)) { cur = fresh || cur === '0' ? k : cur + k; fresh = false; }
          else if (k === '.') { if (fresh) { cur = '0.'; fresh = false; } else if (!cur.includes('.')) cur += '.'; }
          else if (k === 'C') { cur = '0'; acc = null; op = null; fresh = true; }
          else if (k === '⌫') { cur = cur.length > 1 ? cur.slice(0, -1) : '0'; }
          else if (k === '=') { if (op !== null) { const r = apply(acc, op, Number(cur)); cur = isNaN(r) ? 'err' : String(r); acc = null; op = null; fresh = true; } }
          else {
            if (op !== null && !fresh) { const r = apply(acc, op, Number(cur)); if (isNaN(r)) { cur = 'err'; out(); return; } acc = r; cur = String(r); }
            else acc = Number(cur);
            op = k; fresh = true;
          }
          out();
        };
      });
    },
  },

  weather: {
    name: '날씨', desc: '지금 서울 날씨', color: '#3a9bff', fg: '#fff',
    svg: ICONS.weather,
    render(b) {
      b.innerHTML = `<div class="soon"><p>날씨를 불러오는 중…</p></div>`;
      loadWeather().then(w => {
        if (currentApp !== 'weather') return;
        b.innerHTML = `${wxScene(w)}<p class="center muted">서울</p><div class="big-time">${w.t}°</div><p class="center"><b>${w.label}</b></p><p class="advice">${wxAdvice(w)}</p>
          <div class="two"><div class="box center">최고<br><b>${w.hi}°</b></div><div class="box center">최저<br><b>${w.lo}°</b></div></div>
          <p class="muted">날씨 정보: Open-Meteo</p>`;
      }).catch(() => {
        if (currentApp !== 'weather') return;
        b.innerHTML = `<div class="soon"><p>날씨를 불러오지 못했어요</p><p class="muted">인터넷 연결을 확인한 뒤 다시 시도해 주세요.</p><button class="btn" id="wxRetry">다시 시도</button></div>`;
        $('wxRetry').onclick = () => APPS.weather.render(b);
      });
    },
  },

  music: {
    name: '음악', desc: '추천곡 · 휴식 소리', color: '#ff2d55', fg: '#fff',
    svg: ICONS.music,
    close() { musicRedraw = null; },
    render(b) {
      let tab = this.tab === 'noise' ? 'noise' : 'songs';
      let showForm = false;
      let oembedTimer = null;

      let list = loadCachedSongs();

      const fetchSongs = (force) => {
        if (songFetching && !force) return;
        songFetching = true;
        fetch('/api/guestbook?kind=songs', { cache: 'no-store' })
          .then(r => r.ok ? r.json() : Promise.reject())
          .then(j => {
            if (!Array.isArray(j.songs)) return;
            list = songListCache = applyResolvedToList(j.songs);
            store.set('yd.songsCache', JSON.stringify(list.slice(0, 40)));
            if (currentApp === 'music') draw();
            hydrateMissingSongs(list);
          })
          .catch(() => {})
          .finally(() => { songFetching = false; });
      };

      const draw = () => {
        const playingNoise = Sound.playing && Sound.KINDS[Sound.playing];
        const hasYt = !!(activeYtSong && parseYtId(activeYtSong.videoId));
        let topHtml = '';
        if (hasYt) {
          topHtml = '';
        } else if (playingNoise) {
          topHtml = `<div class="now"><span class="eq"><i></i><i></i><i></i></span><span>${playingNoise.name}</span><button id="mStop">■ 정지</button></div>`;
        } else {
          const hasSongs = playableSongs().length > 0;
          topHtml = `<div class="now">
            <span class="muted-w">${hasSongs ? '재생 대기 중' : '재생 중인 소리 없음'}</span>
            ${hasSongs ? '<button id="mQuickPlay">🔀 랜덤 재생</button>' : ''}
          </div>`;
        }

        b.innerHTML = `${topHtml}
          ${tab === 'noise' || playingNoise ? `<label class="vol"><span>음량</span><input type="range" id="mVol" min="0" max="1" step="0.05" value="${Sound.volume}"></label>` : ''}
          <div class="seg big tabs" id="mTabs"><button data-t="songs">추천곡 (${list.length})</button><button data-t="noise">휴식 소리</button></div>
          <div id="mBody"></div>`;

        if ($('mStop')) $('mStop').onclick = () => { Sound.stopNoise(); draw(); };
        if ($('mQuickPlay')) $('mQuickPlay').onclick = () => playRandomSong();
        if ($('mVol')) $('mVol').oninput = (e) => Sound.setVolume(Number(e.target.value));

        b.querySelectorAll('#mTabs button').forEach(x => {
          x.classList.toggle('on', x.dataset.t === tab);
          x.onclick = () => { tab = APPS.music.tab = x.dataset.t; draw(); };
        });

        const body = $('mBody');
        if (tab === 'noise') {
          body.innerHTML = `<div class="noise-grid">${Object.entries(Sound.KINDS).map(([k, v]) => `<button class="noise${Sound.playing === k ? ' on' : ''}" data-n="${k}"><b>${v.name}</b><span>${v.desc}</span></button>`).join('')}</div>`;
          body.querySelectorAll('.noise').forEach(btn => {
            btn.onclick = () => {
              stopYtSong();
              if (Sound.playing === btn.dataset.n) Sound.stopNoise(); else Sound.noise(btn.dataset.n);
              draw();
            };
          });
        } else {
          const openForm = showForm || list.length === 0;
          const activeId = activeYtSong ? activeYtSong.id : null;
          body.innerHTML = `
            <div class="rec-toggle-row">
              <div class="rec-head">
                <span class="rec-label">함께 채우는 플레이리스트</span>
                <span class="rec-nudge">요즘 듣는 노래 한 곡 남겨주세요 ♪</span>
              </div>
              <button class="rec-add-btn" id="mAddBtn">${openForm ? '닫기' : '+ 곡 추천'}</button>
            </div>
            ${openForm ? `<div class="rec-panel">
              <label class="field">곡명<input id="rTitle" maxlength="60" placeholder="곡명 입력 → 아래 후보에서 선택" autocomplete="off"></label>
              <div class="rec-suggest hidden" id="rSuggest"></div>
              <label class="field">가수<input id="rArtist" maxlength="40" placeholder="선택 (후보 고르면 자동 입력)" autocomplete="off"></label>
              <label class="field">추천 이유<input id="rNote" maxlength="100" placeholder="선택 · 언제 들으면 좋은지, 좋아하는 포인트 등" autocomplete="off"></label>
              <label class="field">유튜브 링크 <a class="yt-find-link" id="rFindYt" href="https://www.youtube.com/" target="_blank" rel="noopener">YouTube ↗</a>
                <input id="rUrl" maxlength="180" placeholder="선택 · 특정 영상 링크 붙여넣기" autocomplete="off">
              </label>
              <p class="yt-auto-msg hidden" id="rAutoMsg"></p>
              <input id="rTrap" class="trap" tabindex="-1" autocomplete="off" aria-hidden="true">
              <p class="err" id="rErr"></p>
              <button class="btn" id="rSend">등록</button>
            </div>` : ''}
            ${list.length ? `<div class="song-list">${list.map((m, idx) => {
              const sid = m.id || ('s' + idx);
              const vid = parseYtId(m.videoId);
              const isOn = sid === activeId;
              const isMine = !!mySongs()[sid];
              const thumb = vid ? `https://i.ytimg.com/vi/${vid}/hqdefault.jpg` : '';
              return `<div class="song-card${isOn ? ' playing' : ''}${isMine ? ' mine' : ''}" data-sid="${esc(sid)}" data-idx="${idx}" role="button" tabindex="0">
                <div class="song-art-wrap">
                  ${thumb ? `<img class="song-art" src="${thumb}" alt="" loading="lazy">` : '<div class="song-art ph">♪</div>'}
                  <span class="song-play-ic">${isOn ? '■' : (vid ? '▶' : '↗')}</span>
                </div>
                <div class="song-meta">
                  <div class="song-title-row"><b>${esc(m.title)}</b>${isMine ? '<span class="mine-tag">내 추천</span>' : ''}</div>
                  ${m.artist ? `<span class="song-sub">${esc(m.artist)}</span>` : ''}
                  ${m.note ? `<span class="song-note">"${esc(m.note)}"</span>` : ''}
                </div>
                ${isOn ? '<span class="eq song-eq"><i></i><i></i><i></i></span>' : (!vid ? `<a class="song-yt" href="${ytSearchUrl(m.title, m.artist)}" target="_blank" rel="noopener">↗</a>` : '')}
                ${isMine ? `<button type="button" class="song-del" data-del="${esc(sid)}" title="내가 올린 추천곡 삭제">삭제</button>` : ''}
              </div>`;
            }).join('')}</div>${!openForm ? '<button type="button" class="rec-foot-cta" id="mAddFoot">+ 내 최애곡도 한 곡 남기기</button>' : ''}` : `<div class="soon" style="padding:24px 10px"><p>첫 번째 추천곡을 남겨 주세요 ♪</p></div>`}`;

          $('mAddBtn').onclick = () => { showForm = !openForm; draw(); };
          if ($('mAddFoot')) $('mAddFoot').onclick = () => {
            showForm = true;
            draw();
            if ($('rTitle')) { $('rTitle').scrollIntoView({ behavior: 'smooth', block: 'center' }); $('rTitle').focus(); }
          };

          body.querySelectorAll('.song-card').forEach(card => {
            const run = () => {
              const song = list[Number(card.dataset.idx)];
              if (!song) return;
              if (!song.id) song.id = card.dataset.sid;
              if (activeYtSong && activeYtSong.id === song.id) { stopYtSong(); return; }
              playYtSong(song);
            };
            card.onclick = (e) => { if (e.target.closest('.song-yt, .song-del')) return; run(); };
            card.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); run(); } };
          });

          // 내가 올린 추천곡 본인 즉시 삭제 (2번 탭 확인 + 256비트 ownerToken 서버 검증)
          body.querySelectorAll('.song-del').forEach(btn => {
            let armed = false, armTimer = null;
            btn.onclick = async (e) => {
              e.stopPropagation();
              const sid = btn.dataset.del;
              if (!armed) {
                armed = true;
                btn.textContent = '삭제?';
                btn.classList.add('arm');
                armTimer = setTimeout(() => { armed = false; btn.textContent = '삭제'; btn.classList.remove('arm'); }, 2600);
                return;
              }
              clearTimeout(armTimer);
              const tokens = mySongs();
              const ownerToken = tokens[sid];
              if (!ownerToken) { toast('삭제 권한 토큰을 찾을 수 없어요'); return; }
              btn.disabled = true; btn.textContent = '…';
              try {
                const r = await fetch('/api/guestbook?kind=delete-own', {
                  method: 'POST',
                  headers: { 'content-type': 'application/json' },
                  body: JSON.stringify({ id: sid, ownerToken }),
                });
                const res = await r.json().catch(() => ({}));
                if (!r.ok && r.status !== 404) throw new Error(res.reason || '삭제에 실패했어요');
                delete tokens[sid];
                saveMySongs(tokens);
                if (activeYtSong && activeYtSong.id === sid) stopYtSong();
                list = songListCache = list.filter(x => x.id !== sid);
                store.set('yd.songsCache', JSON.stringify(list));
                toast('추천곡을 삭제했어요');
                draw();
              } catch (err) {
                btn.disabled = false; armed = false; btn.textContent = '삭제'; btn.classList.remove('arm');
                toast(err.message || '삭제하지 못했어요');
              }
            };
          });

          if (openForm && $('rUrl')) {
            let sugTimer = null, sugReqId = 0, pickedVid = '';
            const syncFindLink = () => {
              const q = [$('rTitle').value.trim(), $('rArtist').value.trim()].filter(Boolean).join(' ');
              $('rFindYt').href = q ? ytSearchUrl($('rTitle').value.trim(), $('rArtist').value.trim()) : 'https://www.youtube.com/';
            };
            const showSuggest = (items, loading, emptyMsg) => {
              const box = $('rSuggest');
              if (!box) return;
              if (loading) {
                box.innerHTML = '<div class="rec-sug-msg">곡 후보 찾는 중…</div>';
                box.classList.remove('hidden');
                return;
              }
              if (!items || !items.length) {
                if (emptyMsg) { box.innerHTML = `<div class="rec-sug-msg">${esc(emptyMsg)}</div>`; box.classList.remove('hidden'); }
                else { box.innerHTML = ''; box.classList.add('hidden'); }
                return;
              }
              box.innerHTML = items.map((it, idx) => `<button type="button" class="rec-sug-item" data-si="${idx}">
                <img src="https://i.ytimg.com/vi/${esc(it.videoId)}/default.jpg" alt="" loading="lazy">
                <span class="rec-sug-txt"><b>${esc(it.title)}</b><small>${esc(it.artist || 'YouTube')}${it.durText ? ' · ' + esc(it.durText) : ''}</small></span>
                <em>선택</em>
              </button>`).join('');
              box.classList.remove('hidden');
              box.querySelectorAll('.rec-sug-item').forEach(el => {
                el.onclick = () => {
                  const it = items[Number(el.dataset.si)];
                  if (!it) return;
                  pickedVid = it.videoId;
                  $('rTitle').value = it.title;
                  $('rArtist').value = it.artist || '';
                  $('rUrl').value = 'https://youtu.be/' + it.videoId;
                  $('rErr').textContent = '';
                  const msg = $('rAutoMsg');
                  if (msg) {
                    msg.textContent = `✓ 선택됨: ${it.title}${it.artist ? ' · ' + it.artist : ''}`;
                    msg.classList.remove('hidden');
                  }
                  box.innerHTML = ''; box.classList.add('hidden');
                  syncFindLink();
                };
              });
            };
            const fetchSuggest = async (showEmpty) => {
              const t = $('rTitle') ? $('rTitle').value.trim() : '';
              const ar = $('rArtist') ? $('rArtist').value.trim() : '';
              const q = [t, ar].filter(Boolean).join(' ').trim();
              if (q.replace(/\s+/g, '').length < 2) { showSuggest(null, false); return []; }
              const reqId = ++sugReqId;
              showSuggest(null, true);
              try {
                const r = await fetch('/api/ytsearch?list=1&q=' + encodeURIComponent(q));
                const j = r.ok ? await r.json() : { items: [] };
                if (reqId !== sugReqId || !$('rSuggest')) return [];
                const items = Array.isArray(j.items) ? j.items : [];
                showSuggest(items, false, showEmpty && !items.length ? '일치하는 노래를 찾지 못했어요. 가수 이름을 함께 적어 보세요.' : '');
                return items;
              } catch {
                if (reqId === sugReqId) showSuggest(null, false);
                return [];
              }
            };
            const onQueryEdit = () => {
              syncFindLink();
              if (pickedVid) {
                pickedVid = '';
                $('rUrl').value = '';
                if ($('rAutoMsg')) $('rAutoMsg').classList.add('hidden');
              }
              clearTimeout(sugTimer);
              if (parseYtId($('rUrl').value.trim())) return;
              sugTimer = setTimeout(() => fetchSuggest(false), 380);
            };
            $('rTitle').oninput = onQueryEdit;
            $('rArtist').oninput = onQueryEdit;

            const lookupUrl = (rawUrl) => {
              const vid = parseYtId(rawUrl);
              const msg = $('rAutoMsg');
              if (!msg) return;
              if (!vid) { msg.classList.add('hidden'); return; }
              pickedVid = vid;
              showSuggest(null, false);
              msg.textContent = '유튜브 곡 정보 불러오는 중…';
              msg.classList.remove('hidden');
              fetch('/api/guestbook?kind=oembed&v=' + encodeURIComponent(vid))
                .then(r => r.ok ? r.json() : Promise.reject())
                .then(j => {
                  if (!$('rTitle')) return;
                  if (j.title) $('rTitle').value = j.title;
                  if (j.artist && !$('rArtist').value.trim()) $('rArtist').value = j.artist;
                  msg.textContent = j.title ? `✓ 인식됨: ${j.title}${j.artist ? ' · ' + j.artist : ''}` : '✓ 유효한 유튜브 링크예요 (제목을 입력해 주세요)';
                  syncFindLink();
                })
                .catch(() => { if ($('rAutoMsg')) $('rAutoMsg').textContent = '✓ 유튜브 링크 인식됨 (제목은 직접 적어 주세요)'; });
            };
            $('rUrl').oninput = (e) => {
              clearTimeout(oembedTimer);
              const val = e.target.value.trim();
              oembedTimer = setTimeout(() => lookupUrl(val), 250);
            };

            const SONG_BAD_RE = /시발|씨발|ㅅㅂ|ㅆㅂ|병신|ㅂㅅ|개새끼|지랄|ㅈㄹ|좆|존나|미친놈|미친년|느금|애미|창녀|걸레|섹스|야동|포르노|fuck|shit|bitch|asshole|porn/i;
            const normSong = (s) => String(s || '').toLowerCase().replace(/[\s\-_()[\]'".,!?~]+/g, '');

            $('rSend').onclick = async () => {
              let ytUrl = $('rUrl').value.trim();
              let vid = parseYtId(ytUrl);
              const title = $('rTitle').value.trim(), note = $('rNote').value.trim();
              let artist = $('rArtist').value.trim();
              $('rErr').textContent = '';
              if (!title && !vid) { $('rErr').textContent = '곡명이나 유튜브 링크를 넣어 주세요.'; $('rTitle').focus(); return; }
              if (ytUrl && !vid) { $('rErr').textContent = '올바른 YouTube 링크가 아닌 것 같아요.'; $('rUrl').focus(); return; }
              if (SONG_BAD_RE.test([title, artist, note].join(' '))) { $('rErr').textContent = '부적절한 표현은 등록할 수 없어요.'; $('rTitle').focus(); return; }
              if (/https?:\/\/|www\./i.test(title) || /https?:\/\/|www\./i.test(note)) { $('rErr').textContent = '링크는 유튜브 링크 칸에만 넣어 주세요.'; $('rUrl').focus(); return; }
              if (!vid) {
                const compact = title.replace(/\s+/g, '');
                if (compact.length < 2 || !/[가-힣A-Za-z\u3040-\u30ff\u4e00-\u9fff]/.test(compact) || /^(.)\1{2,}$/.test(compact)) {
                  $('rErr').textContent = '올바른 곡명을 2글자 이상 입력해 주세요.'; $('rTitle').focus(); return;
                }
                // 후보를 아직 안 골랐으면 바로 등록하지 않고 후보 목록을 띄워 정확한 곡을 고르게 유도!
                $('rSend').disabled = true; $('rSend').textContent = '곡 찾는 중…';
                const items = await fetchSuggest(true);
                $('rSend').disabled = false; $('rSend').textContent = '등록';
                if (items.length) $('rErr').textContent = '위 후보에서 원하는 정확한 곡을 선택한 뒤 등록해 주세요.';
                else $('rErr').textContent = '노래로 확인되는 곡만 등록할 수 있어요. 정확한 곡명이나 가수 이름을 적어 주세요.';
                return;
              }
              const nt = normSong(title);
              if (list.some(x => (vid && parseYtId(x.videoId) === vid) || (nt && nt.length >= 2 && normSong(x.title) === nt))) {
                $('rErr').textContent = '이미 플레이리스트에 있는 곡이에요.'; return;
              }
              $('rSend').disabled = true; $('rSend').textContent = '등록 중…';
              try {
                const r = await fetch('/api/guestbook', {
                  method: 'POST',
                  headers: { 'content-type': 'application/json' },
                  body: JSON.stringify({ kind: 'song', title, artist, message: note, ytUrl, website: $('rTrap').value }),
                });
                const res = await r.json().catch(() => ({}));
                if (r.status === 429) throw Object.assign(new Error('slow'), { msg: res.reason || '조금 뒤에 다시 보내 주세요. (1분에 한 번)' });
                if (r.status === 400 || r.status === 409) throw Object.assign(new Error('reject'), { msg: res.reason || '등록할 수 없는 내용이에요.' });
                if (!r.ok) throw new Error('server');
                const added = (res && res.song) || { id: 'local-' + Date.now(), title: title || 'YouTube 추천곡', artist, note, videoId: vid, at: new Date().toISOString() };
                if (!parseYtId(added.videoId) && vid) added.videoId = vid;
                if (res && res.ownerToken && added.id) {
                  const tokens = mySongs();
                  tokens[added.id] = res.ownerToken;
                  saveMySongs(tokens);
                }
                list = songListCache = applyResolvedToList([added, ...list.filter(x => x.id !== added.id)].slice(0, 40));
                store.set('yd.songsCache', JSON.stringify(list));
                showForm = false;
                toast('플레이리스트에 바로 올라갔어요! 🎵');
                if (parseYtId(added.videoId)) playYtSong(added);
                else draw();
              } catch (e) {
                $('rSend').disabled = false; $('rSend').textContent = '등록';
                if (e.msg) { $('rErr').textContent = e.msg; return; }
                $('rErr').innerHTML = '지금은 서버에 연결할 수 없어요. <button class="link" id="rMail">메일로 보내기</button>';
                if ($('rMail')) $('rMail').onclick = () => openApp('mail');
              }
            };
          }
        }
        syncYtPlayer();
      };

      musicRedraw = draw;
      draw();
      hydrateMissingSongs(list);
      fetchSongs(true);
    },
  },

  light: {
    name: '손전등', desc: '손전등', color: '#2c2c2e', fg: '#ffd60a',
    svg: ICONS.light,
    render(b) {
      let on = false;
      const draw = () => {
        b.innerHTML = `<div class="torch${on ? ' on' : ''}"><button id="tBtn">${on ? '끄기' : '켜기'}</button></div>`;
        $('tBtn').onclick = () => { on = !on; draw(); };
      };
      draw();
    },
  },

  guest: {
    name: '방명록', desc: '방명록', color: '#11a36a', fg: '#fff',
    svg: ICONS.guest,
    render(b) {
      const sent = () => { try { return JSON.parse(store.get('yd.gbSent') || '[]'); } catch { return []; } };
      const draw = () => {
        const mine = sent();
        b.innerHTML = `<div class="gb-hero"><b>방명록</b><p>훈수·피드백·버그 제보·잡담 뭐든 환영해요.<br>다른 사람에겐 안 보이고 주인에게만 전달돼요.</p></div>
          <label class="field">이름<input id="gbName" maxlength="20" placeholder="익명"></label>
          <label class="field">내용<textarea id="gbMsg" maxlength="500" placeholder="개선 아이디어, 따끔한 훈수, 응원 한마디 등 편하게 남겨주세요"></textarea></label>
          <input id="gbTrap" class="trap" tabindex="-1" autocomplete="off" aria-hidden="true">
          <div class="gb-meta"><span class="err" id="gbErr"></span><span class="muted" id="gbCount">0 / 500</span></div>
          <button class="btn" id="gbSend">남기기</button>
          ${mine.length ? `<p class="section">내가 남긴 글</p>${mine.map(m => `<div class="gb-card"><p>${esc(m.message).replace(/\n/g, '<br>')}</p><span class="muted">${esc(m.name)} · ${new Date(m.at).toLocaleDateString('ko-KR')}</span></div>`).join('')}` : ''}`;
        $('gbMsg').oninput = () => { $('gbCount').textContent = `${$('gbMsg').value.length} / 500`; $('gbErr').textContent = ''; };
        $('gbSend').onclick = send;
      };
      async function send() {
        const name = $('gbName').value.trim().slice(0, 20), message = $('gbMsg').value.trim();
        if (!message) { $('gbErr').textContent = '내용을 입력해 주세요.'; $('gbMsg').focus(); return; }
        $('gbSend').disabled = true; $('gbSend').textContent = '보내는 중…';
        try {
          // 서버: functions/api/guestbook.js (Cloudflare Pages Functions + KV)
          const r = await fetch('/api/guestbook', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name, message, website: $('gbTrap').value }) });
          if (r.status === 429) throw Object.assign(new Error('slow'), { code: 'slow' });
          if (!r.ok) throw new Error('server');
          const l = sent(); l.unshift({ name: name || '익명', message, at: Date.now() }); store.set('yd.gbSent', JSON.stringify(l.slice(0, 20)));
          draw(); toast('전달됐어요');
        } catch (e) {
          $('gbSend').disabled = false; $('gbSend').textContent = '남기기';
          $('gbErr').innerHTML = e.code === 'slow' ? '1분 뒤에 다시 시도해 주세요.' : '전송 실패 · <button class="link" id="gbMail">메일로 보내기</button>';
          if ($('gbMail')) $('gbMail').onclick = () => openApp('mail');
        }
      }
      draw();
    },
  },

  food: FOOD_APP,
  chat: CHAT_APP,

  help: {
    name: '도움말', desc: '안내', color: '#af52de', fg: '#fff',
    svg: ICONS.help,
    render(b) {
      b.innerHTML = `<div class="box"><h3>개인정보 · 저장 안내</h3>
          <p><b>서버에 기록을 남기지 않아요.</b><br>회원가입·로그인·추적 쿠키가 없고, 게임 기록·코인·도감·메모·할 일은 내 기기 브라우저 안에서만 저장돼요.</p>
          <p class="muted">브라우저 데이터를 지우면 기록도 함께 사라져요.</p></div>
        <div class="box"><h3>서버로 전달되는 항목</h3>
          <p>직접 보낸 <b>방명록</b>(비공개 · 주인에게만 전달)과 <b>추천곡</b>(플레이리스트 등록)만 전달돼요.</p>
          <p class="muted">도배 방지 외에 개인정보는 수집하지 않아요.</p></div>`;
    },
  },
};

// 인형뽑기·캡슐 가챠에서 뽑은 캐릭터 장착 + 홈 화면 다중 소환 (최대 4마리)
function avatarRow(open) {
  const av = Dolls.avatar(), owned = Dolls.list.filter(p => Dolls.owned()[p.id]);
  const homeIds = Dolls.homePetIds ? Dolls.homePetIds() : [];
  const grp = (m) => (Dolls.mbtiGroup ? Dolls.mbtiGroup(m) : 'nf');
  return `<div class="avatar-row"><div class="av">${av ? Dolls.svg(av, true) : '<span>기본</span>'}</div>
      <div><b>${av ? av.name : '기본 캐릭터'}${av && av.mbti ? ` <span class="mbti-b ${grp(av.mbti)}">${av.mbti}</span>` : ''}</b><span class="muted">${av ? (av.tag || av.fxName) : '캡슐에서 획득'} · 홈 ${homeIds.length}/${Dolls.MAX_HOME_PETS || 4}</span></div>
      <div class="av-btns"><button id="avGacha" class="gacha-btn">캡슐 뽑기</button><button id="avPick">${open ? '닫기' : '바꾸기'}</button></div></div>
    <div class="av-list${open ? '' : ' hidden'}" id="avList">${owned.length
      ? `<p class="av-sub">탭: 게임 대표 변경 · 🏠 버튼: 홈 화면 동시 꺼내기 (최대 ${Dolls.MAX_HOME_PETS || 4}마리)</p>`
        + `<div class="av-grid"><button data-av="" class="${av ? '' : 'on'}"><span>기본</span></button>`
        + owned.map(p => {
          const isAv = av && av.id === p.id;
          const onHome = homeIds.includes(p.id);
          return `<div class="av-tile${isAv ? ' on' : ''}">
            <button data-av="${p.id}" class="av-main">${Dolls.svg(p, true)}<span>${p.name}</span>${p.mbti ? `<i class="mbti-b ${grp(p.mbti)}">${p.mbti}</i>` : ''}</button>
            <button data-pet="${p.id}" class="av-home${onHome ? ' on' : ''}" title="홈 화면 꺼내기">${onHome ? '🏠 ON' : '🏠'}</button>
          </div>`;
        }).join('') + `</div>`
      : `<button class="btn" id="avGo">캡슐 뽑기</button>`}</div>`;
}

const DOCK = ['cal', 'light', 'web', 'settings'];
const GRID = ['profile', 'mail', 'chat', 'food', 'weather', 'guest', 'photo', 'memo', 'calc', 'music', 'game', 'help'];

/* ---------- 홈 위젯 (시각적 직관성 강화) ---------- */
function wxMiniIcon(label) {
  if (!label) return `<svg viewBox="0 0 28 28"><circle cx="14" cy="14" r="7" fill="#ffd60a"/></svg>`;
  if (/비|소나기|뇌우/.test(label)) return `<svg viewBox="0 0 28 28"><path d="M8 16h12a4 4 0 0 0 .5-8A6 6 0 0 0 9 9a4 4 0 0 0-1 7Z" fill="#94a3b8"/><path d="M10 20l-1 3M14 20l-1 3M18 20l-1 3" stroke="#3b82f6" stroke-width="2" stroke-linecap="round"/></svg>`;
  if (label === '눈') return `<svg viewBox="0 0 28 28"><path d="M8 16h12a4 4 0 0 0 .5-8A6 6 0 0 0 9 9a4 4 0 0 0-1 7Z" fill="#cbd5e1"/><circle cx="10" cy="21" r="1.6" fill="#60a5fa"/><circle cx="14.5" cy="22.5" r="1.6" fill="#60a5fa"/><circle cx="19" cy="21" r="1.6" fill="#60a5fa"/></svg>`;
  if (/구름|안개/.test(label)) return `<svg viewBox="0 0 28 28"><circle cx="18" cy="11" r="4.5" fill="#fbbf24"/><path d="M7 19h13a4 4 0 0 0 .5-8A5.8 5.8 0 0 0 9.5 11.5 3.8 3.8 0 0 0 7 19Z" fill="#cbd5e1"/></svg>`;
  return `<svg viewBox="0 0 28 28"><circle cx="14" cy="14" r="6" fill="#ffb800"/><g stroke="#ffb800" stroke-width="2" stroke-linecap="round"><path d="M14 3v2.5M14 22.5V25M3 14h2.5M22.5 14H25M6.2 6.2l1.8 1.8M20 20l1.8 1.8M21.8 6.2L20 8M8 20l-1.8 1.8"/></g></svg>`;
}
function wxTheme(label) {
  if (!label) return 'sunny';
  if (/비|소나기|뇌우/.test(label)) return 'rain';
  if (label === '눈') return 'snow';
  if (/구름|안개/.test(label)) return 'cloud';
  return 'sunny';
}

const WIDGETS = [
  {
    html: () => {
      const p = (window.PORTFOLIO && window.PORTFOLIO.profile) || {};
      const name = p.name || 'youdondy';
      const av = window.Dolls && Dolls.avatar();
      const avHtml = av ? `<div class="avatar doll">${Dolls.svg(av, true)}</div>` : `<div class="avatar">${esc(name.charAt(0).toUpperCase())}</div>`;
      return `<button class="profile-card" id="wProfile" aria-label="프로필 열기">${avHtml}
      <div><b>${esc(name)}</b>${p.role ? `<span>${esc(p.role)}</span>` : ''}</div><em>프로필 ›</em></button>`;
    },
    bind: () => { $('wProfile').onclick = () => openApp('profile'); },
  },
  {
    html: () => {
      const d = new Date();
      const w = wxCache;
      const dateStr = `${d.getMonth() + 1}/${d.getDate()} (${['일', '월', '화', '수', '목', '금', '토'][d.getDay()]})`;
      return `<button class="widget wx-w ${wxTheme(w && w.label)}" id="wWx" aria-label="날씨 열기">
        <div class="w-top"><span class="w-date">${dateStr}</span><span class="w-ic" id="wWxIc">${wxMiniIcon(w && w.label)}</span></div>
        <div class="w-mid"><b class="w-big" id="wWxT">${w ? w.t + '°' : '--°'}</b><span class="w-hilo" id="wWxHL">${w ? `↑${w.hi}° ↓${w.lo}°` : ''}</span></div>
        <span class="w-foot" id="wWxL">${w ? `서울 · ${w.label}` : '서울 · 불러오는 중'}</span></button>`;
    },
    bind: () => {
      $('wWx').onclick = () => openApp('weather');
      loadWeather().then(w => {
        const el = $('wWx');
        if (!el) return;
        el.className = `widget wx-w ${wxTheme(w.label)}`;
        if ($('wWxT')) $('wWxT').textContent = w.t + '°';
        if ($('wWxHL')) $('wWxHL').textContent = `↑${w.hi}° ↓${w.lo}°`;
        if ($('wWxL')) $('wWxL').textContent = `서울 · ${w.label}`;
        if ($('wWxIc')) $('wWxIc').innerHTML = wxMiniIcon(w.label);
      }).catch(() => { if ($('wWxL')) $('wWxL').textContent = '서울 · 날씨 없음'; });
    },
  },
  {
    html: () => {
      const visCount = Mini.GAMES.filter(g => !g.hidden).length;
      const total = visCount * 3, got = Mini.totalMedals(), pct = total ? Math.round(got / total * 100) : 0;
      const dollCnt = window.Dolls ? Object.keys(Dolls.owned()).length : 0, dollTot = window.Dolls ? Dolls.list.length : 22;
      const av = window.Dolls && Dolls.avatar();
      const badge = av ? `<span class="w-av">${Dolls.svg(av, true)}</span>` : `<span class="w-ic"><svg viewBox="0 0 24 24" fill="none"><path d="M7 4h10v5a5 5 0 0 1-10 0V4Z" fill="#ffd60a"/><path d="M7 6H4a2 2 0 0 0 2 4h1M17 6h3a2 2 0 0 1-2 4h-1M12 14v4M9 19h6" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg></span>`;
      return `<button class="widget dark game-w" id="wGame" aria-label="게임 열기">
        <div class="w-top"><span>게임 ${visCount}종</span>${badge}</div>
        <div class="w-mid"><b class="w-big">${got}<small>/${total}</small></b><span class="w-pct">${pct}%</span></div>
        <div class="w-prog"><i style="width:${pct}%"></i></div>
        <div class="w-chips"><span>🪙 ${Mini.coins()}</span><span>도감 ${dollCnt}/${dollTot}</span></div></button>`;
    },
    bind: () => { $('wGame').onclick = () => openApp('game'); },
  },
];

renderLock();
show('lock');
