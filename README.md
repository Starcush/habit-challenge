# 습관 챌린지 출석 관리

카카오톡으로 전달받은 습관 챌린지 참여 현황을 붙여넣어 Day 1부터 Day 30까지 출석 결과를 누적 관리하는 Next.js 웹 앱입니다.

## 주요 기능

- 기수와 Day 자동 감지
- 참여자 이름 자동 추출
- 콜론 뒤 내용 유무에 따른 O/X 자동 판정
- 저장 전 미리보기와 수동 수정
- Day 1~30 누적표 관리
- Supabase DB 자동 저장 및 브라우저 간 데이터 공유
- Supabase 환경변수가 없을 때 localStorage fallback
- 엑셀 다운로드
- 새 회차 시작 및 이전 회차 보관

## DB 설정

Supabase SQL Editor에서 `supabase-schema.sql` 내용을 실행합니다.

Vercel 환경변수에 다음 값을 등록합니다.

```text
SUPABASE_URL=...
SUPABASE_SERVICE_ROLE_KEY=...
```

환경변수가 없으면 앱은 localStorage로 동작합니다.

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
