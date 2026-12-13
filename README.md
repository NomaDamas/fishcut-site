# fishcut-site

fishcut 랜딩 페이지입니다. fishcut은 국제판 CapCut의 초안을 열어 같은 모습으로 렌더하는 Apache-2.0 오픈소스 macOS 데스크톱 편집기이고, AI 코딩 에이전트가 사람과 같은 CLI 명령과 실행 취소 기록으로 편집합니다(제품 문구의 정본은 fishcut 저장소 `README.md`와 `docs/decisions.md`의 2026-11-16 재포지셔닝 항목). 이 페이지는 Google OAuth 동의 화면과 TikTok, Meta 앱 심사의 홈, 개인정보처리방침, 이용약관 주소이기도 합니다.

https://fishcut.nomadamas.org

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
- 언어마다 달라지는 머리말, 꼬리말 문구와 사이트 주소, 연락처, 링크는 `src/strings.json`에 있습니다. `"draft": true`인 언어는 만들지 않습니다.
- 스타일과 스크립트는 `assets/style.css`, `assets/main.js` 하나씩입니다. 스크립트가 화면에 쓰는 문구는 `main.js` 맨 위 `TEXT`에 언어별로 있습니다.
- `python3 -I tools/build.py`가 이것들을 합쳐 `index.html`, `privacy/`, `terms/`, `how-it-works/`, `en/`, `404.html`, `sitemap.xml`, `robots.txt`를 만듭니다. Python 3만 있으면 되고 설치할 패키지는 없습니다.
- 만든 파일도 커밋합니다. GitHub Pages가 빌드 단계 없이 `main` 브랜치 루트를 그대로 배포하기 때문입니다. 만든 파일을 직접 고치면 다음 빌드에서 덮어써집니다.

## 홈의 대표 쇼츠

한국어와 영어 홈 모두 ‘AI 해커톤 심사위원이 털어놓은 진짜 기준’ 쇼츠를 먼저 보여 줍니다. 첫 화면에서는 로컬의 무음 미리보기를 한 번만 재생합니다. 움직임 줄이기를 켜면 포스터를 유지합니다. 방문자가 재생을 누른 뒤에만 YouTube에서 전체 영상을 불러오며, 예시 목록과 첫 화면을 통틀어 플레이어는 하나만 엽니다. 스크립트가 없으면 YouTube 원본 링크로 볼 수 있습니다.

`#making`은 공개 쇼츠의 4초짜리 미리보기를 시연용 프로젝트로 가져와 글자를 넣고 표시 시간을 줄이는 20초 녹화입니다. `#how`의 3단계는 공개한 영상의 대본을 요약한 내용입니다. 다른 단계와 갤러리, 업로드 설명은 같은 편집기에서 계정을 연결하지 않고 찍은 화면입니다. 시연의 요청과 게시 글은 입력 예시이며 전송하지 않았습니다. 대표작을 바꿀 때는 두 언어의 포스터, 미리보기, YouTube 영상 ID와 Instagram 원본 링크, 편집 시연, 대본 예시와 링크 미리보기 이미지가 모두 같은 작품인지 확인합니다.

## 고치는 순서

1. `src/`나 `assets/`를 고칩니다. 한국어와 영어 본문은 같은 구조여야 하므로 한쪽을 고치면 다른 쪽도 함께 고칩니다.
2. `python3 -I tools/build.py`로 다시 만듭니다.
3. `python3 -I tools/build.py --check`와 `python3 -I tools/check.py`가 통과하는지 봅니다. CI(`.github/workflows/check.yml`)도 같은 두 명령을 돌립니다.

디자인은 fishcut 편집기의 색상과 글꼴을 따릅니다. 회색 표면, 핀 파랑 한 가지 강조, 5/7/13px 모서리, Geist와 Pretendard, fishcut 프리즘 핀 로고(`assets/fishcut-logo.svg`, fishcut 저장소 `apps/web/src/shared/ui/images/fishcut-logo.svg`와 같은 파일)입니다. 강조색은 같은 저장소 `apps/web/src/shared/ui/tokens.css` 다크 블록의 `--accent` 계열 값을 `assets/style.css`에 그대로 옮긴 것입니다(이 사이트는 다크 전용입니다). 파비콘과 홈 화면 아이콘은 TikTok 앱 아이콘과 같아야 하므로(2026-11-13 TikTok 심사 반려 사유) fishcut 앱 아이콘 `tools/og/app-icon-1024.png`(fishcut 저장소 `apps/desktop/build/icon.png`의 사본)를 줄인 `favicon.ico`, `assets/favicon-{32,48,192,512}.png`, `assets/apple-touch-icon.png`(타일 안쪽을 잘라 꽉 채움)입니다. 링크 미리보기 이미지(`assets/og-image.png`, `assets/og-image-ko.png`)는 `python3 -I tools/og.py`가 `tools/og/og.html`에서 Chrome으로 렌더합니다(글꼴을 받으려고 네트워크가 필요하고 결과 PNG를 커밋합니다). 원본을 고칠 때만 다시 돌립니다.

