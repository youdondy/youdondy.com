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
    let s = `<g class="pet-face-def"><ellipse cx="${lx - 6}" cy="${y + 6.5}" rx="5.5" ry="3.2" fill="${bc}" opacity=".62"/>`
      + `<ellipse cx="${rx + 6}" cy="${y + 6.5}" rx="5.5" ry="3.2" fill="${bc}" opacity=".62"/>`
      + `<circle cx="${lx}" cy="${y}" r="${r}" fill="${OUT}"/><circle cx="${rx}" cy="${y}" r="${r}" fill="${OUT}"/>`
      + `<circle cx="${lx - 1.4}" cy="${y - 1.5}" r="${(r * 0.38).toFixed(1)}" fill="#fff"/><circle cx="${rx - 1.4}" cy="${y - 1.5}" r="${(r * 0.38).toFixed(1)}" fill="#fff"/>`
      + `<circle cx="${lx + 1.5}" cy="${y + 1.4}" r="${(r * 0.18).toFixed(1)}" fill="#fff"/><circle cx="${rx + 1.5}" cy="${y + 1.4}" r="${(r * 0.18).toFixed(1)}" fill="#fff"/>`;
    if (m === 'w') s += `<path d="M36 ${y + 5.5} Q38 ${y + 9} 40 ${y + 5.5} Q42 ${y + 9} 44 ${y + 5.5}" fill="none" stroke="${OUT}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>`;
    else if (m === 's') s += `<path d="M36 ${y + 5} Q40 ${y + 9.5} 44 ${y + 5}" fill="none" stroke="${OUT}" stroke-width="2.1" stroke-linecap="round"/>`;
    else if (m === 'o') s += `<ellipse cx="40" cy="${y + 6.5}" rx="2.8" ry="3.2" fill="#ff758f" stroke="${OUT}" stroke-width="1.8"/>`;
    return s + '</g>';
  };
  // 공용 표정 오버레이 10종 (22종 전체에 1세트로 재사용 · var(--fi)로 어두운 얼굴도 선명)
  const FI = 'var(--fi,#2e2428)';
  const MOOD_FACES = {
    hurt: `<path d="M26 39 L33 43 L26 47 M54 39 L47 43 L54 47" fill="none" stroke="${FI}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M34 51 Q37 48 40 51 Q43 54 46 51" fill="none" stroke="${FI}" stroke-width="2.2" stroke-linecap="round"/><circle cx="24" cy="49" r="2.2" fill="#38bdf8"/><circle cx="56" cy="49" r="2.2" fill="#38bdf8"/>`,
    happy: `<ellipse cx="23" cy="49" rx="5.5" ry="3.2" fill="#ff85a8" opacity=".75"/><ellipse cx="57" cy="49" rx="5.5" ry="3.2" fill="#ff85a8" opacity=".75"/><path d="M25 44 Q30 38 35 44 M45 44 Q50 38 55 44" fill="none" stroke="${FI}" stroke-width="2.8" stroke-linecap="round"/><path d="M35 49 Q40 56 45 49" fill="#ff758f" stroke="${FI}" stroke-width="2" stroke-linecap="round"/>`,
    angry: `<path d="M25 38 L34 42 M55 38 L46 42" stroke="${FI}" stroke-width="2.8" stroke-linecap="round"/><circle cx="30" cy="44" r="3.4" fill="${FI}"/><circle cx="50" cy="44" r="3.4" fill="${FI}"/><path d="M35 53 Q40 48 45 53" fill="none" stroke="${FI}" stroke-width="2.4" stroke-linecap="round"/>`,
    sleep: `<path d="M25 44 Q30 48 35 44 M45 44 Q50 48 55 44" fill="none" stroke="${FI}" stroke-width="2.5" stroke-linecap="round"/><circle cx="40" cy="52" r="2.4" fill="#ff9bb5" stroke="${FI}" stroke-width="1.6"/>`,
    eat: `<path d="M25 43 Q30 38 35 43 M45 43 Q50 38 55 43" fill="none" stroke="${FI}" stroke-width="2.6" stroke-linecap="round"/><ellipse cx="40" cy="51.5" rx="4.2" ry="3.6" fill="#ff758f" stroke="${FI}" stroke-width="2"/><ellipse cx="24" cy="49" rx="5" ry="3" fill="#ff9bb5" opacity=".72"/><ellipse cx="56" cy="49" rx="5" ry="3" fill="#ff9bb5" opacity=".72"/>`,
    // 현대식 성격 표정 5종 추가: 능글(smug), 영혼탈곡(deadpan), 도파민반짝(sparkle), 극I수줍(shy), 충격(shock)
    smug: `<path d="M25 41 L35 42.5 M45 42.5 L55 41" stroke="${FI}" stroke-width="2.4" stroke-linecap="round"/><circle cx="30.5" cy="45" r="2.8" fill="${FI}"/><circle cx="50.5" cy="45" r="2.8" fill="${FI}"/><path d="M34 51.5 Q42 54.5 47 48.5" fill="none" stroke="${FI}" stroke-width="2.3" stroke-linecap="round"/>`,
    deadpan: `<path d="M25 43.5 H35 M45 43.5 H55 M35.5 51.5 H44.5" stroke="${FI}" stroke-width="2.6" stroke-linecap="round"/>`,
    sparkle: `<path d="M30 37.5 L31.7 41.8 L36 43.5 L31.7 45.2 L30 49.5 L28.3 45.2 L24 43.5 L28.3 41.8 Z M50 37.5 L51.7 41.8 L56 43.5 L51.7 45.2 L50 49.5 L48.3 45.2 L44 43.5 L48.3 41.8 Z" fill="#ffd60a" stroke="${FI}" stroke-width="1.3" stroke-linejoin="round"/><path d="M35 50 Q40 57 45 50 Z" fill="#ff758f" stroke="${FI}" stroke-width="1.9" stroke-linejoin="round"/>`,
    shy: `<ellipse cx="23" cy="49" rx="6" ry="3.5" fill="#ff6b9d" opacity=".82"/><ellipse cx="57" cy="49" rx="6" ry="3.5" fill="#ff6b9d" opacity=".82"/><circle cx="30" cy="43.5" r="3.4" fill="${FI}"/><circle cx="50" cy="43.5" r="3.4" fill="${FI}"/><circle cx="29" cy="42.2" r="1.3" fill="#fff"/><circle cx="49" cy="42.2" r="1.3" fill="#fff"/><path d="M36.5 51 Q40 48.5 43.5 51" fill="none" stroke="${FI}" stroke-width="2" stroke-linecap="round"/><path d="M56 36 C58 39 58 41 56 41 C54 41 54 39 56 36 Z" fill="#38bdf8"/>`,
    shock: `<circle cx="30" cy="43" r="4.8" fill="#fff" stroke="${FI}" stroke-width="2.2"/><circle cx="50" cy="43" r="4.8" fill="#fff" stroke="${FI}" stroke-width="2.2"/><circle cx="30" cy="43" r="1.7" fill="${FI}"/><circle cx="50" cy="43" r="1.7" fill="${FI}"/><ellipse cx="40" cy="52.5" rx="3.4" ry="4" fill="#ff758f" stroke="${FI}" stroke-width="2"/>`,
  };
  const ART = {
    bear: `<circle cx="22" cy="23" r="10" fill="#b98354" stroke="${OUT}" stroke-width="2.8"/><circle cx="22" cy="23" r="5.5" fill="#f5d9ba"/><circle cx="58" cy="23" r="10" fill="#b98354" stroke="${OUT}" stroke-width="2.8"/><circle cx="58" cy="23" r="5.5" fill="#f5d9ba"/><path d="M18 46 C18 26 26 20 40 20 C54 20 62 26 62 46 C62 61 54 67 40 67 C26 67 18 61 18 46 Z" fill="#c58f5e" stroke="${OUT}" stroke-width="2.8"/><path d="M48 24 C57 28 60 40 58 55 C55 62 48 65 40 65 C51 64 56 54 56 42 C56 32 53 26 48 24 Z" fill="#a87244" opacity=".55"/><ellipse cx="40" cy="49" rx="10.5" ry="7.8" fill="#f8e3ca"/><ellipse cx="40" cy="45.5" rx="3.4" ry="2.4" fill="${OUT}"/><ellipse cx="29" cy="30" rx="5" ry="2.6" fill="#fff" opacity=".32" transform="rotate(-22 29 30)"/>${cuteFace(29.5, 50.5, 42, 4.1, '#ff9aa8', 'w')}`,
    bunny: `<ellipse cx="28" cy="20" rx="6.8" ry="15" transform="rotate(-10 28 20)" fill="#ffb8d2" stroke="${OUT}" stroke-width="2.8"/><ellipse cx="28.5" cy="21" rx="3.3" ry="9.5" transform="rotate(-10 28.5 21)" fill="#fff0f6"/><ellipse cx="52" cy="20" rx="6.8" ry="15" transform="rotate(14 52 20)" fill="#ffb8d2" stroke="${OUT}" stroke-width="2.8"/><ellipse cx="51.5" cy="21" rx="3.3" ry="9.5" transform="rotate(14 51.5 21)" fill="#fff0f6"/><path d="M18 49 C18 32 27 26 40 26 C53 26 62 32 62 49 C62 63 53 68 40 68 C27 68 18 63 18 49 Z" fill="#ffc2d9" stroke="${OUT}" stroke-width="2.8"/><ellipse cx="40" cy="59" rx="12" ry="7" fill="#fff5f9"/><ellipse cx="40" cy="47.5" rx="2.5" ry="1.8" fill="#ff6b9d"/><ellipse cx="29" cy="34" rx="4.8" ry="2.4" fill="#fff" opacity=".45" transform="rotate(-20 29 34)"/>${cuteFace(29.5, 50.5, 45, 4.1, '#ff7aa8', 'w')}`,
    cat: `<path d="M19 36 L17 16 L33 25 Z" fill="#b4b6c4" stroke="${OUT}" stroke-width="2.8" stroke-linejoin="round"/><path d="M21 31 L20 20 L29 26 Z" fill="#ffc2d4"/><path d="M61 36 L63 16 L47 25 Z" fill="#b4b6c4" stroke="${OUT}" stroke-width="2.8" stroke-linejoin="round"/><path d="M59 31 L60 20 L51 26 Z" fill="#ffc2d4"/><path d="M17 48 C17 30 26 23 40 23 C54 23 63 30 63 48 C63 62 54 67 40 67 C26 67 17 62 17 48 Z" fill="#bfc1cf" stroke="${OUT}" stroke-width="2.8"/><path d="M36 24 L36 31 M40 23.5 L40 32 M44 24 L44 31" stroke="#8e91a3" stroke-width="2.4" stroke-linecap="round"/><path d="M12 47 L20 48 M12 52 L20 51 M68 47 L60 48 M68 52 L60 51" stroke="${OUT}" stroke-width="2" stroke-linecap="round"/><polygon points="37.5,46 42.5,46 40,49" fill="#ff85a8"/>${cuteFace(29.5, 50.5, 44, 4.2, '#ff9cb8', 'w')}`,
    chick: `<path d="M36 21 C34 13 40 12 41 19 C43 13 48 15 44 21 Z" fill="#ffe03b" stroke="${OUT}" stroke-width="2.5" stroke-linejoin="round"/><ellipse cx="18" cy="49" rx="6" ry="9" transform="rotate(20 18 49)" fill="#ffd000" stroke="${OUT}" stroke-width="2.6"/><ellipse cx="62" cy="49" rx="6" ry="9" transform="rotate(-20 62 49)" fill="#ffd000" stroke="${OUT}" stroke-width="2.6"/><path d="M33 65 L31 70 M35 65 L35 70 M45 65 L45 70 M47 65 L49 70" stroke="#ff8800" stroke-width="2.8" stroke-linecap="round"/><path d="M19 47 C19 28 27 20 40 20 C53 20 61 28 61 47 C61 61 53 66 40 66 C27 66 19 61 19 47 Z" fill="#ffe03b" stroke="${OUT}" stroke-width="2.8"/><ellipse cx="29" cy="29" rx="5.5" ry="2.8" fill="#fff" opacity=".5" transform="rotate(-24 29 29)"/><polygon points="35.5,45.5 44.5,45.5 40,52" fill="#ff8c00" stroke="${OUT}" stroke-width="2" stroke-linejoin="round"/>${cuteFace(29.5, 50.5, 42, 4.1, '#ff8e72', 'n')}`,
    frog: `<circle cx="27" cy="27" r="10.5" fill="#6bd457" stroke="${OUT}" stroke-width="2.8"/><circle cx="53" cy="27" r="10.5" fill="#6bd457" stroke="${OUT}" stroke-width="2.8"/><path d="M16 50 C16 34 25 28 40 28 C55 28 64 34 64 50 C64 62 55 67 40 67 C25 67 16 62 16 50 Z" fill="#6bd457" stroke="${OUT}" stroke-width="2.8"/><ellipse cx="40" cy="58" rx="16" ry="8.5" fill="#d9f9c7"/><circle cx="27" cy="27" r="6.2" fill="#fff"/><circle cx="53" cy="27" r="6.2" fill="#fff"/><circle cx="27.5" cy="27" r="3.6" fill="${OUT}"/><circle cx="53.5" cy="27" r="3.6" fill="${OUT}"/><circle cx="26.2" cy="25.6" r="1.4" fill="#fff"/><circle cx="52.2" cy="25.6" r="1.4" fill="#fff"/><g class="pet-face-def"><ellipse cx="23" cy="45" rx="5.5" ry="3.2" fill="#ff8ea1" opacity=".72"/><ellipse cx="57" cy="45" rx="5.5" ry="3.2" fill="#ff8ea1" opacity=".72"/><path d="M31 44 Q40 51 49 44" fill="none" stroke="${OUT}" stroke-width="2.4" stroke-linecap="round"/></g>`,
    octo: `<path d="M18 54 C14 60 15 68 21 67 C25 66 26 60 27 57 C28 64 31 69 36 68 C39 67 40 62 40 58 C40 62 41 67 44 68 C49 69 52 64 53 57 C54 60 55 66 59 67 C65 68 66 60 62 54 Z" fill="#ff6d52" stroke="${OUT}" stroke-width="2.8" stroke-linejoin="round"/><path d="M18 42 C18 24 27 17 40 17 C53 17 62 24 62 42 C62 54 54 59 40 59 C26 59 18 54 18 42 Z" fill="#ff785a" stroke="${OUT}" stroke-width="2.8"/><ellipse cx="29" cy="26" rx="6" ry="3.2" fill="#fff" opacity=".45" transform="rotate(-24 29 26)"/><circle cx="21" cy="63" r="1.8" fill="#ffd6cc"/><circle cx="34" cy="64" r="1.8" fill="#ffd6cc"/><circle cx="46" cy="64" r="1.8" fill="#ffd6cc"/><circle cx="59" cy="63" r="1.8" fill="#ffd6cc"/>${cuteFace(30, 50, 41, 4.1, '#ffb3c6', 'o')}`,
    mush: `<path d="M26 43 L26 60 C26 65 32 67 40 67 C48 67 54 65 54 60 L54 43 Z" fill="#fff5e6" stroke="${OUT}" stroke-width="2.8"/><path d="M14 43 C14 23 25 16 40 16 C55 16 66 23 66 43 C66 47 58 49 40 49 C22 49 14 47 14 43 Z" fill="#ee5642" stroke="${OUT}" stroke-width="2.8"/><circle cx="26" cy="31" r="5.5" fill="#fff5e6"/><circle cx="43" cy="24" r="4.5" fill="#fff5e6"/><circle cx="54" cy="35" r="5" fill="#fff5e6"/><circle cx="35" cy="38" r="3" fill="#fff5e6"/>${cuteFace(33, 47, 54, 3.4, '#ff9aa8', 's')}`,
    peng: `<ellipse cx="18" cy="48" rx="5.5" ry="11" transform="rotate(18 18 48)" fill="#2f3652" stroke="${OUT}" stroke-width="2.6"/><ellipse cx="62" cy="48" rx="5.5" ry="11" transform="rotate(-18 62 48)" fill="#2f3652" stroke="${OUT}" stroke-width="2.6"/><ellipse cx="32" cy="67" rx="5.5" ry="3" fill="#ff9f1c" stroke="${OUT}" stroke-width="2.2"/><ellipse cx="48" cy="67" rx="5.5" ry="3" fill="#ff9f1c" stroke="${OUT}" stroke-width="2.2"/><path d="M19 46 C19 25 27 18 40 18 C53 18 61 25 61 46 C61 61 53 66 40 66 C27 66 19 61 19 46 Z" fill="#323956" stroke="${OUT}" stroke-width="2.8"/><path d="M25 46 C25 34 30 30 35 32 C37.5 33 39 36 40 37 C41 36 42.5 33 45 32 C50 30 55 34 55 46 C55 59 49 64 40 64 C31 64 25 59 25 46 Z" fill="#fff"/><polygon points="36,44 44,44 40,49.5" fill="#ff9f1c" stroke="${OUT}" stroke-width="1.9" stroke-linejoin="round"/>${cuteFace(31, 49, 40, 3.8, '#ff9bb5', 'n')}`,
    ghost: `<ellipse cx="18" cy="46" rx="5" ry="4" transform="rotate(-20 18 46)" fill="#f0eeff" stroke="${OUT}" stroke-width="2.6"/><ellipse cx="62" cy="46" rx="5" ry="4" transform="rotate(20 62 46)" fill="#f0eeff" stroke="${OUT}" stroke-width="2.6"/><path d="M20 44 C20 25 28 18 40 18 C52 18 60 25 60 44 L60 62 Q55 57 50 63 Q45 57 40 63 Q35 57 30 63 Q25 57 20 62 Z" fill="#f2f0ff" stroke="${OUT}" stroke-width="2.8" stroke-linejoin="round"/><ellipse cx="30" cy="27" rx="5" ry="2.6" fill="#fff" opacity=".85" transform="rotate(-22 30 27)"/>${cuteFace(31, 49, 41, 4.1, '#ff9ec7', 's')}`,
    slime: `<path d="M16 52 C16 36 28 24 37 18 C39 16.5 41 16.5 43 18 C52 24 64 36 64 52 C64 62 55 67 40 67 C25 67 16 62 16 52 Z" fill="#64d2ff" stroke="${OUT}" stroke-width="2.8" stroke-linejoin="round"/><path d="M23 58 C27 63 53 63 57 58" fill="none" stroke="#a6e7ff" stroke-width="4" stroke-linecap="round" opacity=".65"/><path d="M25 38 C28 31 33 26 37 23" fill="none" stroke="#fff" stroke-width="4.2" stroke-linecap="round" opacity=".82"/><circle cx="53" cy="36" r="2.6" fill="#fff" opacity=".7"/><circle cx="56" cy="42" r="1.5" fill="#fff" opacity=".7"/>${cuteFace(31, 49, 47, 3.9, '#ff9bb5', 's')}`,
    bcat: `<path d="M19 36 L17 16 L33 25 Z" fill="#35363d" stroke="${OUT}" stroke-width="2.8" stroke-linejoin="round"/><path d="M21 31 L20 20 L29 26 Z" fill="#7c63a6"/><path d="M61 36 L63 16 L47 25 Z" fill="#35363d" stroke="${OUT}" stroke-width="2.8" stroke-linejoin="round"/><path d="M59 31 L60 20 L51 26 Z" fill="#7c63a6"/><path d="M17 48 C17 30 26 23 40 23 C54 23 63 30 63 48 C63 62 54 67 40 67 C26 67 17 62 17 48 Z" fill="#3d3e47" stroke="${OUT}" stroke-width="2.8"/><path d="M41.5 27.5 A4.2 4.2 0 1 0 41.5 34.5 A3.2 3.2 0 1 1 41.5 27.5 Z" fill="#ffd60a"/><path d="M12 47 L20 48 M12 52 L20 51 M68 47 L60 48 M68 52 L60 51" stroke="${OUT}" stroke-width="2" stroke-linecap="round"/><g class="pet-face-def"><circle cx="29.5" cy="44" r="4.8" fill="#ffd60a"/><circle cx="50.5" cy="44" r="4.8" fill="#ffd60a"/><ellipse cx="29.5" cy="44" rx="2.1" ry="3.6" fill="${OUT}"/><ellipse cx="50.5" cy="44" rx="2.1" ry="3.6" fill="${OUT}"/><circle cx="28.3" cy="42.4" r="1.3" fill="#fff"/><circle cx="49.3" cy="42.4" r="1.3" fill="#fff"/><path d="M36.5 50.5 Q38.5 53 40 50.5 Q41.5 53 43.5 50.5" fill="none" stroke="#ffd60a" stroke-width="1.9" stroke-linecap="round"/></g>`,
    star: `<path d="M40 13 C42.5 13 46.5 26 49 28 C51.5 30 65 30 66 32.5 C67 35 56 44 55 47 C54 50 58 63 55.5 65 C53 67 43 59 40 59 C37 59 27 67 24.5 65 C22 63 26 50 25 47 C24 44 13 35 14 32.5 C15 30 28.5 30 31 28 C33.5 26 37.5 13 40 13 Z" fill="#ffd426" stroke="${OUT}" stroke-width="2.8" stroke-linejoin="round"/><path d="M37 22 C38 19 41 19 42 22" fill="none" stroke="#fff7c2" stroke-width="3.2" stroke-linecap="round"/><path d="M18 19 L19.5 15 L21 19 L25 20.5 L21 22 L19.5 26 L18 22 L14 20.5 Z" fill="#ffd60a"/><path d="M62 17 L63 14 L64 17 L67 18 L64 19 L63 22 L62 19 L59 18 Z" fill="#fff"/>${cuteFace(32.5, 47.5, 42, 3.8, '#ff8e72', 's')}`,
    // 에픽 신캐릭터: 카피바라 (머리 위 귤 + 여유로운 반눈 + 둥글둥글 온천 감성)
    capy: `<circle cx="22" cy="29" r="6.5" fill="#9c6a43" stroke="${OUT}" stroke-width="2.6"/><circle cx="22" cy="29" r="3" fill="#d9b292"/><circle cx="58" cy="29" r="6.5" fill="#9c6a43" stroke="${OUT}" stroke-width="2.6"/><circle cx="58" cy="29" r="3" fill="#d9b292"/><path d="M16 50 C16 32 24 25 40 25 C56 25 64 32 64 50 C64 63 55 68 40 68 C25 68 16 63 16 50 Z" fill="#b88458" stroke="${OUT}" stroke-width="2.8"/><path d="M49 28 C58 32 61 44 59 57 C55 64 48 66 40 66 C52 65 57 55 57 44 C57 35 54 30 49 28 Z" fill="#96653e" opacity=".55"/><ellipse cx="40" cy="52" rx="14.5" ry="10.5" fill="#8b5a34" stroke="${OUT}" stroke-width="2.2"/><g class="pet-face-def"><ellipse cx="35.5" cy="49.5" rx="2.1" ry="1.4" fill="${OUT}"/><ellipse cx="44.5" cy="49.5" rx="2.1" ry="1.4" fill="${OUT}"/><path d="M40 50.5 L40 55 M36.5 55 Q40 58 43.5 55" fill="none" stroke="${OUT}" stroke-width="2" stroke-linecap="round"/><ellipse cx="22.5" cy="51" rx="4.5" ry="2.6" fill="#ff8e8e" opacity=".62"/><ellipse cx="57.5" cy="51" rx="4.5" ry="2.6" fill="#ff8e8e" opacity=".62"/><path d="M26 40.5 Q30 38.5 34 40.5" fill="none" stroke="${OUT}" stroke-width="2.7" stroke-linecap="round"/><path d="M46 40.5 Q50 38.5 54 40.5" fill="none" stroke="${OUT}" stroke-width="2.7" stroke-linecap="round"/></g><circle cx="40" cy="21" r="7.2" fill="#ff8c1a" stroke="${OUT}" stroke-width="2.3"/><ellipse cx="37.5" cy="18.8" rx="2" ry="1.2" fill="#ffd28a" opacity=".8"/><path d="M40 14 C41 10 46 10 47 13 C44 15 41 15 40 14 Z" fill="#34c759" stroke="${OUT}" stroke-width="1.6" stroke-linejoin="round"/>`,
    // 전설 신캐릭터: 길동 (하얀 진돗개 백구 · 쫑긋한 귀 · 말린 꼬리 · 빨간 목줄과 황금 방울)
    gildong: `<path d="M58 55 C68 50 71 39 63 35 C58 33 54 39 58 44" fill="#ffffff" stroke="${OUT}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M19 36 L15 15 L33 24 Z" fill="#fffdf9" stroke="${OUT}" stroke-width="2.8" stroke-linejoin="round"/><path d="M21 31 L19 19.5 L29 25.5 Z" fill="#ffd8c8"/><path d="M61 36 L65 15 L47 24 Z" fill="#fffdf9" stroke="${OUT}" stroke-width="2.8" stroke-linejoin="round"/><path d="M59 31 L61 19.5 L51 25.5 Z" fill="#ffd8c8"/><path d="M17 47 C17 29 26 22 40 22 C54 22 63 29 63 47 C63 61 54 67 40 67 C26 67 17 61 17 47 Z" fill="#ffffff" stroke="${OUT}" stroke-width="2.8"/><path d="M49 26 C58 31 61 44 58 57 C54 63 47 65 40 65 C51 64 56 54 56 42 C56 33 53 28 49 26 Z" fill="#efe6d8" opacity=".65"/><path d="M23 58 Q40 64 57 58" fill="none" stroke="#ef4444" stroke-width="5" stroke-linecap="round"/><circle cx="40" cy="63" r="4.2" fill="#ffd60a" stroke="${OUT}" stroke-width="2"/><circle cx="40" cy="63.6" r="1.1" fill="${OUT}"/><ellipse cx="40" cy="45.5" rx="3.4" ry="2.5" fill="${OUT}"/><ellipse cx="38.8" cy="44.7" rx="1.1" ry=".7" fill="#fff" opacity=".6"/><g class="pet-face-def"><path d="M36 50.5 Q38 53.5 40 50.5 Q42 53.5 44 50.5" fill="none" stroke="${OUT}" stroke-width="2" stroke-linecap="round"/><path d="M38 52 C38 56 42 56 42 52 Z" fill="#ff758f"/></g>${cuteFace(29.5, 50.5, 41.5, 4.1, '#ff9aa8', 'n')}`,
    // 날개 신캐릭터 1: 꿀벌 (투명 날개 + 노랑검정 줄무늬 + 더듬이)
    bee: `<ellipse cx="26" cy="25" rx="10" ry="7" transform="rotate(-25 26 25)" fill="#e0f7ff" stroke="${OUT}" stroke-width="2.4" opacity=".92"/><ellipse cx="54" cy="25" rx="10" ry="7" transform="rotate(25 54 25)" fill="#e0f7ff" stroke="${OUT}" stroke-width="2.4" opacity=".92"/><path d="M33 26 Q31 18 26 16 M47 26 Q49 18 54 16" fill="none" stroke="${OUT}" stroke-width="2.3" stroke-linecap="round"/><circle cx="26" cy="16" r="2.6" fill="${OUT}"/><circle cx="54" cy="16" r="2.6" fill="${OUT}"/><ellipse cx="40" cy="48" rx="22" ry="18" fill="#ffd60a" stroke="${OUT}" stroke-width="2.8"/><path d="M23 42 Q40 46 57 42" fill="none" stroke="${OUT}" stroke-width="5.2" stroke-linecap="round"/><path d="M21 53 Q40 57 59 53" fill="none" stroke="${OUT}" stroke-width="5.2" stroke-linecap="round"/><ellipse cx="40" cy="36" rx="15" ry="9" fill="#ffe65c"/>${cuteFace(30.5, 49.5, 43, 3.8, '#ff8e72', 's')}`,
    // 날개 신캐릭터 2: 천사냥 (하얀 천사 날개 + 황금 링 + 순백 고양이)
    angel: `<path d="M20 44 C8 38 7 26 16 25 C12 31 15 35 21 36 C11 39 10 47 19 49 Z" fill="#ffffff" stroke="${OUT}" stroke-width="2.4" stroke-linejoin="round"/><path d="M60 44 C72 38 73 26 64 25 C68 31 65 35 59 36 C69 39 70 47 61 49 Z" fill="#ffffff" stroke="${OUT}" stroke-width="2.4" stroke-linejoin="round"/><ellipse cx="40" cy="15" rx="13" ry="3.8" fill="none" stroke="#ffd60a" stroke-width="3.2"/><path d="M21 36 L19 20 L33 27 Z" fill="#ffffff" stroke="${OUT}" stroke-width="2.6" stroke-linejoin="round"/><path d="M23 32 L22 23 L30 28 Z" fill="#ffd1e3"/><path d="M59 36 L61 20 L47 27 Z" fill="#ffffff" stroke="${OUT}" stroke-width="2.6" stroke-linejoin="round"/><path d="M57 32 L58 23 L50 28 Z" fill="#ffd1e3"/><path d="M20 49 C20 33 28 26 40 26 C52 26 60 33 60 49 C60 61 52 66 40 66 C28 66 20 61 20 49 Z" fill="#fffefe" stroke="${OUT}" stroke-width="2.8"/><ellipse cx="40" cy="59" rx="11" ry="6" fill="#eef6ff"/>${cuteFace(30.5, 49.5, 45, 4, '#ffa6c9', 'w')}`,
    // 날개 신캐릭터 3: 꼬마박쥐 (보라 박쥐 날개 + 작은 송곳니)
    bat: `<path d="M22 44 L9 30 L12 45 L8 53 L18 50 L23 54 Z" fill="#6d4aff" stroke="${OUT}" stroke-width="2.5" stroke-linejoin="round"/><path d="M58 44 L71 30 L68 45 L72 53 L62 50 L57 54 Z" fill="#6d4aff" stroke="${OUT}" stroke-width="2.5" stroke-linejoin="round"/><path d="M23 34 L20 17 L34 26 Z" fill="#5235b8" stroke="${OUT}" stroke-width="2.6" stroke-linejoin="round"/><path d="M25 30 L23 21 L31 27 Z" fill="#ff9ec7"/><path d="M57 34 L60 17 L46 26 Z" fill="#5235b8" stroke="${OUT}" stroke-width="2.6" stroke-linejoin="round"/><path d="M55 30 L57 21 L49 27 Z" fill="#ff9ec7"/><path d="M20 48 C20 31 28 25 40 25 C52 25 60 31 60 48 C60 61 52 66 40 66 C28 66 20 61 20 48 Z" fill="#5b3cc4" stroke="${OUT}" stroke-width="2.8"/><g class="pet-face-def"><circle cx="30" cy="44" r="4.3" fill="#ff5c8a"/><circle cx="50" cy="44" r="4.3" fill="#ff5c8a"/><circle cx="29" cy="42.8" r="1.5" fill="#fff"/><circle cx="49" cy="42.8" r="1.5" fill="#fff"/><path d="M34 51 Q40 55 46 51" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/><polygon points="35.5,52 37.5,52 36.5,55.5" fill="#fff"/><polygon points="42.5,52 44.5,52 43.5,55.5" fill="#fff"/></g>`,
    // 날개 신캐릭터 4: 나비요정 (민트·라벤더 나비 날개 + 꽃 왕관)
    fairy: `<ellipse cx="19" cy="36" rx="11" ry="13" transform="rotate(-24 19 36)" fill="#a78bfa" stroke="${OUT}" stroke-width="2.4"/><ellipse cx="19" cy="36" rx="5.5" ry="7" transform="rotate(-24 19 36)" fill="#fde68a"/><ellipse cx="61" cy="36" rx="11" ry="13" transform="rotate(24 61 36)" fill="#a78bfa" stroke="${OUT}" stroke-width="2.4"/><ellipse cx="61" cy="36" rx="5.5" ry="7" transform="rotate(24 61 36)" fill="#fde68a"/><ellipse cx="21" cy="52" rx="8" ry="9" transform="rotate(18 21 52)" fill="#67e8f9" stroke="${OUT}" stroke-width="2.3"/><ellipse cx="59" cy="52" rx="8" ry="9" transform="rotate(-18 59 52)" fill="#67e8f9" stroke="${OUT}" stroke-width="2.3"/><path d="M21 48 C21 31 29 24 40 24 C51 24 59 31 59 48 C59 60 51 66 40 66 C29 66 21 60 21 48 Z" fill="#fff5f8" stroke="${OUT}" stroke-width="2.8"/><circle cx="32" cy="23" r="4.5" fill="#ff7aa8" stroke="${OUT}" stroke-width="1.8"/><circle cx="40" cy="21" r="5" fill="#ffd60a" stroke="${OUT}" stroke-width="1.8"/><circle cx="48" cy="23" r="4.5" fill="#67e8f9" stroke="${OUT}" stroke-width="1.8"/>${cuteFace(31, 49, 45, 4, '#ff9bb5', 's')}`,
    // 날개 신캐릭터 5: 아기드래곤 (에메랄드 날개 + 뿔 + 황금 배)
    dragon: `<path d="M21 43 L9 27 L14 44 L11 52 L22 49 Z" fill="#10b981" stroke="${OUT}" stroke-width="2.5" stroke-linejoin="round"/><path d="M59 43 L71 27 L66 44 L69 52 L58 49 Z" fill="#10b981" stroke="${OUT}" stroke-width="2.5" stroke-linejoin="round"/><path d="M28 26 L23 14 L34 22 Z" fill="#ffd60a" stroke="${OUT}" stroke-width="2.4" stroke-linejoin="round"/><path d="M52 26 L57 14 L46 22 Z" fill="#ffd60a" stroke="${OUT}" stroke-width="2.4" stroke-linejoin="round"/><path d="M19 48 C19 30 27 22 40 22 C53 22 61 30 61 48 C61 61 53 66 40 66 C27 66 19 61 19 48 Z" fill="#34d399" stroke="${OUT}" stroke-width="2.8"/><ellipse cx="40" cy="58" rx="13" ry="7.5" fill="#fef08a"/><path d="M31 57 H49 M33 61 H47" stroke="#eab308" stroke-width="1.8" stroke-linecap="round"/>${cuteFace(30, 50, 42, 4.1, '#ff8e72', 'w')}`,
    // 신캐릭터 6: 구미호 (여우 귀 + 신비한 붉은 문양 + 복슬 꼬리)
    fox: `<path d="M58 56 C70 52 72 36 62 31 C56 28 52 38 56 44" fill="#fff7ed" stroke="${OUT}" stroke-width="2.6"/><path d="M19 36 L14 14 L34 24 Z" fill="#ff7a3d" stroke="${OUT}" stroke-width="2.8" stroke-linejoin="round"/><path d="M21 31 L18 19 L30 26 Z" fill="#fff5e6"/><path d="M61 36 L66 14 L46 24 Z" fill="#ff7a3d" stroke="${OUT}" stroke-width="2.8" stroke-linejoin="round"/><path d="M59 31 L62 19 L50 26 Z" fill="#fff5e6"/><path d="M18 48 C18 30 27 23 40 23 C53 23 62 30 62 48 C62 61 53 67 40 67 C27 67 18 61 18 48 Z" fill="#ff844b" stroke="${OUT}" stroke-width="2.8"/><path d="M20 50 Q40 43 60 50 C59 61 51 66 40 66 C29 66 21 61 20 50 Z" fill="#fff8f0"/><path d="M40 27 L42.5 31 L40 35 L37.5 31 Z" fill="#ef4444"/>${cuteFace(29.5, 50.5, 43, 4.1, '#ff9aa8', 'w')}`,
    // 날개 전설 신캐릭터 7: 불사조 (타오르는 황금·주홍 불꽃 날개 + 황금 볏)
    phoenix: `<path d="M20 46 C7 39 7 22 18 19 C15 27 18 31 22 33 C11 36 10 49 20 53 Z" fill="#ff5a36" stroke="${OUT}" stroke-width="2.5" stroke-linejoin="round"/><path d="M19 44 C12 39 12 28 19 26" fill="none" stroke="#ffd60a" stroke-width="3" stroke-linecap="round"/><path d="M60 46 C73 39 73 22 62 19 C65 27 62 31 58 33 C69 36 70 49 60 53 Z" fill="#ff5a36" stroke="${OUT}" stroke-width="2.5" stroke-linejoin="round"/><path d="M61 44 C68 39 68 28 61 26" fill="none" stroke="#ffd60a" stroke-width="3" stroke-linecap="round"/><path d="M34 22 L36 11 L40 19 L44 10 L46 22 Z" fill="#ffd60a" stroke="${OUT}" stroke-width="2.2" stroke-linejoin="round"/><path d="M20 47 C20 29 28 21 40 21 C52 21 60 29 60 47 C60 61 52 66 40 66 C28 66 20 61 20 47 Z" fill="#ff6b35" stroke="${OUT}" stroke-width="2.8"/><ellipse cx="40" cy="56" rx="13" ry="8" fill="#ffd60a"/><polygon points="36,44 44,44 40,50" fill="#ffd60a" stroke="${OUT}" stroke-width="1.9" stroke-linejoin="round"/>${cuteFace(30, 50, 41, 4, '#ffb347', 'n')}`,
    // 전설 신캐릭터 8: 우주냥 (우주 헬멧 + 토성 고리 + 은하 눈빛)
    astro: `<ellipse cx="40" cy="45" rx="30" ry="9" transform="rotate(-18 40 45)" fill="none" stroke="#38bdf8" stroke-width="3.6" opacity=".85"/><circle cx="40" cy="44" r="24" fill="rgba(186,230,253,.35)" stroke="${OUT}" stroke-width="2.8"/><path d="M24 34 L22 21 L34 28 Z" fill="#f8fafc" stroke="${OUT}" stroke-width="2.3" stroke-linejoin="round"/><path d="M56 34 L58 21 L46 28 Z" fill="#f8fafc" stroke="${OUT}" stroke-width="2.3" stroke-linejoin="round"/><circle cx="40" cy="46" r="16.5" fill="#1e1b4b" stroke="${OUT}" stroke-width="2.4"/><g class="pet-face-def"><circle cx="33" cy="44" r="4" fill="#38bdf8"/><circle cx="47" cy="44" r="4" fill="#c084fc"/><circle cx="32" cy="42.7" r="1.5" fill="#fff"/><circle cx="46" cy="42.7" r="1.5" fill="#fff"/><path d="M36 51 Q38 53.5 40 51 Q42 53.5 44 51" fill="none" stroke="#ffd60a" stroke-width="2" stroke-linecap="round"/></g><path d="M24 31 C28 24 36 22 43 23" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" opacity=".75"/>`,
  };
  const PRIZES = [
    { id: 'bear', name: '곰', r: 1, c: '#b07a4a', w: '#f2d3b0', fx: 'honey', fxName: '꿀빛 온기', trail: '#f2c17d', p: ['XX....XX', 'XXXXXXXX', 'XXoXXoXX', 'XXXwwXXX', 'XXXXXXXX', '.XXXXXX.', '.XXXXXX.', '.XX..XX.'] },
    { id: 'bunny', name: '토끼', r: 1, c: '#ffb3cf', w: '#ffffff', fx: 'heart', fxName: '핑크 반짝이', trail: '#ff9ec7', p: ['.X....X.', '.X....X.', '.XX..XX.', 'XXXXXXXX', 'XXoXXoXX', 'XXXwwXXX', '.XXXXXX.', '.XX..XX.'] },
    { id: 'cat', name: '고양이', r: 1, c: '#a8a8b0', w: '#ffc0cb', fx: 'pink', fxName: '분홍 오라', trail: '#ffc0cb', p: ['X......X', 'XX....XX', 'XXXXXXXX', 'XoXXXXoX', 'XXXwwXXX', 'XXXXXXXX', '.XXXXXX.', '.X....X.'] },
    { id: 'chick', name: '병아리', r: 1, c: '#ffd60a', w: '#ff9500', fx: 'spark', fxName: '노란 깃털', trail: '#ffe066', p: ['...XX...', '..XXXX..', '.XoXXoX.', '.XXwwXX.', 'XXXXXXXX', 'XXXXXXXX', '.XXXXXX.', '..w..w..'] },
    { id: 'frog', name: '개구리', r: 1, c: '#5cbf4a', w: '#ff8a8a', fx: 'ripple', fxName: '연못 물결', trail: '#7de06a', p: ['.XX..XX.', 'XoXXXXoX', 'XXXXXXXX', 'XwwwwwwX', 'XXXXXXXX', '.XXXXXX.', 'XX....XX', '........'] },
    { id: 'octo', name: '문어', r: 1, c: '#ff6b4a', w: '#ffffff', fx: 'bubble', fxName: '바다 거품', trail: '#7cc8ff', p: ['..XXXX..', '.XXXXXX.', 'XXoXXoXX', 'XXXXXXXX', '.XXXXXX.', 'X.X.X.X.', 'X.X.X.X.', '........'] },
    { id: 'mush', name: '버섯', r: 1, c: '#e5533c', w: '#fff3e0', fx: 'spore', fxName: '포자 반짝이', trail: '#ffd8a8', p: ['..XXXX..', '.XwXXwX.', 'XXXXXXXX', 'XwXXXXwX', '..wwww..', '..woow..', '..wwww..', '..wwww..'] },
    { id: 'bee', name: '꿀벌', r: 1, c: '#ffd60a', w: '#e0f7ff', fx: 'honey', fxName: '윙윙 꿀날개', trail: '#ffe066', wing: true, p: ['.w....w.', '..XXXX..', 'XXoXXoXX', 'XXXXXXXX', 'XooXXooX', 'XXXXXXXX', '.XXXXXX.', '........'] },
    { id: 'peng', name: '펭귄', r: 2, c: '#2b2d42', w: '#ffffff', fx: 'snow', fxName: '눈송이 오라', trail: '#cfe8ff', p: ['..XXXX..', '.XXXXXX.', '.XowwoX.', '.XwwwwX.', 'XXwwwwXX', 'XXwwwwXX', '.XwwwwX.', '..w..w..'] },
    { id: 'ghost', name: '유령', r: 2, c: '#e8e8ff', w: '#ff9ec7', fx: 'ghost', fxName: '반투명 잔상', trail: '#c9c0ff', p: ['..XXXX..', '.XXXXXX.', 'XXoXXoXX', 'XXXXXXXX', 'XXXwwXXX', 'XXXXXXXX', 'XXXXXXXX', 'X.XX.XX.'] },
    { id: 'slime', name: '젤리', r: 2, c: '#5ac8fa', w: '#ffffff', fx: 'jelly', fxName: '말랑 물방울', trail: '#7dd3fc', p: ['........', '...XX...', '..XXXX..', '.XXwXXX.', 'XXoXXoXX', 'XXXXXXXX', 'XXXXXXXX', '.XXXXXX.'] },
    { id: 'bcat', name: '검은 고양이', r: 2, c: '#3a3a3c', w: '#ffd60a', fx: 'moon', fxName: '달빛 잔상', trail: '#a78bfa', p: ['X......X', 'XX....XX', 'XXXXXXXX', 'XwXXXXwX', 'XXXXXXXX', 'XXXXXXXX', '.XXXXXX.', '.X....X.'] },
    { id: 'angel', name: '천사냥', r: 2, c: '#ffffff', w: '#ffd60a', fx: 'wing', fxName: '천사 깃털', trail: '#e0f2fe', wing: true, p: ['..wwww..', 'w.XXXX.w', 'wXoXXoXw', 'wXXXXXXw', '.XXXXXX.', '.XXXXXX.', '..XXXX..', '........'] },
    { id: 'bat', name: '꼬마박쥐', r: 2, c: '#5b3cc4', w: '#ff5c8a', fx: 'moon', fxName: '보라 밤날개', trail: '#a78bfa', wing: true, p: ['X......X', 'XX.XX.XX', 'XXXXXXXX', 'XowXXwoX', 'XXXXXXXX', '.XXXXXX.', '..X..X..', '........'] },
    { id: 'capy', name: '카피바라', r: 3, c: '#b88458', w: '#ff8c1a', fx: 'capy', fxName: '온천 귤 스파', trail: '#ff5c5c', p: ['...ww...', '.X....X.', 'XXXXXXXX', 'XoXXXXoX', 'XXooooXX', 'XXXXXXXX', '.XXXXXX.', '.XX..XX.'] },
    { id: 'fairy', name: '나비요정', r: 3, c: '#a78bfa', w: '#67e8f9', fx: 'fairy', fxName: '나비 꽃가루', trail: '#c084fc', wing: true, p: ['w.wwww.w', 'wXXXXXXw', 'wXoXXoXw', '.XXXXXX.', 'wXXXXXXw', '.XXXXXX.', '..XXXX..', '........'] },
    { id: 'dragon', name: '아기드래곤', r: 3, c: '#34d399', w: '#ffd60a', fx: 'flame', fxName: '용의 날개불꽃', trail: '#34d399', wing: true, p: ['.w....w.', 'X.XXXX.X', 'XXoXXoXX', 'XXXXXXXX', '.XwwwwX.', '.XXXXXX.', '..X..X..', '........'] },
    { id: 'fox', name: '구미호', r: 3, c: '#ff844b', w: '#fff8f0', fx: 'ghost', fxName: '여우불 잔상', trail: '#fb923c', p: ['X......X', 'XX....XX', 'XXXXXXXX', 'XoXXXXoX', 'XwwwwwwX', '.wwwwww.', '..XXXX..', '........'] },
    { id: 'star', name: '황금별', r: 4, c: '#ffc800', w: '#fff6c2', fx: 'gold', fxName: '황금 별빛 잔상', trail: '#ffd60a', p: ['...XX...', '...XX...', 'XXXXXXXX', '.XoXXoX.', '..XwwX..', '.XX..XX.', 'XX....XX', '........'] },
    { id: 'gildong', name: '길동', r: 4, c: '#ffffff', w: '#ef4444', fx: 'jindo', fxName: '황금 방울 햇살', trail: '#fff3b0', p: ['X......X', 'XX....XX', 'XXXXXXXX', 'XoXXXXoX', 'XXXooXXX', 'XwwwwwwX', '.XXXXXX.', '.XX..XX.'] },
    { id: 'phoenix', name: '불사조', r: 4, c: '#ff6b35', w: '#ffd60a', fx: 'phoenix', fxName: '불사조 광휘', trail: '#ff5a36', wing: true, p: ['..wwww..', 'X.XXXX.X', 'XXoXXoXX', 'XXwwwwXX', 'X.XXXX.X', '.XXXXXX.', '..w..w..', '........'] },
    { id: 'astro', name: '우주냥', r: 4, c: '#1e1b4b', w: '#38bdf8', fx: 'cosmic', fxName: '은하수 궤도', trail: '#38bdf8', wing: true, p: ['..wwww..', '.wXXXXw.', 'wXwXXwXw', 'wXXXXXXw', '.wXXXXw.', '..wwww..', '........', '........'] },
  ];
  // 22종 캐릭터별 고유 MBTI · 현대식 성격 태그 · 말투 대사 · 행동 파라미터 (spd: 이동속도 배수, slp: 졸음까지 초)
  const PERSONAS = {
    bear: { mbti: 'ISFJ', tag: '다정한 챙김러', mood: 'shy', spd: 0.88, slp: 13, tap: ['밥은 챙겨 먹었어?', '무리하지 마~ 쉴 자리 비워뒀어', '혹시 나 때문에 불편했나..?'], hurt: '괜찮아... 나보다 벽 안 다쳤나?', grab: '어어 잠깐, 조심히 들어줘요!', pet: '헤헤 고마워, 피로가 싹 풀려 ♥', eat: '같이 나눠 먹으면 더 맛있는데 🍬', angry: '저도 참는 데 한계가 있어요..!' },
    bunny: { mbti: 'INFP', tag: '과몰입 감성러', mood: 'shy', spd: 0.94, slp: 10, tap: ['오늘 사람 너무 많아서 기빨려...', '갑자기 현타 와... 5분만 멍때릴래', '혹시 나 싫어하면 어쩌지..?'], hurt: '으앙 나 안 사랑하지... 💧', grab: '어디 데려가는 거야?! 나 집순인데!', pet: '어.. 이렇게 다정하면 과몰입해 😳', eat: '달달한 거 먹으니까 멘탈 복구됨 ♥', angry: '나 진짜 이불 속으로 숨을 거야!!' },
    cat: { mbti: 'ISTP', tag: '영혼탈곡 단답러', mood: 'deadpan', spd: 0.82, slp: 9, tap: ['어.', '굳이?', '결론만 말해. 귀찮아', '알아서 하겠지 뭐'], hurt: '아. 벽 각도 별로네', grab: '놔. 귀찮게 하지 마', pet: '뭐... 나쁘진 않네', eat: '공짜면 먹음', angry: '그만 찔러. 손절한다 💢' },
    chick: { mbti: 'ENFP', tag: '도파민 럭키비키', mood: 'sparkle', spd: 1.32, slp: 18, tap: ['헐 대박!! 완전 럭키비키잖아!!', '나 방금 엄청난 생각했어!! 게임하자!!', '도파민 터진다!! 당장 출발!!'], hurt: '오히려 좋아!! 튕겨서 재밌었어!!', grab: '와아아 비행기 태워주는 거야?! ✨', pet: '최고야!! 사랑해!! 우린 평생 친구야 ♥', eat: '미쳤다 존맛탱!! 하나 더!! 🍬', angry: '삐약!! 나 화나면 무섭다구!! 💢' },
    frog: { mbti: 'INTP', tag: '방구석 철학자', mood: 'deadpan', spd: 0.84, slp: 11, tap: ['근데 굳이 점프해야 하는 이유가 뭐지?', '이론상 내가 지금 우주의 중심임', '개굴... 갑자기 존재 이유가 궁금해짐'], hurt: '운동에너지가 충격량으로 전환됐군', grab: '잠깐, 지금 관성 실험하는 거야?', pet: '오... 세로토닌 수치 상승 중', eat: '당분 보충 완료. 뇌 재가동', angry: '비논리적인 연속 탭 중단 바람 💢' },
    octo: { mbti: 'ESTP', tag: '직진 본능 스릴러', mood: 'smug', spd: 1.24, slp: 17, tap: ['인생 뭐 있어? 일단 지르고 봐!', '쫄? 무중력 켜고 던져보라니까!', '지금 재밌어? 더 세게 흔들어봐!'], hurt: '오 타격감 미쳤는데? 한 번 더!', grab: '오케이 풀파워로 던져! 준비됨!', pet: '크~ 손맛 제대로네 인정!', eat: '다리가 8개라 간식 싹쓸이 가능 🍬', angry: '어쭈? 나랑 한 판 붙자는 거냐 💢' },
    mush: { mbti: 'ISFP', tag: '이불 속 예술가', mood: 'shy', spd: 0.72, slp: 8, tap: ['아무거나 좋아... 난 여기 누워있을게', '침대 밖은 위험해... 내일 움직이면 안 돼?', '광합성 중이라 바빠... 🍄'], hurt: '아야... 오늘 외출 취소할래', grab: '어어 나 뽑지 마... 뿌리 뽑혀...', pet: '음... 이대로 3시간만 더 있어줘', eat: '누워서 먹는 간식이 최고야 ♥', angry: '포자 뿌리기 전에 그만해... 💢' },
    bee: { mbti: 'ESTJ', tag: '갓생 효율 팀장', mood: 'smug', spd: 1.28, slp: 19, tap: ['자, 오늘 할 일 다 체크했지?', '비효율적으로 멍때릴 시간 없어! 윙윙!', '목표 메달 몇 개인데? 날짜 딱 잡아!'], hurt: '충돌 리스크 관리가 안 됐잖아!', grab: '지금 업무 시간인데 동선 방해 금지!', pet: '칭찬은 성과로 보답하지. 좋았어', eat: '당 충전 완료! 효율 120% 상승', angry: '근무 태만 및 괴롭힘 경고 1회 💢' },
    peng: { mbti: 'ISTJ', tag: '칼각 매뉴얼러', mood: 'deadpan', spd: 0.92, slp: 14, tap: ['원래 이건 이렇게 걷는 겁니다', '지각 3초 경과했습니다. 팩트입니다', '매뉴얼에 없는 행동은 자제 바랍니다'], hurt: '충격량 기준치 초과. 주의 요망', grab: '사전 합의 없는 이동은 규정 위반입니다', pet: '적정 강도의 쓰다듬기 확인. 만족', eat: '칼로리 섭취 기록 완료 🍬', angry: '5회 연속 접촉 감지. 경고합니다 💢' },
    ghost: { mbti: 'INFJ', tag: '겉바속촉 통찰러', mood: 'shy', spd: 0.9, slp: 11, tap: ['왠지 지금 네가 날 누를 것 같았어...', '괜찮아, 다 지나갈 거야... (속으로 분석 중)', '조용해 보여도 이미 10수 앞 보는 중'], hurt: '유령인데도 아프네... 마음의 상처야', grab: '내 영혼까지 잡은 사람은 네가 처음이야', pet: '네 진심이 느껴져... 고마워 ✨', eat: '영혼이 따뜻해지는 맛이야 ♥', angry: '조용히 손절 라인 그었습니다 💢' },
    slime: { mbti: 'ESFP', tag: '관종 파티피플', mood: 'sparkle', spd: 1.22, slp: 18, tap: ['야야 다들 나 봐봐!! 오늘 탱글함 미쳤지?!', '집에 왜 가!! 밤새 놀자고!! 🫧', '스토리 올려줘~ 내가 센터야!'], hurt: '오히려 탄력 테스트 완료~ 안 아픔!', grab: '끼야호!! 스포트라이트 받는 기분 ✨', pet: '말랑말랑하지?! 계속 만져줘 주목!!', eat: '간식 파티 오픈!! 소리 질러!! 🎉', angry: '야!! 내 탱글함 망가지잖아!! 💢' },
    bcat: { mbti: 'INTJ', tag: '냉철한 전략가', mood: 'deadpan', spd: 0.9, slp: 12, tap: ['그래서 이 클릭의 기대효과가 뭔데?', '결론부터 말해. 시간 낭비 사절', '이미 3초 뒤에 일어날 일까지 계산 끝남'], hurt: '비효율적인 궤적이군. 다시 던져', grab: '내 영역 침범이다. 3초 준다 내려놔', pet: '흥... 전략적 휴식으로 허용하지', eat: '에너지 효율이 괜찮은 간식이군', angry: '비합리적 반복 자극. 즉시 중단하라 💢' },
    angel: { mbti: 'ESFJ', tag: '프로 챙김 천사', mood: 'happy', spd: 1.12, slp: 16, tap: ['우리 다 같이 사이좋게 지내자~ 🪽', '날씨 쌀쌀한데 겉옷 챙겼어?', '힘든 일 있으면 나한테 다 말해!'], hurt: '어머! 나보다 네 손가락 안 아파?', grab: '어머나~ 높이 올라가니까 전망 좋다!', pet: '우쭈쭈~ 너도 오늘 진짜 고생 많았어 ♥', eat: '다 같이 나눠 먹으면 행복 두 배야 ✨', angry: '아무리 천사라도 이러면 삐져요! 💢' },
    bat: { mbti: 'ENTP', tag: '킹받는 토론가', mood: 'smug', spd: 1.25, slp: 16, tap: ['아니 네 말이 맞긴 한데, 반대로 생각해보면?', '만약에 중력이 거꾸로면 내가 정상 아님?', '반박 시 네 말 맞음~ 근데 재밌잖아 😏'], hurt: '조졌다고? 오히려 좋아, 스릴 넘치네', grab: '오호~ 납치 콘텐츠? 조회수 나오겠는데?', pet: '오~ 나한테 약한 척하는 전략인가? 인정', eat: '내 거 뺏어 먹기 없기~ 선착순 승!', angry: '오케이, 지금부터 끝장 토론 시작한다 💢' },
    capy: { mbti: 'ISFP', tag: '해탈 온천철학자', mood: 'sleep', spd: 0.65, slp: 7, tap: ['그럴 수도 있지 뭐... 귤이나 까먹자 🍊', '화낼 에너지로 낮잠 자는 게 이득임', '인생 뭐 있나... 물 흐르는 대로 가는 거지'], hurt: '아야... 근데 바닥도 꽤 편하네', grab: '오... 공중 온천 투어인가... 나쁘지 않네', pet: '아~ 노곤노곤하다... 이대로 잠들래', eat: '귤 다음으로 맛있네... 평화롭다 🍊', angry: '음... 화내기 귀찮아서 그냥 쉴게 🍊' },
    fairy: { mbti: 'ENFP', tag: '낭만 꽃가루 요정', mood: 'sparkle', spd: 1.2, slp: 16, tap: ['오늘따라 화면이 반짝반짝 예쁘다 ✨', '우리 같이 구름 위로 날아가 볼래?', '작은 행복이 제일 큰 마법이야 🦋'], hurt: '꽃가루 다 흩어졌잖아... 힝 💫', grab: '마법 지팡이 없이도 날 수 있다구!', pet: '반짝임이 두 배로 충전됐어!! ♥', eat: '요정계 미슐랭 3스타 맛이야!! ✨', angry: '흥! 꽃가루 마법 취소할 거야!! 💢' },
    dragon: { mbti: 'ENTJ', tag: '야망 넘치는 보스', mood: 'smug', spd: 1.18, slp: 18, tap: ['일단 해! 안 되는 게 어디 있어 🔥', '지금 쉴 때가 아니야. 다음 목표 정해!', '이 홈 화면의 지배자는 바로 나다'], hurt: '이 정도 충격으로 용의 비늘은 안 뚫려!', grab: '감히 드래곤을 들다니, 배짱은 인정한다', pet: '흠... 충성심은 합격. 계속 쓰다듬어라', eat: '전투 식량 보급 완료! 불 뿜을 준비됨 🔥', angry: '용의 역린을 건드렸군!! 각오해라 🔥' },
    fox: { mbti: 'ENTP', tag: '여우 같은 밀당러', mood: 'smug', spd: 1.16, slp: 15, tap: ['나한테 홀리면 못 빠져나올 텐데? 😏', '심심하지? 나랑 내기 한 판 할래?', '어라, 또 나 보러 왔네? 솔직히 말해봐'], hurt: '어머, 여우한테 이렇게 거칠어도 돼?', grab: '꼬리 잡히면 소원 하나 들어줘야 돼~', pet: '후훗, 손길 꽤 괜찮은데? 합격 ♥', eat: '달콤한 뇌물 좋아~ 한 번만 봐줄게 🍬', angry: '자꾸 건드리면 여우불 맛 좀 볼래? 💢' },
    star: { mbti: 'ESFP', tag: '슈퍼스타 자존감왕', mood: 'sparkle', spd: 1.24, slp: 17, tap: ['내가 뜨면 화면 밝기 올릴 필요 없지 ✨', '전설 등급 아우라 느껴져? 사인해줄까?', '오늘의 주인공은 나야 나 ★'], hurt: '별똥별 연기였어! 놀랐지?!', grab: '파파라치 사절! 아, 너는 특별히 허락함', pet: '팬서비스 들어갑니다~ 반짝 ♥', eat: '슈퍼스타는 당 충전이 필수지 ★', angry: '야!! 스타 대우 좀 해줘!! 💢' },
    gildong: { mbti: 'ADHD', tag: '우다다 도파민 백구', mood: 'sparkle', spd: 1.55, slp: 26, adhd: true, tap: ['어?! 나 뭐 하려 했지?! 아 맞다 멍!! 🐾', '우다다다!! 어 저기 날파리!! 어 간식?! ⚡', '집중 3초 완료! 다음 거 뭐야 빨리!! ✨', '가만히 못 있겠어!! 산책!! 아 게임!! 아 딴 거!!'], hurt: '으악 쿵!! 근데 방금 뭐였지? 아 까먹었다!! ⚡', grab: '오오 공중이다!! 근데 저기 밖에 뭐 지나갔어?! 🐾', pet: '좋아좋아좋아!! 어 잠깐 딴 거 보임!! 그래도 더 만져!! ♥', eat: '우와악 1초 컷!! 하나 더!! 아니 두 개!! 🍬', angry: '멍!! 도파민 과부하!! 지금 당장 우다다 폭주한다!! ⚡' },
    phoenix: { mbti: 'ENTJ', tag: '불꽃 열정 CEO', mood: 'sparkle', spd: 1.26, slp: 19, tap: ['실패? 재에서 다시 일어나면 그만이야 🔥', '한계는 스스로 긋는 거야! 기록 깨러 가자!', '열정 식기 전에 한 판 더 도전해!'], hurt: '불사조에게 추락은 부활의 시작일 뿐!', grab: '하늘로 더 높이 던져! 비상할 시간이다!', pet: '오, 내 불꽃을 견디다니 대단한데?', eat: '화력 200% 충전! 오늘 최고기록 각 🔥', angry: '내 열정에 기름 붓지 마라!! 🔥' },
    astro: { mbti: 'INTP', tag: '4차원 우주덕후', mood: 'sparkle', spd: 0.96, slp: 13, tap: ['지구 중력 너무 무거워... 무중력 켜줘 🪐', '인간들은 왜 하루에 8시간이나 자지?', '화성 갈끄니까... 일단 여기서 뒹굴래'], hurt: '소행성 충돌 감지! 헬멧 내구도 99%', grab: '우주 유영 모드 진입... 3, 2, 1 🚀', pet: '지구인의 쓰다듬기... 생각보다 중독성 있네', eat: '우주 식량보다 100배 맛있다 🍬', angry: '외계 교신 방해 중지 요청합니다 💢' },
  };
  const mbtiGroup = (m) => {
    if (!m) return 'nf';
    if (m === 'ADHD') return 'adhd';
    if (m[1] === 'N' && m[2] === 'T') return 'nt';
    if (m[1] === 'N' && m[2] === 'F') return 'nf';
    if (m[1] === 'S' && m[3] === 'J') return 'sj';
    return 'sp';
  };
  PRIZES.forEach(p => { const pe = PERSONAS[p.id]; if (pe) { p.mbti = pe.mbti; p.tag = pe.tag; } });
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
  // 도감·결과·홈 펫용 고화질 소프트 벡터 SVG (미발견 인형은 실루엣, mood 지정 시 표정 레이어 교체)
  const DARK_FACE = { bcat: 1, bat: 1, astro: 1 };
  function prizeSvg(pz, known, mood) {
    const body = ART[pz.id] || '';
    const style = known ? '' : ' style="filter:brightness(0) opacity(.32)"';
    const hasMood = !!(known && mood && MOOD_FACES[mood]);
    const mFace = known ? `<g class="pet-face-mood">${hasMood ? MOOD_FACES[mood] : ''}</g>` : '';
    const classes = [];
    if (hasMood) classes.push('has-mood');
    if (DARK_FACE[pz.id]) classes.push('dark-face');
    const cls = classes.length ? ` class="${classes.join(' ')}"` : '';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="8 8 64 64"${cls}${style}>${body}${mFace}</svg>`;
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
    return `<div class="book">${PRIZES.map(pz => `<div style="border-color:${RARITY[pz.r][1]}">${prizeSvg(pz, b[pz.id])}<span>${b[pz.id] ? pz.name : '???'}</span>${b[pz.id] && pz.mbti ? `<i class="mbti-b ${mbtiGroup(pz.mbti)}">${pz.mbti}</i>` : ''}${b[pz.id] > 1 ? `<em>x${b[pz.id]}</em>` : ''}</div>`).join('')}</div>`;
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
    } else if (pz.fx === 'phoenix' || pz.fx === 'flame') {
      // 불사조·드래곤: 불꽃 링 + 타오르는 불티 스파크
      const isP = pz.fx === 'phoenix';
      ctx.fillStyle = isP ? `rgba(255,107,53,${0.25 + 0.1 * Math.sin(t * 8)})` : `rgba(52,211,153,${0.2 + 0.08 * Math.sin(t * 6)})`;
      ctx.beginPath(); ctx.arc(x, y, r * 1.24, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = isP ? '#ffd60a' : '#34d399';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(x, y, r * 1.06, 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < (isP ? 4 : 3); i++) {
        const p = (t * 1.3 + i * 0.25) % 1;
        const sx = x + Math.sin(t * 7 + i * 2) * r * 0.85, sy = y + r * 0.4 - p * r * 1.8;
        ctx.fillStyle = i % 2 ? '#ffd60a' : (isP ? '#ff5a36' : '#34d399');
        ctx.beginPath(); ctx.arc(sx, sy, 1.8 * (1 - p * 0.5), 0, Math.PI * 2); ctx.fill();
      }
    } else if (pz.fx === 'cosmic') {
      // 우주냥: 회전하는 토성 고리 + 반짝이는 성운 별
      ctx.save();
      ctx.translate(x, y); ctx.rotate(-0.32);
      ctx.strokeStyle = `rgba(56,189,248,${0.65 + 0.2 * Math.sin(t * 6)})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.ellipse(0, 0, r * 1.32, r * 0.44, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
      for (let i = 0; i < 3; i++) {
        const an = t * 3.8 + i * 2.1;
        ctx.fillStyle = i === 0 ? '#38bdf8' : i === 1 ? '#c084fc' : '#ffd60a';
        ctx.beginPath(); ctx.arc(x + Math.cos(an) * r * 1.18, y + Math.sin(an) * r * 0.85, 1.6, 0, Math.PI * 2); ctx.fill();
      }
    } else if (pz.fx === 'wing' || pz.fx === 'fairy') {
      // 천사냥·나비요정: 흩날리는 깃털/꽃가루 오라
      const cols = pz.fx === 'fairy' ? ['#c084fc', '#67e8f9', '#fde68a'] : ['#ffffff', '#bae6fd', '#ffd60a'];
      ctx.fillStyle = pz.fx === 'fairy' ? 'rgba(192,132,252,.22)' : 'rgba(224,242,254,.26)';
      ctx.beginPath(); ctx.arc(x, y, r * 1.15, 0, Math.PI * 2); ctx.fill();
      for (let i = 0; i < 3; i++) {
        const p = (t * 0.85 + i * 0.33) % 1;
        const fx = x + Math.sin(t * 4 + i * 2.2) * r * 0.95, fy = y - r * 0.5 + p * r * 1.4;
        ctx.fillStyle = cols[i % cols.length];
        ctx.beginPath(); ctx.ellipse(fx, fy, 2.2, 1.1, t * 3 + i, 0, Math.PI * 2); ctx.fill();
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

  // 홈 화면 다중 캐릭터 소환 (최대 4마리)
  const MAX_HOME_PETS = 4;
  function homePetIds() {
    const owned = book();
    let arr = [];
    try { arr = JSON.parse(ls.get('yd.homePets') || 'null'); } catch { arr = null; }
    if (!Array.isArray(arr)) {
      const av = ls.get('yd.avatar');
      return av && owned[av] ? [av] : [];
    }
    return arr.filter(id => owned[id]).slice(0, MAX_HOME_PETS);
  }
  function setHomePetIds(ids) {
    const owned = book();
    const clean = [...new Set(ids.filter(id => owned[id]))].slice(0, MAX_HOME_PETS);
    ls.set('yd.homePets', JSON.stringify(clean));
    return clean;
  }
  function toggleHomePet(id) {
    const cur = homePetIds();
    const idx = cur.indexOf(id);
    if (idx >= 0) {
      if (cur.length <= 1) return { ids: cur, msg: '최소 1마리는 홈에 있어야 해요' };
      cur.splice(idx, 1);
      return { ids: setHomePetIds(cur), added: false };
    }
    if (cur.length >= MAX_HOME_PETS) return { ids: cur, msg: `홈에는 최대 ${MAX_HOME_PETS}마리까지 꺼낼 수 있어요` };
    cur.push(id);
    return { ids: setHomePetIds(cur), added: true };
  }

  // 다른 게임에서도 뽑은 인형을 캐릭터로 쓸 수 있게 꺼내 둔다
  window.Dolls = {
    list: PRIZES, RARITY, svg: prizeSvg, moodFaces: MOOD_FACES, personas: PERSONAS, mbtiGroup,
    persona(id) { return (id && PERSONAS[id]) || null; },
    owned: book, drawFx, cache: spriteCache,
    avatar() { const id = ls.get('yd.avatar'); return id && book()[id] ? PRIZES.find(p => p.id === id) : null; },
    setAvatar(id) {
      ls.set('yd.avatar', id || '');
      if (id && book()[id]) {
        const cur = homePetIds();
        if (!cur.includes(id)) setHomePetIds([id, ...cur]);
      }
    },
    homePets() { return homePetIds().map(id => PRIZES.find(p => p.id === id)).filter(Boolean); },
    homePetIds, toggleHomePet, MAX_HOME_PETS,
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
    id: 'crane', order: 1, name: '인형뽑기', how: '꾹 누르는 동안 집게가 오른쪽으로<br>떼면 내려가서 잡아요', unit: '종', medals: [5, 12, 22], color: '#ff6fb5', cost: 1,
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
          <p><b>${pz.name}</b> · ${RARITY[pz.r][0]}${isNew ? '' : ` (${b[pz.id]}개째)`}</p>
          ${pz.mbti ? `<p><span class="mbti-b ${mbtiGroup(pz.mbti)}">${pz.mbti}</span> ${pz.tag || ''}</p>` : ''}
          <p>도감 ${Object.keys(b).length}/${PRIZES.length} · 코인 ${a.coins()}개</p>`,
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

  /* ---------- 캡슐 가챠 머신 (100% 캡슐 획득 · 10회 에픽/전설 천장 · 도감 공유) ---------- */
  const GACHA_PITY = 10;
  const gachaPity = () => Number(ls.get('yd.gacha.pity') || 0);
  const gachaLeft = () => Math.max(1, GACHA_PITY - gachaPity());
  const CAP_COL = { 1: ['#e2e8f0', '#94a3b8'], 2: ['#93c5fd', '#3b82f6'], 3: ['#fca5a5', '#ef4444'], 4: ['#fef08a', '#f59e0b'] };

  function rollCapsule() {
    const p = gachaPity() + 1;
    let r;
    if (p >= GACHA_PITY) {
      r = Math.random() < 0.35 ? 4 : 3; // 10회 천장: 에픽/전설 확정!
    } else {
      const roll = Math.random();
      r = roll < 0.08 ? 4 : roll < 0.25 ? 3 : roll < 0.56 ? 2 : 1;
    }
    const list = PRIZES.filter(x => x.r === r);
    return list[Math.floor(Math.random() * list.length)];
  }

  Mini.register({
    id: 'gacha', order: 99, hidden: true, name: '캡슐 가챠', how: '다이얼을 탭해서 빙글 돌리세요!<br>100% 캡슐 획득 · 10회마다 에픽 이상 확정', unit: '종', medals: [5, 12, 22], color: '#f59e0b', cost: 1,
    icon: ['..XXXX..', '.XwwwwX.', '.XwwwwX.', 'XXXXXXXX', 'X..XX..X', '.XXXXXX.', '..XXXX..', '........'],
    readyHtml: (a) => `<p>코인 <b>${a.coins()}</b>개 · 도감 ${Object.keys(book()).length}/${PRIZES.length}</p><p class="muted-l">${gachaLeft()}회 안에 에픽·전설 확정!</p>`,
    readyButtons: (a) => [['도감 보기', () => showBook(a), true]],
    create(a) {
      const W = a.W, H = a.H, ctx = a.ctx, fx = a.fx;
      const domeX = W / 2, domeY = 128, domeR = 58;
      // 돔 안에 쌓여 있는 장식 캡슐들
      const balls = Array.from({ length: 18 }, (_, i) => {
        const ang = (i * 2.39996) % (Math.PI * 2);
        const rad = 10 + (i / 18) * (domeR - 18);
        const rr = i % 7 === 0 ? 4 : i % 5 === 0 ? 3 : i % 3 === 0 ? 2 : 1;
        return {
          bx: domeX + Math.cos(ang) * rad * 0.85,
          by: domeY + 14 + Math.sin(ang) * rad * 0.52,
          r: 10.5, col: CAP_COL[rr], rot: Math.random() * Math.PI * 2, vx: 0, vy: 0,
        };
      });
      let st = 'idle', t = 0, dialAng = 0, won = null;
      let capX = W / 2, capY = 230, capR = 12, capShake = 0, split = 0, lastTick = -1;

      function reveal() {
        st = 'done';
        const b = book(), isNew = !b[won.id];
        b[won.id] = (b[won.id] || 0) + 1;
        ls.set('yd.crane.book', JSON.stringify(b));
        ls.set('yd.gacha.pity', won.r >= 3 ? 0 : gachaPity() + 1);
        Sound.sfx('win');
        if (won.r === 4) { fx.confetti(150); fx.flash('#ffd60a', 0.48); fx.shake(5, 0.45); fx.banner('★ 전설 캡슐! ★', '#ffd60a'); }
        else if (won.r === 3) { fx.confetti(110); fx.flash('#ef4444', 0.36); fx.shake(3.6, 0.35); fx.banner('◆ 에픽 캡슐! ◆', '#ef4444'); }
        else if (won.r === 2) { fx.confetti(75); fx.flash('#3a9bff', 0.28); fx.shake(2.4, 0.25); fx.banner('희귀 캡슐!', '#3a9bff'); }
        else { fx.confetti(45); fx.pop('OPEN!', W / 2, H * 0.42, '#ffd60a', 16); }
        a.record(Object.keys(b).length);
        setTimeout(() => {
          a.popup(`<h2>${isNew ? '새 캐릭터!' : '캡슐 오픈!'}</h2><div class="prize-big" style="border-color:${RARITY[won.r][1]}">${prizeSvg(won, true)}</div>
            <p><b>${won.name}</b> · ${RARITY[won.r][0]}${won.wing ? ' · 🪽 날개' : ''}${isNew ? '' : ` (${b[won.id]}개째)`}</p>
            ${won.mbti ? `<p><span class="mbti-b ${mbtiGroup(won.mbti)}">${won.mbti}</span> ${won.tag || ''}</p>` : ''}
            <p class="muted-l">${won.fxName || ''}</p>
            <p>도감 ${Object.keys(b).length}/${PRIZES.length} · 코인 ${a.coins()}개</p>`,
            [['한 번 더 (코인 1개)', a.again], ['내 캐릭터로 쓰기', () => { Dolls.setAvatar(won.id); if (window.toast) toast(`${won.name}을(를) 내 캐릭터로 정했어요`); a.ready(); }, true], ['게임 목록으로', a.exit, true]]);
        }, 420);
      }

      function drawCapsule(cx, cy, r, cols, rot, openGap) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(rot);
        // 위 뚜껑 (색상)
        ctx.save();
        ctx.translate(0, -openGap);
        ctx.fillStyle = cols[1];
        ctx.beginPath(); ctx.arc(0, 0, r, Math.PI, 0); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,.45)';
        ctx.beginPath(); ctx.ellipse(-r * 0.32, -r * 0.42, r * 0.26, r * 0.14, -0.5, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        // 아래 캡슐 (화이트)
        ctx.save();
        ctx.translate(0, openGap);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.stroke();
        ctx.fillStyle = cols[0];
        ctx.fillRect(-r + 1, -1.2, (r - 1) * 2, 2.4);
        ctx.restore();
        ctx.restore();
      }

      return {
        down() {
          if (st === 'idle') {
            st = 'spin'; t = 0; won = rollCapsule(); lastTick = -1;
            Sound.sfx('grab');
            balls.forEach(b => { b.vx = (Math.random() - 0.5) * 160; b.vy = -80 - Math.random() * 120; });
          } else if (st === 'shake' && t > 0.25) {
            st = 'open'; t = 0; split = 0; Sound.sfx('pop');
          }
        },
        update(dt) {
          t += dt;
          if (st === 'spin') {
            dialAng += dt * 7.5;
            const tk = Math.floor(t * 10);
            if (tk !== lastTick) { lastTick = tk; Sound.sfx('tap'); }
            balls.forEach(b => {
              b.vy += 320 * dt; b.bx += b.vx * dt; b.by += b.vy * dt; b.rot += b.vx * 0.04 * dt;
              const dx = b.bx - domeX, dy = b.by - domeY, d = Math.hypot(dx, dy) || 1;
              if (d > domeR - b.r - 2) {
                const nx = dx / d, ny = dy / d;
                b.bx = domeX + nx * (domeR - b.r - 2); b.by = domeY + ny * (domeR - b.r - 2);
                b.vx = -b.vx * 0.65 + (Math.random() - 0.5) * 40; b.vy = -Math.abs(b.vy) * 0.55;
              }
            });
            if (t >= 0.85) { st = 'drop'; t = 0; capX = W / 2; capY = 234; capR = 12; Sound.sfx('thud'); }
          } else if (st === 'drop') {
            capY = 234 + Math.min(1, t / 0.35) * 42;
            if (t >= 0.4) { st = 'shake'; t = 0; lastTick = -1; }
          } else if (st === 'shake') {
            const p = Math.min(1, t / 0.35);
            capX = W / 2; capY = 276 + (H * 0.48 - 276) * p; capR = 12 + 24 * p;
            capShake = Math.sin(t * 38) * (t > 0.3 ? 0.24 : 0.05);
            const tk = Math.floor(t * 4.5);
            if (t > 0.28 && tk !== lastTick) { lastTick = tk; Sound.sfx('tap'); fx.burst(capX, capY, CAP_COL[won.r], 6, 60); }
            if (t >= 1.05) { st = 'open'; t = 0; split = 0; Sound.sfx('pop'); }
          } else if (st === 'open') {
            split = Math.min(28, t * 90);
            if (t >= 0.32) reveal();
          }
          a.score(`코인 ${a.coins()} · 확정 ${gachaLeft()}회`);
        },
        draw() {
          // 배경 그라데이션
          const bg = ctx.createLinearGradient(0, 0, 0, H);
          bg.addColorStop(0, '#fff7ed'); bg.addColorStop(1, '#fde68a');
          ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
          // 가챠 머신 상단 뚜껑
          a.rrect('#ef4444', domeX - 50, 58, 100, 18, 9);
          a.circle('#ffd60a', domeX, 58, 8);
          // 유리 돔
          ctx.fillStyle = 'rgba(255,255,255,.72)';
          ctx.beginPath(); ctx.arc(domeX, domeY, domeR, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 3.5; ctx.stroke();
          // 돔 안 캡슐들
          balls.forEach(b => drawCapsule(b.bx, b.by, b.r, b.col, b.rot, 0));
          // 유리 광택
          ctx.strokeStyle = 'rgba(255,255,255,.78)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.arc(domeX, domeY, domeR - 8, Math.PI * 1.12, Math.PI * 1.44); ctx.stroke();
          // 머신 하단 몸체
          a.rrect('#ef4444', domeX - 54, domeY + 44, 108, 118, 14);
          a.rrect('#dc2626', domeX - 48, domeY + 50, 96, 106, 10);
          // 중앙 다이얼
          a.circle('#ffffff', domeX, domeY + 86, 22);
          ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
          ctx.save(); ctx.translate(domeX, domeY + 86); ctx.rotate(dialAng);
          a.rrect('#ffd60a', -16, -4.5, 32, 9, 4.5);
          ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.strokeRect(-16, -4.5, 32, 9);
          ctx.restore();
          // 캡슐 배출구
          a.rrect('#1e293b', domeX - 24, domeY + 118, 48, 30, 8);
          a.rrect('#334155', domeX - 20, domeY + 122, 40, 22, 6);
          if (st === 'idle') {
            a.text('탭해서 다이얼 돌리기!', W / 2, domeY + 178, 12, '#b45309');
          }
          // 굴러나온 캡슐 & 오픈 연출
          if (won && (st === 'drop' || st === 'shake' || st === 'open' || st === 'done')) {
            if (st === 'shake' || st === 'open' || st === 'done') {
              ctx.fillStyle = 'rgba(15,23,42,.52)';
              ctx.fillRect(0, 0, W, H);
              // 등급 광선 이펙트
              ctx.save();
              ctx.translate(capX, capY);
              ctx.rotate(t * 1.5);
              ctx.fillStyle = won.r === 4 ? 'rgba(255,214,10,.32)' : won.r === 3 ? 'rgba(239,68,68,.28)' : 'rgba(96,165,250,.22)';
              for (let i = 0; i < 8; i++) {
                ctx.rotate(Math.PI / 4);
                ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-10, -90); ctx.lineTo(10, -90); ctx.closePath(); ctx.fill();
              }
              ctx.restore();
            }
            if ((st === 'open' || st === 'done') && won) {
              Dolls.drawFx(ctx, won, capX, capY, 44, t);
              Dolls.draw(a.rrect, won, capX - 22, capY - 22, 5.5, ctx);
            }
            if (st !== 'done') drawCapsule(capX, capY, capR, CAP_COL[won.r], capShake, split);
          }
        },
      };
    },
  });
})();
