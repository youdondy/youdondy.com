/* 날씨 그림: 크레파스로 그린 느낌의 SVG. 하늘 색은 기온, 큰 그림은 날씨, 땅 위 소품은 기온으로 정한다 */
function wxScene(w) {
  const t = w.t, L = w.label;
  const rainy = /비|소나기|뇌우/.test(L), snowy = L === '눈', cloudy = L === '구름' || rainy || snowy, foggy = L === '안개', storm = L === '뇌우';
  // 하늘: 추울수록 파랗고, 더울수록 노을빛. 비·눈이면 잿빛
  const sky = rainy || storm ? ['#9aa8b8', '#c9d3dd'] : snowy ? ['#c8d8ea', '#eef4fa']
    : t <= 0 ? ['#a9d4ff', '#e3f1ff'] : t < 12 ? ['#8fd0ff', '#e6f6ff'] : t < 24 ? ['#7cc8ff', '#fff6dc'] : ['#ffb26b', '#fff0c2'];
  const ground = snowy || t <= 0 ? '#ffffff' : t < 12 ? '#c9a46a' : '#7ed36a';
  const id = 'cr' + Math.floor(Math.random() * 1e6);
  const F = `filter="url(#${id})"`;
  const S = (d, c, wd) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${wd || 6}" stroke-linecap="round" stroke-linejoin="round" ${F}/>`;
  const B = (d, c) => `<path d="${d}" fill="${c}" ${F}/>`;
  const C = (cx, cy, r, c) => B(`M${cx - r} ${cy} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0`, c);
  const cloud = (x, y, s, c) => S(`M${x} ${y} a${16 * s} ${16 * s} 0 0 1 ${30 * s} ${-14 * s} a${20 * s} ${20 * s} 0 0 1 ${38 * s} ${4 * s} a${14 * s} ${14 * s} 0 0 1 ${6 * s} ${26 * s} h${-74 * s} a${10 * s} ${10 * s} 0 0 1 0 ${-16 * s}z`, c === '#ffffff' ? '#b8c6d6' : '#5d6874', 3) + B(`M${x} ${y} a${16 * s} ${16 * s} 0 0 1 ${30 * s} ${-14 * s} a${20 * s} ${20 * s} 0 0 1 ${38 * s} ${4 * s} a${14 * s} ${14 * s} 0 0 1 ${6 * s} ${26 * s} h${-74 * s} a${10 * s} ${10 * s} 0 0 1 0 ${-16 * s}z`, c)
    + S(`M${x + 6 * s} ${y + 12 * s} h${60 * s}`, 'rgba(0,0,0,.08)', 4);
  let art = '';
  // 해
  if (!rainy && !snowy && !foggy) {
    const sx = cloudy ? 210 : 150, sy = cloudy ? 58 : 70, r = cloudy ? 26 : 34;
    art += B(`M${sx - r} ${sy} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0`, t >= 24 ? '#ff8a00' : '#ffd23f');
    for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5; art += S(`M${sx + Math.cos(a) * (r + 8)} ${sy + Math.sin(a) * (r + 8)} L${sx + Math.cos(a) * (r + 20)} ${sy + Math.sin(a) * (r + 20)}`, '#ffb000', 5); }
  }
  if (cloudy) art += cloud(rainy || snowy ? 70 : 60, 78, 1.5, rainy || storm ? '#7d8894' : '#ffffff') + (rainy || snowy ? '' : cloud(150, 96, 0.9, '#ffffff'));
  if (foggy) for (let k = 0; k < 5; k++) art += S(`M${30 + (k % 2) * 30} ${50 + k * 22} h${200 - (k % 2) * 40}`, '#e8eef4', 10);
  if (rainy) {
    let drops = '';
    for (let k = 0; k < 14; k++) drops += S(`M${70 + (k * 37) % 150} ${120 + (k * 23) % 50} l-6 14`, '#3a8de0', 4);
    art += `<g>${drops}<animateTransform attributeName="transform" type="translate" values="0 -10; -4 6" dur=".5s" repeatCount="indefinite"/></g>`;
  }
  if (snowy) {
    let flakes = '';
    for (let k = 0; k < 12; k++) { const x = 60 + (k * 41) % 170, y = 118 + (k * 29) % 56; flakes += S(`M${x - 5} ${y} h10 M${x} ${y - 5} v10 M${x - 4} ${y - 4} l8 8 M${x + 4} ${y - 4} l-8 8`, '#ffffff', 2.5); }
    art += `<g>${flakes}<animateTransform attributeName="transform" type="translate" values="0 -8; 3 8" dur="2s" repeatCount="indefinite"/></g>`;
  }
  if (storm) art += B('M150 110 l-16 28 h14 l-10 26 l28 -36 h-14 l10 -18z', '#ffd23f');
  // 땅
  art += B('M0 170 Q75 150 150 168 T300 160 V200 H0z', ground);
  // 기온 소품
  if (t <= 4) {   // 눈사람
    const O = (cx, cy, r) => S(`M${cx - r} ${cy} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0`, '#8fa6c4', 3);
    art += C(232, 174, 18, '#ffffff') + O(232, 174, 18) + C(232, 146, 12, '#ffffff') + O(232, 146, 12)
      + S('M228 143 h0 M236 143 h0', '#333', 4) + B('M232 147 l12 2 -12 2z', '#ff8a00')
      + S('M221 157 q11 5 22 0', '#e5533c', 6) + S('M214 170 l-16 -10 M250 170 l16 -10', '#7a5230', 4);
  } else if (t < 17) {   // 단풍나무
    art += S('M246 188 V142', '#7a5230', 8) + C(246, 126, 24, t < 10 ? '#ff7a3c' : '#ffb13c')
      + B('M210 186 l5 -6 5 6 -5 4z', '#ff5a2c') + B('M262 180 l5 -6 5 6 -5 4z', '#ffb13c');
  } else if (t < 28) {   // 꽃
    for (const [x, c] of [[214, '#ff5c8a'], [240, '#ffd23f'], [266, '#a26bff']]) art += S(`M${x} 186 V164`, '#3aa64a', 4) + B(`M${x - 8} 160 a8 8 0 1 0 16 0 a8 8 0 1 0 -16 0`, c) + B(`M${x - 3} 160 a3 3 0 1 0 6 0 a3 3 0 1 0 -6 0`, '#fff3a0');
  } else {   // 녹는 아이스크림
    art += B('M226 150 l12 38 l12 -38z', '#e0a35a') + S('M230 160 l16 0 M233 170 l10 0', '#b97a3a', 3)
      + B('M224 150 a14 14 0 0 1 28 0 q-2 6 -4 2 q-3 8 -6 1 q-4 6 -6 0 q-4 5 -6 -1 q-4 3 -6 -2z', '#ffb3d1') + C(238, 136, 4, '#e5533c');
  }
  return `<svg viewBox="0 0 300 200" class="wx-art" role="img" aria-label="${L}, ${t}도">
    <defs>
      <linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient>
      <filter id="${id}" filterUnits="userSpaceOnUse" x="0" y="0" width="300" height="200">
        <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3" result="n"/>
        <feDisplacementMap in="SourceGraphic" in2="n" scale="5" xChannelSelector="R" yChannelSelector="G" result="d"/>
        <feTurbulence type="fractalNoise" baseFrequency="1.8" numOctaves="1" seed="7" result="g"/>
        <feColorMatrix in="g" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.1 1.45" result="ga"/>
        <feComposite in="d" in2="ga" operator="in"/>
      </filter>
    </defs>
    <rect width="300" height="200" fill="url(#${id}s)"/>
    ${S('M14 30 q40 -8 80 4', 'rgba(255,255,255,.35)', 10)}
    ${art}
  </svg>`;
}