`tools/check.py`는 Google OAuth 검증과 YouTube API 정책이 요구하는 항목(방침과 약관 링크, YouTube API Services 고지, 제한적 사용(Limited Use) 문장, 권한 취소 링크, 상표 문구 등), 두 언어의 구조가 같은지, 로컬 링크와 자산이 모두 있는지를 봅니다. 외부 요청은 글꼴 CDN만 허용합니다. 예시 쇼츠의 YouTube 플레이어는 HTML에 없고, 방문자가 재생을 누르면 `main.js`가 `youtube-nocookie.com` 플레이어를 그 카드에 넣습니다. 검사는 이 주소 말고 다른 플레이어가 없는지와 방침에 이 동작이 적혀 있는지를 봅니다. 디자인은 판단하지 않습니다.

## 공개 문구와 구현 상태

개인정보처리방침, 이용약관과 업로드 동작 설명은 2026-10-27에 적용한 권한 취소/보관 동작과 2026-10-28에 적용한 인증 정보 보호/명시적 방침 동의/업로드 고지를 설명합니다. 기존 설치의 평문은 자동으로 변환하지 않으며, 한 실행본의 적용 결과를 모든 설치의 이전 완료로 표현하지 않습니다. 게시 전에는 `python3 -I tools/check.py --publish`도 통과하는지 봅니다. 이 모드는 초안 언어와 초안 메모(`<aside class="note draft">`)가 남아 있으면 실패합니다. 내용 검사 통과는 공개 승인이나 준법 인증을 대신하지 않습니다.

