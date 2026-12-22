# fishcut-site

fishcut 랜딩 페이지입니다. fishcut은 숏폼 영상을 만드는 Apache-2.0 오픈소스 하네스입니다. AI 코딩 에이전트는 명령줄에서, 사람은 편집기에서 같은 명령과 실행 취소 기록으로 편집합니다. 편집기는 국제판 CapCut의 초안을 열고 macOS에서 실행합니다(제품 문구의 정본은 fishcut 저장소 `README.md`와 `docs/decisions.md`의 「하네스가 먼저이고 편집기 화면은 선택이다」, 2026-11-26). 이 페이지는 Google OAuth 동의 화면과 TikTok, Meta 앱 심사의 홈, 개인정보처리방침, 이용약관 주소이기도 합니다.

https://fishcut.nomadamas.org

https://fishcut.aidenahn.com 에서도 아래 경로를 그대로 사용할 수 있습니다. 검색엔진에 알리는 대표 주소는 `fishcut.nomadamas.org`입니다.

## 주소

| 페이지 | 한국어 | 영어 |
|---|---|---|
| 홈 | `/` | `/en/` |
| 개인정보처리방침 | `/privacy/` | `/en/privacy/` |
| 이용약관 | `/terms/` | `/en/terms/` |
| 업로드 동작 설명 | `/how-it-works/` | `/en/how-it-works/` |

동의 화면에는 리디렉션 없는 최종 주소를 넣어야 하므로 끝의 `/`까지 그대로 적습니다. GitHub Pages는 `/privacy`를 `/privacy/`로 옮기는 응답(301)을 줍니다.

## 구성

- `src/shell.html`이 모든 페이지의 머리, 머리말, 꼬리말 틀입니다. 홈은 `src/layout-home.html`, 문서는 `src/layout-doc.html`이 본문을 감쌉니다.
- 본문은 언어 폴더 `src/ko/`, `src/en/`의 `home.html`, `privacy.html`, `terms.html`, `how-it-works.html`입니다.
- 언어마다 달라지는 머리말, 꼬리말 문구와 사이트 주소, 연락처, 링크는 `src/strings.json`에 있습니다. `updated`는 모든 페이지의 갱신일로 보이므로 방침, 약관, 동작 설명의 내용이 바뀔 때만 올립니다. `"draft": true`인 언어는 만들지 않습니다.
- 스타일과 스크립트는 `assets/style.css`, `assets/main.js` 하나씩입니다. 스크립트가 화면에 쓰는 문구는 `main.js` 맨 위 `TEXT`에 언어별로 있습니다.
- `python3 -I tools/build.py`가 이것들을 합쳐 `index.html`, `privacy/`, `terms/`, `how-it-works/`, `en/`, `404.html`, `sitemap.xml`, `robots.txt`를 만듭니다. Python 3만 있으면 되고 설치할 패키지는 없습니다.
- 만든 파일도 커밋합니다. GitHub Pages가 빌드 단계 없이 `main` 브랜치 루트를 그대로 배포하기 때문입니다. 만든 파일을 직접 고치면 다음 빌드에서 덮어써집니다.

## 홈의 시연

첫 화면의 영상, 되돌리기 체험, 단어와 컷 그림, `#cli`의 출력은 모두 한 번의 실제 작업에서 나왔습니다. 격리된 작업 공간에서 에이전트에게 자막을 넣고, NASA 사진 여섯 장을 그 사진이 보여 주는 단어에서 자르라고 한 녹화입니다(2026-12-23). 계정은 연결하지 않았습니다. 파일은 `assets/film/`에 있습니다.

- `agent-cut.mp4`와 `agent-cut-poster.webp`: 무음 16초 영상과 첫 그림입니다. 에이전트가 일한 17초는 빨리 감았고, 화면에 그렇게 적었습니다. 영상이 보이는 동안 재생하고, 움직임 줄이기를 켜면 포스터를 둡니다.
- 영상 아래 장면 줄: `home.html`의 `data-t`(시작 초)와 `--d`(길이)입니다. 조각의 폭과 재생 헤드가 이 값을 쓰므로 영상을 바꾸면 함께 고칩니다. `tools/check-home.cjs`가 두 값의 합과 영상 길이를 견줍니다.
- `history-0.webp`부터 `history-3.webp`: 같은 프로젝트의 네 상태(나레이션만, 자막, 사진, 사람이 옮긴 자막)입니다. 미리보기와 타임라인만 보이도록 옆 패널을 접고 찍었습니다. `#history`에서 단추, 목록, `⌘Z`와 `Shift ⌘Z`로 오갑니다.
- `beat-*`: `#product`의 그림입니다. 완성한 영상의 1.74초부터 6.86초까지이고, 단어의 위치와 컷은 녹화한 프로젝트의 단어 시각과 컷 시각, 파형은 그 나레이션입니다.

