# fishcut-site

fishcut 랜딩 페이지 저장소다. 구성, 명령, 게시 방법은 `README.md`가 정본이다.

## 규칙

- 만든 파일(`index.html`, `data/`, `privacy/`, `terms/`, `how-it-works/`, `en/`, `404.html`, `sitemap.xml`, `robots.txt`)을 직접 고치지 않는다. `src/`와 `assets/`를 고치고 `python3 -I tools/build.py`로 다시 만든다.
- 한국어와 영어 본문은 같은 구조(태그, class, id, 링크)를 유지한다. 한쪽만 고치면 `tools/check.py`가 실패한다.
- 커밋 전에 `python3 -I tools/build.py --check`와 `python3 -I tools/check.py`를 통과시킨다.
- 외부 요청은 글꼴 CDN만 둔다. 예외는 홈 예시 쇼츠의 YouTube 플레이어(`youtube-nocookie.com`) 하나이고, 방문자가 그 카드의 재생을 누른 뒤에만 불러온다(2026-10-22 사용자 결정). 플레이어는 폭 200px 이상, 한 번에 하나, 위를 덮는 요소 없이 둔다(YouTube 필수 최소 기능). 분석 도구, 추적 스크립트, 다른 iframe을 넣으려면 개인정보처리방침부터 고쳐야 하고, 넣을지는 사용자가 정한다.
- 개인정보처리방침과 이용약관의 문장은 에디터의 실제 동작과 같아야 한다. 에디터에서 확인하지 않은 동작을 적지 않는다.
- Pages 설정, 사용자 지정 도메인, DNS는 사용자 승인 뒤에만 바꾼다.
- 화면에 보이는 글에는 화살표, em dash, 가운뎃점, 동그라미 숫자, 이모지를 쓰지 않는다. `tools/check.py`가 잡는다.
- 앱 이름은 문장 처음에서도 소문자 `fishcut`이다.
- 머리말에는 홈의 구역, 언어 선택, GitHub만 둔다. 연결과 데이터, 방침, 약관 링크는 꼬리말에 늘 보이게 둔다(2026-12-23 사용자 결정).
- 홈의 움직임은 스크립트가 없거나 움직임 줄이기를 켰을 때 완성된 화면으로 남아야 한다. 장면을 바꾸면 `tools/check-home.cjs`를 돌린다(`README.md`의 「스크롤 장면」).
