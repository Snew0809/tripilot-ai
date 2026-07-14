# TripPilot AI — 배포 가이드 (Google Gemini 버전)

이 폴더는 claude.ai 아티팩트 밖에서도, 방문자 누구나 키 입력 없이 챗봇을 쓸 수 있는
**독립된 공개 웹사이트**로 만들기 위한 파일들입니다. AI 엔진은 **Google Gemini API**를 씁니다.

```
tripilot-deploy/
├─ index.html       ← 웹사이트 (프론트엔드)
├─ api/chat.js       ← Gemini API 키를 안전하게 보관하는 서버리스 함수 (백엔드)
├─ package.json
└─ README.md
```

## 왜 서버가 필요한가요?

`index.html`은 Google Gemini API를 직접 호출하지 않고, 같은 도메인의 `/api/chat`을
호출합니다. 진짜 API 키는 `api/chat.js`(서버 쪽 코드)에서만 사용되고, 브라우저에는
절대 노출되지 않습니다.

## 1단계 — Google Gemini API 키 발급

1. https://aistudio.google.com/apikey 접속 (Google 계정으로 로그인)
2. **Create API key** 클릭 → 새 프로젝트 또는 기존 프로젝트 선택
3. 발급된 키를 복사해둡니다 (`AIza...` 형태)
4. 무료 티어에는 분당/일일 요청 한도가 있어요. 트래픽이 늘어날 것 같다면
   Google Cloud 콘솔에서 결제를 연결해 유료 등급으로 올리는 걸 검토하세요.

> 참고: 이 사이트의 챗봇은 대화 1턴당 1회, 일정 생성 시 하루당 최대 3회(재시도 포함)
> Gemini API를 호출합니다. 방문자가 많아지면 호출 수도 늘어나니, 무료 한도를 넘길 것
> 같으면 미리 결제 등급을 확인해두세요.

## 2단계 — (선택) Google Maps Static API 키 발급

지도 기능까지 방문자 입력 없이 자동으로 보이게 하고 싶다면:

1. https://console.cloud.google.com/google/maps-apis 에서 프로젝트 생성 (1단계와 같은
   프로젝트를 써도 됩니다)
2. **Maps Static API** 활성화
3. API 키 발급 후, 키 설정에서 **애플리케이션 제한 → HTTP 리퍼러(웹사이트)**를 선택하고
   배포할 도메인(예: `https://your-project.vercel.app/*`)을 등록
4. `index.html`에서 아래 줄을 찾아 발급받은 키를 넣으세요:
   ```js
   const DEFAULT_GOOGLE_MAPS_KEY = ''; // 여기에 실제 키 입력
   ```
   리퍼러 제한을 걸어둔 키는 소스코드에 그대로 넣어도 안전합니다 (Google 공식 권장 방식).
   이 값을 비워두면, 방문자가 사이트의 ⚙ 설정에서 각자 키를 입력하는 기존 방식으로 동작합니다.

   Gemini API 키와 Maps API 키는 **서로 다른 키**로 관리하는 걸 권장합니다 (Gemini 키는
   서버 환경 변수로만 보관, Maps 키는 리퍼러 제한을 걸고 소스에 노출).

## 3단계 — GitHub에 올리기

```bash
cd tripilot-deploy
git init
git add .
git commit -m "TripPilot AI (Gemini)"
git branch -M main
git remote add origin https://github.com/<내계정>/tripilot-ai.git
git push -u origin main
```

## 4단계 — Vercel로 배포

1. https://vercel.com 가입 (GitHub 계정으로 로그인 가능)
2. **Add New → Project** → 방금 만든 GitHub 저장소 선택 → Import
3. 배포 전 **Environment Variables**에 아래 항목 추가:
   | Key | Value |
   |---|---|
   | `GEMINI_API_KEY` | 1단계에서 발급받은 `AIza...` 키 |
4. **Deploy** 클릭
5. 몇 분 뒤 `https://tripilot-ai-xxxx.vercel.app` 같은 실제 주소가 생성됩니다.
   이 링크를 누구에게 공유하든, 그 사람은 키 입력 없이 바로 챗봇을 쓸 수 있어요.

이후 코드를 수정하고 GitHub에 다시 push만 하면 Vercel이 자동으로 재배포합니다.

## 로컬에서 미리 테스트하기 (선택)

```bash
npm i -g vercel
vercel dev
```
`.env` 파일을 만들어 `GEMINI_API_KEY=AIza...`를 넣으면 `vercel dev`가 자동으로 읽습니다.
브라우저에서 `http://localhost:3000`으로 접속해 테스트하세요.

## 커스텀 도메인 연결 (선택)

Vercel 프로젝트 설정 → **Domains**에서 보유한 도메인(예: tripilotai.com)을 연결할 수 있습니다.

## 사용 모델 / 커스터마이징

`api/chat.js` 상단의 `MODEL` 상수(현재 `gemini-3.5-flash`)를 바꾸면 다른 Gemini 모델로
전환할 수 있습니다. 더 저렴한 모델, 더 성능 좋은 모델 등 필요에 맞게 조정하세요.
(모델 목록/요금은 Google AI Studio 문서에서 최신 정보를 확인하는 걸 추천해요 — 이 문서
작성 이후 라인업이 바뀌었을 수 있습니다.)

## 비용/안전 체크리스트

- [ ] Google AI Studio / Cloud 콘솔에서 **사용량 한도 또는 결제 알림**을 설정했다
- [ ] Google Maps 키에 **HTTP 리퍼러 제한**을 걸었다 (Gemini 키와는 별도 키)
- [ ] `.env`, API 키가 담긴 파일을 **절대 GitHub에 커밋하지 않았다** (`api/chat.js`에는 키가
      없고 `process.env`로만 읽으므로 안전합니다)
- [ ] 방문자가 몰릴 경우를 대비해 Vercel/Google 대시보드에서 트래픽을 주기적으로 확인한다
