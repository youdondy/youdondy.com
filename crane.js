/* 인형뽑기 (가챠): 꾹 누르는 동안 집게가 오른쪽으로, 떼면 내려가서 잡는다.
   실제 기계처럼 집게가 매번 세게 잡지는 않고, 정해진 횟수마다 한 번은 반드시 세게 잡는다(천장). */
(() => {
  const INK = '#1a1a1a';
  const PITY = 8;          // 8번째 시도는 무조건 세게 잡는다
  const STRONG = 0.08;     // 그 밖에 세게 잡을 확률
  const SLIP = { 1: 0.90, 2: 0.95, 3: 0.98, 4: 1 };  // 약하게 잡았을 때 놓칠 확률 (일반, 희귀, 에픽, 전설은 세게 잡아야만)
  const RARITY = { 1: ['일반', '#9a9a9a'], 2: ['희귀', '#3a9bff'], 3: ['에픽', '#ef4444'], 4: ['전설', '#ffb800'] };
  // 인형 14종 설계도 객체: 소프트 벡터 일러스트 + 96x96 오프스크린 캔버스 캐싱 + 고유 효과(fx)
  const OUT = '#2e2428';
  const cuteFace = (lx = 30, rx = 50, y = 44, r = 4.2, bc = '#ff9bb5', m = 'w') => {
    let s = `<ellipse cx="${lx - 6}" cy="${y + 6.5}" rx="5.5" ry="3.2" fill="${bc}" opacity=".62"/>`
      + `<ellipse cx="${rx + 6}" cy="${y + 6.5}" rx="5.5" ry="3.2" fill="${bc}" opacity=".62"/>`
      + `<circle cx="${lx}" cy="${y}" r="${r}" fill="${OUT}"/><circle cx="${rx}" cy="${y}" r="${r}" fill="${OUT}"/>`
      + `<circle cx="${lx - 1.4}" cy="${y - 1.5}" r="${(r * 0.38).toFixed(1)}" fill="#fff"/><circle cx="${rx - 1.4}" cy="${y - 1.5}" r="${(r * 0.38).toFixed(1)}" fill="#fff"/>`
      + `<circle cx="${lx + 1.5}" cy="${y + 1.4}" r="${(r * 0.18).toFixed(1)}" fill="#fff"/><circle cx="${rx + 1.5}" cy="${y + 1.4}" r="${(r * 0.18).toFixed(1)}" fill="#fff"/>`;
    if (m === 'w') s += `<path d="M36 ${y + 5.5} Q38 ${y + 9} 40 ${y + 5.5} Q42 ${y + 9} 44 ${y + 5.5}" fill="none" stroke="${OUT}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>`;
    else if (m === 's') s += `<path d="M36 ${y + 5} Q40 ${y + 9.5} 44 ${y + 5}" fill="none" stroke="${OUT}" stroke-width="2.1" stroke-linecap="round"/>`;
    else if (m === 'o') s += `<ellipse cx="40" cy="${y + 6.5}" rx="2.8" ry="3.2" fill="#ff758f" stroke="${OUT}" stroke-width="1.8"/>`;
    return s;
  };
  const ART = {
    bear: `<circle cx="22" cy="23" r="10" fill="#b98354" stroke="${OUT}" stroke-width="2.8"/><circle cx="22" cy="23" r="5.5" fill="#f5d9ba"/><circle cx="58" cy="23" r="10" fill="#b98354" stroke="${OUT}" stroke-width="2.8"/><circle cx="58" cy="23" r="5.5" fill="#f5d9ba"/><path d="M18 46 C18 26 26 20 40 20 C54 20 62 26 62 46 C62 61 54 67 40 67 C26 67 18 61 18 46 Z" fill="#c58f5e" stroke="${OUT}" stroke-width="2.8"/><path d="M48 24 C57 28 60 40 58 55 C55 62 48 65 40 65 C51 64 56 54 56 42 C56 32 53 26 48 24 Z" fill="#a87244" opacity=".55"/><ellipse cx="40" cy="49" rx="10.5" ry="7.8" fill="#f8e3ca"/><ellipse cx="40" cy="45.5" rx="3.4" ry="2.4" fill="${OUT}"/><ellipse cx="29" cy="30" rx="5" ry="2.6" fill="#fff" opacity=".32" transform="rotate(-22 29 30)"/>${cuteFace(29.5, 50.5, 42, 4.1, '#ff9aa8', 'w')}`,
    bunny: `<ellipse cx="28" cy="20" rx="6.8" ry="15" transform="rotate(-10 28 20)" fill="#ffb8d2" stroke="${OUT}" stroke-width="2.8"/><ellipse cx="28.5" cy="21" rx="3.3" ry="9.5" transform="rotate(-10 28.5 21)" fill="#fff0f6"/><ellipse cx="52" cy="20" rx="6.8" ry="15" transform="rotate(14 52 20)" fill="#ffb8d2" stroke="${OUT}" stroke-width="2.8"/><ellipse cx="51.5" cy="21" rx="3.3" ry="9.5" transform="rotate(14 51.5 21)" fill="#fff0f6"/><path d="M18 49 C18 32 27 26 40 26 C53 26 62 32 62 49 C62 63 53 68 40 68 C27 68 18 63 18 49 Z" fill="#ffc2d9" stroke="${OUT}" stroke-width="2.8"/><ellipse cx="40" cy="59" rx="12" ry="7" fill="#fff5f9"/><ellipse cx="40" cy="47.5" rx="2.5" ry="1.8" fill="#ff6b9d"/><ellipse cx="29" cy="34" rx="4.8" ry="2.4" fill="#fff" opacity=".45" transform="rotate(-20 29 34)"/>${cuteFace(29.5, 50.5, 45, 4.1, '#ff7aa8', 'w')}`,
    cat: `<path d="M19 36 L17 16 L33 25 Z" fill="#b4b6c4" stroke="${OUT}" stroke-width="2.8" stroke-linejoin="round"/><path d="M21 31 L20 20 L29 26 Z" fill="#ffc2d4"/><path d="M61 36 L63 16 L47 25 Z" fill="#b4b6c4" stroke="${OUT}" stroke-width="2.8" stroke-linejoin="round"/><path d="M59 31 L60 20 L51 26 Z" fill="#ffc2d4"/><path d="M17 48 C17 30 26 23 40 23 C54 23 63 30 63 48 C63 62 54 67 40 67 C26 67 17 62 17 48 Z" fill="#bfc1cf" stroke="${OUT}" stroke-width="2.8"/><path d="M36 24 L36 31 M40 23.5 L40 32 M44 24 L44 31" stroke="#8e91a3" stroke-width="2.4" stroke-linecap="round"/><path d="M12 47 L20 48 M12 52 L20 51 M68 47 L60 48 M68 52 L60 51" stroke="${OUT}" stroke-width="2" stroke-linecap="round"/><polygon points="37.5,46 42.5,46 40,49" fill="#ff85a8"/>${cuteFace(29.5, 50.5, 44, 4.2, '#ff9cb8', 'w')}`,
    chick: `<path d="M36 21 C34 13 40 12 41 19 C43 13 48 15 44 21 Z" fill="#ffe03b" stroke="${OUT}" stroke-width="2.5" stroke-linejoin="round"/><ellipse cx="18" cy="49" rx="6" ry="9" transform="rotate(20 18 49)" fill="#ffd000" stroke="${OUT}" stroke-width="2.6"/><ellipse cx="62" cy="49" rx="6" ry="9" transform="rotate(-20 62 49)" fill="#ffd000" stroke="${OUT}" stroke-width="2.6"/><path d="M33 65 L31 70 M35 65 L35 70 M45 65 L45 70 M47 65 L49 70" stroke="#ff8800" stroke-width="2.8" stroke-linecap="round"/><path d="M19 47 C19 28 27 20 40 20 C53 20 61 28 61 47 C61 61 53 66 40 66 C27 66 19 61 19 47 Z" fill="#ffe03b" stroke="${OUT}" stroke-width="2.8"/><ellipse cx="29" cy="29" rx="5.5" ry="2.8" fill="#fff" opacity=".5" transform="rotate(-24 29 29)"/><polygon points="35.5,45.5 44.5,45.5 40,52" fill="#ff8c00" stroke="${OUT}" stroke-width="2" stroke-linejoin="round"/>${cuteFace(29.5, 50.5, 42, 4.1, '#ff8e72', 'n')}`,
    frog: `<circle cx="27" cy="27" r="10.5" fill="#6bd457" stroke="${OUT}" stroke-width="2.8"/><circle cx="53" cy="27" r="10.5" fill="#6bd457" stroke="${OUT}" stroke-width="2.8"/><path d="M16 50 C16 34 25 28 40 28 C55 28 64 34 64 50 C64 62 55 67 40 67 C25 67 16 62 16 50 Z" fill="#6bd457" stroke="${OUT}" stroke-width="2.8"/><ellipse cx="40" cy="58" rx="16" ry="8.5" fill="#d9f9c7"/><circle cx="27" cy="27" r="6.2" fill="#fff"/><circle cx="53" cy="27" r="6.2" fill="#fff"/><circle cx="27.5" cy="27" r="3.6" fill="${OUT}"/><circle cx="53.5" cy="27" r="3.6" fill="${OUT}"/><circle cx="26.2" cy="25.6" r="1.4" fill="#fff"/><circle cx="52.2" cy="25.6" r="1.4" fill="#fff"/><ellipse cx="23" cy="45" rx="5.5" ry="3.2" fill="#ff8ea1" opacity=".72"/><ellipse cx="57" cy="45" rx="5.5" ry="3.2" fill="#ff8ea1" opacity=".72"/><path d="M31 44 Q40 51 49 44" fill="none" stroke="${OUT}" stroke-width="2.4" stroke-linecap="round"/>`,
    octo: `<path d="M18 54 C14 60 15 68 21 67 C25 66 26 60 27 57 C28 64 31 69 36 68 C39 67 40 62 40 58 C40 62 41 67 44 68 C49 69 52 64 53 57 C54 60 55 66 59 67 C65 68 66 60 62 54 Z" fill="#ff6d52" stroke="${OUT}" stroke-width="2.8" stroke-linejoin="round"/><path d="M18 42 C18 24 27 17 40 17 C53 17 62 24 62 42 C62 54 54 59 40 59 C26 59 18 54 18 42 Z" fill="#ff785a" stroke="${OUT}" stroke-width="2.8"/><ellipse cx="29" cy="26" rx="6" ry="3.2" fill="#fff" opacity=".45" transform="rotate(-24 29 26)"/><circle cx="21" cy="63" r="1.8" fill="#ffd6cc"/><circle cx="34" cy="64" r="1.8" fill="#ffd6cc"/><circle cx="46" cy="64" r="1.8" fill="#ffd6cc"/><circle cx="59" cy="63" r="1.8" fill="#ffd6cc"/>${cuteFace(30, 50, 41, 4.1, '#ffb3c6', 'o')}`,
    mush: `<path d="M26 43 L26 60 C26 65 32 67 40 67 C48 67 54 65 54 60 L54 43 Z" fill="#fff5e6" stroke="${OUT}" stroke-width="2.8"/><path d="M14 43 C14 23 25 16 40 16 C55 16 66 23 66 43 C66 47 58 49 40 49 C22 49 14 47 14 43 Z" fill="#ee5642" stroke="${OUT}" stroke-width="2.8"/><circle cx="26" cy="31" r="5.5" fill="#fff5e6"/><circle cx="43" cy="24" r="4.5" fill="#fff5e6"/><circle cx="54" cy="35" r="5" fill="#fff5e6"/><circle cx="35" cy="38" r="3" fill="#fff5e6"/>${cuteFace(33, 47, 54, 3.4, '#ff9aa8', 's')}`,
    peng: `<ellipse cx="18" cy="48" rx="5.5" ry="11" transform="rotate(18 18 48)" fill="#2f3652" stroke="${OUT}" stroke-width="2.6"/><ellipse cx="62" cy="48" rx="5.5" ry="11" transform="rotate(-18 62 48)" fill="#2f3652" stroke="${OUT}" stroke-width="2.6"/><ellipse cx="32" cy="67" rx="5.5" ry="3" fill="#ff9f1c" stroke="${OUT}" stroke-width="2.2"/><ellipse cx="48" cy="67" rx="5.5" ry="3" fill="#ff9f1c" stroke="${OUT}" stroke-width="2.2"/><path d="M19 46 C19 25 27 18 40 18 C53 18 61 25 61 46 C61 61 53 66 40 66 C27 66 19 61 19 46 Z" fill="#323956" stroke="${OUT}" stroke-width="2.8"/><path d="M25 46 C25 34 30 30 35 32 C37.5 33 39 36 40 37 C41 36 42.5 33 45 32 C50 30 55 34 55 46 C55 59 49 64 40 64 C31 64 25 59 25 46 Z" fill="#fff"/><polygon points="36,44 44,44 40,49.5" fill="#ff9f1c" stroke="${OUT}" stroke-width="1.9" stroke-linejoin="round"/>${cuteFace(31, 49, 40, 3.8, '#ff9bb5', 'n')}`,
    ghost: `<ellipse cx="18" cy="46" rx="5" ry="4" transform="rotate(-20 18 46)" fill="#f0eeff" stroke="${OUT}" stroke-width="2.6"/><ellipse cx="62" cy="46" rx="5" ry="4" transform="rotate(20 62 46)" fill="#f0eeff" stroke="${OUT}" stroke-width="2.6"/><path d="M20 44 C20 25 28 18 40 18 C52 18 60 25 60 44 L60 62 Q55 57 50 63 Q45 57 40 63 Q35 57 30 63 Q25 57 20 62 Z" fill="#f2f0ff" stroke="${OUT}" stroke-width="2.8" stroke-linejoin="round"/><ellipse cx="30" cy="27" rx="5" ry="2.6" fill="#fff" opacity=".85" transform="rotate(-22 30 27)"/>${cuteFace(31, 49, 41, 4.1, '#ff9ec7', 's')}`,
    slime: `<path d="M16 52 C16 36 28 24 37 18 C39 16.5 41 16.5 43 18 C52 24 64 36 64 52 C64 62 55 67 40 67 C25 67 16 62 16 52 Z" fill="#64d2ff" stroke="${OUT}" stroke-width="2.8" stroke-linejoin="round"/><path d="M23 58 C27 63 53 63 57 58" fill="none" stroke="#a6e7ff" stroke-width="4" stroke-linecap="round" opacity=".65"/><path d="M25 38 C28 31 33 26 37 23" fill="none" stroke="#fff" stroke-width="4.2" stroke-linecap="round" opacity=".82"/><circle cx="53" cy="36" r="2.6" fill="#fff" opacity=".7"/><circle cx="56" cy="42" r="1.5" fill="#fff" opacity=".7"/>${cuteFace(31, 49, 47, 3.9, '#ff9bb5', 's')}`,
    bcat: `<path d="M19 36 L17 16 L33 25 Z" fill="#35363d" stroke="${OUT}" stroke-width="2.8" stroke-linejoin="round"/><path d="M21 31 L20 20 L29 26 Z" fill="#7c63a6"/><path d="M61 36 L63 16 L47 25 Z" fill="#35363d" stroke="${OUT}" stroke-width="2.8" stroke-linejoin="round"/><path d="M59 31 L60 20 L51 26 Z" fill="#7c63a6"/><path d="M17 48 C17 30 26 23 40 23 C54 23 63 30 63 48 C63 62 54 67 40 67 C26 67 17 62 17 48 Z" fill="#3d3e47" stroke="${OUT}" stroke-width="2.8"/><path d="M41.5 27.5 A4.2 4.2 0 1 0 41.5 34.5 A3.2 3.2 0 1 1 41.5 27.5 Z" fill="#ffd60a"/><path d="M12 47 L20 48 M12 52 L20 51 M68 47 L60 48 M68 52 L60 51" stroke="${OUT}" stroke-width="2" stroke-linecap="round"/><circle cx="29.5" cy="44" r="4.8" fill="#ffd60a"/><circle cx="50.5" cy="44" r="4.8" fill="#ffd60a"/><ellipse cx="29.5" cy="44" rx="2.1" ry="3.6" fill="${OUT}"/><ellipse cx="50.5" cy="44" rx="2.1" ry="3.6" fill="${OUT}"/><circle cx="28.3" cy="42.4" r="1.3" fill="#fff"/><circle cx="49.3" cy="42.4" r="1.3" fill="#fff"/><path d="M36.5 50.5 Q38.5 53 40 50.5 Q41.5 53 43.5 50.5" fill="none" stroke="#ffd60a" stroke-width="1.9" stroke-linecap="round"/>`,
    star: `<path d="M40 13 C42.5 13 46.5 26 49 28 C51.5 30 65 30 66 32.5 C67 35 56 44 55 47 C54 50 58 63 55.5 65 C53 67 43 59 40 59 C37 59 27 67 24.5 65 C22 63 26 50 25 47 C24 44 13 35 14 32.5 C15 30 28.5 30 31 28 C33.5 26 37.5 13 40 13 Z" fill="#ffd426" stroke="${OUT}" stroke-width="2.8" stroke-linejoin="round"/><path d="M37 22 C38 19 41 19 42 22" fill="none" stroke="#fff7c2" stroke-width="3.2" stroke-linecap="round"/><path d="M18 19 L19.5 15 L21 19 L25 20.5 L21 22 L19.5 26 L18 22 L14 20.5 Z" fill="#ffd60a"/><path d="M62 17 L63 14 L64 17 L67 18 L64 19 L63 22 L62 19 L59 18 Z" fill="#fff"/>${cuteFace(32.5, 47.5, 42, 3.8, '#ff8e72', 's')}`,
    // 에픽 신캐릭터: 카피바라 (머리 위 귤 + 여유로운 반눈 + 둥글둥글 온천 감성)
    capy: `<circle cx="22" cy="29" r="6.5" fill="#9c6a43" stroke="${OUT}" stroke-width="2.6"/><circle cx="22" cy="29" r="3" fill="#d9b292"/><circle cx="58" cy="29" r="6.5" fill="#9c6a43" stroke="${OUT}" stroke-width="2.6"/><circle cx="58" cy="29" r="3" fill="#d9b292"/><path d="M16 50 C16 32 24 25 40 25 C56 25 64 32 64 50 C64 63 55 68 40 68 C25 68 16 63 16 50 Z" fill="#b88458" stroke="${OUT}" stroke-width="2.8"/><path d="M49 28 C58 32 61 44 59 57 C55 64 48 66 40 66 C52 65 57 55 57 44 C57 35 54 30 49 28 Z" fill="#96653e" opacity=".55"/><ellipse cx="40" cy="52" rx="14.5" ry="10.5" fill="#8b5a34" stroke="${OUT}" stroke-width="2.2"/><ellipse cx="35.5" cy="49.5" rx="2.1" ry="1.4" fill="${OUT}"/><ellipse cx="44.5" cy="49.5" rx="2.1" ry="1.4" fill="${OUT}"/><path d="M40 50.5 L40 55 M36.5 55 Q40 58 43.5 55" fill="none" stroke="${OUT}" stroke-width="2" stroke-linecap="round"/><ellipse cx="22.5" cy="51" rx="4.5" ry="2.6" fill="#ff8e8e" opacity=".62"/><ellipse cx="57.5" cy="51" rx="4.5" ry="2.6" fill="#ff8e8e" opacity=".62"/><path d="M26 40.5 Q30 38.5 34 40.5" fill="none" stroke="${OUT}" stroke-width="2.7" stroke-linecap="round"/><path d="M46 40.5 Q50 38.5 54 40.5" fill="none" stroke="${OUT}" stroke-width="2.7" stroke-linecap="round"/><circle cx="40" cy="21" r="7.2" fill="#ff8c1a" stroke="${OUT}" stroke-width="2.3"/><ellipse cx="37.5" cy="18.8" rx="2" ry="1.2" fill="#ffd28a" opacity=".8"/><path d="M40 14 C41 10 46 10 47 13 C44 15 41 15 40 14 Z" fill="#34c759" stroke="${OUT}" stroke-width="1.6" stroke-linejoin="round"/>`,
    // 전설 신캐릭터: 길동 (하얀 진돗개 백구 · 쫑긋한 귀 · 말린 꼬리 · 빨간 목줄과 황금 방울)
    gildong: `<path d="M58 55 C68 50 71 39 63 35 C58 33 54 39 58 44" fill="#ffffff" stroke="${OUT}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M19 36 L15 15 L33 24 Z" fill="#fffdf9" stroke="${OUT}" stroke-width="2.8" stroke-linejoin="round"/><path d="M21 31 L19 19.5 L29 25.5 Z" fill="#ffd8c8"/><path d="M61 36 L65 15 L47 24 Z" fill="#fffdf9" stroke="${OUT}" stroke-width="2.8" stroke-linejoin="round"/><path d="M59 31 L61 19.5 L51 25.5 Z" fill="#ffd8c8"/><path d="M17 47 C17 29 26 22 40 22 C54 22 63 29 63 47 C63 61 54 67 40 67 C26 67 17 61 17 47 Z" fill="#ffffff" stroke="${OUT}" stroke-width="2.8"/><path d="M49 26 C58 31 61 44 58 57 C54 63 47 65 40 65 C51 64 56 54 56 42 C56 33 53 28 49 26 Z" fill="#efe6d8" opacity=".65"/><path d="M23 58 Q40 64 57 58" fill="none" stroke="#ef4444" stroke-width="5" stroke-linecap="round"/><circle cx="40" cy="63" r="4.2" fill="#ffd60a" stroke="${OUT}" stroke-width="2"/><circle cx="40" cy="63.6" r="1.1" fill="${OUT}"/><ellipse cx="40" cy="45.5" rx="3.4" ry="2.5" fill="${OUT}"/><ellipse cx="38.8" cy="44.7" rx="1.1" ry=".7" fill="#fff" opacity=".6"/><path d="M36 50.5 Q38 53.5 40 50.5 Q42 53.5 44 50.5" fill="none" stroke="${OUT}" stroke-width="2" stroke-linecap="round"/><path d="M38 52 C38 56 42 56 42 52 Z" fill="#ff758f"/>${cuteFace(29.5, 50.5, 41.5, 4.1, '#ff9aa8', 'n')}`,
  };
  const PRIZES = [
    { id: 'bear', name: '곰', r: 1, c: '#b07a4a', w: '#f2d3b0', fx: 'honey', fxName: '꿀빛 온기', trail: '#f2c17d', p: ['XX....XX', 'XXXXXXXX', 'XXoXXoXX', 'XXXwwXXX', 'XXXXXXXX', '.XXXXXX.', '.XXXXXX.', '.XX..XX.'] },
    { id: 'bunny', name: '토끼', r: 1, c: '#ffb3cf', w: '#ffffff', fx: 'heart', fxName: '핑크 반짝이', trail: '#ff9ec7', p: ['.X....X.', '.X....X.', '.XX..XX.', 'XXXXXXXX', 'XXoXXoXX', 'XXXwwXXX', '.XXXXXX.', '.XX..XX.'] },
    { id: 'cat', name: '고양이', r: 1, c: '#a8a8b0', w: '#ffc0cb', fx: 'pink', fxName: '분홍 오라', trail: '#ffc0cb', p: ['X......X', 'XX....XX', 'XXXXXXXX', 'XoXXXXoX', 'XXXwwXXX', 'XXXXXXXX', '.XXXXXX.', '.X....X.'] },
    { id: 'chick', name: '병아리', r: 1, c: '#ffd60a', w: '#ff9500', fx: 'spark', fxName: '노란 깃털', trail: '#ffe066', p: ['...XX...', '..XXXX..', '.XoXXoX.', '.XXwwXX.', 'XXXXXXXX', 'XXXXXXXX', '.XXXXXX.', '..w..w..'] },
    { id: 'frog', name: '개구리', r: 1, c: '#5cbf4a', w: '#ff8a8a', fx: 'ripple', fxName: '연못 물결', trail: '#7de06a', p: ['.XX..XX.', 'XoXXXXoX', 'XXXXXXXX', 'XwwwwwwX', 'XXXXXXXX', '.XXXXXX.', 'XX....XX', '........'] },
    { id: 'octo', name: '문어', r: 1, c: '#ff6b4a', w: '#ffffff', fx: 'bubble', fxName: '바다 거품', trail: '#7cc8ff', p: ['..XXXX..', '.XXXXXX.', 'XXoXXoXX', 'XXXXXXXX', '.XXXXXX.', 'X.X.X.X.', 'X.X.X.X.', '........'] },
    { id: 'mush', name: '버섯', r: 1, c: '#e5533c', w: '#fff3e0', fx: 'spore', fxName: '포자 반짝이', trail: '#ffd8a8', p: ['..XXXX..', '.XwXXwX.', 'XXXXXXXX', 'XwXXXXwX', '..wwww..', '..woow..', '..wwww..', '..wwww..'] },
    { id: 'peng', name: '펭귄', r: 2, c: '#2b2d42', w: '#ffffff', fx: 'snow', fxName: '눈송이 오라', trail: '#cfe8ff', p: ['..XXXX..', '.XXXXXX.', '.XowwoX.', '.XwwwwX.', 'XXwwwwXX', 'XXwwwwXX', '.XwwwwX.', '..w..w..'] },
    { id: 'ghost', name: '유령', r: 2, c: '#e8e8ff', w: '#ff9ec7', fx: 'ghost', fxName: '반투명 잔상', trail: '#c9c0ff', p: ['..XXXX..', '.XXXXXX.', 'XXoXXoXX', 'XXXXXXXX', 'XXXwwXXX', 'XXXXXXXX', 'XXXXXXXX', 'X.XX.XX.'] },
    { id: 'slime', name: '젤리', r: 2, c: '#5ac8fa', w: '#ffffff', fx: 'jelly', fxName: '말랑 물방울', trail: '#7dd3fc', p: ['........', '...XX...', '..XXXX..', '.XXwXXX.', 'XXoXXoXX', 'XXXXXXXX', 'XXXXXXXX', '.XXXXXX.'] },
    { id: 'bcat', name: '검은 고양이', r: 2, c: '#3a3a3c', w: '#ffd60a', fx: 'moon', fxName: '달빛 잔상', trail: '#a78bfa', p: ['X......X', 'XX....XX', 'XXXXXXXX', 'XwXXXXwX', 'XXXXXXXX', 'XXXXXXXX', '.XXXXXX.', '.X....X.'] },
    { id: 'capy', name: '카피바라', r: 3, c: '#b88458', w: '#ff8c1a', fx: 'capy', fxName: '온천 귤 스파', trail: '#ff5c5c', p: ['...ww...', '.X....X.', 'XXXXXXXX', 'XoXXXXoX', 'XXooooXX', 'XXXXXXXX', '.XXXXXX.', '.XX..XX.'] },
    { id: 'star', name: '황금별', r: 4, c: '#ffc800', w: '#fff6c2', fx: 'gold', fxName: '황금 별빛 잔상', trail: '#ffd60a', p: ['...XX...', '...XX...', 'XXXXXXXX', '.XoXXoX.', '..XwwX..', '.XX..XX.', 'XX....XX', '........'] },
    { id: 'gildong', name: '길동', r: 4, c: '#ffffff', w: '#ef4444', fx: 'jindo', fxName: '황금 방울 햇살', trail: '#fff3b0', p: ['X......X', 'XX....XX', 'XXXXXXXX', 'XoXXXXoX', 'XXXooXXX', 'XwwwwwwX', '.XXXXXX.', '.XX..XX.'] },
  ];
  const ls = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
  const book = () => { try { return JSON.parse(ls.get('yd.crane.book') || '{}'); } catch { return {}; } };
  // 최초 1회: 전설 펫 '길동'(하얀 진돗개)을 도감에 지급하고 기본 장착
  if (!ls.get('yd.gift.gildong')) {
    const b = book();
    b.gildong = Math.max(1, b.gildong || 0);
    ls.set('yd.crane.book', JSON.stringify(b));
    ls.set('yd.avatar', 'gildong');
    ls.set('yd.gift.gildong', '1');
  }
  const pity = () => Number(ls.get('yd.crane.pity') || 0);
  const left = () => Math.max(1, PITY - pity());
  function pickPrize() {
    const roll = Math.random(), r = roll < 0.08 ? 4 : roll < 0.22 ? 3 : roll < 0.48 ? 2 : 1;
    const list = PRIZES.filter(p => p.r === r);
    return list[Math.floor(Math.random() * list.length)];
  }
  // 도감·결과·홈 펫용 고화질 소프트 벡터 SVG (미발견 인형은 실루엣)
  function prizeSvg(pz, known) {
    const body = ART[pz.id] || '';
    const style = known ? '' : ' style="filter:brightness(0) opacity(.32)"';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="8 8 64 64"${style}>${body}</svg>`;
  }
  // 64x64 오프스크린 캔버스 캐시: 최초 1회만 래스터화하고 60fps 게임 중엔 drawImage 1회로 고속 렌더링
  const spriteCache = {};
  function warmCache() {
    if (typeof document === 'undefined' || typeof Image === 'undefined') return;
    PRIZES.forEach(pz => {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="8 8 64 64" width="96" height="96">${ART[pz.id] || ''}</svg>`;
      const img = new Image();
      img.onload = () => {
        const cv = document.createElement('canvas');
        cv.width = 96; cv.height = 96;
        cv.getContext('2d').drawImage(img, 0, 0, 96, 96);
        spriteCache[pz.id] = cv;
      };
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    });
  }
  warmCache();
  function bookHtml() {
    const b = book();
    return `<div class="book">${PRIZES.map(pz => `<div style="border-color:${RARITY[pz.r][1]}">${prizeSvg(pz, b[pz.id])}<span>${b[pz.id] ? pz.name : '???'}</span>${b[pz.id] > 1 ? `<em>x${b[pz.id]}</em>` : ''}</div>`).join('')}</div>`;
  }
  // 인형별 고유 오라/이펙트 (모든 게임 공용)
  function drawFx(ctx, pz, x, y, sz, t) {
    if (!pz || !pz.fx) return;
    const r = sz * 0.65;
    ctx.save();
    if (pz.fx === 'gold' || pz.fx === 'jindo') {
      // 전설 황금별 · 길동(하얀 진돗개): 따스한 황금 빛무리 + 공전하는 반짝이 별 3개
      ctx.fillStyle = pz.fx === 'jindo'
        ? `rgba(255,228,120,${0.25 + 0.1 * Math.sin(t * 6.5)})`
        : `rgba(255,214,10,${0.22 + 0.1 * Math.sin(t * 7)})`;
      ctx.beginPath(); ctx.arc(x, y, r * 1.24, 0, Math.PI * 2); ctx.fill();
      if (pz.fx === 'jindo') {
        ctx.strokeStyle = `rgba(255,214,10,${0.45 + 0.2 * Math.sin(t * 5)})`;
        ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.arc(x, y, r * 1.08, 0, Math.PI * 2); ctx.stroke();
      }
      for (let i = 0; i < 3; i++) {
        const an = t * 3.4 + i * Math.PI * 2 / 3;
        const sx = x + Math.cos(an) * r * 1.08, sy = y + Math.sin(an) * r * 0.88;
        ctx.fillStyle = pz.fx === 'jindo' && i === 0 ? '#ef4444' : (i % 2 ? '#ffffff' : '#ffd60a');
        ctx.beginPath(); ctx.arc(sx, sy, 1.5 + 0.5 * Math.sin(t * 10 + i), 0, Math.PI * 2); ctx.fill();
      }
    } else if (pz.fx === 'capy') {
      // 에픽 카피바라: 붉은 에픽 링 + 온천 김 & 반짝이 귤빛 스파크
      ctx.fillStyle = `rgba(239,68,68,${0.18 + 0.08 * Math.sin(t * 6)})`;
      ctx.beginPath(); ctx.arc(x, y, r * 1.15, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = `rgba(239,68,68,${0.5 + 0.2 * Math.sin(t * 5)})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(x, y, r * 1.04, 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < 2; i++) {
        const p = (t * 0.8 + i * 0.5) % 1;
        const sx = x + (i ? 1 : -1) * (r * 0.6) + Math.sin(t * 4 + i) * 1.6;
        const sy = y + r * 0.2 - p * r * 1.6;
        ctx.fillStyle = i ? `rgba(255,140,26,${0.85 * (1 - p)})` : `rgba(255,255,255,${0.75 * (1 - p)})`;
        ctx.beginPath(); ctx.arc(sx, sy, 1.5, 0, Math.PI * 2); ctx.fill();
      }
    } else if (pz.fx === 'ghost') {
      // 유령: 몽환적인 연보라 오라 + 떠도는 영혼 불꽃
      ctx.fillStyle = `rgba(180,170,255,${0.2 + 0.08 * Math.sin(t * 5)})`;
      ctx.beginPath(); ctx.arc(x, y, r * 1.12, 0, Math.PI * 2); ctx.fill();
      const sy = y + Math.sin(t * 4) * 3;
      ctx.fillStyle = 'rgba(232,232,255,.75)';
      ctx.beginPath(); ctx.arc(x - r, sy - 3, 1.4, 0, Math.PI * 2); ctx.arc(x + r, sy + 2, 1.2, 0, Math.PI * 2); ctx.fill();
    } else if (pz.fx === 'moon') {
      // 검은 고양이: 보라 달빛 링 + 노란 별점
      ctx.strokeStyle = `rgba(167,139,250,${0.45 + 0.2 * Math.sin(t * 5)})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(x, y, r * 1.02, 0, Math.PI * 2); ctx.stroke();
      const an = -t * 2.8;
      ctx.fillStyle = '#ffd60a';
      ctx.beginPath(); ctx.arc(x + Math.cos(an) * r * 1.05, y + Math.sin(an) * r * 1.05, 1.5, 0, Math.PI * 2); ctx.fill();
    } else if (pz.fx === 'snow') {
      // 펭귄: 차가운 하늘 오라 + 흩날리는 눈송이 2개
      ctx.fillStyle = 'rgba(186,230,253,.2)';
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 2; i++) {
        const sx = x + Math.sin(t * 3 + i * 3.1) * r, sy = y - r + ((t * 16 + i * r) % (r * 2));
        ctx.beginPath(); ctx.arc(sx, sy, 1.2, 0, Math.PI * 2); ctx.fill();
      }
    } else if (pz.fx === 'jelly' || pz.fx === 'bubble') {
      // 젤리·문어: 올라가는 투명 거품 2개
      ctx.strokeStyle = 'rgba(125,211,252,.7)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 2; i++) {
        const p = (t * 0.9 + i * 0.5) % 1;
        const bx = x + (i ? 1 : -1) * (r * 0.75 + Math.sin(t * 5 + i) * 1.5), by = y + r * 0.4 - p * r * 1.6;
        ctx.beginPath(); ctx.arc(bx, by, 1.6 * (1 - p * 0.3), 0, Math.PI * 2); ctx.stroke();
      }
    } else if (pz.fx === 'ripple') {
      // 개구리: 퍼지는 연못 물결
      const p = (t * 1.1) % 1;
      ctx.strokeStyle = `rgba(92,191,74,${0.5 * (1 - p)})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.ellipse(x, y + sz * 0.44, sz * (0.35 + p * 0.45), sz * (0.1 + p * 0.14), 0, 0, Math.PI * 2); ctx.stroke();
    } else {
      // 일반 인형: 부드러운 시그니처 오라 + 작은 반짝이
      const col = pz.trail || pz.c;
      ctx.globalAlpha = 0.22 + 0.08 * Math.sin(t * 5);
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(x, y, r * 0.96, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 0.85;
      const an = t * 2.4;
      ctx.beginPath(); ctx.arc(x + Math.cos(an) * r, y + Math.sin(an) * r * 0.7, 1.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  // 다른 게임에서도 뽑은 인형을 캐릭터로 쓸 수 있게 꺼내 둔다
  window.Dolls = {
    list: PRIZES, RARITY, svg: prizeSvg, owned: book, drawFx, cache: spriteCache,
    avatar() { const id = ls.get('yd.avatar'); return id && book()[id] ? PRIZES.find(p => p.id === id) : null; },
    setAvatar(id) { ls.set('yd.avatar', id || ''); },
    // 오프스크린 캐시가 준비되면 drawImage 1회로 고속 일러스트 출력, 로딩 직전 1프레임은 픽셀 폴백
    draw(rrect, pz, x, y, s, ctxOpt) {
      const ctx = ctxOpt || (rrect && rrect._ctx);
      const cached = spriteCache[pz.id];
      if (ctx && cached) {
        const sz = 8 * s;
        ctx.drawImage(cached, x - sz * 0.08, y - sz * 0.08, sz * 1.16, sz * 1.16);
        return;
      }
      pz.p.forEach((row, yy) => [...row].forEach((ch, xx) => { if (ch !== '.') rrect(ch === 'o' ? INK : ch === 'w' ? pz.w : pz.c, x + xx * s - s * 0.06, y + yy * s - s * 0.06, s * 1.12, s * 1.12, s * 0.45); }));
    },
  };
  const showBook = (a) => a.popup(`<h2>도감 ${Object.keys(book()).length}/${PRIZES.length}</h2>${bookHtml()}<p class="muted-l">테두리: 회색 일반 · 파랑 희귀 · 빨강 에픽 · 노랑 전설</p>`, [['돌아가기', a.ready]]);

  Mini.register({
    id: 'crane', order: 1, name: '인형뽑기', how: '꾹 누르는 동안 집게가 오른쪽으로<br>떼면 내려가서 잡아요', unit: '종', medals: [4, 9, 14], color: '#ff6fb5', cost: 1,
    icon: ['XXXXXXXX', '...XX...', '...XX...', '..XXXX..', '.X....X.', '.X....X.', '..X..X..', '........'],
    readyHtml: (a) => `<p>코인 <b>${a.coins()}</b>개 · 도감 ${Object.keys(book()).length}/${PRIZES.length}</p><p class="muted-l">${left()}번 안에 한 번은 집게가 세게 잡아요</p>`,
    readyButtons: (a) => [['도감 보기', () => showBook(a), true]],
    create(a) {
      const W = a.W, H = a.H, ctx = a.ctx;
      const top = 70, floorY = Math.round(H * 0.72), chuteX = 6, chuteW = 34;
      const homeX = chuteX + chuteW / 2 - 6;
      const prizes = [], falling = [];
      function place() {
        for (let k = 0; k < 40; k++) {
          const x = 48 + Math.random() * (W - 70);
          if (prizes.every(p => Math.abs(p.x - x) >= 19)) { prizes.push({ pz: pickPrize(), x, y: floorY - 16 }); return; }
        }
      }
      for (let k = 0; k < 6; k++) place();
      let st = 'aim', cx = homeX, rope = 0, ropeMax = 1, open = 1, held = null, slipAt = null, slipped = false, t = 0, carryFrom = 0;
      const clawY = () => top + 6 + rope;
      const target = () => prizes.find(p => Math.abs((p.x + 8) - (cx + 6)) <= 9);
      function progress() {
        if (st === 'lift') return 0.5 * (1 - rope / ropeMax);
        if (st === 'carry') return 0.5 + 0.5 * (carryFrom - cx) / Math.max(1, carryFrom - homeX);
        return 1;
      }
      function win(pz) {
        const b = book(), isNew = !b[pz.id];
        b[pz.id] = (b[pz.id] || 0) + 1;
        ls.set('yd.crane.book', JSON.stringify(b));
        ls.set('yd.crane.pity', 0);
        Sound.sfx('win');
        // 등급별 도파민 획득 연출
        if (pz.r === 4) { a.fx.confetti(140); a.fx.flash('#ffd60a', 0.45); a.fx.shake(4.5, 0.45); a.fx.banner('★ 전설 획득! ★', '#ffd60a'); }
        else if (pz.r === 3) { a.fx.confetti(105); a.fx.flash('#ef4444', 0.35); a.fx.shake(3.4, 0.35); a.fx.banner('◆ 에픽 획득! ◆', '#ef4444'); }
        else if (pz.r === 2) { a.fx.confetti(80); a.fx.flash('#3a9bff', 0.3); a.fx.shake(2.5, 0.25); a.fx.banner('희귀 획득!', '#3a9bff'); }
        else { a.fx.confetti(40); a.fx.pop('GET!', chuteX + chuteW / 2, floorY - 28, '#ffd60a', 15); }
        a.record(Object.keys(b).length);
        st = 'done';
        a.popup(`<h2>${isNew ? '새 인형!' : '획득!'}</h2><div class="prize-big" style="border-color:${RARITY[pz.r][1]}">${prizeSvg(pz, true)}</div>
          <p><b>${pz.name}</b> · ${RARITY[pz.r][0]}${isNew ? '' : ` (${b[pz.id]}개째)`}</p><p>도감 ${Object.keys(b).length}/${PRIZES.length} · 코인 ${a.coins()}개</p>`,
          [[`한 번 더 (코인 1개)`, a.again], ['내 캐릭터로 쓰기', () => { Dolls.setAvatar(pz.id); if (window.toast) toast(`${pz.name}을(를) 내 캐릭터로 정했어요`); a.ready(); }, true], ['게임 목록으로', a.exit, true]]);
      }
      function lose(kind) {
        ls.set('yd.crane.pity', pity() + 1);
        Sound.sfx('pop');
        st = 'done';
        // 문구는 안티그래비티 버전 멘트에서 골랐다
        const line = kind === 'empty' ? ['?', '집중 안 하지'][Math.floor(Math.random() * 2)]
          : kind === 'late' ? ['다 와서 이걸...', '눈앞이었는데 ㅋㅋㅋ'][Math.floor(Math.random() * 2)]
          : ['아쉽네 ㅋㅋ', '어우 아까워라 ㅋㅋ', '방심했지'][Math.floor(Math.random() * 3)];
        a.popup(`<h2>놓쳤다</h2>${a.tauntHtml(line)}<p>${left()}번 안에 한 번은 세게 잡아요</p><p>코인 ${a.coins()}개</p>`,
          [[`한 번 더 (코인 1개)`, a.again], ['게임 목록으로', a.exit, true]]);
      }
      return {
        down() { if (st === 'aim') { st = 'move'; Sound.sfx('tap'); } },
        up() { if (st === 'move') st = 'drop'; },
        update(dt) {
          t += dt;
          if (st === 'move') { cx = Math.min(W - 18, cx + 55 * dt); if (cx >= W - 18) st = 'drop'; }
          else if (st === 'drop') {
            rope += 140 * dt;
            const tg = target(), stopY = tg ? tg.y : floorY - 2;
            if (clawY() + 10 >= stopY) { st = 'grab'; t = 0; }
          } else if (st === 'grab') {
            open = Math.max(0, 1 - t / 0.3);
            if (t >= 0.45) {
              const tg = target();
              const strong = pity() + 1 >= PITY || Math.random() < STRONG;
              if (tg) {
                held = tg; prizes.splice(prizes.indexOf(tg), 1);
                const aligned = Math.abs((tg.x + 8) - (cx + 6)) <= 3;
                const slip = strong ? 0 : Math.max(0, SLIP[tg.pz.r] - (aligned && tg.pz.r < 4 ? 0.07 : 0));
                if (strong) { a.fx.flash('#ffd60a', 0.22); a.fx.shake(2.5, 0.25); a.fx.burst(cx + 6, clawY() + 12, ['#ffd60a', '#ffffff'], 16, 95); a.fx.pop('강력 그립!', cx + 6, clawY() - 8, '#ffd60a', 14); Sound.sfx('coin'); }
                else { a.fx.burst(cx + 6, clawY() + 12, '#ffffff', 6, 45); }
                // 실제 기계처럼 주로 올라가는 도중에 놓치고, 가끔 출구 앞에서 놓친다
                slipAt = Math.random() < slip ? (Math.random() < 0.8 ? 0.1 + Math.random() * 0.45 : 0.55 + Math.random() * 0.35) : null;
              }
              ropeMax = rope; st = 'lift'; Sound.sfx('grab');
            }
          } else if (st === 'lift' || st === 'carry') {
            if (st === 'lift') { rope = Math.max(0, rope - 95 * dt); if (rope === 0) { st = 'carry'; carryFrom = cx; } }
            else { cx = Math.max(homeX, cx - 60 * dt); if (cx <= homeX) { st = 'release'; t = 0; } }
            if (held && slipAt !== null && progress() >= slipAt) {
              falling.push({ pz: held.pz, x: cx - 2, y: clawY() + 8, vy: 0, late: progress() > 0.75 });
              a.fx.shake(2.5, 0.25); a.fx.pop('앗!', cx + 6, clawY(), '#ff5c5c', 14); Sound.sfx('pop');
              held = null; slipped = true;
            }
          } else if (st === 'release') {
            open = Math.min(1, t / 0.25);
            if (held) { falling.push({ pz: held.pz, x: cx - 2, y: clawY() + 8, vy: 0 }); held = null; }
            if (t > 0.9 && !falling.length) lose(slipped ? 'slip' : 'empty');
          }
          // 떨어지는 인형: 출구 위로 떨어지면 획득
          for (const f of falling.slice()) {
            f.vy += 700 * dt; f.y += f.vy * dt;
            const inChute = f.x + 8 < chuteX + chuteW;
            if (inChute && f.y > floorY + 10) { falling.splice(falling.indexOf(f), 1); return win(f.pz); }
            if (!inChute && f.y >= floorY - 16) {
              f.y = floorY - 16; falling.splice(falling.indexOf(f), 1); Sound.sfx('thud');
              prizes.push({ pz: f.pz, x: Math.min(W - 22, Math.max(44, f.x)), y: f.y });
              if (st === 'carry' || st === 'release' || st === 'lift') { st = 'wait'; t = 0; this.lateSlip = f.late; }
            }
          }
          if (st === 'wait' && t > 0.6) lose(this.lateSlip ? 'late' : 'slip');
          a.score(`코인 ${a.coins()} · 천장 ${left()}`);
        },
        draw() {
          // 기계 몸체와 유리 (플랫)
          a.rect('#ff8cc6', 0, 0, W, H);
          a.rrect('#ff6fb5', 0, 0, W, 54, 0);
          const g = ctx.createLinearGradient(0, top - 10, 0, floorY);
          g.addColorStop(0, '#eef9ff'); g.addColorStop(1, '#d3efff');
          a.rrect('#e0559e', 2, top - 14, W - 4, floorY - top + 18, 10);
          ctx.fillStyle = g; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(6, top - 10, W - 12, floorY - top + 10, 8); else ctx.rect(6, top - 10, W - 12, floorY - top + 10); ctx.fill();
          a.poly('rgba(255,255,255,.55)', [14, top, 22, top, 14, floorY - 30]);              // 유리 반사
          a.rrect('#8e5bb5', 6, floorY, W - 12, H - floorY - 30, 6);
          for (let x = 14; x < W - 14; x += 14) a.ellipse('#a274c9', x, floorY + 6, 4, 1.2);
          // 출구
          a.rrect('#3a3a3c', chuteX, floorY - 20, chuteW, H - floorY - 10, 6);
          a.rrect('#1c1c1e', chuteX + 4, floorY - 16, chuteW - 8, H - floorY - 18, 4);
          a.rrect('#ffd60a', chuteX, floorY - 23, chuteW, 4, 2);
          a.text('출구', chuteX + chuteW / 2, floorY + 18, 9, '#ffd60a');
          // 레일
          a.rrect('#5a5a5f', 6, top - 7, W - 12, 3, 1.5);
          // 인형
          const drawPz = (pz, x, y) => Dolls.draw(a.rrect, pz, x, y, 2);
          prizes.forEach(p => {
            a.ellipse('rgba(0,0,0,.15)', p.x + 8, p.y + 16, 8, 1.8);
            drawPz(p.pz, p.x, p.y);
            if (p.pz.r > 1) a.circle(RARITY[p.pz.r][1], p.x + 15, p.y - 2, 1.2 + Math.abs(Math.sin(t * 3 + p.x)) * 1.2);
          });
          falling.forEach(f => drawPz(f.pz, f.x, f.y));
          // 집게
          const y = clawY();
          a.rrect('#5a5a5f', cx - 3, top - 10, 18, 7, 2);
          a.rrect('#8e8e93', cx + 5, top - 3, 2, y - top + 3, 1);
          a.rrect('#d1d1d6', cx, y, 12, 5, 2); a.rrect('#a1a1a6', cx + 6, y, 6, 5, 2);
          const spread = open * 4;
          ctx.strokeStyle = '#8e8e93'; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
          ctx.beginPath(); ctx.moveTo(cx + 2, y + 5); ctx.lineTo(cx - spread, y + 10); ctx.lineTo(cx + 1 - spread * 0.3, y + 13); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(cx + 10, y + 5); ctx.lineTo(cx + 12 + spread, y + 10); ctx.lineTo(cx + 11 + spread * 0.3, y + 13); ctx.stroke();
          if (held) drawPz(held.pz, cx - 2, y + 8);
          // 조준 보조선과 안내
          if (st === 'aim' || st === 'move') {
            for (let yy = y + 16; yy < floorY - 4; yy += 7) a.rrect('rgba(0,0,0,.15)', cx + 5, yy, 2, 4, 1);
            a.text(st === 'aim' ? '꾹 누르면 집게가 움직여요' : '원하는 곳에서 떼세요', W / 2, top - 24, 11, '#fff');
          }
        },
      };
    },
  });
})();
