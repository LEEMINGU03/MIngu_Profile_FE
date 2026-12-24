// ─────────────────────────────────────────────────────────────
// 사이트의 모든 내용은 여기서 고치면 됩니다.
// 데스크톱 앱, mingu-ai의 지식이 전부 이 파일을 읽어요.
// ─────────────────────────────────────────────────────────────

export const profile = {
  nameKo: '이민구',
  nameEn: 'Lee Mingu',
  role: 'Backend Developer · 시스템 엔지니어(SE) 지망',
  school: '신한대학교 소프트웨어융합전공, 2027년 4학년',
  intro: ['백엔드 개발을 주로 해왔고, 프론트엔드까지 넓혀 풀스택으로 성장하고 있어요.'],
  interest: '시스템 엔지니어(SE) · 인프라',
  github: 'LEEMINGU03',
  blogImage: 'avatar.png', // 공부 기록 블로그 왼쪽 위 프로필 사진. public/ 기준 경로 또는 https://... 주소
  email: '', // 비워두면 "이메일 주소를 넣어 주세요"가 표시돼요
}

export const activities = [
  { name: '멋쟁이사자처럼 14기', detail: '멋사대학 아기사자로 참여하며 개발 공부' },
  { name: '마모키', detail: '신한대 소프트웨어융합학과 동아리. 기획·디자인·프론트엔드·백엔드 파트 운영', badge: '2027 회장' },
]

export const certs = [
  { name: '정보처리기사', status: '준비 중' },
  { name: '리눅스마스터 2급', status: '준비 중' },
]

// icon: public/ 기준 경로 (로고 출처: Devicon)
export const skills = [
  { name: 'Java', icon: 'skills/java.svg' },
  { name: 'Spring', icon: 'skills/spring.svg' },
  { name: 'PostgreSQL', icon: 'skills/postgresql.svg' },
  { name: 'AWS', icon: 'skills/aws.svg' },
  { name: 'Linux', icon: 'skills/linux.svg' },
  { name: 'Git', icon: 'skills/git.svg' },
  { name: 'GitHub', icon: 'skills/github.svg' },
]

// About Me 오른쪽 영역의 글. 위의 학교·자격증·기술·활동으로 자동 생성돼요.
//   ## 섹션 제목 · - 라벨 | 내용 · ![이름](skills/java.svg) 아이콘 · --- 여기부터 오른쪽 칸 · [프로젝트 목록] 프로젝트 자동 표시 · **굵게**
export const aboutText = (d: { school: string; certs: { name: string; status: string }[]; skills: { name: string; icon: string }[]; activities: { name: string; detail: string; badge?: string }[] }) => [
  '## EDUCATION', `- 재학 | ${d.school}`, '',
  '## CERTIFICATION', ...d.certs.map(c => `- ${c.status} | ${c.name}`), '',
  '## SKILL', ...d.skills.map(s => `![${s.name}](${s.icon})`), '',
  '---', '',
  '## EXPERIENCE', ...d.activities.map(a => `- ${a.badge ?? '활동'} | ${a.name} | ${a.detail}`), '',
  '## PROJECTS', '[프로젝트 목록]',
].join('\n')

