# home-planner

가족용 방학 계획 앱. 빌드 단계가 없는 정적 페이지이고, 데이터는 Supabase에 있다.

- 이 저장소는 공개다. 이름, 일정, 비밀번호는 커밋하지 않는다. 계획 내용은 `family_plan` 테이블에만 둔다.
- `app.js`: 화면과 저장. `config.js`: 공개돼도 되는 주소와 publishable key. `vendor/supabase.js`: supabase-js 2.120.1.
- 체크와 메모는 `family_state (kind, key, value)`에 저장한다. `checks`는 true/false, `notes`는 5000자 이하 글자.
- 독서 기록, 단어 카드, 응원은 `notes`에 `book-`, `words-`, `miss-`, `oops-`, `cheer-` 키로 저장한다(모양은 `app.js`의 `extra` 위 설명). 타이머와 적던 글은 기기의 localStorage에만 둔다.
- 주간 요약은 따로 저장하지 않고 체크, 독서 기록, `oops-`(주별로 틀린 횟수)에서 계산한다.
- 게임 내용은 `family_games` 테이블에만 둔다. 이 저장소에 올리지 않는다. 내용을 바꿀 때는 `updated_at`도 바꿔야 기기들이 새로 받는다. 공부를 마쳐야 열리게 하려면 `app.js`의 `AFTER_STUDY`를 `true`로 바꾼다.
- `dragon`(방을 만들어 둘이서도 하는 게임)의 html에는 접속 정보 `window.DUO` 한 줄이 `<title>` 앞에 들어 있다. 새 버전으로 바꿀 때 표에 있는 그 줄을 그대로 옮긴다. 방 이름(room)은 비밀이라 여기에 적지 않는다.
- `schema.sql`: 테이블과 접근 규칙.
