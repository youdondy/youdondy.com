/* 공용 포트폴리오 데이터: 이 파일 한 곳만 수정하면 PC 포트폴리오와 폰 프로필 앱이 함께 갱신됩니다 */
window.PORTFOLIO = {
  profile: {
    name: 'youdondy',
    status: 'ARCHIVE',   // 예: 'OPEN TO WORK', 'BUILDING'
    role: '',            // 예: '웹 개발 · 인터랙션 디자인'
    location: '',        // 예: 'Seoul, KR'
    focus: '',           // 예: 'Frontend / Product'
    now: '',             // 예: '새 프로젝트 준비 중'
    bio: '',             // 2~3줄 자기소개
    email: typeof EMAIL !== 'undefined' ? EMAIL : 'hello@youdondy.com',
  },
  // 프로젝트 추가 예시:
  // { year: '2026', title: '프로젝트명', summary: '한 줄 설명', tags: ['React', 'TypeScript'], url: 'https://...', thumb: '' }
  projects: [],
  // 경력·활동 추가 예시:
  // { period: '2026 — 현재', role: '역할', org: '소속/팀', detail: '핵심 내용 1~2줄' }
  experience: [],
  // 기술·도구 추가 예시:
  // { group: 'Languages', items: ['TypeScript', 'Python'] }
  skills: [],
  // 외부 링크 추가 예시:
  // { label: 'GitHub', handle: '@youdondy', url: 'https://github.com/...' }
  links: [],
};