// 탐색기 폴더에서 살짝 보이는 카드. imageUrl이 있으면 이미지, 없으면 color 배경에 label 글자.
// imageUrl: 'projects/a.jpg' 처럼 쓰면 public/ 기준, 'https://...' 면 그대로(나중에 DB/스토리지 URL).
export type ProjectCard = { imageUrl?: string; label?: string; color?: string }
export type Project = { id: string; name: string; status: string; desc: string; rows: [string, string, string?][]; cards?: ProjectCard[]; body?: string }
// rows: [라벨, 값, 링크(선택)]. 링크가 github.com 이면 표 대신 오른쪽 위 GitHub 버튼이 돼요 · cards: 최대 3장, 첫 장이 맨 앞
// body(선택): 표 아래에 붙는 자세한 소개. 쓰는 법은 아래 공부 기록의 body와 같아요
export const projects: Project[] = [
  {
    id: 'jari-isseo', name: '자리있어', status: 'MVP 개발 중',
    desc: '매장의 빈자리·테이블 현황을 한눈에 보여주는 서비스.',
    rows: [
      ['플랫폼', 'Android'],
      ['다음 목표', 'POS 연동으로 빈자리를 자동 파악'],
      ['저장소', 'github.com/jari-isseo/jari-isseo-android', 'https://github.com/jari-isseo/jari-isseo-android'],
    ],
    // 앱 화면 캡처가 생기면 { imageUrl: 'projects/jari-isseo-1.png' } 처럼 바꿔 주세요
    cards: [{ label: '빈자리 현황', color: '#2f7bf0' }, { label: 'Android', color: '#25b36b' }, { label: 'POS 연동', color: '#f0a91e' }],
  },
  {
    id: 'graduation', name: '졸업작품', status: '기획 중',
    desc: '시스템 엔지니어(SE) 직무와 맞닿은 주제로, 기존 방식을 개선하는 방향을 찾고 있어요.',
    rows: [['분야', 'SE · 인프라'], ['방향', '기존 방식 개선형'], ['상태', '주제 선정 중']],
    cards: [{ label: '주제 선정 중', color: '#7a5cff' }, { label: 'SE · 인프라', color: '#5b6b82' }],
  },
  {
    id: 'minku-dev', name: 'mingu.cloud', status: '운영 중',
    desc: '지금 보고 있는 이 사이트. 우주 공간에 놓인 책상과, 그 모니터 화면 속 데스크톱으로 만든 3D 포트폴리오.',
    rows: [
      ['기술', 'React · TypeScript · React Three Fiber · Vite · Vercel'],
      ['구현', 'GLB 모델 경량화 · 반사 바닥 · 별과 막대 나선 은하 셰이더 · 화면 속 데스크톱 · AI 터미널(서버리스 프록시)'],
    ],
    cards: [{ imageUrl: 'projects/minku-dev-1.png' }, { imageUrl: 'projects/minku-dev-2.png' }, { imageUrl: 'projects/minku-dev-3.png' }],
  },
]

// 샘플 기록이에요. 실제 공부한 내용으로 채워 주세요.
// 공부 기록 (샘플이에요. 실제 공부한 내용으로 채워 주세요)
// date: 'YYYY-MM-DD' 로 쓰면 블로그 달력에 그 날짜가 표시돼요 ('YYYY-MM' 만 쓰면 달력엔 안 나와요) · period: 화면에 보일 기간(선택, 예: '2026 2학기')
// category: 자유롭게 적으면 그 이름의 폴더가 자동으로 생겨요. 비우면 '미분류'
// body: 한 줄에 하나씩. 줄 맨 앞 표시에 따라 모양이 달라져요 (표시가 없으면 문단)
//   ## 소제목 · > 인용구 · - 목록 · ! 핵심 요약 · --- 구분선 · **굵게**
//   ![사진 설명](projects/a.png) 사진 · | 칸 | 칸 | 표(첫 줄이 제목) · ``` 로 위아래를 감싸면 코드
// imageUrl(선택): 카드 커버 이미지. 'notes/a.jpg' 처럼 쓰면 public/ 기준, 'https://...' 면 그대로. 없으면 카테고리 색 표지가 자동으로 생겨요
export type Note = { id: string; date: string; period?: string; title: string; category?: string; status?: string; body: string; imageUrl?: string }
export const notes: Note[] = [
  { id: 'threejs', date: '2026-12', title: 'Three.js', category: '기술', status: '포트폴리오 제작', body: [
    '![우주 공간에 놓인 3D 책상](projects/minku-dev-1.png)',
    '! 안 쓰는 모델을 빼고 압축해서 GLB를 가볍게 만들기',
    '! 별은 셰이더로 크기와 밝기를 바꿔 반짝이게 하기',
    '! 블룸은 기준값을 높여 아주 밝은 곳만 빛나게 하기',
    '> 이 사이트의 3D 책상을 만들면서 배운 것들을 정리한 기록',
    '## glTF 모델 정리하기',
    '처음 버전에서는 glTF 모델 구조를 읽고 **서버 13대**를 코드로 분리했다. 지금의 책상 모델에서는 의자, 전선, 노트북, PC, 휴대폰을 빼고 압축했다.',
    '## 별을 반짝이게 하는 셰이더',
    '별마다 다른 phase 값을 주면 같은 식을 써도 **서로 다른 박자**로 반짝인다.',
    '```',
    'float tw = .65 + .35 * sin(uTime * (.6 + fract(phase) * 1.8) + phase);',
    'gl_PointSize = size * uPR * (.85 + .3 * tw);',
    '```',
    '같은 방식으로 점을 막대와 나선 팔 모양으로 배치해 은하도 그렸다.',
    '## 블룸과 톤매핑',
    '| 설정 | 값 | 역할 |',
    '| luminanceThreshold | 1.15 | 이보다 밝은 곳만 빛 번짐 |',
    '| intensity | 0.6 | 빛 번짐의 세기 |',
    '| ToneMapping | ACES Filmic | 밝은 색을 자연스럽게 눌러 줌 |',
    '---',
    '## 함께 해본 것',
    '- 반사 바닥 만들기',
    '- 3D 화면 위치에 HTML 데스크톱 정렬하기',
  ].join('\n') },
  { id: 'jeongcheogi', date: '2026-12', title: '정보처리기사', category: '자격증', status: '준비 시작', body: '- 리눅스마스터 2급과 함께 준비할 계획' },
  { id: 'linuxmaster2', date: '2026-12', title: '리눅스마스터 2급', category: '자격증', status: '준비 시작', body: '- SE 직무를 목표로 리눅스 기초부터' },
  { id: 'database', date: '2026-09', period: '2026 2학기', title: '데이터구축 및 응용', category: '수업', status: '수강', body: '- MySQL 실습' },
  { id: 'swe', date: '2026-09', period: '2026 2학기', title: '소프트웨어공학', category: '수업', status: '수강', body: '- 주차별 과제' },
]

