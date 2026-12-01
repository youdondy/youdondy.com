/* 앱 아이콘: 실제 폰 아이콘처럼 배경까지 그린 컬러 SVG (60x60). 모양만 보고 무슨 앱인지 알 수 있게 */
const ICONS = (() => {
  const svg = (id, body) => `<svg viewBox="0 0 60 60" class="full">${body.replace(/§/g, id)}</svg>`;
  const lin = (a, b, dir) => `<linearGradient id="g§" x1="0" y1="0" x2="${dir === 'h' ? 1 : 0}" y2="${dir === 'h' ? 0 : 1}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
  const bg = (a, b) => `<defs>${lin(a, b)}</defs><rect width="60" height="60" fill="url(#g§)"/>`;
  return {
    mail: svg('mail', `${bg('#5ac8ff', '#1677ff')}
      <rect x="11" y="17" width="38" height="27" rx="4" fill="#fff"/>
      <path d="M12 19 L30 33 L48 19" fill="none" stroke="#1677ff" stroke-width="3" stroke-linejoin="round"/>`),
    chat: svg('chat', `<rect width="60" height="60" fill="#0d0d0d"/>
      <g fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" transform="translate(30 30)">
        ${[0, 60, 120, 180, 240, 300].map(r => `<path d="M-4.5 -6 C-4.5 -14 4.5 -14 4.5 -6" transform="rotate(${r}) translate(0 -2)"/>`).join('')}
      </g>`),
    game: svg('game', `${bg('#ff8a5c', '#ff3b30')}
      <path d="M18 22 h24 a10 10 0 0 1 10 10 v3 a7 7 0 0 1 -12.5 4.3 L37 36 h-14 l-2.5 3.3 A7 7 0 0 1 8 35 v-3 a10 10 0 0 1 10 -10z" fill="#fff"/>
      <path d="M18 27 v8 M14 31 h8" stroke="#ff3b30" stroke-width="3" stroke-linecap="round"/>
      <circle cx="40" cy="28" r="2.6" fill="#34c759"/><circle cx="45" cy="33" r="2.6" fill="#ffcc00"/><circle cx="35" cy="33" r="2.6" fill="#1677ff"/>`),
    web: svg('web', `${bg('#4fd1ff', '#2b6bff')}
      <circle cx="30" cy="30" r="17" fill="#fff"/>
      <g fill="none" stroke="#2b6bff" stroke-width="2.2"><ellipse cx="30" cy="30" rx="7.5" ry="17"/><path d="M13 30 h34 M16 21 h28 M16 39 h28"/></g>`),
    settings: svg('settings', `${bg('#c7c7cc', '#8e8e93')}
      <g transform="translate(30 30)" fill="#636366">
        <circle r="13"/>${[0, 45, 90, 135, 180, 225, 270, 315].map(r => `<rect x="-3.5" y="-19" width="7" height="9" rx="1.5" transform="rotate(${r})"/>`).join('')}
      </g><circle cx="30" cy="30" r="7.5" fill="#d1d1d6"/><circle cx="30" cy="30" r="3.5" fill="#636366"/>`),
    profile: svg('profile', `${bg('#48484a', '#1c1c1e')}
      <defs><linearGradient id="p§" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd2a8"/><stop offset="1" stop-color="#ff9f0a"/></linearGradient></defs>
      <circle cx="30" cy="23" r="9" fill="url(#p§)"/><path d="M13 49 a17 15 0 0 1 34 0z" fill="url(#p§)"/>`),
    photo: svg('photo', `<rect width="60" height="60" fill="#fff"/>
      <rect x="10" y="14" width="40" height="32" rx="4" fill="#bfe6ff"/>
      <circle cx="40" cy="23" r="5" fill="#ffcc00"/>
      <path d="M10 42 L22 28 L31 37 L37 31 L50 44 V46 H10z" fill="#34c759"/><path d="M10 46 L22 32 L30 40 V46z" fill="#28a745"/>`),
    memo: svg('memo', `<rect width="60" height="60" fill="#fff"/><rect width="60" height="16" fill="#ffd60a"/>
      <g stroke="#d1d1d6" stroke-width="2"><path d="M10 27 h40 M10 35 h40 M10 43 h28"/></g>
      <path d="M41 49 l9 -9 3 3 -9 9 -4 1z" fill="#ff9f0a"/>`),
    calc: svg('calc', `<rect width="60" height="60" fill="#1c1c1e"/>
      ${[[0, 0, '#a5a5a5'], [1, 0, '#a5a5a5'], [2, 0, '#ff9f0a'], [0, 1, '#505050'], [1, 1, '#505050'], [2, 1, '#ff9f0a'], [0, 2, '#505050'], [1, 2, '#505050'], [2, 2, '#ff9f0a']]
        .map(([x, y, c]) => `<circle cx="${16 + x * 14}" cy="${16 + y * 14}" r="5.5" fill="${c}"/>`).join('')}`),
    weather: svg('weather', `${bg('#5ac8ff', '#2b7bff')}
      <circle cx="23" cy="23" r="9" fill="#ffd60a"/>
      <g stroke="#ffd60a" stroke-width="2.5" stroke-linecap="round"><path d="M23 8 v3 M8 23 h3 M12.4 12.4 l2.1 2.1 M33.6 12.4 l-2.1 2.1"/></g>
      <path d="M21 46 h22 a8 8 0 0 0 0 -16 a11 11 0 0 0 -21 3 a6.5 6.5 0 0 0 -1 13z" fill="#fff"/>`),
    music: svg('music', `${bg('#ff6b8a', '#ff2d55')}
      <path d="M24 40 V17 l18 -4 v23" fill="none" stroke="#fff" stroke-width="3.5" stroke-linejoin="round"/>
      <ellipse cx="20" cy="41" rx="5.5" ry="4.5" fill="#fff"/><ellipse cx="38" cy="37" rx="5.5" ry="4.5" fill="#fff"/>`),
    food: svg('food', `${bg('#ffb340', '#ff7a00')}
      <circle cx="30" cy="32" r="14" fill="#fff"/><circle cx="30" cy="32" r="9.5" fill="none" stroke="#ffd9a8" stroke-width="2"/>
      <path d="M10 14 v10 a3 3 0 0 0 6 0 v-10 M13 24 v24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M48 48 V14 c-4 3 -5 9 -4 15 h4" fill="#fff" stroke="#fff" stroke-width="2.4" stroke-linejoin="round"/>`),
    light: svg('light', `<rect width="60" height="60" fill="#1c1c1e"/>
      <path d="M21 26 L39 26 L50 2 L10 2z" fill="#fff3a0" opacity=".55"/>
      <rect x="21" y="24" width="18" height="8" rx="2" fill="#d1d1d6"/>
      <rect x="24" y="31" width="12" height="22" rx="3" fill="#8e8e93"/><circle cx="30" cy="39" r="2.5" fill="#34c759"/>`),
    help: svg('help', `${bg('#c77dff', '#8e44ff')}
      <circle cx="30" cy="30" r="17" fill="#fff"/>
      <path d="M24.5 25 a5.5 5.5 0 1 1 7.5 5 c-1.5 .7 -2 1.7 -2 3.2 v1.3" fill="none" stroke="#8e44ff" stroke-width="3.6" stroke-linecap="round"/>
      <circle cx="30" cy="40.5" r="2.3" fill="#8e44ff"/>`),
    guest: svg('guest', `${bg('#3ddc97', '#11a36a')}
      <path d="M10 18 Q20 14 30 18 V46 Q20 42 10 46z" fill="#fff"/><path d="M30 18 Q40 14 50 18 V46 Q40 42 30 46z" fill="#eafff5"/>
      <g stroke="#b5ead2" stroke-width="1.8"><path d="M14 24 Q20 22 26 24 M14 30 Q20 28 26 30 M34 24 Q40 22 46 24"/></g>
      <path d="M36 40 l12 -14 3 2.5 -12 14 -4.5 1.5z" fill="#ff9f0a"/><path d="M48 26 l3 2.5 1.5 -1.8 -3 -2.5z" fill="#ff6b8a"/>`),
  };
})();

/* 미니게임 26종 통일 소프트 벡터 아이콘 (캐릭터와 같은 둥근 외곽선·파스텔 톤) */
const GAME_ICONS = (() => {
  const O = '#2e2428';
  const wrap = (bg1, bg2, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" class="full"><rect width="48" height="48" rx="13" fill="${bg1}"/><circle cx="38" cy="10" r="14" fill="${bg2}" opacity=".35"/>${body}</svg>`;
  return {
    climb: wrap('#4f8ef7', '#bfe3ff', `<path d="M8 38 L24 14 L40 38 Z" fill="#e2eeff" stroke="${O}" stroke-width="2.2" stroke-linejoin="round"/><path d="M24 14 L18 23 L22 21 L25 24 L29 22 Z" fill="#ffffff"/><line x1="24" y1="14" x2="24" y2="7" stroke="${O}" stroke-width="2.2" stroke-linecap="round"/><path d="M25 7.5 L34 10.5 L25 13.5 Z" fill="#ff5a36" stroke="${O}" stroke-width="1.4" stroke-linejoin="round"/>`),
    crane: wrap('#ff6fb5', '#ffe0f0', `<line x1="24" y1="6" x2="24" y2="16" stroke="${O}" stroke-width="2.4"/><path d="M14 26 L18 16 H30 L34 26" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="24" cy="31" r="8.5" fill="#ffd60a" stroke="${O}" stroke-width="2.2"/><circle cx="21" cy="29.5" r="1.4" fill="${O}"/><circle cx="27" cy="29.5" r="1.4" fill="${O}"/><path d="M22 33 Q24 35 26 33" fill="none" stroke="${O}" stroke-width="1.6" stroke-linecap="round"/>`),
    gacha: wrap('#f59e0b', '#fef08a', `<circle cx="24" cy="20" r="11" fill="#ffffff" stroke="${O}" stroke-width="2.2"/><path d="M13.5 20 A11 11 0 0 1 34.5 20 Z" fill="#ef4444" stroke="${O}" stroke-width="2.2"/><rect x="14" y="30" width="20" height="9" rx="3" fill="#ef4444" stroke="${O}" stroke-width="2"/><circle cx="24" cy="34.5" r="2.6" fill="#ffd60a" stroke="${O}" stroke-width="1.4"/>`),
    color: wrap('#ec4899', '#fbcfe8', `<rect x="10" y="10" width="12" height="12" rx="3.5" fill="#f472b6" stroke="${O}" stroke-width="1.8"/><rect x="26" y="10" width="12" height="12" rx="3.5" fill="#f472b6" stroke="${O}" stroke-width="1.8"/><rect x="10" y="26" width="12" height="12" rx="3.5" fill="#f472b6" stroke="${O}" stroke-width="1.8"/><rect x="26" y="26" width="12" height="12" rx="3.5" fill="#fde047" stroke="${O}" stroke-width="2"/>`),
    pitch: wrap('#6366f1', '#c7d2fe', `<rect x="9" y="14" width="30" height="22" rx="4" fill="#ffffff" stroke="${O}" stroke-width="2.2"/><path d="M19 14 V36 M29 14 V36" stroke="${O}" stroke-width="1.6"/><rect x="15.5" y="14" width="6" height="13" rx="1.5" fill="${O}"/><rect x="26.5" y="14" width="6" height="13" rx="1.5" fill="${O}"/><circle cx="35" cy="11" r="4" fill="#ffd60a" stroke="${O}" stroke-width="1.6"/>`),
    stroop: wrap('#f97316', '#fed7aa', `<rect x="8" y="11" width="32" height="26" rx="7" fill="#ffffff" stroke="${O}" stroke-width="2.2"/><circle cx="17.5" cy="24" r="5" fill="#3b82f6" stroke="${O}" stroke-width="1.8"/><path d="M27 19 L34 29 M34 19 L27 29" stroke="#ef4444" stroke-width="3" stroke-linecap="round"/>`),
    math: wrap('#0ea5e9', '#bae6fd', `<rect x="9" y="9" width="30" height="30" rx="8" fill="#ffffff" stroke="${O}" stroke-width="2.2"/><path d="M16 18 H22 M19 15 V21" stroke="#0ea5e9" stroke-width="2.6" stroke-linecap="round"/><path d="M27 18 H33" stroke="#ef4444" stroke-width="2.6" stroke-linecap="round"/><path d="M16 29 L22 33 M22 29 L16 33" stroke="#f59e0b" stroke-width="2.4" stroke-linecap="round"/><path d="M27 29 H33 M27 33 H33" stroke="#22c55e" stroke-width="2.4" stroke-linecap="round"/>`),
    planet: wrap('#3a6bd8', '#93c5fd', `<ellipse cx="24" cy="25" rx="18" ry="6" transform="rotate(-22 24 25)" fill="none" stroke="#ffd60a" stroke-width="3.2"/><circle cx="24" cy="24" r="11" fill="#7dd3fc" stroke="${O}" stroke-width="2.2"/><circle cx="20" cy="20" r="3" fill="#ffffff" opacity=".5"/><circle cx="36" cy="14" r="3.5" fill="#ff9ec7" stroke="${O}" stroke-width="1.8"/>`),
    orbit: wrap('#ff6b9d', '#ffd6e5', `<circle cx="24" cy="26" r="12" fill="#57cc99" stroke="${O}" stroke-width="2.2"/><circle cx="20" cy="24" r="3" fill="#ffffff" opacity=".28"/><circle cx="24" cy="11" r="4.5" fill="#ffd60a" stroke="${O}" stroke-width="2"/><path d="M12 14 A15 15 0 0 1 36 14" fill="none" stroke="#ffffff" stroke-width="2" stroke-dasharray="3 3" stroke-linecap="round"/>`),
    stairs: wrap('#ff9500', '#ffe4a8', `<path d="M10 38 H18 V30 H26 V22 H34 V14 H40 V38 Z" fill="#ffffff" stroke="${O}" stroke-width="2.2" stroke-linejoin="round"/><circle cx="22" cy="18" r="5" fill="#ffd60a" stroke="${O}" stroke-width="2"/>`),
    bounce: wrap('#38bdf8', '#e0f2fe', `<path d="M12 36 H36 A6 6 0 0 0 36 25 A8 8 0 0 0 20 23 A5.5 5.5 0 0 0 12 36 Z" fill="#ffffff" stroke="${O}" stroke-width="2.2" stroke-linejoin="round"/><path d="M24 22 V10 M19 15 L24 9 L29 15" fill="none" stroke="#ffd60a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`),
    chop: wrap('#34c759', '#bbf7d0', `<rect x="17" y="10" width="14" height="28" rx="4" fill="#c68b59" stroke="${O}" stroke-width="2.2"/><path d="M31 20 H39" stroke="#8d5b34" stroke-width="4" stroke-linecap="round"/><circle cx="38" cy="18" r="4.5" fill="#4ade80" stroke="${O}" stroke-width="1.8"/><path d="M9 28 L19 22" stroke="#ffd60a" stroke-width="3" stroke-linecap="round"/>`),
    rope: wrap('#af52de', '#f3e8ff', `<path d="M10 22 Q24 44 38 22" fill="none" stroke="#ffd60a" stroke-width="3" stroke-linecap="round"/><circle cx="24" cy="18" r="7" fill="#ffffff" stroke="${O}" stroke-width="2.2"/><circle cx="21.5" cy="17.5" r="1.2" fill="${O}"/><circle cx="26.5" cy="17.5" r="1.2" fill="${O}"/>`),
    snake: wrap('#2fb35f', '#bbf7d0', `<path d="M12 32 C12 22 24 26 24 18 C24 12 34 12 36 18" fill="none" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round"/><circle cx="13" cy="32" r="5" fill="#ffb3cf" stroke="${O}" stroke-width="2"/><circle cx="23" cy="23" r="5.5" fill="#ffd60a" stroke="${O}" stroke-width="2"/><circle cx="35" cy="16" r="6.5" fill="#ffffff" stroke="${O}" stroke-width="2.2"/><circle cx="33.5" cy="15.5" r="1.1" fill="${O}"/><circle cx="37" cy="15.5" r="1.1" fill="${O}"/>`),
    drill: wrap('#d97706', '#fde68a', `<rect x="15" y="10" width="18" height="10" rx="4" fill="#ffd60a" stroke="${O}" stroke-width="2.2"/><path d="M16 20 H32 L24 39 Z" fill="#e2e8f0" stroke="${O}" stroke-width="2.2" stroke-linejoin="round"/><path d="M19 25 H29 M21 30 H27" stroke="${O}" stroke-width="2" stroke-linecap="round"/>`),
    curl: wrap('#0ea5e9', '#bae6fd', `<circle cx="24" cy="24" r="15" fill="#ffffff" stroke="${O}" stroke-width="2.2"/><circle cx="24" cy="24" r="10" fill="#38bdf8"/><circle cx="24" cy="24" r="5" fill="#ff5c5c"/><circle cx="24" cy="24" r="2" fill="#ffd60a"/>`),
    bubble: wrap('#ec4899', '#fbcfe8', `<circle cx="18" cy="29" r="8.5" fill="#60a5fa" stroke="${O}" stroke-width="2.2"/><circle cx="31" cy="28" r="8.5" fill="#ffd60a" stroke="${O}" stroke-width="2.2"/><circle cx="24" cy="17" r="9" fill="#ff85c0" stroke="${O}" stroke-width="2.2"/><circle cx="21" cy="14" r="2.2" fill="#ffffff" opacity=".7"/>`),
    beat: wrap('#7c3aed', '#ddd6fe', `<path d="M20 33 V14 L35 11 V30" fill="none" stroke="#ffffff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="16.5" cy="33" r="4.8" fill="#ff5c8a" stroke="${O}" stroke-width="2"/><circle cx="31.5" cy="30" r="4.8" fill="#ffd60a" stroke="${O}" stroke-width="2"/>`),
    stack: wrap('#ff9f0a', '#fef08a', `<rect x="10" y="30" width="28" height="8" rx="3" fill="#ff5c5c" stroke="${O}" stroke-width="2"/><rect x="13" y="21" width="22" height="8" rx="3" fill="#34c759" stroke="${O}" stroke-width="2"/><rect x="16" y="12" width="16" height="8" rx="3" fill="#38bdf8" stroke="${O}" stroke-width="2"/>`),
    flip: wrap('#8f7cf7', '#ddd6fe', `<rect x="8" y="9" width="32" height="4" rx="2" fill="#ffffff"/><rect x="8" y="35" width="32" height="4" rx="2" fill="#ffffff"/><path d="M24 16 V32 M18 22 L24 16 L30 22 M18 26 L24 32 L30 26" fill="none" stroke="#ffd60a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`),
    react: wrap('#4cd964', '#bbf7d0', `<path d="M27 8 L14 26 H23 L21 40 L34 22 H25 Z" fill="#ffd60a" stroke="${O}" stroke-width="2.2" stroke-linejoin="round"/>`),
    hop: wrap('#5ac8fa', '#e0f2fe', `<ellipse cx="14" cy="35" rx="7" ry="4" fill="#ffffff" stroke="${O}" stroke-width="2"/><ellipse cx="34" cy="35" rx="7" ry="4" fill="#ffd60a" stroke="${O}" stroke-width="2"/><path d="M14 30 Q24 12 34 30" fill="none" stroke="#ffffff" stroke-width="2.6" stroke-dasharray="3 3" stroke-linecap="round"/><circle cx="24" cy="18" r="5" fill="#34c759" stroke="${O}" stroke-width="2"/>`),
    mole: wrap('#c98b4f', '#fde68a', `<path d="M13 35 V23 A11 11 0 0 1 35 23 V35 Z" fill="#8b5a34" stroke="${O}" stroke-width="2.2"/><circle cx="20" cy="23" r="1.8" fill="${O}"/><circle cx="28" cy="23" r="1.8" fill="${O}"/><ellipse cx="24" cy="27" rx="3.2" ry="2.2" fill="#ff9ec7"/><ellipse cx="24" cy="36" rx="15" ry="4" fill="#5c3a1e"/>`),
    target: wrap('#34c759', '#bbf7d0', `<circle cx="24" cy="24" r="14" fill="#ffffff" stroke="${O}" stroke-width="2.2"/><circle cx="24" cy="24" r="9.5" fill="#ff5c5c"/><circle cx="24" cy="24" r="4.5" fill="#ffd60a"/><path d="M38 10 L26 22" stroke="${O}" stroke-width="2.4" stroke-linecap="round"/>`),
    dodge: wrap('#2b2d42', '#6366f1', `<path d="M35 11 L21 25" stroke="#ff9f0a" stroke-width="6" stroke-linecap="round" opacity=".6"/><circle cx="20" cy="28" r="9" fill="#9ca3af" stroke="${O}" stroke-width="2.2"/><circle cx="17" cy="25" r="2.2" fill="#6b7280"/><circle cx="34" cy="14" r="3" fill="#ffd60a"/>`),
    bullet: wrap('#1e1b4b', '#38bdf8', `<circle cx="24" cy="24" r="13" fill="none" stroke="#38bdf8" stroke-width="1.8" stroke-dasharray="3 3" opacity=".75"/><circle cx="24" cy="24" r="5.5" fill="#ffffff" stroke="${O}" stroke-width="2"/><circle cx="24" cy="24" r="2.2" fill="#38bdf8"/><circle cx="11" cy="14" r="3.4" fill="#fb7185" stroke="${O}" stroke-width="1.5"/><circle cx="37" cy="13" r="3.2" fill="#fde047" stroke="${O}" stroke-width="1.5"/><circle cx="38" cy="34" r="3.4" fill="#c084fc" stroke="${O}" stroke-width="1.5"/><circle cx="12" cy="35" r="3.2" fill="#38bdf8" stroke="${O}" stroke-width="1.5"/>`),
    stars: wrap('#e8a400', '#fef08a', `<path d="M24 9 L28 19 L39 20 L30.5 27 L33 38 L24 32 L15 38 L17.5 27 L9 20 L20 19 Z" fill="#ffd60a" stroke="${O}" stroke-width="2.2" stroke-linejoin="round"/><circle cx="21" cy="21" r="2" fill="#ffffff" opacity=".7"/>`),
    arrow: wrap('#5e5ce6', '#c7d2fe', `<circle cx="24" cy="24" r="14" fill="#ffffff" stroke="${O}" stroke-width="2.2"/><path d="M24 15 V33 M17 22 L24 15 L31 22" fill="none" stroke="#5e5ce6" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>`),
    memory: wrap('#ff2d55', '#fecdd3', `<rect x="10" y="10" width="12" height="12" rx="4" fill="#34c759" stroke="${O}" stroke-width="2"/><rect x="26" y="10" width="12" height="12" rx="4" fill="#ffd60a" stroke="${O}" stroke-width="2"/><rect x="10" y="26" width="12" height="12" rx="4" fill="#38bdf8" stroke="${O}" stroke-width="2"/><rect x="26" y="26" width="12" height="12" rx="4" fill="#ffffff" stroke="${O}" stroke-width="2"/>`),
    brick: wrap('#ff7a45', '#fed7aa', `<rect x="9" y="10" width="13" height="6" rx="2" fill="#ffd60a" stroke="${O}" stroke-width="1.8"/><rect x="26" y="10" width="13" height="6" rx="2" fill="#38bdf8" stroke="${O}" stroke-width="1.8"/><rect x="17" y="19" width="14" height="6" rx="2" fill="#ff5c8a" stroke="${O}" stroke-width="1.8"/><circle cx="28" cy="29" r="3" fill="#ffffff" stroke="${O}" stroke-width="1.6"/><rect x="13" y="34" width="22" height="5" rx="2.5" fill="#ffffff" stroke="${O}" stroke-width="2"/>`),
    match: wrap('#ff5c8a', '#fbcfe8', `<rect x="9" y="12" width="18" height="24" rx="4" fill="#ffffff" stroke="${O}" stroke-width="2.2"/><rect x="21" y="14" width="18" height="24" rx="4" fill="#fff0f6" stroke="${O}" stroke-width="2.2"/><circle cx="30" cy="26" r="4.5" fill="#ff5c8a"/>`),
    maze: wrap('#8e6bdc', '#e9d5ff', `<rect x="10" y="10" width="28" height="28" rx="5" fill="#ffffff" stroke="${O}" stroke-width="2.2"/><path d="M16 10 V22 H26 V16 M20 38 V28 H32" fill="none" stroke="#8e6bdc" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="15" cy="31" r="3" fill="#ff6b4a"/>`),
  };
})();
