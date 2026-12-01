# 습관 챌린지 출석 관리

카카오톡으로 전달받은 습관 챌린지 참여 현황을 붙여넣어 Day 1부터 Day 30까지 출석 결과를 누적 관리하는 Next.js 웹 앱입니다.

## 주요 기능

- 기수 없는 D+1~D+30 입력 지원 및 Day 자동 감지
- 1기부터 순서대로 관리하고 저장할 기수를 목록에서 선택(최근 기수가 맨 위)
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

빈 데이터베이스에서는 1기로 시작합니다. 기수와 Day는 참여자 목록 위의 제목 줄에서만 읽으므로, 참여자 내용에 `2기`, `D+3` 같은 표현이 있어도 영향을 주지 않습니다.

분석 결과의 `저장할 기수` 목록에서 저장할 기수를 고를 수 있습니다. 저장된 기수는 최근 순으로, 아래에 새로 만들 기수가 표시됩니다. 기본 선택은 다음 규칙을 따릅니다.

- 제목에 `28기`처럼 기수가 있으면 해당 기수
- `D+1`인데 현재 기수에 Day 2 이후 기록이 있으면 다음 기수(새 회차)
- 그 외에는 현재 진행 중인 기수(`D+1` 재업로드는 기존 Day 1 수정)

새 기수는 저장된 기수 중 가장 큰 번호 다음으로 생성되며, 이전 기수 기록은 유지됩니다. 누적표에서 과거 기수를 조회해도 기본 선택은 현재 진행 중인 기수입니다.

콜론 없는 줄은 바로 앞 참여자가 내용을 적었다면 그 내용이 이어진 것으로 보고 넘어갑니다. 앞 참여자의 내용이 비어 있으면 X가 O로 바뀌지 않도록 `파싱하지 못한 줄`로 표시합니다.

### 다른 모임으로 초기화

1. 모든 사용자가 앱 탭을 닫아 기존 기록이 다시 저장되지 않도록 합니다.
2. Firebase 콘솔에서 배포 환경의 프로젝트 ID와 일치하는 프로젝트를 선택합니다.
3. Firestore Database의 데이터 탭에서 `habitChallengeSessions`와 `habitChallengeMeta` 컬렉션을 각각 삭제합니다. 삭제 전 필요한 기록을 보관합니다.
4. 이 변경이 배포된 앱을 다시 열면 빈 1기가 생성됩니다. 이후 D+1 입력에서 다음 기수를 선택하면 2기, 3기로 이어집니다.

기존 30기 문서도 `habitChallengeSessions` 삭제에 포함됩니다. 다른 앱의 컬렉션이나 Firebase 프로젝트 자체를 삭제할 필요는 없습니다.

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