// 카테고리 순서와 색(선택). 비워 두면 기록에서 자동으로 만들어요(가나다순, '미분류'는 맨 끝).
// 여기 없는 카테고리도 기록에 있으면 뒤에 붙어요. 나중에는 BE의 GET /note-categories 로 대체할 수 있어요.
export type NoteCategory = { name: string; color?: string }
export const noteCategories: NoteCategory[] = []

export const credits = {
  inspiration: "컨셉은 Henry Heffernan의 포트폴리오에서 영감을 받았어요.",
}

// 부팅 화면에 뜨는 "서비스"들
export const bootServices: ['ok' | 'wait', string, string][] = [
  ['ok', 'Mounted /home/minku', 'Shinhan Univ. · Software Convergence'],
  ['ok', 'Started backend.service', 'main stack'],
  ['wait', 'Starting fullstack.service ...', 'frontend in progress'],
  ['ok', 'Started jari-isseo.service', 'MVP in progress'],
  ['ok', 'Reached likelion-14.target', 'LikeLion 14th'],
  ['ok', 'Started mamoki.service', '2027 club president'],
  ['ok', 'Started mingu-ai.service', 'portfolio assistant'],
  ['wait', 'certs.target activating', '정보처리기사 · 리눅스마스터 2급'],
]

// mingu-ai가 아는 사실. 위 데이터로 자동 생성돼요.
export function factsForAI() {
  return [
    '[민구 정보]',
    `이름: ${profile.nameKo} (${profile.nameEn})`,
    `학교: ${profile.school}`,
    `방향: ${profile.intro.join(' ')} 관심 직무는 ${profile.interest}.`,
    `활동: ${activities.map(a => `${a.name}${a.badge ? `(${a.badge})` : ''} - ${a.detail}`).join(' / ')}`,
    `자격증: ${certs.map(c => `${c.name}(${c.status}, 아직 취득 전)`).join(', ')}`,
    `기술: ${skills.map(s => s.name).join(', ')}`,
    '프로젝트:',
    ...projects.map(p => `- ${p.name} (${p.status}): ${p.desc} ${p.rows.map(r => `${r[0]}: ${r[1]}`).join(', ')}`),
    `연락처: GitHub github.com/${profile.github}${profile.email ? `, 이메일 ${profile.email}` : ' (이메일은 아직 사이트에 없음)'}`,
  ].join('\n')
}
