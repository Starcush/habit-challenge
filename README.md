# 습관 챌린지 출석 관리

카카오톡으로 전달받은 습관 챌린지 참여 현황을 붙여넣어 Day 1부터 Day 30까지 출석 결과를 누적 관리하는 Next.js 웹 앱입니다.

## 주요 기능

- 기수와 Day 자동 감지
- 참여자 이름 자동 추출
- 콜론 뒤 내용 유무에 따른 O/X 자동 판정
- 저장 전 미리보기와 수동 수정
- Day 1~30 누적표 관리
- Firebase Firestore 자동 저장 및 브라우저 간 데이터 공유
- Firebase 환경변수가 없을 때 DB 미연결 경고 표시
- 엑셀 다운로드
- 새 회차 시작 및 이전 회차 보관

## Firebase DB 설정

기존 Firebase 프로젝트에서 Firestore Database를 활성화합니다.

Vercel 환경변수에는 둘 중 하나의 방식으로 등록합니다.

### 방식 A: 서비스 계정 JSON 전체 등록

```text
FIREBASE_SERVICE_ACCOUNT_KEY={...}
```

### 방식 B: 서비스 계정 JSON 값을 나누어 등록

```text
FIREBASE_PROJECT_ID=...
FIREBASE_CLIENT_EMAIL=...
FIREBASE_PRIVATE_KEY=...
```

- `project_id` → `FIREBASE_PROJECT_ID`
- `client_email` → `FIREBASE_CLIENT_EMAIL`
- `private_key` → `FIREBASE_PRIVATE_KEY`

`FIREBASE_PRIVATE_KEY`는 줄바꿈을 `\n` 형태로 넣어도 앱에서 자동 처리합니다.

## Firestore 저장 구조

기수별 회차를 별도 문서로 저장합니다.

```text
habitChallengeMeta/default
  currentSessionId: "generation-28"
  version: 1

habitChallengeSessions/generation-28
  generation: 28
  participants: [...]

habitChallengeSessions/generation-29
  generation: 29
  participants: [...]
```

텍스트에서 `28기`가 감지되면 `generation-28` 문서를 찾고, 없으면 새로 만든 뒤 해당 Day 결과를 저장합니다.

## 실행

```bash
npm install
npm run dev
```

브라우저에서 `http://localhost:3000`으로 접속합니다.

## 검증

```bash
npm run test
npm run build
```