- 2026-11-27 TikTok API for Business 개발자 프로필 심사(회사 웹사이트 항목 반려)에 맞춰 홈, 방침, 약관, 동작 설명을 현재 제품(CapCut 호환 편집기, 게시와 지표)으로 고쳤습니다. 라이선스는 모든 페이지에서 Apache-2.0입니다. 방침 3절과 동작 설명 7절은 `packages/core/publishing/README.md`(저장은 키체인 토큰과 JSON 파일, 인증 중계 서버, 연결 해제 뒤 TikTok과 Instagram 기록 30일 보관, YouTube 7일)를 근거로 합니다. TikTok API for Business(Accounts API)의 시청 시간, 완주율, 유입 경로는 계정 소유자가 승인한 경우에 읽는다는 조건문으로 적었고, 2026-11-27 기준 fishcut 코드에는 이 읽기가 없습니다(`docs/decisions.md` 2026-11-25 「열지 않은 것」). 코드에 들어가기 전에 이 문장을 바꾸거나 코드와 함께 발행하는지 확인합니다. 운영자 소개는 `src/strings.json`의 `operator_url`(https://www.aidenahn.com/business)로 연결합니다. 2026-12-13에 공개 쇼츠를 격리된 작업 공간으로 불러와 홈과 편집기 화면을 다시 촬영했습니다. 홈의 YouTube 연결 절차는 내장 클라이언트가 있는 macOS 앱 기준입니다. 자체 클라이언트를 사용하는 경우는 업로드 동작 설명에서 별도로 안내합니다.
- 연결 해제의 Google 토큰 취소, 실패 대기/재시도, 별도 30일 보관 기준은 에디터 [PR #474](https://github.com/NomaDamas/fishcut-dev/pull/474)에 반영됐습니다. 인증 정보와 재개용 세션의 AES-256-GCM 보호, OS 키 보관, 연결/검토/전송 전 사람의 명시적 동의, 일반/예약 업로드의 최종 고지는 [PR #488](https://github.com/NomaDamas/fishcut-dev/pull/488)에 반영됐습니다. 종료/절전 중 달력 기준 삭제 기한과 Google 판단은 [이슈 #336](https://github.com/NomaDamas/fishcut-dev/issues/336)에 남아 있습니다.
- 저장 보호 범위는 인증 정보와 재개용 세션이며 DB/프로젝트 전체 암호화가 아닙니다. 기존 평문은 모든 게시기를 멈추고 별도 승인한 명령으로만 변환합니다. 키가 없거나 손상된 상태는 사용과 유지보수를 중단하며, 키를 교체하거나 연결을 삭제해 우회하지 않습니다. 백업 삭제와 잠긴 Keychain, 재부팅/전원 손실, 다른 플랫폼의 동작을 검증했다고 표현하지 않습니다.
- 방침 동의는 앱의 명시적인 버전과 연결됩니다. 웹페이지 갱신일만 바꾸면 자동으로 재동의를 요구한다고 약속하지 않습니다. 공개 문구의 변경은 완성된 diff를 승인받은 뒤 발행합니다. 게시 패널은 실제 계정을 연결하지 않은 상태로 촬영하며, 캡션에 이를 표시합니다.
- 운영자는 2026-11-04부터 개인사업자 에이든(안승원)입니다. 2026-11-27 TikTok 확인에 맞춰 NomaDamas를 운영자나 책임 주체로 적지 않습니다(사용자 결정 "마커 말고 내 개인사업자 에이든으로 사이트 수정해야함"). 2026-11-20부터 모든 페이지 하단에 사업자등록증의 상호 `에이든`과 대표자 `안승원`을 한글 그대로 적습니다(Meta 비즈니스 인증이 "법적 비즈니스 이름이 웹사이트에 명시되어 있지 않다"며 반려, 사용자 결정 "상호+대표자만", 주소는 공개하지 않음). 영어 페이지는 `에이든 (Aiden)`처럼 한글 상호 뒤에 로마자를 붙입니다.
- 개인정보처리방침 5절과 6절은 AI 에이전트가 fishcut CLI로 연결한 채널 이름과 업로드 기록(영상 주소 포함)을 읽을 수 있다고 적었습니다(2026-11-27에 MCP 표현을 CLI로 바꿨습니다. 앱은 전용 MCP 서버를 두지 않는다는 fishcut `AGENTS.md`를 근거로 합니다). 이 읽기 범위를 유지할지 에디터 쪽에서 정한 뒤 문장을 맞춥니다.
- 히어로와 자주 묻는 질문의 에이전트 표기(Claude Code, Codex, Cursor, Gemini, Pi)는 fishcut이 CLI와 스킬로 호출된다는 구조를 근거로 합니다(2026-11-04 사용자 결정 "어차피 cli + skills 호출인데 무슨 지원을 안해", "pi도 추가해 그럼"). 로고는 simple-icons 15.22.0(CC0)을 `assets/agents/`에 넣었고 외부에서 불러오지 않습니다. simple-icons에 없는 Pi는 `pi.dev/favicon.svg`의 도형을 흰색 단색으로 옮겼습니다.
- GitHub 링크는 공개용 소개 저장소 `github.com/NomaDamas/fishcut`입니다. `src/strings.json`의 `github` 값이 한국어와 영어의 모든 GitHub 링크에 적용됩니다. 현재 공개 범위는 README이며 개발 코드나 레퍼런스 자료는 포함하지 않습니다.
- 홈의 설치 구역은 2026-11-27부터 macOS Apple Silicon 앱, Apache-2.0, GitHub 저장소 링크, 문의 메일만 적습니다. 공개 저장소 `NomaDamas/fishcut`에는 현재 README뿐이고 LICENSE, 릴리스(DMG)가 없으므로 내려받기나 소스 공개를 약속하는 문구를 두지 않습니다. 설치 파일이나 코드를 공개하면 그때 내려받기 안내를 더합니다.

## 게시

- GitHub Pages는 `main` 브랜치 루트를 배포하고, 사용자 지정 도메인 `fishcut.nomadamas.org`에 HTTPS를 강제합니다. 도메인은 `CNAME` 파일에 적혀 있습니다. `.nojekyll`은 Jekyll 처리를 끄는 빈 파일입니다.
- DNS는 Cloudflare에서 `fishcut` CNAME을 `nomadamas.github.io`로 두고 프록시는 끕니다. link.nomadamas.org와 같은 방식입니다.
- 동의 화면에 이 주소를 넣으려면, Google Search Console에서 `nomadamas.org`를 Domain 속성(DNS)으로 확인한 계정이 GCP 프로젝트의 소유자나 편집자여야 합니다.

## 로컬에서 보기

`python3 -m http.server -d . 8000`을 실행한 뒤 http://127.0.0.1:8000 을 열면 됩니다. 링크가 폴더(`privacy/`)를 가리키므로 파일을 직접 열면 페이지 사이를 오갈 수 없습니다.

편집 시연의 시간 이동은 서버가 HTTP 범위 요청을 지원해야 합니다. 위 Python 서버에서는 처음부터 재생만 될 수 있습니다. 시간 이동까지 확인할 때는 아래처럼 다른 포트를 씁니다.

```sh
pnpm dlx http-server@14.1.1 . -a 127.0.0.1 -p 8001 -c-1 -d false
```

선택 사항인 홈 브라우저 검사는 Node.js에서 `playwright`를 불러올 수 있고 Chrome이 설치된 환경에서 실행합니다. 위 서버를 켠 채 다른 터미널에서 `node tools/check-home.cjs http://127.0.0.1:8001/`을 실행합니다. 두 언어의 첫 화면과 메뉴, 재생과 닫기, 시연 시간 이동, 제작 단계 연결, 다른 쇼츠 재생을 검사합니다. YouTube 요청은 시험용 응답으로 대체합니다. 실제 YouTube 재생 여부는 브라우저에서 따로 확인합니다.
