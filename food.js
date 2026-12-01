/* 메뉴 추천: 점심/저녁과 음식 종류를 고르고, 돌아가는 다트판에 다트를 던져 메뉴를 정한다 */
const FOOD_APP = (() => {
  // 때: L 점심, D 저녁, B 둘 다
  const MENU = {
    한식: [['김치찌개', 'B'], ['된장찌개', 'B'], ['순두부찌개', 'B'], ['부대찌개', 'B'], ['비빔밥', 'L'], ['제육볶음', 'B'], ['불고기', 'B'],
      ['돼지국밥', 'B'], ['순대국', 'B'], ['뼈해장국', 'B'], ['갈비탕', 'B'], ['설렁탕', 'L'], ['냉면', 'L'], ['칼국수', 'L'], ['수제비', 'L'],
      ['백반', 'L'], ['김치볶음밥', 'L'], ['쌈밥', 'L'], ['삼계탕', 'L'], ['비빔국수', 'L'], ['낙지볶음', 'B'], ['닭갈비', 'D'], ['삼겹살', 'D'],
      ['보쌈', 'D'], ['족발', 'D'], ['찜닭', 'D'], ['감자탕', 'D'], ['곱창', 'D'], ['닭볶음탕', 'D'], ['갈비찜', 'D'], ['아귀찜', 'D'],
      ['해물파전', 'D'], ['치킨', 'D'], ['소갈비', 'D']],
    중식: [['짜장면', 'L'], ['짬뽕', 'B'], ['볶음밥', 'L'], ['잡채밥', 'L'], ['마파두부밥', 'L'], ['울면', 'L'], ['마라탕', 'B'], ['딤섬', 'B'],
      ['탕수육', 'D'], ['마라샹궈', 'D'], ['깐풍기', 'D'], ['유린기', 'D'], ['양장피', 'D'], ['꿔바로우', 'D'], ['고추잡채', 'D'], ['훠궈', 'D'], ['양꼬치', 'D']],
    일식: [['초밥', 'B'], ['라멘', 'B'], ['돈카츠', 'L'], ['우동', 'L'], ['규동', 'L'], ['사케동', 'L'], ['가츠동', 'L'], ['텐동', 'L'], ['소바', 'L'],
      ['회덮밥', 'L'], ['카레라이스', 'L'], ['장어덮밥', 'B'], ['샤브샤브', 'D'], ['스키야키', 'D'], ['오코노미야키', 'D'], ['야키토리', 'D'], ['모둠회', 'D']],
    양식: [['파스타', 'B'], ['피자', 'B'], ['햄버거', 'B'], ['수제버거', 'B'], ['리조또', 'B'], ['샐러드', 'L'], ['포케', 'L'], ['샌드위치', 'L'],
      ['브런치', 'L'], ['오므라이스', 'L'], ['함박스테이크', 'L'], ['그라탕', 'L'], ['스테이크', 'D'], ['바비큐 립', 'D'], ['감바스', 'D']],
    분식: [['떡볶이', 'B'], ['김밥', 'L'], ['라면', 'L'], ['순대', 'B'], ['튀김', 'B'], ['쫄면', 'L'], ['라볶이', 'L'], ['어묵', 'B'], ['만두', 'B'],
      ['컵밥', 'L'], ['주먹밥', 'L'], ['돈가스', 'L']],
    아시안: [['쌀국수', 'L'], ['분짜', 'L'], ['반미', 'L'], ['월남쌈', 'B'], ['팟타이', 'B'], ['카오팟', 'L'], ['나시고렝', 'L'], ['미고렝', 'L'],
      ['인도 커리', 'B'], ['탄두리치킨', 'D'], ['똠얌꿍', 'D'], ['푸팟퐁커리', 'D'], ['케밥', 'L'], ['타코', 'B'], ['부리토', 'L']],
  };
  const KINDS = ['전체', ...Object.keys(MENU)];
  const COLORS = ['#ff6b4a', '#ffd60a', '#34c759', '#3a9bff', '#af52de', '#ff9f0a', '#5ac8fa', '#ff2d55'];
  const MAX = 8, R = 130, C = 150;   // 최대 칸 수, 다트판 반지름, 중심 (메뉴가 적으면 칸도 줄어든다)

  let meal = new Date().getHours() < 16 ? 'L' : 'D', kind = '전체', items = [], angle = 0, speed = 0.6, raf = null, flying = false, last = 0;

  function pool() {
    const list = [];
    (kind === '전체' ? Object.keys(MENU) : [kind]).forEach(k => MENU[k].forEach(([name, when]) => { if (when === 'B' || when === meal) list.push({ name, kind: k }); }));
    return list;
  }
  function shuffle() {
    const p = pool().sort(() => Math.random() - 0.5);
    items = p.slice(0, MAX);
  }
  const pt = (a, r) => [C + r * Math.cos(a), C + r * Math.sin(a)];
  function boardSvg() {
    const step = Math.PI * 2 / items.length;
    return items.map((it, i) => {
      const a0 = i * step - Math.PI / 2, a1 = a0 + step, mid = a0 + step / 2;
      const [x0, y0] = pt(a0, R), [x1, y1] = pt(a1, R), [tx, ty] = pt(mid, R * 0.64);
      const deg = mid * 180 / Math.PI + 90;
      return `<g class="sector" data-i="${i}"><path d="M${C} ${C} L${x0} ${y0} A${R} ${R} 0 0 1 ${x1} ${y1} Z" fill="${COLORS[i]}"/>
        <text x="${tx}" y="${ty}" transform="rotate(${deg} ${tx} ${ty})" text-anchor="middle" dominant-baseline="middle">${it.name}</text></g>`;
    }).join('') + `<circle cx="${C}" cy="${C}" r="${R}" fill="none" stroke="#1c1c1e" stroke-width="4"/>
      <circle cx="${C}" cy="${C}" r="16" fill="#fff" stroke="#1c1c1e" stroke-width="3"/><circle cx="${C}" cy="${C}" r="6" fill="#e5533c"/>`;
  }

  function render(b) {
    shuffle();
    b.innerHTML = `<div class="seg big" id="fMeal"><button data-m="L">점심</button><button data-m="D">저녁</button></div>
      <div class="chips" id="fKind">${KINDS.map(k => `<button data-k="${k}">${k}</button>`).join('')}</div>
      <div class="dart-wrap"><svg viewBox="0 0 300 330" class="dart-board" id="fBoard">
        <g id="fSpin">${boardSvg()}</g>
        <g id="fDart" class="dart"><line x1="0" y1="6" x2="0" y2="34" stroke="#1c1c1e" stroke-width="3"/><path d="M0 0 L3 8 L-3 8 Z" fill="#1c1c1e"/><path d="M0 28 L-7 40 L0 36 L7 40 Z" fill="#e5533c"/></g>
      </svg></div>
      <div id="fResult" class="food-result hidden"></div>
      <div class="two"><button class="btn" id="fThrow">다트 던지기</button><button class="btn line" id="fShuffle">메뉴 섞기</button></div>`;
    const sync = () => {
      b.querySelectorAll('#fMeal button').forEach(x => x.classList.toggle('on', x.dataset.m === meal));
      b.querySelectorAll('#fKind button').forEach(x => x.classList.toggle('on', x.dataset.k === kind));
    };
    const reset = () => { shuffle(); $('fSpin').innerHTML = boardSvg(); ready(); sync(); };
    b.querySelectorAll('#fMeal button').forEach(x => { x.onclick = () => { if (flying) return; meal = x.dataset.m; reset(); }; });
    b.querySelectorAll('#fKind button').forEach(x => { x.onclick = () => { if (flying) return; kind = x.dataset.k; reset(); }; });
    $('fShuffle').onclick = () => { if (!flying) reset(); };
    $('fThrow').onclick = throwDart;
    $('fBoard').onclick = throwDart;
    sync();
    ready();
  }

  // 다트를 손에 쥔 상태로 되돌리고 다트판을 다시 돌린다
  function ready() {
    stuck = null; settled = false; flying = false;
    $('fResult').classList.add('hidden');
    document.querySelectorAll('#fSpin .sector').forEach(s => s.classList.remove('dim'));
    $('fThrow').textContent = '다트 던지기';
    placeDart(150, HAND, 1);
    speed = 0.6;
    cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(spin);
  }

  const HAND = 284;   // 던지기 전 다트 끝 위치
  function placeDart(x, y, s) { $('fDart').setAttribute('transform', `translate(${x} ${y}) scale(${s})`); }

  let stuck = null, settled = false;   // 꽂힌 위치 (다트판 기준 좌표), 다 멈췄는지
  function spin(t) {
    const dt = Math.max(0, Math.min(0.05, (t - last) / 1000)); last = t;
    angle += speed * dt * 2 * Math.PI;
    $('fSpin').setAttribute('transform', `rotate(${angle * 180 / Math.PI} ${C} ${C})`);
    if (stuck) {
      const a = stuck.a + angle, [x, y] = pt(a, stuck.r);
      placeDart(x, y, 0.75);
      speed *= Math.pow(0.35, dt);              // 서서히 멈춘다
      if (speed < 0.02) { speed = 0; showResult(); return; }
    }
    raf = requestAnimationFrame(spin);
  }

  function throwDart() {
    if (flying || (stuck && !settled)) return;
    if (settled) ready();
    flying = true; Sound.sfx('dart');
    $('fThrow').textContent = '날아가는 중…';
    // 다트판 안쪽 아무 곳 (가운데 원은 피함)
    const r = 28 + Math.random() * (R - 40), a = -Math.PI / 2 + (Math.random() - 0.5) * 1.6;
    const [tx, ty] = pt(a, r);
    const t0 = performance.now(), D = 380;
    const fly = (t) => {
      const k = Math.min(1, (t - t0) / D), e = 1 - Math.pow(1 - k, 2);
      placeDart(150 + (tx - 150) * e, HAND + (ty - HAND) * e, 1 - 0.25 * e);
      if (k < 1) return requestAnimationFrame(fly);
      stuck = { a: a - angle, r }; Sound.sfx('thud');
      flying = false;
    };
    requestAnimationFrame(fly);
  }

  function showResult() {
    const step = Math.PI * 2 / items.length;
    let a = (stuck.a + Math.PI / 2) % (Math.PI * 2); if (a < 0) a += Math.PI * 2;
    const i = Math.floor(a / step) % items.length, it = items[i];
    document.querySelectorAll('#fSpin .sector').forEach(s => s.classList.toggle('dim', Number(s.dataset.i) !== i));
    settled = true; Sound.sfx('coin');
    const r = $('fResult');
    r.innerHTML = `<span class="muted">${meal === 'L' ? '오늘 점심은' : '오늘 저녁은'}</span><b>${it.name}</b><span class="chip">${it.kind}</span>
      <a class="btn" href="https://map.naver.com/p/search/${encodeURIComponent(it.name + ' 맛집')}" target="_blank" rel="noopener">근처 ${it.name} 맛집 찾기</a>`;
    r.classList.remove('hidden');
    $('fThrow').textContent = '다시 던지기';
  }

  return {
    name: '메뉴 추천', desc: '점심·저녁 뭐 먹지?', color: '#ff9500', fg: '#fff',
    svg: '<path d="M7 3v8a2 2 0 0 0 2 2v8M7 3v5M11 3v8a2 2 0 0 1-2 2"/><path d="M17 21V3c-2 1.5-3 4-3 7 0 2 1 3 3 3"/>',
    render,
    // 챗GTP가 메뉴를 추천할 때 쓴다
    randomMenu() { const ks = Object.keys(MENU), k = ks[Math.floor(Math.random() * ks.length)], m = MENU[k][Math.floor(Math.random() * MENU[k].length)]; return { name: m[0], kind: k }; },
    close() { cancelAnimationFrame(raf); stuck = null; settled = false; flying = false; },
  };
})();
