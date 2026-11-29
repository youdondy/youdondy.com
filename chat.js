/* 챗GDP: 생성형 AI처럼 보이지만 정해진 문장만 고르는 깡통 챗봇. 운세를 봐 주고, 경제 용어를 쉽게 풀어 준다.
   운세는 날짜로 정해져서 같은 날 다시 물어도 같은 결과가 나온다 */
const CHAT_APP = (() => {
  const pick = (arr, r) => arr[Math.floor(r * arr.length) % arr.length];
  // 날짜 + 운세 종류 + 방문자마다 고정된 값으로 만드는 난수
  function seeded(key) {
    let seed = 0;
    try { seed = Number(localStorage.getItem('yd.chatSeed')) || 0; if (!seed) { seed = Math.floor(Math.random() * 1e9); localStorage.setItem('yd.chatSeed', seed); } } catch {}
    let h = 2166136261 ^ seed;
    for (const ch of new Date().toDateString() + key) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
    return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 10000) / 10000; };
  }

  const TOPICS = {
    today: { label: '오늘의 운세', title: '오늘의 운세',
      good: ['오늘은 뭘 해도 술술 풀리는 날이에요.', '기다리던 연락이 올 수 있어요. 알림을 켜 두세요.', '작은 도전이 큰 칭찬으로 돌아오는 날이에요.'],
      mid: ['무난한 하루예요. 평소 하던 대로만 해도 충분해요.', '오전엔 느려도 오후에 속도가 붙어요.', '큰 일은 없지만 소소하게 웃을 일이 생겨요.'],
      bad: ['서두르면 꼬이기 쉬운 날이에요. 한 박자 쉬어 가세요.', '말 한마디만 조심하면 무사히 지나가요.', '충전기를 꼭 챙기세요. 오늘은 배터리가 운을 좌우합니다.'] },
    love: { label: '연애운', title: '연애운',
      good: ['눈이 자주 마주치는 사람이 있다면 오늘이 기회예요.', '먼저 연락하면 좋은 답이 올 확률이 높아요.', '연인과는 사소한 칭찬 한마디가 큰 힘이 돼요.'],
      mid: ['급하게 마음을 표현하기보다 천천히 다가가는 게 좋아요.', '새로운 인연보다 지금 곁의 사람에게 집중해 보세요.', '단톡방에서의 한마디가 생각보다 오래 기억돼요.'],
      bad: ['오늘은 밀당보다 휴식이 필요해요.', '읽씹에 너무 의미 두지 마세요. 그냥 바쁜 거예요.', '감정적인 답장은 한 시간만 미뤄 보세요.'] },
    money: { label: '금전운', title: '금전운',
      good: ['생각지 못한 작은 돈이 들어올 수 있어요.', '미뤄 둔 정산을 오늘 하면 이득을 봐요.', '오늘 산 물건은 오래 잘 쓰게 돼요.'],
      mid: ['지갑은 무난해요. 대신 배달비를 조심하세요.', '충동구매만 참으면 평온한 하루예요.', '할인 쿠폰을 한 번 더 확인해 보세요.'],
      bad: ['오늘은 장바구니에만 담고 결제는 내일 하세요.', '빌려준 돈 얘기는 다음으로 미루는 게 좋아요.', '커피 한 잔 값이라도 아끼면 운이 돌아와요.'] },
    work: { label: '학업·일 운', title: '학업·일 운',
      good: ['집중력이 최고인 날이에요. 어려운 일부터 해치우세요.', '발표나 면접이 있다면 자신 있게 가도 좋아요.', '오늘 배운 건 머리에 오래 남아요.'],
      mid: ['할 일 목록을 세 개로 줄이면 다 끝낼 수 있어요.', '점심 이후가 진짜 시작이에요.', '혼자 끙끙대지 말고 한 번 물어보세요.'],
      bad: ['오늘은 새 일보다 마무리에 집중하세요.', '마감 시간을 한 번 더 확인하세요.', '저장 버튼을 자주 누르세요. 진심입니다.'] },
  };
  // 경제 용어: [이름, 찾을 낱말들, 쉬운 설명, 예시]
  const TERMS = [
    ['GDP', ['gdp', '국내총생산'], '한 나라 안에서 1년 동안 새로 만들어 낸 물건과 서비스의 값을 모두 더한 거예요. 나라의 1년 매출 같은 숫자예요.', '빵집이 빵을 구워 팔면 GDP에 들어가요. 중고 거래는 새로 만든 게 아니라서 빠져요.'],
    ['경제성장률', ['성장률'], 'GDP가 작년보다 몇 % 늘었는지예요. 물가가 오른 효과는 빼고 계산해요.', '작년보다 빵을 더 많이 만들었으면 성장, 값만 올랐으면 성장이 아니에요.'],
    ['소비자물가지수(CPI)', ['cpi', '소비자물가', '물가지수', '물가'], '사람들이 자주 사는 물건과 서비스를 장바구니에 담아, 그 값이 얼마나 변했는지 보는 숫자예요. 매달 발표돼요.', '"물가 3% 상승"은 작년에 100원이던 장바구니가 103원이 됐다는 뜻이에요.'],
    ['인플레이션', ['인플레'], '물가가 계속 오르는 거예요. 같은 만 원으로 살 수 있는 게 줄어드니 돈의 가치가 떨어지는 셈이에요.', '떡볶이 1인분이 3천 원에서 5천 원이 됐다면 그사이 인플레이션이 있었던 거예요.'],
    ['디플레이션', ['디플레'], '물가가 계속 내리는 거예요. 좋아 보이지만 "더 싸지면 사야지" 하고 다들 소비를 미루면 기업 매출이 줄고 경기가 나빠질 수 있어요.', '다음 달에 더 싸질 걸 알면 오늘은 안 사게 되죠.'],
    ['스태그플레이션', ['스태그'], '경기는 나쁜데 물가는 오르는 조합이에요. 침체(stagnation)와 인플레이션을 합친 말이에요.', '월급은 그대로인데 장바구니 값만 오르는 상황이에요.'],
    ['기준금리', ['금리', '한국은행'], '중앙은행(우리나라는 한국은행)이 정하는 기준 이자율이에요. 이게 오르면 대출·예금 이자도 따라 올라 사람들이 돈을 덜 쓰고, 물가가 진정되는 효과가 있어요.', '금리가 오르면 대출 이자가 늘어서 큰 지출을 미루게 돼요.'],
    ['환율', ['원달러', '달러'], '다른 나라 돈과 바꾸는 비율이에요. 원/달러 환율이 1,400원이면 1달러를 사는 데 1,400원이 들어요.', '환율이 오르면 해외여행·직구는 비싸지고, 물건을 외국에 파는 수출 기업은 유리해져요.'],
    ['실업률', ['실업'], '일할 생각과 능력이 있는데 일자리를 못 구한 사람의 비율이에요. 일할 생각이 없는 사람(학생 등)은 계산에서 빠져요.', '구직 활동을 하던 사람이 포기하면 오히려 실업률이 내려가기도 해요.'],
    ['경상수지', ['경상'], '우리나라가 외국과 물건·서비스를 사고팔고 투자해서 번 돈에서 쓴 돈을 뺀 거예요. 플러스면 흑자, 마이너스면 적자예요.', '수출도 잘하고 해외 투자 배당도 많이 받으면 흑자가 커져요.'],
    ['무역수지', ['무역'], '수출한 금액에서 수입한 금액을 뺀 거예요. 경상수지 중 "물건" 부분을 본다고 생각하면 돼요.', '반도체를 많이 팔고 기름을 적게 사면 흑자가 나요.'],
    ['국채', ['채권'], '나라가 돈을 빌리면서 써 주는 차용증이에요. 나라가 갚는 거라 비교적 안전한 투자로 여겨져요.', '만기까지 들고 있으면 정해진 이자와 원금을 돌려받아요.'],
    ['채권 금리와 가격', ['채권가격', '채권금리'], '채권 가격과 금리는 시소처럼 반대로 움직여요.', '새 채권 이자가 높아지면, 이자가 낮은 옛날 채권은 인기가 떨어져 가격이 내려가요.'],
    ['코스피', ['kospi', '코스피지수'], '우리나라 유가증권시장에 상장된 회사들의 주가를 한데 모은 지수예요. 1980년 1월 4일을 100으로 놓고 계산해요.', '코스피 2,500이면 그때보다 시장 전체 몸값이 약 25배라는 뜻이에요.'],
    ['나스닥', ['nasdaq'], '미국 주식시장 중 하나로, 애플·마이크로소프트 같은 기술 기업이 많이 상장돼 있어요.', '뉴스의 "나스닥 지수"는 이 시장 주가의 흐름이에요.'],
    ['PER(주가수익비율)', ['per', '주가수익비율'], '주가를 주당순이익으로 나눈 값이에요. 회사가 버는 돈에 비해 주가가 몇 배인지 보여 줘요.', 'PER 10이면 지금 이익이 그대로일 때 10년 치 이익이 주가와 같다는 뜻이에요.'],
    ['ETF', ['etf', '상장지수펀드'], '지수나 특정 주제를 그대로 따라가는 펀드를 주식처럼 사고팔 수 있게 만든 상품이에요.', '코스피 ETF 하나를 사면 코스피 회사 여러 곳에 조금씩 투자하는 효과가 있어요.'],
    ['양적완화', ['양적'], '중앙은행이 국채 같은 자산을 사들여 시중에 돈을 푸는 정책이에요. 금리를 더 내리기 어려울 때 써요.', '시장에 돈이 많아지면 대출과 투자가 쉬워져요.'],
    ['경기침체', ['리세션', '침체', '불황'], '경제 활동이 한동안 눈에 띄게 줄어드는 거예요. 흔히 실질 GDP가 두 분기 연속 줄면 "기술적 경기침체"라고 불러요.', '가게 손님이 줄고, 회사는 채용을 미루게 돼요.'],
    ['복리', ['복리', '72의법칙'], '이자에 다시 이자가 붙는 방식이에요. 72를 연 이자율로 나누면 돈이 두 배가 되는 대략의 햇수예요(72의 법칙).', '연 6%면 72 ÷ 6 = 약 12년 만에 두 배가 돼요.'],
    ['기회비용', ['기회비용'], '하나를 고르면서 포기한 것 중 가장 좋은 것의 가치예요.', '주말에 알바 대신 놀았다면, 못 번 알바비가 기회비용이에요.'],
    ['시가총액', ['시총'], '주가 × 발행 주식 수예요. 그 회사를 통째로 사려면 대략 얼마가 드는지 보여 줘요.', '주가가 같아도 주식 수가 많으면 시가총액이 더 커요.'],
  ];
  const termHtml = (t) => `<b>${t[0]}</b><br>${t[2]}<br><span class="gtp-ex">예: ${t[3]}</span>`;
  const findTerm = (text) => {
    const s = text.toLowerCase().replace(/\s/g, '');
    return TERMS.find(t => s.includes(t[0].toLowerCase().replace(/\s|\(.*\)/g, '')) || t[1].some(a => s.includes(a)));
  };
  // 실시간 환율 (ExchangeRate-API 무료판, 키 없음, 하루 한 번 갱신)
  let fxCache = null;
  function loadFx() {
    if (fxCache) return Promise.resolve(fxCache);
    return fetch('https://open.er-api.com/v6/latest/USD').then(r => r.json()).then(j => {
      if (j.result !== 'success') throw new Error('fx');
      const k = j.rates.KRW;
      fxCache = { usd: k, jpy: k / j.rates.JPY * 100, eur: k / j.rates.EUR, cny: k / j.rates.CNY, at: new Date(j.time_last_update_unix * 1000) };
      return fxCache;
    });
  }
  const won = (v) => Math.round(v).toLocaleString() + '원';

  const ADVICE = ['물을 자주 마시면 운이 올라가요.', '오늘은 평소와 다른 길로 걸어 보세요.', '오래 연락 못 한 친구에게 안부를 보내 보세요.', '책상 위를 5분만 정리해 보세요.',
    '좋아하는 노래 한 곡으로 하루를 시작해 보세요.', '오늘은 일찍 자는 게 최고의 행운이에요.', '모르는 건 바로 검색하세요. 미루면 잊어요.', '하늘을 한 번 올려다보세요.'];
  const COLORS = ['빨강', '주황', '노랑', '초록', '파랑', '남색', '보라', '분홍', '하양', '검정'];

  function fortune(key) {
    const t = TOPICS[key], r = seeded(key);
    const score = 1 + Math.floor(r() * 5);
    const tier = score >= 4 ? 'good' : score >= 2 ? 'mid' : 'bad';
    const dolls = window.Dolls ? Dolls.list : [], owned = window.Dolls ? Dolls.owned() : {};
    const doll = dolls.length ? pick(dolls, r()) : null;
    const games = Mini.GAMES.filter(g => g.id !== 'climb');
    const game = pick(games, r());
    const lines = [
      `<b>${t.title}</b> ${'★'.repeat(score)}${'☆'.repeat(5 - score)}`,
      pick(t[tier], r()),
      `행운의 색: ${pick(COLORS, r())} · 행운의 숫자: ${1 + Math.floor(r() * 45)}`,
      doll ? `행운의 인형: ${doll.name}${owned[doll.id] ? ' (이미 갖고 있어요!)' : ' (인형뽑기에서 뽑아 보세요)'}` : '',
      `한마디: ${pick(ADVICE, r())}`,
    ].filter(Boolean);
    return { html: lines.join('<br>'), game };
  }

  const GREET = [['안녕하세요! 저는 챗GDP예요.', '무엇이든 물어보세요… 라고 하고 싶지만, 제가 잘하는 건 운세 보기와 경제 용어 쉽게 설명하기예요.'],
    ['반가워요! 챗GDP입니다.', '오늘 운세가 궁금하세요, 아니면 뉴스에 나온 경제 용어가 궁금하세요?'],
    ['어서 오세요. 챗GDP예요.', '이름에 GDP가 들어간 만큼 경제 얘기도 자신 있어요. 운세도 봐 드려요.']];
  const FALLBACK = ['음… 그건 아직 공부 중이에요. 대신 운세는 자신 있어요!', '좋은 질문이네요. 그런데 저는 운세 전문이라서요. 하나 골라 보실래요?',
    '그 질문엔 별자리가 대답을 거부했어요. 운세를 먼저 볼까요?', '제 데이터에 없는 내용이에요. 운세 데이터는 넘치는데!'];
  const HELLO = ['안녕하세요! 오늘 기분은 어떠세요?', '반가워요. 운세 한 번 보고 가세요.', '하이! 오늘의 운세가 준비돼 있어요.'];
  const WHO = ['저는 운세와 경제 용어를 알려 주는 챗GDP예요. 다른 건 잘 몰라요.', '이름이 좀 익숙하죠? GDP예요, GDP. 기분 탓이에요.'];
  const THANKS = ['천만에요! 내일 또 봐 드릴게요.', '도움이 됐다니 다행이에요.'];
  const chips = () => [['오늘의 운세', 'today'], ['경제 용어', 'terms'], ['오늘 환율', 'fx'], ['연애운', 'love'], ['금전운', 'money'], ['학업·일 운', 'work'], ['오늘 뭐 먹지?', 'menu']];

  let log = null;     // 앱을 닫았다 열어도 대화가 남아 있게
  let busy = false;

  function route(text) {
    const s = text.replace(/\s/g, '');
    if (/환율|엔화|유로|위안/.test(s)) return 'fx';
    if (findTerm(text)) return 'term';
    if (/경제|용어|지표/.test(s)) return 'terms';
    if (/연애|사랑|썸|짝사랑|애인|여친|남친/.test(s)) return 'love';
    if (/돈|금전|재물|로또|월급|주식|코인/.test(s)) return 'money';
    if (/공부|시험|학업|일|회사|취업|면접|과제/.test(s)) return 'work';
    if (/운세|오늘|하루/.test(s)) return 'today';
    if (/메뉴|밥|점심|저녁|뭐먹|배고/.test(s)) return 'menu';
    if (/안녕|하이|ㅎㅇ|hello|hi/i.test(s)) return 'hello';
    if (/누구|너뭐|gpt|ai|인공지능/i.test(s)) return 'who';
    if (/고마|감사|ㄳ|땡큐/.test(s)) return 'thanks';
    return 'fallback';
  }

  function render(b) {
    b.innerHTML = `<div class="gtp-head"><b>챗GDP</b><span class="muted">운세 · 경제 용어 쉽게 알려 주는 AI</span></div>
      <div class="gtp-log" id="gLog"></div>
      <div class="gtp-chips" id="gChips"></div>
      <form class="gtp-form" id="gForm"><input id="gIn" maxlength="100" placeholder="챗GDP에게 메시지 보내기" autocomplete="off"><button aria-label="보내기">↑</button></form>
      <p class="gtp-note">운세는 재미로, 경제 설명은 쉽게 줄인 것이니 중요한 결정은 꼭 다시 확인하세요</p>`;
    const logEl = $('gLog');
    const add = (who, html) => { const d = document.createElement('div'); d.className = 'gtp-msg ' + who; d.innerHTML = html; logEl.appendChild(d); logEl.scrollTop = logEl.scrollHeight; return d; };
    const drawChips = () => { $('gChips').innerHTML = chips().map(([l, k]) => `<button data-k="${k}">${l}</button>`).join(''); $('gChips').querySelectorAll('button').forEach(x => { x.onclick = () => ask(x.textContent, x.dataset.k); }); };
    // 생각하는 척 점 세 개를 보여 준 뒤 답한다
    const reply = (htmls, after) => {
      busy = true;
      const dots = add('bot typing', '<i></i><i></i><i></i>');
      setTimeout(() => {
        dots.remove();
        htmls.forEach(h => { add('bot', h); log.push(['bot', h]); });
        busy = false; if (after) after();
      }, 600 + Math.random() * 700);
    };
    function ask(text, key) {
      if (busy) return;
      const safe = esc(text);
      add('me', safe); log.push(['me', safe]);
      key = key || route(text);
      if (TOPICS[key]) {
        const f = fortune(key);
        reply([f.html, `오늘의 추천 게임은 <b>${f.game.name}</b>이에요. <button class="gtp-link" data-game="${f.game.id}">바로 하기</button>`], bindLinks);
      } else if (key === 'terms') {
        reply(['어떤 용어가 궁금하세요? 하나 골라 보세요. 직접 물어봐도 돼요. (예: "인플레이션이 뭐야?")<div class="gtp-terms">' + TERMS.map((t, i) => `<button class="gtp-link" data-term="${i}">${t[0]}</button>`).join('') + '</div>'], bindLinks);
      } else if (key === 'term') {
        reply([termHtml(findTerm(text) || TERMS[0]), '다른 용어도 궁금하면 "경제 용어"를 눌러 보세요.']);
      } else if (key === 'fx') {
        busy = true;
        loadFx().then(f => {
          busy = false;
          reply([`<b>오늘 환율</b><br>1달러 = ${won(f.usd)}<br>100엔 = ${won(f.jpy)}<br>1유로 = ${won(f.eur)}<br>1위안 = ${won(f.cny)}<br><span class="gtp-ex">${f.at.toLocaleDateString('ko-KR')} 기준 · <a href="https://www.exchangerate-api.com" target="_blank" rel="noopener">Rates By Exchange Rate API</a></span>`,
            '환율이 오르면 해외여행·직구는 비싸지고, 수출 기업은 유리해져요.']);
        }).catch(() => { busy = false; reply(['환율 정보를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.']); });
      } else if (key === 'menu') {
        const m = FOOD_APP.randomMenu();
        reply([`음… 오늘은 <b>${m.name}</b>(${m.kind}) 어때요? <button class="gtp-link" data-app="food">다트로 정하기</button>`], bindLinks);
      } else {
        const pool = { hello: HELLO, who: WHO, thanks: THANKS, fallback: FALLBACK }[key];
        reply([pool[Math.floor(Math.random() * pool.length)]]);
      }
    }
    function bindLinks() {
      logEl.querySelectorAll('.gtp-link').forEach(x => {
        x.onclick = () => {
          if (x.dataset.term) return ask(TERMS[x.dataset.term][0], 'term');
          if (x.dataset.game) playGame(x.dataset.game); else openApp(x.dataset.app);
        };
      });
    }
    $('gForm').onsubmit = (e) => { e.preventDefault(); const v = $('gIn').value.trim(); if (!v) return; $('gIn').value = ''; ask(v); };
    drawChips();
    if (!log) {
      log = [];
      reply(GREET[Math.floor(Math.random() * GREET.length)]);
    } else {
      log.forEach(([who, h]) => add(who, h));
      bindLinks();
    }
  }

  return {
    name: '챗GDP', desc: '운세 · 경제 용어', color: '#0d0d0d', fg: '#fff',
    svg: ICONS.chat,
    render,
  };
})();