"17초"와 "사진 여섯 장"은 이 녹화에서 잰 값입니다. 다시 찍으면 두 언어의 숫자, 그림 설명, `#cli`의 출력도 새 프로젝트의 값으로 바꿉니다. `#cli`의 마지막 출력은 승인하지 않은 초안의 내보내기를 CLI의 제작 단계 관문이 막은 것입니다. 단어와 컷 그림은 소리와 맞는지 확인한 구간만 씁니다. 그림의 세 컷은 다른 전사 모델(Whisper large-v3-turbo)이 잰 단어 시작과 0.1초 안에서 맞습니다(`hello` 0.06초, `Voyager` 0.01초 미만, `Jupiter` 0.07초). 이 나레이션에서는 `1990`의 단어 시각이 실제보다 0.77초, `Forty-nine`이 0.35초 늦게 잡혀 그림에 넣지 않았습니다. 링크 미리보기 이미지는 `history-3.webp`를 씁니다.

예시 쇼츠는 공개한 영상 열 편이고 언어마다 순서가 다릅니다. 방문자가 재생을 누른 뒤에만 YouTube에서 전체 영상을 불러오며, 플레이어는 하나만 엽니다. 스크립트가 없으면 원본 링크로 볼 수 있습니다.

FAQ부터 아래(`#faq`, `#publish`, `#data`)는 회색 바탕의 참고 구역입니다. `#publish`와 `#data`의 권한 표, 저장 위치, 취소 방법, 제한적 사용 문장은 플랫폼 심사가 보는 내용이라 디자인 때문에 줄이지 않습니다.

## 고치는 순서

1. `src/`나 `assets/`를 고칩니다. 한국어와 영어 본문은 같은 구조여야 하므로 한쪽을 고치면 다른 쪽도 함께 고칩니다.
2. `python3 -I tools/build.py`로 다시 만듭니다.
3. `python3 -I tools/build.py --check`와 `python3 -I tools/check.py`가 통과하는지 봅니다. CI(`.github/workflows/check.yml`)도 같은 두 명령을 돌립니다.

디자인은 밝은 페이지에 어두운 제품 화면을 놓는 방식입니다. 색은 fishcut 저장소 `apps/web/src/shared/ui/tokens.css`의 밝은 테마를 따르고 `assets/style.css` 맨 위 토큰에 모았습니다(밝은 화면만 있습니다). 편집기처럼 파랑은 고른 것(재생 중인 장면, 지금 기록)과 본문 링크에만 쓰고 단추는 먹색입니다. 글꼴은 Geist와 Pretendard, 로고는 fishcut 프리즘 핀(`assets/fishcut-logo.svg`, 같은 저장소 `apps/web/src/shared/ui/images/fishcut-logo.svg`와 같은 파일)입니다. 파비콘과 홈 화면 아이콘은 TikTok 앱 아이콘과 같아야 하므로(2026-11-13 TikTok 심사 반려 사유) fishcut 앱 아이콘 `tools/og/app-icon-1024.png`(fishcut 저장소 `apps/desktop/build/icon.png`의 사본)를 줄인 `favicon.ico`, `assets/favicon-{32,48,192,512}.png`, `assets/apple-touch-icon.png`(타일 안쪽을 잘라 꽉 채움)입니다. 링크 미리보기 이미지(`assets/og-image.png`, `assets/og-image-ko.png`)는 `python3 -I tools/og.py`가 `tools/og/og.html`에서 Chrome으로 렌더합니다(글꼴을 받으려고 네트워크가 필요하고 결과 PNG를 커밋합니다). 원본을 고칠 때만 다시 돌립니다.

`tools/check.py`는 Google OAuth 검증과 YouTube API 정책이 요구하는 항목(방침과 약관 링크, YouTube API Services 고지, 제한적 사용(Limited Use) 문장, 권한 취소 링크, 상표 문구 등), 두 언어의 구조가 같은지, 로컬 링크와 자산이 모두 있는지를 봅니다. 외부 요청은 글꼴 CDN만 허용합니다. 예시 쇼츠의 YouTube 플레이어는 HTML에 없고, 방문자가 재생을 누르면 `main.js`가 `youtube-nocookie.com` 플레이어를 그 카드에 넣습니다. 검사는 이 주소 말고 다른 플레이어가 없는지와 방침에 이 동작이 적혀 있는지를 봅니다. 디자인은 판단하지 않습니다.

## 공개 문구와 구현 상태

