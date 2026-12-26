# mingu.cloud

우주 공간에 놓인 책상 하나, 그리고 그 모니터 화면 속 데스크톱으로 만든 3D 포트폴리오.

- **3D 장면**: 클립보드를 클릭하면 방명록 포스트잇을 남기고, 모니터를 클릭하면 화면 속 데스크톱으로 들어가요.
- **데스크톱**: 윈도우 스타일의 창, 작업 표시줄, 시작 메뉴. About Me, Projects(탐색기), Study Notes, AI Chat(터미널) 앱이 있어요.
- **mingu-ai**: AI Chat에 질문하면 사이트 정보만 근거로 답하는 AI. `/api/ask` 서버리스 함수가 Claude API를 대신 호출해서, API 키가 브라우저에 노출되지 않아요.

## 기술 스택

React 18 · TypeScript · Vite · React Three Fiber · drei · postprocessing · Vercel (Edge Function)

## 실행

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # dist/ 에 배포용 파일 생성
npm run preview    # 빌드 결과 확인
```

`npm run dev`에서는 `/api/ask`가 없어서 AI 대신 "지금은 AI를 쓸 수 없어요"가 떠요. AI까지 로컬에서 시험하려면 [Vercel CLI](https://vercel.com/docs/cli)로 `vercel dev`를 쓰세요.

## 내용 고치기

**관리자 화면(`/admin.html`)에서 고치고 게시해요.** API 주소는 `VITE_API_URL`에 넣어요.

`src/content/profile.ts`는 API가 멈췄을 때 대신 보여 주는 프로필이에요. 프로젝트와 공부 기록은 불러올 수 없다고 안내해요. 부팅 화면과 mingu-ai는 아직 항상 이 파일을 읽어요.

- `skills`: 기술 이름과 로고. 로고 파일은 `public/skills/` (Devicon, MIT)
- 아바타: `public/avatar.png`
- 3D 모델: `public/models/desk.glb` (CC0 책상·모니터·키보드·마우스를 `tools/build_desk.mjs`로 합치고 압축한 버전. 출처는 아래 크레딧)
- 방명록: 준비 중이라 샘플만 보이고 글은 쓸 수 없어요 (`src/content/guestbook.ts`). 모델은 `public/models/guestbook.glb` (Poly Haven CC0, `tools/build_guestbook.mjs`)
- 책상 오른쪽 장식: `public/models/figures.glb` (우주인: Sketchfab CC0, 야구공·배트: Poly Haven CC0, `tools/build_figures.mjs`)

## 폴더 구조

```
api/ask.ts                 mingu-ai 서버 함수 (Claude API 호출, 요청 제한, 키 보호)
public/                    3D 모델, 아바타
src/
  content/profile.ts       API가 멈췄을 때 보여 줄 프로필
  admin/                   관리자 화면 (admin.html)
  scene/                   3D 장면 (Scene, Desk, Sky, CameraRig, 화면 미리보기)
  boot/BootScreen.tsx      BIOS 스타일 부팅 화면 (실제 기기 정보와 로딩 시간 표시)
  desktop/                 화면 속 데스크톱 (창, 작업 표시줄, 시작 메뉴, 앱들)
  ai/minguAi.ts            mingu-ai 클라이언트와 AI 규칙(시스템 프롬프트)
  ui/                      HUD, 방명록 쓰기, 불러오기 실패 안내
  lib/                     전역 상태, 부팅 진행 상황
```

## Vercel 배포

1. 이 폴더를 GitHub 레포로 올리고, [Vercel](https://vercel.com)에서 그 레포를 Import 하세요. (Framework: Vite, 설정은 기본값 그대로)
2. **Settings → Environment Variables**에 `ANTHROPIC_API_KEY`를 추가하세요. 키는 [Anthropic Console](https://console.anthropic.com)에서 만들어요.
   - `VITE_API_URL`에 백엔드 주소를 넣으세요. `VITE_`로 시작하는 값은 브라우저에 공개돼요.
   - 선택: `ANTHROPIC_MODEL`로 모델을 바꿀 수 있어요. 기본값은 `api/ask.ts`에 적혀 있어요. 배포 전에 [Anthropic 모델 문서](https://docs.claude.com)에서 현재 쓸 수 있는 모델 이름과 요금을 확인하세요.
3. **Anthropic Console에서 월 사용 한도(spend limit)를 꼭 설정하세요.** 공개 사이트라 요청이 몰릴 수 있어요.

### mingu-ai 안전장치 (`api/ask.ts`)
- API 키는 서버 환경 변수에만 있어요. `.env` 파일은 커밋하지 마세요(`.gitignore`에 들어 있음).
- 같은 사이트에서 온 요청만 받아요.
- IP당 1분에 8번까지만 받아요. 이 제한은 서버 인스턴스마다 따로 세는 간단한 방식이라, 더 엄격하게 하려면 Upstash Redis 같은 저장소로 옮기세요.
- 질문 길이, 대화 기록 개수, 답변 길이에 상한이 있어요.

## 성능 옵션

느린 기기에서는 주소 뒤에 붙여서 끌 수 있어요.
- `?nofx`: 빛 번짐(블룸) 끄기
- `?norefl`: 바닥 반사 끄기

## 크레딧

- 책상 모델은 모두 CC0예요(출처 표기 의무 없음).
  - 책상: [Office desk industrial design](https://www.blenderkit.com/asset-gallery-detail/047f8f98-e6f8-42d4-a4f1-dd598af9c390/) (Flareworks Studio)
  - 키보드: [PC keyboard optimized](https://www.blenderkit.com/asset-gallery-detail/45b0df3e-764e-49e2-815d-1b20c414ae5b/) (Jan Holinka)
  - 모니터: [Monitor](https://poly.pizza/m/PvSjEbz11k), 마우스: [Mouse](https://poly.pizza/m/V2Ebx3pvo4) (CreativeTrio)
- 컨셉은 Henry Heffernan의 포트폴리오에서 영감을 받았어요.
