# Buy-in-Counter (홀덤 정산기)

빌드 도구·서버·테스트 프레임워크 없는 순수 HTML/JS. 데이터는 브라우저 localStorage(`holdemGames`)에만 저장.

## 구조
- `index.html`+`home.js`: 지난 게임 목록, 공유/가져오기, 일괄 삭제
- `game.html`+`game.js`: 게임 입력(A: 바인, B: 칩 정산), `sessionStorage.gameToView`면 보기/수정 모드
- `summary.html`+`summary.js`: 선택 게임 합산 정산(`sessionStorage.selectedGameIds`)
- `common.js`: 공용 함수(`esc`). 세 html 모두 각 페이지 js보다 먼저 불러온다
- 상금(원) = 남은 칩 × (바인 금액 ÷ 스타팅 칩) − 바인 횟수 × 바인 금액. 게임 저장 때 계산해 `prize`로 저장, 정산 화면은 합산만. `startingChips` 없는 예전 기록은 바인 금액 x10
- 업데이트 안내창: `index.html`의 `#update-modal` 문구 + `home.js`의 `UPDATE_NOTICE` 값을 함께 바꾸면 모두에게 한 번 다시 뜬다
- 직전 게임 = 직접 저장한 게임 중 최신(`findLastOwnGame`). 공유받은 기록(`imported: true` 또는 이름 `[복사됨]`)은 제외. 새 게임 화면에서 12시간 안이면 불러올지 물음
- 확인창은 `showConfirm`(커스텀 모달 [네][아니오]). 바이인 ±1은 사람·버튼별 30초 안 재클릭 시 생략
- 확률계산기는 `style.css` 맨 끝 `display: none` 한 줄로 숨긴 상태(코드는 남아 있음)
- 게임 `id` = 생성 시각(`Date.now()`), 화면의 게임 날짜로도 쓰임 → 바꾸지 말 것

## 함정
- 파일이 CRLF 줄바꿈, 마지막 줄 개행 없음. Python/sed로 고치면 전체 줄이 바뀐 diff가 됨 → Edit 도구를 쓰거나 CRLF로 되돌릴 것
- 이름 등 사용자 글자를 `innerHTML`에 넣을 땐 반드시 `esc()` (공유 코드로 남의 데이터가 들어옴)
- 공유 코드 = 게임 JSON의 UTF-8 base64. 가져올 때 필드를 숫자/글자로 다시 만들고 같은 `id`면 거부

## 확인·배포
- 확인: Playwright로 `file:///.../index.html` 열어 시나리오 실행(dialog는 `page.once('dialog')`로 처리). 30초·12시간 같은 시간 조건은 `addInitScript`로 `Date.now`를 바꿔 시험. 홈 화면 테스트 전엔 `localStorage.updateNoticeSeen`을 현재 `UPDATE_NOTICE` 값으로 넣어야 안내창이 클릭을 막지 않음
- css/js를 바꾸면 세 html의 `?v=날짜` 값을 올릴 것. GitHub Pages가 10분 캐시라 안 올리면 새 html+옛 css가 섞여 화면이 깨져 보임
- 배포: `main`에 push하면 GitHub Pages(https://castleq.github.io/Buy-in-Counter/)에 1분 안팎으로 반영
