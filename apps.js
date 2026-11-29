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

/* ---------- 추천곡 플레이리스트 메모리 캐시 ---------- */
let songListCache = null, songFetching = false;
function ytLink(title, artist) {
  return 'https://www.youtube.com/results?search_query=' + encodeURIComponent([title, artist].filter(Boolean).join(' '));
}
function fmtSec(s) {
  const n = Math.max(0, Math.floor(s || 0));
  return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;
}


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
          <label class="field">제목<input id="mSub" maxlength="80" placeholder="예: 게임 재밌어요"></label>
          <label class="field">내용<textarea id="mBody" maxlength="2000" placeholder="하고 싶은 말을 적어 주세요"></textarea></label>
          <p class="err" id="mErr"></p>
          <button class="btn" id="mSend">보내기</button>
          <p class="muted">보내기를 누르면 이 기기의 메일 앱이 열려요.</p>`;
        $('toInbox').onclick = inbox;
        $('mSend').onclick = () => {
          const sub = $('mSub').value.trim(), body = $('mBody').value.trim();
          if (!body) { $('mErr').textContent = '내용을 한 글자 이상 적어 주세요.'; $('mBody').focus(); return; }
          location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(sub || '[youdondy.com] 메일')}&body=${encodeURIComponent(body)}`;
          b.innerHTML = `<div class="box"><h3>메일 앱을 열었어요</h3><p>메일 앱에서 보내기를 누르면 전송돼요.</p>
            <p>메일 앱이 안 열렸다면 주소를 복사해서 직접 보내 주세요.</p></div>
            <button class="btn line" id="copyMail">주소 복사: ${EMAIL}</button><button class="btn" id="toInbox2">받은 메일함으로</button>`;
          $('copyMail').onclick = async () => { try { await navigator.clipboard.writeText(EMAIL); toast('주소를 복사했어요'); } catch { toast(EMAIL); } };
          $('toInbox2').onclick = inbox;
        };
      };
      inbox();
    },
  },

  game: {
    name: '게임', desc: `미니게임 ${Mini.GAMES.length}종`, color: '#ff5a36', fg: '#fff',
    svg: ICONS.game,
    render(b) {
      const CATS = [
        ['all', '전체'],
        ['heaven', '천국'],
        ['action', '액션'],
        ['puzzle', '퍼즐·가챠'],
      ];
      const GROUP = {
        climb: 'heaven', orbit: 'heaven', stairs: 'heaven', bounce: 'heaven', chop: 'heaven', rope: 'heaven', snake: 'heaven', drill: 'heaven', curl: 'heaven', hop: 'heaven', flip: 'heaven',
        dodge: 'action', bullet: 'action', stars: 'action', mole: 'action', target: 'action', arrow: 'action', react: 'action', brick: 'action', beat: 'action',
        crane: 'puzzle', planet: 'puzzle', bubble: 'puzzle', stack: 'puzzle', match: 'puzzle', memory: 'puzzle', maze: 'puzzle',
      };
      let tab = this._tab || 'all';
      const draw = () => {
        this._tab = tab;
        const total = Mini.GAMES.length * 3, got = Mini.totalMedals();
        const list = tab === 'all' ? Mini.GAMES : Mini.GAMES.filter(g => (GROUP[g.id] || 'action') === tab);
        b.innerHTML = `<div class="medal-sum"><span>모은 메달 · 코인 ${Mini.coins()}개</span><b>${got} / ${total}</b><div class="bar"><i style="width:${got / total * 100}%"></i></div></div>
          ${avatarRow()}
          <div class="seg gfilter" id="gFilter">${CATS.map(([k, label]) => {
            const cnt = k === 'all' ? Mini.GAMES.length : Mini.GAMES.filter(g => (GROUP[g.id] || 'action') === k).length;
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
        $('avPick').onclick = () => $('avList').classList.toggle('hidden');
        b.querySelectorAll('#avList [data-av]').forEach(x => { x.onclick = () => { Dolls.setAvatar(x.dataset.av); draw(); }; });
        if ($('avGo')) $('avGo').onclick = () => playGame('crane');
      };
      draw();
    },
  },

  web: {
    name: '브라우저', desc: '인터넷 검색', color: '#5e5ce6', fg: '#fff',
    svg: ICONS.web,
    render(b) {
      b.innerHTML = `<div class="url">youdondy://start</div>
        <div class="portal"><div class="logo">youdondy</div>
        <form id="searchForm"><input id="q" placeholder="검색어를 입력하고 Enter" autocomplete="off"></form>
        <p class="muted" style="margin-top:10px">검색 결과는 새 탭(Google)에서 열려요.</p></div>`;
      $('searchForm').onsubmit = (e) => {
        e.preventDefault();
        const q = $('q').value.trim();
        if (!q) { toast('검색어를 입력해 주세요'); return; }
        window.open('https://www.google.com/search?q=' + encodeURIComponent(q), '_blank', 'noopener');
      };
    },
  },

  settings: {
    name: '설정', desc: '글꼴 · 잠금 · 기록', color: '#8e8e93', fg: '#fff',
    svg: ICONS.settings,
    render(b) {
      b.innerHTML = `<div class="row"><div>앱 글꼴<br><span class="muted">게임 화면은 항상 픽셀</span></div>
          <div class="seg"><button id="fPixel">픽셀</button><button id="fClean">깔끔</button></div></div>
        <div class="row"><div>잠금 다시 걸기<br><span class="muted">다음엔 다시 정상까지 올라가야 해요</span></div><button id="relock">잠그기</button></div>
        <div class="row"><div>게임 기록 지우기<br><span class="muted">최고 기록과 메달이 모두 사라져요</span></div><button id="wipe">지우기</button></div>
        <div class="row"><div>화면 모드<br><span class="muted">자동은 기기 설정을 따라가요</span></div>
          <div class="seg" id="thSeg"><button data-t="auto">자동</button><button data-t="light">라이트</button><button data-t="dark">다크</button></div></div>
        <div class="row"><div>소리 상태<br><span class="muted" id="sndState">${Sound.status()}</span></div><button id="sndTest">테스트</button></div>
        <div class="row"><div>효과음<br><span class="muted">게임과 버튼 소리</span></div>
          <button class="switch${Sound.sfxOn ? ' on' : ''}" id="sfxSw" role="switch" aria-checked="${Sound.sfxOn}" aria-label="효과음"><i></i></button></div>
        <div class="row"><div>무중력<br><span class="muted">홈 화면 아이콘이 둥둥 떠다녀요. 잡아서 던질 수 있어요</span></div>
          <button class="switch${ZeroG.on ? ' on' : ''}" id="zgSw" role="switch" aria-checked="${ZeroG.on}" aria-label="무중력"><i></i></button></div>
        <div class="row"><div>문의</div><span class="muted">${EMAIL}</span></div>
        <div class="row"><div>버전</div><span class="muted">0.3 프로토타입</span></div>
        <p class="muted">기록과 설정은 이 브라우저에만 저장돼요.</p>`;
      const seg = () => { $('fPixel').classList.toggle('on', isPixel()); $('fClean').classList.toggle('on', !isPixel()); };
      $('fPixel').onclick = () => { setPixel(true); seg(); };
      $('fClean').onclick = () => { setPixel(false); seg(); };
      seg();
      const th = () => b.querySelectorAll('#thSeg button').forEach(x => x.classList.toggle('on', x.dataset.t === Theme.get()));
      b.querySelectorAll('#thSeg button').forEach(x => { x.onclick = () => { Theme.set(x.dataset.t); th(); }; });
      th();
      $('sndTest').onclick = () => { Sound.test(); setTimeout(() => { $('sndState').textContent = Sound.status() + (Sound.lastError ? ' · ' + Sound.lastError : ''); }, 400); };
      $('sfxSw').onclick = () => { Sound.setSfx(!Sound.sfxOn); $('sfxSw').classList.toggle('on', Sound.sfxOn); $('sfxSw').setAttribute('aria-checked', Sound.sfxOn); Sound.sfx('coin'); };
      $('zgSw').onclick = () => { ZeroG.set(!ZeroG.on); $('zgSw').classList.toggle('on', ZeroG.on); $('zgSw').setAttribute('aria-checked', ZeroG.on); toast(ZeroG.on ? '무중력 켜짐. 홈 화면으로 가 보세요' : '중력이 돌아왔어요'); };
      confirmBtn($('relock'), '잠그기', () => { store.del(KEY_UNLOCKED); store.del(KEY_FAILS); renderLock(); currentApp = null; show('lock'); });
      confirmBtn($('wipe'), '지우기', () => { Mini.GAMES.forEach(g => store.del('yd.best.' + g.id)); toast('게임 기록을 지웠어요'); APPS.settings.render(b); });
    },
  },

  photo: {
    name: '사진', desc: '사진첩 (준비 중)', color: '#ffffff', fg: '#ff9500',
    svg: ICONS.photo,
    render(b) { b.innerHTML = `<div class="photos">${'<div>?</div>'.repeat(12)}</div><p class="muted" style="margin-top:12px">사진은 준비 중이에요.</p>`; },
  },

  memo: {
    name: '메모', desc: '간단한 메모', color: '#ffd60a', fg: '#1c1c1e',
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
        b.innerHTML = `<label class="field">새 메모<textarea id="mIn" placeholder="자유롭게 적어 보세요"></textarea></label>
          <button class="btn" id="mSave">저장</button>
          <p class="section">저장한 메모 ${list.length}장</p>
          <div class="memos">${list.length ? list.map((m, i) => `<div class="memo-card"><p>${esc(m.text).replace(/\n/g, '<br>')}</p>
            <div class="memo-foot"><span>${new Date(m.at).toLocaleDateString('ko-KR', { month: 'short', day: 'numeric' })}</span><button data-i="${i}" title="찢어서 버리기">찢기</button></div></div>`).join('')
            : '<p class="muted center">저장한 메모가 없어요</p>'}</div>
          <p class="muted">이 브라우저에만 저장돼요.</p>`;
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
    render(b) {
      if (this._unsub) { this._unsub(); this._unsub = null; }
      // 탭: 추천곡(기본) / 휴식 소리 (8비트 탭 제거)
      let tab = this.tab === 'noise' ? 'noise' : 'songs';
      let showForm = false;
      let picked = null;       // 자동완성에서 고른 트랙 { title, artist, artwork, previewUrl }
      let searchTimer = null;

      const loadLocal = () => {
        try { return JSON.parse(store.get('yd.songsCache') || store.get('yd.songsSent') || '[]'); }
        catch { return []; }
      };
      let list = songListCache || loadLocal();

      const playable = () => list.filter(s => s && s.previewUrl);
      const playAt = (song) => {
        if (!song) return;
        if (!song.previewUrl) {
          toast('미리듣기가 없는 곡이라 YouTube로 열어요');
          window.open(ytLink(song.title, song.artist), '_blank', 'noopener');
          return;
        }
        Sound.playSong(song, () => {
          const pl = playable();
          if (!pl.length) { Sound.stopNoise(); return; }
          const idx = pl.findIndex(x => x.id === song.id);
          playAt(pl[(idx + 1) % pl.length]);
        });
      };
      const stepSong = (dir) => {
        const pl = playable();
        if (!pl.length) return;
        const st = Sound.songState();
        const curIdx = st ? pl.findIndex(x => x.id === st.meta.id) : -1;
        const nextIdx = curIdx < 0 ? 0 : (curIdx + dir + pl.length) % pl.length;
        playAt(pl[nextIdx]);
      };

      const fetchSongs = (force) => {
        if (songFetching && !force) return;
        songFetching = true;
        fetch('/api/guestbook?kind=songs', { cache: 'no-store' })
          .then(r => r.ok ? r.json() : Promise.reject())
          .then(j => {
            if (!Array.isArray(j.songs)) return;
            list = songListCache = j.songs;
            store.set('yd.songsCache', JSON.stringify(list.slice(0, 40)));
            if (currentApp === 'music') draw();
          })
          .catch(() => {})
          .finally(() => { songFetching = false; });
      };

      const updateNowBar = () => {
        const host = $('mNowHost');
        if (!host) return;
        const st = Sound.songState();
        const p = Sound.playing;
        if (st) {
          const pct = st.dur ? Math.min(100, (st.cur / st.dur) * 100) : 0;
          const m = st.meta;
          host.innerHTML = `<div class="now-card">
            <div class="now-top">
              ${m.artwork ? `<img class="now-art" src="${esc(m.artwork)}" alt="">` : '<div class="now-art ph">♪</div>'}
              <div class="now-info">
                <div class="now-title">${!st.paused ? '<span class="eq"><i></i><i></i><i></i></span>' : ''}<b>${esc(m.title)}</b></div>
                <span class="muted-w">${esc(m.artist || '추천곡')}</span>
              </div>
              <div class="now-ctrls">
                <button id="mPrev" title="이전 곡">⏮</button>
                <button id="mToggle" class="main-ctl" title="재생/일시정지">${st.paused ? '▶' : '⏸'}</button>
                <button id="mNext" title="다음 곡">⏭</button>
              </div>
            </div>
            <div class="seek-row">
              <span>${fmtSec(st.cur)}</span>
              <button type="button" class="seek-bar" id="mSeek" aria-label="재생 위치 이동"><i style="width:${pct.toFixed(1)}%"></i></button>
              <span>${fmtSec(st.dur)}</span>
            </div>
          </div>`;
          $('mPrev').onclick = () => stepSong(-1);
          $('mToggle').onclick = () => Sound.playSong(m);
          $('mNext').onclick = () => stepSong(1);
          $('mSeek').onclick = (e) => {
            const r = e.currentTarget.getBoundingClientRect();
            Sound.seekSong((e.clientX - r.left) / r.width);
          };
        } else if (p && Sound.KINDS[p]) {
          host.innerHTML = `<div class="now"><span class="eq"><i></i><i></i><i></i></span><span>${Sound.KINDS[p].name}</span><button id="mStop">■ 정지</button></div>`;
          $('mStop').onclick = () => { Sound.stopNoise(); draw(); };
        } else {
          const first = playable()[0];
          host.innerHTML = `<div class="now">
            <span class="muted-w">${first ? '추천곡 바로 듣기 준비됨' : '재생 중인 소리 없음'}</span>
            ${first ? '<button id="mQuickPlay">▶ 첫 곡 재생</button>' : ''}
          </div>`;
          if ($('mQuickPlay')) $('mQuickPlay').onclick = () => playAt(first);
        }
        // 리스트 카드 활성 표시만 가볍게 동기화 (입력창 포커스 유지)
        const activeId = st ? st.meta.id : null;
        b.querySelectorAll('.song-card').forEach(el => {
          const on = el.dataset.sid === activeId;
          el.classList.toggle('playing', on);
          el.classList.toggle('paused', on && st && st.paused);
        });
      };

      const draw = () => {
        b.innerHTML = `<div id="mNowHost"></div>
          <label class="vol"><span>음량</span><input type="range" id="mVol" min="0" max="1" step="0.05" value="${Sound.volume}"></label>
          <div class="seg big tabs" id="mTabs"><button data-t="songs">추천곡 (${list.length})</button><button data-t="noise">휴식 소리</button></div>
          <div id="mBody"></div>`;
        b.querySelectorAll('#mTabs button').forEach(x => {
          x.classList.toggle('on', x.dataset.t === tab);
          x.onclick = () => { tab = APPS.music.tab = x.dataset.t; draw(); };
        });
        $('mVol').oninput = (e) => Sound.setVolume(Number(e.target.value));
        const body = $('mBody');

        if (tab === 'noise') {
          body.innerHTML = `<p class="hint">공부하거나 잠들 때 틀어 두세요. 한 번 더 누르면 멈춰요.</p>
            <div class="noise-grid">${Object.entries(Sound.KINDS).map(([k, v]) => `<button class="noise${Sound.playing === k ? ' on' : ''}" data-n="${k}"><b>${v.name}</b><span>${v.desc}</span></button>`).join('')}</div>`;
          body.querySelectorAll('.noise').forEach(btn => {
            btn.onclick = () => { if (Sound.playing === btn.dataset.n) Sound.stopNoise(); else Sound.noise(btn.dataset.n); draw(); };
          });
        } else {
          const openForm = showForm || list.length === 0;
          const st = Sound.songState();
          const activeId = st ? st.meta.id : null;
          body.innerHTML = `
            <div class="rec-toggle-row">
              <p class="hint" style="margin:0 !important">탭 한 번으로 30초 바로 듣기 · 추천하면 자동 등록돼요</p>
              <button class="rec-add-btn" id="mAddBtn">${openForm ? '닫기' : '+ 곡 추천'}</button>
            </div>
            ${openForm ? `<div class="rec-panel">
              <label class="field">노래 제목 (입력하면 자동 검색돼요)
                <input id="rTitle" maxlength="60" placeholder="예: 밤양갱, 에잇, Supernova" autocomplete="off">
              </label>
              <div class="sug-list hidden" id="rSug"></div>
              <label class="field">가수<input id="rArtist" maxlength="40" placeholder="예: 비비" autocomplete="off"></label>
              <label class="field">추천 한마디 (선택)<input id="rNote" maxlength="100" placeholder="이 노래가 좋은 이유"></label>
              <input id="rTrap" class="trap" tabindex="-1" autocomplete="off" aria-hidden="true">
              <p class="err" id="rErr"></p>
              <button class="btn" id="rSend">추천곡 바로 올리기</button>
            </div>` : ''}
            ${list.length ? `<div class="song-list">${list.map((m, idx) => {
              const sid = m.id || ('s' + idx);
              const isOn = sid === activeId;
              return `<div class="song-card${isOn ? ' playing' : ''}${isOn && st && st.paused ? ' paused' : ''}" data-sid="${esc(sid)}" data-idx="${idx}" role="button" tabindex="0">
                <div class="song-art-wrap">
                  ${m.artwork ? `<img class="song-art" src="${esc(m.artwork)}" alt="" loading="lazy">` : '<div class="song-art ph">♪</div>'}
                  <span class="song-play-ic">${m.previewUrl ? '▶' : '↗'}</span>
                </div>
                <div class="song-meta">
                  <b>${esc(m.title)}</b>
                  <span class="song-sub">${esc(m.artist || '아티스트 미상')}</span>
                  ${m.note ? `<span class="song-note">"${esc(m.note)}"</span>` : ''}
                </div>
                <a class="song-yt" href="${ytLink(m.title, m.artist)}" target="_blank" rel="noopener" title="YouTube에서 풀곡 듣기">YT ↗</a>
              </div>`;
            }).join('')}</div>` : `<div class="soon" style="padding:28px 10px"><p>아직 추천곡이 없어요</p><p class="muted">위에서 첫 번째 노래를 추천하면 바로 플레이리스트에 올라가요!</p></div>`}`;

          $('mAddBtn').onclick = () => { showForm = !openForm; picked = null; draw(); };

          body.querySelectorAll('.song-card').forEach(card => {
            const run = () => {
              const song = list[Number(card.dataset.idx)];
              if (!song) return;
              if (!song.id) song.id = card.dataset.sid;
              playAt(song);
            };
            card.onclick = (e) => { if (e.target.closest('.song-yt')) return; run(); };
            card.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); run(); } };
          });

          if (openForm && $('rTitle')) {
            const runSearch = (q) => {
              const box = $('rSug');
              if (!box) return;
              if (q.length < 2) { box.classList.add('hidden'); box.innerHTML = ''; return; }
              fetch('/api/guestbook?kind=search&q=' + encodeURIComponent(q))
                .then(r => r.ok ? r.json() : Promise.reject())
                .then(j => {
                  const items = (j && Array.isArray(j.results)) ? j.results : [];
                  if (!$('rSug')) return;
                  if (!items.length) { box.classList.add('hidden'); box.innerHTML = ''; return; }
                  box.innerHTML = items.map((it, i) => `<button type="button" class="sug-item" data-si="${i}">
                    ${it.artwork ? `<img src="${esc(it.artwork)}" alt="">` : '<span class="ph">♪</span>'}
                    <span><b>${esc(it.title)}</b><em>${esc(it.artist)}</em></span>
                    <i>선택</i>
                  </button>`).join('');
                  box.classList.remove('hidden');
                  box.querySelectorAll('.sug-item').forEach(btn => {
                    btn.onclick = () => {
                      const it = items[Number(btn.dataset.si)];
                      if (!it) return;
                      picked = it;
                      $('rTitle').value = it.title;
                      $('rArtist').value = it.artist;
                      box.classList.add('hidden');
                      Sound.sfx('tap');
                    };
                  });
                })
                .catch(() => {});
            };
            $('rTitle').oninput = (e) => {
              picked = null;
              clearTimeout(searchTimer);
              const q = e.target.value.trim();
              searchTimer = setTimeout(() => runSearch(q), 340);
            };
            $('rSend').onclick = async () => {
              const title = $('rTitle').value.trim(), artist = $('rArtist').value.trim(), note = $('rNote').value.trim();
              if (!title) { $('rErr').textContent = '노래 제목을 적어 주세요.'; $('rTitle').focus(); return; }
              $('rSend').disabled = true; $('rSend').textContent = '올리는 중…';
              try {
                const payload = {
                  kind: 'song', title, artist, message: note, website: $('rTrap').value,
                  previewUrl: picked && picked.title === title ? picked.previewUrl : '',
                  artwork: picked && picked.title === title ? picked.artwork : '',
                };
                const r = await fetch('/api/guestbook', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) });
                if (r.status === 429) throw Object.assign(new Error('slow'), { code: 'slow' });
                if (!r.ok) throw new Error('server');
                const res = await r.json().catch(() => ({}));
                const added = (res && res.song) || { id: 'local-' + Date.now(), title, artist, note, artwork: payload.artwork, previewUrl: payload.previewUrl, at: new Date().toISOString() };
                list = songListCache = [added, ...list.filter(x => x.id !== added.id)].slice(0, 40);
                store.set('yd.songsCache', JSON.stringify(list));
                showForm = false; picked = null;
                toast('플레이리스트에 바로 올라갔어요! 🎵');
                draw();
                if (added.previewUrl) playAt(added);
              } catch (e) {
                $('rSend').disabled = false; $('rSend').textContent = '추천곡 바로 올리기';
                $('rErr').innerHTML = e.code === 'slow' ? '조금 뒤에 다시 보내 주세요. (1분에 한 번)' : '지금은 서버에 연결할 수 없어요. <button class="link" id="rMail">메일로 보내기</button>';
                if ($('rMail')) $('rMail').onclick = () => openApp('mail');
              }
            };
          }
        }
        updateNowBar();
      };

      this._unsub = Sound.onSongChange(() => {
        if (currentApp === 'music') updateNowBar();
      });
      draw();
      fetchSongs(true);
    },
  },

  light: {
    name: '손전등', desc: '화면을 밝게 켜기', color: '#2c2c2e', fg: '#ffd60a',
    svg: ICONS.light,
    render(b) {
      let on = false;
      const draw = () => {
        b.innerHTML = `<div class="torch${on ? ' on' : ''}"><button id="tBtn">${on ? '끄기' : '켜기'}</button><p>${on ? '화면이 손전등이 됐어요' : '버튼을 누르면 화면이 밝아져요'}</p></div>`;
        $('tBtn').onclick = () => { on = !on; draw(); };
      };
      draw();
    },
  },

  guest: {
    name: '방명록', desc: '나에게 한마디 남기기', color: '#11a36a', fg: '#fff',
    svg: ICONS.guest,
    render(b) {
      const sent = () => { try { return JSON.parse(store.get('yd.gbSent') || '[]'); } catch { return []; } };
      const draw = () => {
        const mine = sent();
        b.innerHTML = `<div class="gb-hero"><b>방명록</b><p>하고 싶은 말을 남겨 주세요. 남긴 글은 <b>주인만</b> 볼 수 있어요.</p></div>
          <label class="field">이름 (선택)<input id="gbName" maxlength="20" placeholder="익명"></label>
          <label class="field">남길 말<textarea id="gbMsg" maxlength="500" placeholder="응원, 피드백, 아무 말이나 좋아요"></textarea></label>
          <input id="gbTrap" class="trap" tabindex="-1" autocomplete="off" aria-hidden="true">
          <div class="gb-meta"><span class="err" id="gbErr"></span><span class="muted" id="gbCount">0 / 500</span></div>
          <button class="btn" id="gbSend">남기기</button>
          ${mine.length ? `<p class="section">내가 남긴 글</p>${mine.map(m => `<div class="gb-card"><p>${esc(m.message).replace(/\n/g, '<br>')}</p><span class="muted">${esc(m.name)} · ${new Date(m.at).toLocaleDateString('ko-KR')}</span></div>`).join('')}` : ''}`;
        $('gbMsg').oninput = () => { $('gbCount').textContent = `${$('gbMsg').value.length} / 500`; $('gbErr').textContent = ''; };
        $('gbSend').onclick = send;
      };
      async function send() {
        const name = $('gbName').value.trim().slice(0, 20), message = $('gbMsg').value.trim();
        if (!message) { $('gbErr').textContent = '한 글자 이상 적어 주세요.'; $('gbMsg').focus(); return; }
        $('gbSend').disabled = true; $('gbSend').textContent = '보내는 중…';
        try {
          // 서버: functions/api/guestbook.js (Cloudflare Pages Functions + KV)
          const r = await fetch('/api/guestbook', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name, message, website: $('gbTrap').value }) });
          if (r.status === 429) throw Object.assign(new Error('slow'), { code: 'slow' });
          if (!r.ok) throw new Error('server');
          const l = sent(); l.unshift({ name: name || '익명', message, at: Date.now() }); store.set('yd.gbSent', JSON.stringify(l.slice(0, 20)));
          draw(); toast('잘 전달됐어요. 고마워요!');
        } catch (e) {
          $('gbSend').disabled = false; $('gbSend').textContent = '남기기';
          $('gbErr').innerHTML = e.code === 'slow' ? '조금 뒤에 다시 남겨 주세요. (1분에 한 번)' : '지금은 방명록에 연결할 수 없어요. <button class="link" id="gbMail">메일로 보내기</button>';
          if ($('gbMail')) $('gbMail').onclick = () => openApp('mail');
        }
      }
      draw();
    },
  },

  food: FOOD_APP,
  chat: CHAT_APP,

  help: {
    name: '도움말', desc: '저장 안내', color: '#af52de', fg: '#fff',
    svg: ICONS.help,
    render(b) {
      b.innerHTML = `<div class="box"><h3>저장</h3><p>게임 기록, 코인, 인형 도감, 메모, 방명록에 내가 남긴 글 목록은 이 브라우저에만 저장돼요. 방명록 글 자체는 주인에게 전달돼요.</p><p>다른 기기나 다른 브라우저에서는 처음 상태로 보이고, 시크릿 창은 닫으면 지워져요.</p></div>`;
    },
  },
};

// 인형뽑기에서 뽑은 인형을 게임 캐릭터로 고른다
function avatarRow() {
  const av = Dolls.avatar(), owned = Dolls.list.filter(p => Dolls.owned()[p.id]);
  return `<div class="avatar-row"><div class="av">${av ? Dolls.svg(av, true) : '<span>기본</span>'}</div>
      <div><b>내 캐릭터: ${av ? av.name : '기본'}</b><span class="muted">${av ? `고유 효과: ${av.fxName} · 12종 게임 적용` : '장착 시 12종 게임에 고유 효과 적용'}</span></div><button id="avPick">바꾸기</button></div>
    <div class="av-list hidden" id="avList">${owned.length
      ? `<button data-av="" class="${av ? '' : 'on'}"><span>기본</span></button>` + owned.map(p => `<button data-av="${p.id}" class="${av && av.id === p.id ? 'on' : ''}">${Dolls.svg(p, true)}<span>${p.name}</span></button>`).join('')
      : `<p>인형뽑기에서 인형을 뽑으면 캐릭터로 쓸 수 있어요.</p><button class="btn" id="avGo">인형뽑기 하러 가기</button>`}</div>`;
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
      const total = Mini.GAMES.length * 3, got = Mini.totalMedals(), pct = total ? Math.round(got / total * 100) : 0;
      const dollCnt = window.Dolls ? Object.keys(Dolls.owned()).length : 0, dollTot = window.Dolls ? Dolls.list.length : 13;
      const av = window.Dolls && Dolls.avatar();
      const badge = av ? `<span class="w-av">${Dolls.svg(av, true)}</span>` : `<span class="w-ic"><svg viewBox="0 0 24 24" fill="none"><path d="M7 4h10v5a5 5 0 0 1-10 0V4Z" fill="#ffd60a"/><path d="M7 6H4a2 2 0 0 0 2 4h1M17 6h3a2 2 0 0 1-2 4h-1M12 14v4M9 19h6" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg></span>`;
      return `<button class="widget dark game-w" id="wGame" aria-label="게임 열기">
        <div class="w-top"><span>게임 ${Mini.GAMES.length}종</span>${badge}</div>
        <div class="w-mid"><b class="w-big">${got}<small>/${total}</small></b><span class="w-pct">${pct}%</span></div>
        <div class="w-prog"><i style="width:${pct}%"></i></div>
        <div class="w-chips"><span>🪙 ${Mini.coins()}</span><span>도감 ${dollCnt}/${dollTot}</span></div></button>`;
    },
    bind: () => { $('wGame').onclick = () => openApp('game'); },
  },
];

renderLock();
show('lock');
