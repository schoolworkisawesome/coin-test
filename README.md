# 업비트 BTC 현재가 (Vercel + GitHub)

업비트 Open API(`GET /v1/ticker`)로 비트코인(KRW-BTC) 현재가를 보여주는 모바일 웹앱입니다.

```
브라우저 ──> /api/ticker, /api/candles (Vercel 서버리스 함수) ──> api.upbit.com/v1/ticker, /v1/candles
```

- `public/index.html` : 반응형 화면 (모바일 세로 / PC 전체화면), 캔들 차트 + 이동평균선(MA5·20·60·120)
- `api/ticker.js` : 현재가 프록시 (CORS 해결 + 2초 캐시)
- `api/candles.js` : 차트/시뮬레이션용 캔들 프록시 (`/v1/candles`, 10초 캐시, `to`로 과거 데이터 이어받기)
- 시세 조회 API는 인증이 필요 없어 API Key/환경변수가 없습니다.

## 배포 방법
1. GitHub에서 새 저장소를 만들고 이 폴더를 push
   ```bash
   git init && git add . && git commit -m "init"
   git branch -M main
   git remote add origin https://github.com/<내계정>/upbit-btc.git
   git push -u origin main
   ```
2. https://vercel.com/new 에서 **Import Git Repository** → 위 저장소 선택 → **Deploy**
   (Framework Preset: Other, 설정 변경 불필요)
3. 발급된 `https://<프로젝트>.vercel.app` 주소를 핸드폰에서 열고, 홈 화면에 추가하면 앱처럼 사용 가능
4. 이후 `git push` 할 때마다 자동으로 재배포됩니다.

## 로컬 테스트
```bash
npm i -g vercel
vercel dev
```

## 다른 코인 보기
`/api/ticker?market=KRW-ETH` 처럼 `market` 파라미터로 페어를 바꿀 수 있습니다.

## 화면 구성
- 상단 버튼으로 **📈 차트** / **🧪 자동매매 시뮬레이션** 화면을 오갑니다 (주소 `#chart`, `#sim`).
- 시뮬레이션 규칙(백테스트, 가상 거래): 종가가 MA120 아래로 내려가는 순간 전액 매수, 보유 중 종가가 MA60 아래로 내려가는 순간 전량 매도.
  봉 종류·초기 자금·수수료·MA 기간은 화면에서 바꿀 수 있습니다.

## 삼성전자 자동매매 시뮬레이션 (`/sim`)
- `public/sim.html` + `public/engine.js` : 이동평균 크로스 기반 모의 매매
  - 매수: 종가가 120일선을 위에서 아래로 뚫고 내려갈 때
  - 매도: 보유 중 종가가 60일선을 위에서 아래로 뚫고 내려갈 때
- `api/stock.js` : 네이버 금융 차트(fchart)에서 일봉 데이터를 받아오는 프록시
- 기본 기간 2026-01-01 ~ 2026-11-30, 초기자금 1,000만원, 수수료 0.015%, 거래세 0.20%(코스피 2026) — 화면에서 수정 가능
