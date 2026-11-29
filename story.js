/* PC 동적 스크롤 포트폴리오: portfolio.js의 window.PORTFOLIO를 읽어 자동 렌더링 */
(() => {
  const story = document.getElementById('story');
  const pf = window.PORTFOLIO;
  if (!story || !pf) return;

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

  /* ----- 1. 포트폴리오 섹션 렌더링 (비어 있으면 깔끔한 빈 틀 표시) ----- */
  const { profile, projects, experience, skills, links } = pf;

  const nameEl = document.getElementById('pfName');
  const statusEl = document.getElementById('pfStatus');
  const roleEl = document.getElementById('pfRole');
  const metaEl = document.getElementById('pfMeta');

  if (nameEl) nameEl.textContent = profile.name || 'youdondy';
  if (statusEl) statusEl.textContent = profile.status || 'ARCHIVE';
  if (roleEl) {
    if (profile.role) {
      roleEl.textContent = profile.role;
      roleEl.classList.remove('is-empty');
    } else {
      roleEl.textContent = '역할 · 한 줄 소개를 채울 자리';
      roleEl.classList.add('is-empty');
    }
  }
  if (metaEl) {
    const year = new Date().getFullYear();
    const cells = [
      ['ROLE', profile.focus],
      ['BASED IN', profile.location],
      ['UPDATED', String(year)],
    ];
    metaEl.innerHTML = cells.map(([k, v]) =>
      `<div><dt>${k}</dt><dd class="${v ? '' : 'is-empty'}">${v ? esc(v) : '—'}</dd></div>`
    ).join('');
  }

  // 01. About
  const aboutEl = document.getElementById('pfAbout');
  if (aboutEl) {
    const bioHtml = profile.bio
      ? `<p class="about-bio">${esc(profile.bio)}</p>`
      : `<div class="pf-empty"><b>자기소개 영역</b><span>어떤 일을 하고 무엇에 관심 있는지 2~3줄로 채워 넣는 공간입니다.</span></div>`;
    const gridHtml = `
      <div class="about-grid">
        <div class="about-cell${profile.focus ? '' : ' is-empty'}"><span>FOCUS</span><strong>${profile.focus ? esc(profile.focus) : '—'}</strong></div>
        <div class="about-cell${profile.now ? '' : ' is-empty'}"><span>NOW</span><strong>${profile.now ? esc(profile.now) : '—'}</strong></div>
      </div>`;
    aboutEl.innerHTML = bioHtml + gridHtml;
  }

  // 02. Projects
  const projCountEl = document.getElementById('pfProjCount');
  const projEl = document.getElementById('pfProjects');
  if (projCountEl) projCountEl.textContent = String(projects.length);
  if (projEl) {
    if (projects.length) {
      projEl.innerHTML = `<div class="proj-grid">${projects.map((p, idx) => {
        const tag = p.url ? 'a' : 'div';
        const attrs = p.url ? ` href="${esc(p.url)}" target="_blank" rel="noopener"` : '';
        const thumb = p.thumb ? `<img src="${esc(p.thumb)}" alt="${esc(p.title)}">` : `<span>${String(idx + 1).padStart(2, '0')}</span>`;
        const tags = (p.tags || []).map(t => `<i>${esc(t)}</i>`).join('');
        return `<${tag} class="proj-card"${attrs}>
          <div class="proj-thumb">${thumb}</div>
          <div class="proj-body">
            <div class="proj-top"><span class="proj-year">${esc(p.year || '')}</span>${p.url ? '<span class="proj-arrow">↗</span>' : ''}</div>
            <b>${esc(p.title)}</b>
            ${p.summary ? `<p>${esc(p.summary)}</p>` : ''}
            ${tags ? `<div class="proj-tags">${tags}</div>` : ''}
          </div>
        </${tag}>`;
      }).join('')}</div>`;
    } else {
      projEl.innerHTML = `<div class="proj-grid">
        <div class="proj-slot">
          <div class="proj-thumb">01 · IMAGE</div>
          <div class="proj-body">
            <span class="proj-year">YYYY</span>
            <b>프로젝트 슬롯 01</b>
            <p>제목 · 한 줄 요약 · 사용 기술 · 링크가 들어갈 자리</p>
          </div>
        </div>
        <div class="proj-slot">
          <div class="proj-thumb">02 · IMAGE</div>
          <div class="proj-body">
            <span class="proj-year">YYYY</span>
            <b>프로젝트 슬롯 02</b>
            <p>대표 작업 2~4개를 쌓아두는 영역</p>
          </div>
        </div>
      </div>`;
    }
  }

  // 03. Experience
  const expEl = document.getElementById('pfExp');
  if (expEl) {
    if (experience.length) {
      expEl.innerHTML = `<div class="exp-list">${experience.map(e => `
        <div class="exp-item">
          <div class="exp-period">${esc(e.period)}</div>
          <div class="exp-main">
            <b>${esc(e.role)}</b>
            ${e.org ? `<span class="exp-org">${esc(e.org)}</span>` : ''}
            ${e.detail ? `<p>${esc(e.detail)}</p>` : ''}
          </div>
        </div>`).join('')}</div>`;
    } else {
      expEl.innerHTML = `<div class="pf-empty"><b>타임라인 준비 중</b><span>경력 · 학력 · 대외활동 · 수상 내역을 최신순으로 정리하는 영역입니다.</span></div>`;
    }
  }

  // 04. Stack
  const stackEl = document.getElementById('pfStack');
  if (stackEl) {
    if (skills.length) {
      stackEl.innerHTML = `<div class="stack-grid">${skills.map(s => `
        <div class="stack-box">
          <span class="stack-k">${esc(s.group)}</span>
          <div class="stack-tags">${(s.items || []).map(x => `<span>${esc(x)}</span>`).join('')}</div>
        </div>`).join('')}</div>`;
    } else {
      stackEl.innerHTML = `<div class="stack-grid">
        <div class="stack-box is-empty"><span class="stack-k">CORE</span><div class="stack-tags"><span>주요 기술</span><span>—</span></div></div>
        <div class="stack-box is-empty"><span class="stack-k">TOOLS</span><div class="stack-tags"><span>협업 · 디자인 도구</span><span>—</span></div></div>
      </div>`;
    }
  }

  // 05. Contact
  const contactEl = document.getElementById('pfContact');
  if (contactEl) {
    const emailRow = `<li><button type="button" id="pfCopyEmail"><span>Email</span><span class="cat mono">${esc(profile.email)}</span></button></li>`;
    const linkRows = links.length
      ? links.map(l => `<li><a href="${esc(l.url)}" target="_blank" rel="noopener"><span>${esc(l.label)}</span><span class="cat">${esc(l.handle || '↗')}</span></a></li>`).join('')
      : ['GitHub', 'LinkedIn', 'Resume'].map(name => `<li class="is-empty"><div><span>${name}</span><span class="cat">—</span></div></li>`).join('');
    contactEl.innerHTML = emailRow + linkRows;

    const cpBtn = document.getElementById('pfCopyEmail');
    if (cpBtn) {
      cpBtn.addEventListener('click', async () => {
        const label = cpBtn.querySelector('.cat');
        try { await navigator.clipboard.writeText(profile.email); label.textContent = '복사됨 ✓'; }
        catch { label.textContent = profile.email; }
        setTimeout(() => { label.textContent = profile.email; }, 1600);
      });
    }
  }

  const copyEl = document.getElementById('pfCopy');
  if (copyEl) copyEl.textContent = `© ${new Date().getFullYear()} ${profile.name || 'youdondy'}`;

  /* ----- 2. 스크롤 스태거 등장 + 구분선 드로잉 + Scroll-Spy + 폰 입체 연동 ----- */
  const scrollProg = document.getElementById('pcScrollProg');
  const navLinks = [...document.querySelectorAll('#pcNavLinks a')];
  const chaps = [...story.querySelectorAll('.chap')];
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stage = document.querySelector('.stage');
  const phone = document.getElementById('phone');

  // 각 챕터 내부 요소에 순차 지연(--d) 부여
  const ITEM_SEL = '.hero-top, h1, .hero-role, .hero-meta, .scroll-cue, .chap-head, .pf-empty, .about-bio, .about-cell, .proj-card, .proj-slot, .exp-item, .stack-box, .rows li, .ph-foot';
  chaps.forEach(chap => {
    const items = [...chap.querySelectorAll(ITEM_SEL)];
    items.forEach((el, i) => {
      el.classList.add('rv-item');
      el.style.setProperty('--d', `${Math.min(i * 75, 360)}ms`);
    });
  });

  function setActiveChap(id) {
    document.body.dataset.chap = id;
    navLinks.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + id));
  }
  setActiveChap('sec-hero');

  if (reduce || !('IntersectionObserver' in window)) {
    chaps.forEach(el => el.classList.add('in'));
  } else {
    // 첫 히어로는 즉시 등장
    if (chaps[0]) requestAnimationFrame(() => chaps[0].classList.add('in'));

    const revIo = new IntersectionObserver(es => {
      es.forEach(e => {
        if (e.isIntersecting) { e.target.classList.add('in'); revIo.unobserve(e.target); }
      });
    }, { threshold: 0.14 });
    chaps.forEach(el => revIo.observe(el));

    const spyIo = new IntersectionObserver(es => {
      es.forEach(e => {
        if (e.isIntersecting) setActiveChap(e.target.id);
      });
    }, { rootMargin: '-30% 0px -55% 0px' });
    chaps.forEach(c => spyIo.observe(c));
  }

  // 스크롤 진행 바 + 오른쪽 고정 스마트폰 입체 틸트/플로팅 (호버 시 즉시 정면 복귀)
  let hoverPhone = false, lastY = window.scrollY, vel = 0;
  let curRx = 0, curRy = 0, curTy = 0, tiltRaf = null;
  if (stage) {
    stage.addEventListener('pointerenter', () => { hoverPhone = true; wakeTilt(); });
    stage.addEventListener('pointerleave', () => { hoverPhone = false; wakeTilt(); });
  }

  function wakeTilt() {
    if (reduce || !phone || window.innerWidth < 900 || tiltRaf) return;
    tiltRaf = requestAnimationFrame(stepTilt);
  }

  function stepTilt() {
    tiltRaf = null;
    if (window.innerWidth < 900) { phone.style.transform = ''; return; }
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const p = Math.min(1, Math.max(0, window.scrollY / max));
    const tRy = hoverPhone ? 0 : Math.sin(p * Math.PI * 2.4) * 4.2 - 1.4;
    const tRx = hoverPhone ? 0 : Math.max(-3.2, Math.min(3.2, -vel * 0.09));
    const tTy = hoverPhone ? 0 : Math.cos(p * Math.PI * 3) * 5;
    curRy += (tRy - curRy) * 0.12;
    curRx += (tRx - curRx) * 0.14;
    curTy += (tTy - curTy) * 0.12;
    vel *= 0.82;
    phone.style.transform = `translate3d(0, ${curTy.toFixed(2)}px, 0) rotateX(${curRx.toFixed(2)}deg) rotateY(${curRy.toFixed(2)}deg)`;
    if (Math.abs(tRy - curRy) > 0.02 || Math.abs(tRx - curRx) > 0.02 || Math.abs(tTy - curTy) > 0.05 || Math.abs(vel) > 0.2) {
      tiltRaf = requestAnimationFrame(stepTilt);
    }
  }

  function onScroll() {
    const y = window.scrollY;
    vel = Math.max(-40, Math.min(40, y - lastY));
    lastY = y;
    if (scrollProg) {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      scrollProg.style.width = `${Math.min(100, Math.max(0, y / max * 100))}%`;
    }
    wakeTilt();
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ----- 3. 라이트/다크 테마 동기화 ----- */
  const themeBtn = document.getElementById('pcThemeBtn');
  function syncThemeIcon() {
    if (themeBtn) themeBtn.textContent = document.body.classList.contains('dark') ? '☀︎' : '☾';
  }
  if (themeBtn && typeof Theme !== 'undefined') {
    themeBtn.addEventListener('click', () => {
      Theme.set(document.body.classList.contains('dark') ? 'light' : 'dark');
      syncThemeIcon();
    });
  }
  syncThemeIcon();
  setInterval(syncThemeIcon, 1500);
})();