개인정보처리방침, 이용약관과 업로드 동작 설명은 2026-12-13 기준 게시와 탐색 코드, 인증 중계 서버의 처리 방식을 설명합니다. 플랫폼 심사와 실제 서비스의 계정 권한은 별도로 확인합니다. 게시 전에는 `python3 -I tools/check.py --publish`도 통과하는지 봅니다. 이 모드는 초안 언어와 초안 메모(`<aside class="note draft">`)가 남아 있으면 실패합니다. 내용 검사 통과는 공개 승인이나 준법 인증을 대신하지 않습니다.

- 2026-11-27 TikTok API for Business 개발자 프로필 심사(회사 웹사이트 항목 반려)에 맞춰 홈, 방침, 약관, 동작 설명을 현재 제품(CapCut 호환 편집기, 게시와 지표)으로 고쳤습니다. 라이선스는 모든 페이지에서 Apache-2.0입니다. 방침 3절과 동작 설명 7절은 `packages/core/publishing/README.md`(저장은 키체인 토큰과 JSON 파일, 인증 중계 서버, 연결 해제 뒤 TikTok과 Instagram 기록 30일 보관, YouTube 7일)를 근거로 합니다. 추가 영상 분석은 같은 계정으로 허가받아 설정한 TikTok Business 토큰으로만 실행합니다. 인기 영상 검색은 별도의 Discovery 승인과 광고주 ID 및 토큰이 있어야 합니다. 운영자 소개는 `src/strings.json`의 `operator_url`(https://www.aidenahn.com/business)로 연결합니다. 2026-12-13에 공개 쇼츠를 격리된 작업 공간으로 불러와 홈과 편집기 화면을 다시 촬영했습니다. 홈의 YouTube 연결 절차는 내장 클라이언트가 있는 macOS 앱 기준입니다. 자체 클라이언트를 사용하는 경우는 업로드 동작 설명에서 별도로 안내합니다.
- YouTube와 TikTok은 연결 해제 시 취소를 요청하고 확인되지 않아도 이 기기의 토큰을 지웁니다. Instagram과 Drive 연결은 로컬에서 해제하며, 이미 공유한 Drive 사본은 남습니다. 분석 데이터의 보관 기한과 연결 해제 후 복구 기간을 구분합니다. 자동 정리는 프로그램이 실행될 때에만 가능합니다.
- 연결 토큰은 macOS 키체인, 지표와 게시 기록은 로컬 상태 폴더에 저장합니다. Instagram 음원 또는 해시태그 검색을 선택하면 Facebook 사용자 토큰도 키체인에 보관합니다. 프로젝트 전체 암호화나 백업 삭제를 보장하는 표현을 쓰지 않습니다.
- 계정 소유자가 플랫폼에 권한을 허용하는 절차와 게시할 파일과 설정의 검토 및 승인을 구분합니다. 예전 편집기의 별도 방침 동의 기록과 서버의 동의 버전 확인 절차는 현재 동작에 포함되지 않습니다. 공개 문구의 변경은 완성된 diff를 승인받은 뒤 발행합니다. 게시 패널은 실제 계정을 연결하지 않은 상태로 촬영하며, 캡션에 이를 표시합니다.
- 운영자는 2026-11-04부터 개인사업자 에이든(안승원)입니다. 2026-11-27 TikTok 확인에 맞춰 NomaDamas를 운영자나 책임 주체로 적지 않습니다(사용자 결정 "마커 말고 내 개인사업자 에이든으로 사이트 수정해야함"). 2026-11-20부터 모든 페이지 하단에 사업자등록증의 상호 `에이든`과 대표자 `안승원`을 한글 그대로 적습니다(Meta 비즈니스 인증이 "법적 비즈니스 이름이 웹사이트에 명시되어 있지 않다"며 반려, 사용자 결정 "상호+대표자만", 주소는 공개하지 않음). 영어 페이지는 `에이든 (Aiden)`처럼 한글 상호 뒤에 로마자를 붙입니다.
- 개인정보처리방침 5절과 6절은 AI 에이전트가 fishcut CLI로 연결한 채널 이름과 업로드 기록(영상 주소 포함)을 읽을 수 있다고 적었습니다(2026-11-27에 MCP 표현을 CLI로 바꿨습니다. 앱은 전용 MCP 서버를 두지 않는다는 fishcut `AGENTS.md`를 근거로 합니다). 이 읽기 범위를 유지할지 에디터 쪽에서 정한 뒤 문장을 맞춥니다.
- 2026-12-23에 홈을 다시 만들었습니다. 첫 문장을 "CapCut 호환 편집기"에서 "에이전트에게 영상 편집을 맡기세요"로 바꿔 fishcut 저장소의 같은 결정(「하네스가 먼저이고 편집기 화면은 선택이다」)과 맞췄습니다. CapCut 초안 호환은 `#product`에, 게시와 지표, YouTube 데이터 설명은 문장을 바꾸지 않고 `#publish`와 `#data`에 두었습니다. YouTube 연결 절차 세 단계는 설치 구역에서 `#data`로 옮겼습니다. 방침, 약관, 동작 설명의 내용은 바꾸지 않았습니다.
- 히어로와 자주 묻는 질문의 에이전트 표기(Claude Code, Codex, Cursor, Gemini, Pi)는 fishcut이 CLI와 스킬로 호출된다는 구조를 근거로 합니다(2026-11-04 사용자 결정 "어차피 cli + skills 호출인데 무슨 지원을 안해", "pi도 추가해 그럼"). 로고는 simple-icons 15.22.0(CC0)을 `assets/agents/`에 넣었고 외부에서 불러오지 않습니다. 파일은 흰색이고 `style.css`가 어둡게 바꿔 보입니다. simple-icons에 없는 Pi는 `pi.dev/favicon.svg`의 도형을 흰색 단색으로 옮겼습니다.
- GitHub 링크는 공개용 소개 저장소 `github.com/NomaDamas/fishcut`입니다. `src/strings.json`의 `github` 값이 한국어와 영어의 모든 GitHub 링크에 적용됩니다. 현재 공개 범위는 README이며 개발 코드나 레퍼런스 자료는 포함하지 않습니다.
- 홈의 설치 구역은 2026-11-27부터 macOS Apple Silicon 앱, Apache-2.0, GitHub 저장소 링크, 문의 메일만 적습니다. 공개 저장소 `NomaDamas/fishcut`에는 현재 README뿐이고 LICENSE, 릴리스(DMG)가 없으므로 내려받기나 소스 공개를 약속하는 문구를 두지 않습니다. 설치 파일이나 코드를 공개하면 그때 내려받기 안내를 더합니다.

## 게시

- GitHub Pages는 `main` 브랜치 루트를 배포하고, 사용자 지정 도메인 `fishcut.nomadamas.org`에 HTTPS를 강제합니다. 도메인은 `CNAME` 파일에 적혀 있습니다. `.nojekyll`은 Jekyll 처리를 끄는 빈 파일입니다.
- DNS는 Cloudflare에서 `fishcut` CNAME을 `nomadamas.github.io`로 두고 프록시는 끕니다. link.nomadamas.org와 같은 방식입니다.
- `fishcut.aidenahn.com`은 Cloudflare Worker `fishcut-landing`의 사용자 지정 도메인입니다. 이 주소에서 GitHub Pages의 같은 경로를 읽으므로 사이트 내용은 한 번만 게시합니다. 방문자의 쿠키, 인증 헤더와 쿼리 문자열은 원본으로 보내지 않습니다. 기존 인증 서버는 별도 호스트를 사용합니다.
- 도메인 연결 코드를 바꿀 때는 `node --test tools/landing-domain.test.mjs`로 검사합니다. 변경을 배포할 때는 해당 도메인의 Cloudflare 계정에서 `bunx wrangler@4.156.0 deploy --config tools/wrangler.json`을 실행합니다. 연결을 해제하려면 이 Worker의 사용자 지정 도메인 중 `fishcut.aidenahn.com`만 제거합니다.
- 동의 화면에 `fishcut.nomadamas.org`를 넣으려면, Google Search Console에서 `nomadamas.org`를 Domain 속성(DNS)으로 확인한 계정이 GCP 프로젝트의 소유자나 편집자여야 합니다.

## 로컬에서 보기

`python3 -m http.server -d . 8000`을 실행한 뒤 http://127.0.0.1:8000 을 열면 됩니다. 링크가 폴더(`privacy/`)를 가리키므로 파일을 직접 열면 페이지 사이를 오갈 수 없습니다.

첫 화면 영상의 장면 이동은 서버가 HTTP 범위 요청을 지원해야 합니다. 위 Python 서버에서는 장면 줄이 눌리지 않는 목록으로 남습니다. 장면 이동까지 확인할 때는 아래처럼 다른 포트를 씁니다.

```sh
pnpm dlx http-server@14.1.1 . -a 127.0.0.1 -p 8001 -c-1 -d false
```

선택 사항인 홈 브라우저 검사는 Node.js에서 `playwright`를 불러올 수 있고 Chrome이 설치된 환경에서 실행합니다. 위 서버를 켠 채 다른 터미널에서 `node tools/check-home.cjs http://127.0.0.1:8001/`을 실행합니다. 두 언어를 다섯 가지 화면 크기로 열어 첫 화면과 메뉴, 영상의 자동 재생과 장면 이동, 되돌리기 체험의 단추와 단축키, 쇼츠 재생, 스크립트를 끈 상태를 검사합니다. YouTube 요청은 시험용 응답으로 대체합니다. 실제 YouTube 재생 여부는 브라우저에서 따로 확인합니다.
