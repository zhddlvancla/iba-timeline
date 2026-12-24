# timeline-ui-conventions

> timeline-app 공통 동작 규칙 — ESC는 맨 위 창 하나만 닫기(useEscLayer), 음량은 화면 조작 버튼 아래, PC 1280·1500·1920 폭과 아이패드 가로·세로에서 글자 잘림/겹침 0

Rules the user set on 2026-09-23 for `ui_kits/timeline-app/index.html`:

- **ESC closes only the topmost window.** The user complained that ESC closed everything at once. Every modal or popup must register through `window.useEscLayer(active, close)`, which is a global stack captured on window and registered before React. Do not add raw `keydown` Escape listeners.
- **열람용 audio.** Background music and ambient sound autoplay when the 기록줄기 screen starts. A channel the user turns off is saved as `iba.aud.musOn/ambOn=false` in sessionStorage.
- **Sound stops only when the page closes.** On `pagehide`/`beforeunload` the AudioContext is suspended. This follows the user's 2026-09-27 rule: sound must stop when Claude or the site is closed.
- **열람용 sound keeps playing across screens and tabs** (user 2026-10-08). REBOOT → portal keeps the playing channels. Switching browser tabs or minimizing does not suspend audio. Re-entering the timeline does not restart music (TopBar checks `state().music`).
  - Music is scheduled 15s ahead with a 1s poll, so throttled background timers don't cut it. After a long stall it skips ahead rather than bursting.
  - `track()` keeps up to 2400 nodes, so `stopMus` can still stop pre-scheduled notes.
  - Lecture mode stops music on entry and restores it on exit (2026-10-10).
- The canvas-header era chip shows **only the era name** (선사/고대/중세/근세/근대/현대). Era menu descriptions use the selected track's content within those common periods.
- The volume control sits below the screen controls at the top right (`.topbar__ctl`). The order above it is enlarge, shrink, and icon-only restart.
- **No overlapping or broken text in either mode (연구원 / 대응반).** Verify at 1280×800, 1500×960 and 1920×1080. A `@media (max-width:1400px)` block tightens spacing and hides the operator face column. Switching modes must not change any box width.

- **Font floor (DENDRO P1-2, 2026-09-29):**
  - All text is at least 12px. Record body text is at least 16px. Node labels are 16px; sub-node labels are 14px.
  - When raising sizes, also update the label-layout estimates in the canvas code: `estWidth`/`estHeight` fs, `tickRects` char widths, `TICK_LABEL_BOTTOM`, and the group label `textW(…, 12)`.
- **화면 확대와 강의 모드 (2026-12-09 사용자 결정으로 분리):**
  - 상단 +/− 버튼은 화면 확대만 한다: `IBA_ZOOM.set()` → `<html class="zoom">`, `iba:zoom` 이벤트. 배율 `--lz`는 기본 1.4이고, 배율 뒤 화면이 약 960×600보다 작아지지 않게 1.15까지 줄인다(1280×800에서 1.33). 모든 vw/vh·100dvh 크기는 `calc(… / var(--lz))`로 나눈다(tablet.css 끝에 떠 있는 창 높이 보정).
  - 확대 중 기록 항목 창의 「기록 열람」 단추는 창 아래에 붙여 늘 보인다(`.detail__actions` sticky).
  - 강의 모드는 인장 옆 IBA 글씨(`button.topbar__mark`, aria-pressed)로 켜고 끈다: `IBA_LECTURE.toggle()` → `<html class="lecture">`. 스캔라인·비네트·글로우·그림자 해제, 초록 밝게, 요약 빈칸, 음악·앰비언트·V-BC 순환 정지(해제하면 접속 중 켠 채널만 복원), 기관 안내 인장 잠금, 아래 띠에 「강의 모드」 표시, V-SYS-011/012.
  - 강의 모드는 글씨도 키운다: 켤 때 확대가 꺼져 있으면 확대를 함께 켜고, 강의 모드를 끌 때 그렇게 켠 확대만 함께 끈다(2026-12-09 사용자 지적 「강의 모드에는 글씨 크기 키워주는 것도 있었다」).
  - 둘은 함께 켤 수 있다. 재시작은 둘 다 끈다. 확대 중 자리를 위해 숨기는 규칙(HUD·부제·BUREAU/CASE·지부 패널 접기, tl-tight)은 `html.zoom`에 붙인다.
  - Verify with getBoundingClientRect, not screenshots.

**Why:** the app is projected in class, and projectors or laptops are often 1280 wide.

**How to apply:** after UI changes, sweep for text wraps, clipping and overlaps at those three widths in both modes.
- Use the DOM audit from 2026-10-09. It checks:
  - text wider than its box (scrollWidth > clientWidth, or the text range exceeds the element);
  - non-inline siblings overlapping;
  - ellipsis truncation.
- Run it on: base, audio panel, detail panel, every record tab, D2 doc tabs 00–12 and search, in both modes. Also run it on the pre-timeline screens.
- Fixes so far:
  - `.op-mrow .k` is a min-width, not a fixed width (the 노출 EXPOSED/탐지 DETECT overflow).
  - The side-meta title uses less letter-spacing at ≤1400px (대응반 상황실).
  - `.d2-redact`/`.rec-redact` use `word-break:break-all`, because long █ runs don't wrap under keep-all.

Related: [timeline-labels-always-visible](timeline-labels-always-visible.md)

**2026-10-09 additions (user requests):**
- **First notice (updated 2026-11-09):** `<Notice>` explains the educational and fictional setting and waits for `학습용 접속` or `열람용 접속` on page load.
  - `학습용 접속` opens the ready timeline directly. It starts with the broadcast cycle and voice, ambient and music off. Audio choices apply only to that connection. Restart returns to the notice.
  - `열람용 접속` opens the existing portal. Restart returns to the portal and keeps the audio choices.
- **Portal 「단순 열람」:** a small link under 인증 enters with no code via `window.setGuestAgent()`. 접속자 데이터 then shows 등록 코드 「미등재 · 단순 열람」, 직급 열람자 and 명부 미등재.
- **Detail panel:** the big slot shows the node name (`.detail__year--name`, 40px, 32px when the name is over 9 characters). The 26px slot shows the year text, and its sub-line reads COMMON ERA · era.
- **Systab labels:** `[RS] RESEARCH` / `[DA-R] RESPONSE` (they were TEMPORAL/[T]). These aren't keyboard shortcuts.
- **Record tabs:** `.sync-tabs` is a container (`container-type`).
  - Labels never wrap.
  - Below 1160px the `FILE_REF` word is hidden; below 1090px (lecture mode at 1280) the English labels are hidden.
- **2026-12-08 사용자 결정: 아이패드 전용 배치(세로 700~959px, 손가락 입력 `pointer:coarse` 블록, 터치 44px 단추, 화면 밖 컬링)를 모두 지웠다. 아이패드 검토·최적화는 하지 않는다. 아래 아이패드 관련 항목은 과거 기록이다.**
- **태블릿 가로·PC 공통 화면 (2026-11-05 사용자 재지시, 2026-11-30 세로까지 확대):** 휴대전화 전용 배치를 제거했다. `mobile.css`, 접속 정보 접기 버튼, 휴대전화용 맹세 건너뛰기 버튼과 안내 줄을 사용하지 않는다.
  - `tablet.css`는 960px 이상 화면에서 PC의 상단바·지부 갈래도·접속자 상황판·검색·기록 7개 탭·총람 왼쪽 목차를 유지한다. 960–1279px 구간은 같은 세 칸 구성을 두고 간격만 줄인다. 태블릿은 가로 모드로 사용한다.
  - 일반 열람에서는 `tl-tight`로 상단 조작부를 숨기지 않는다. 기록줄기에 내부 세로 스크롤을 두어 네 줄기와 모든 이름표에 접근한다. 강의 모드의 패널 접기는 유지한다.
  - 가로 포인터 이동 6px부터 드래그로 판단하며 브라우저 확대·세로 스와이프는 `touch-action:pan-y pinch-zoom`으로 허용한다. 휠은 기기 너비가 아니라 실제 내부 스크롤 가능 여부에 따라 처리한다. Shift+휠은 가로 이동이다.
  - `width=device-width, initial-scale=1, viewport-fit=cover`, `100vh` 대체값과 `100dvh`, 노치 안전 여백을 사용한다. 큰 iPad·Galaxy Tab도 `any-pointer:coarse`로 터치 버튼을 보장한다.
  - 검증 기준: 가로 태블릿 1024×768·1138×712·1194×834·1280×800·1366×1024, PC 1440×900·1500×960·1920×1080의 연구원·대응요원 두 모드. 브라우저 크기 모사와 실제 기기 검사를 구분해 보고한다. 960×600 경계와 1024×430 낮은 높이도 확인한다. 960px 미만의 분할 화면과 휴대전화는 전용 배치 지원 대상이 아니다. (2026-11-30 갱신: 아이패드 세로 700~959px는 지원 — 아래 항목)
- **아이패드 가로·세로 지원 (2026-11-30 사용자 재지시: “아이패드로 글씨 겹침이나 깨짐 없이”, 가로·세로 모두).** 11-05의 ‘태블릿은 가로만’ 결정을 넓혔다. 700px 미만 휴대전화는 여전히 대상 밖이다.
  - `tablet.css`의 공통 블록·터치 블록이 700px부터 적용된다. 700~959px(아이패드 세로)는 상단바 두 줄(기구명·접속 구분 / BUREAU·CASE·STAMP·DISTORTION·조작), 지부 갈래도 한 줄 아래 접속자 상황판과 기록보관소 칸을 나란히 둔다. 페이지 전체가 세로로 길어지고 기록줄기는 최소 max(560px, 64dvh)를 쓴다.
  - 기록 항목 창(`.detail`)은 `--tl-head-bottom`(index.html 끝의 ResizeObserver 스크립트) 아래에서 시작한다. 기록줄기 머리줄이 두세 줄로 접혀도 겹치지 않는다.
  - 좁은 폭에서 낱글자로 쪼개지던 곳은 덩어리째 줄바꿈한다: 기록 열람 머리줄, ‘현재 위치’, 맹세 말풍선 머리줄, 접속 확인(랜딩) 화면, 총람 표(`keep-all`). 대응요원 경고는 머리줄 둘째 줄로 내린다.
  - 방송 띠: 1279px 이하에서는 두 줄까지 줄바꿈하고 아래 띠 높이를 두 줄 기준(52px)으로 고정한다. 세로 화면은 방송 문장이 띠 둘째 줄을 통째로 쓴다. 1800px 미만 강의 모드에서는 ‘화면 확대 · 1.4배’ 표시를 왼쪽 끝으로 옮긴다.
  - 높이 1000px 이하에서는 줄기 이름 상자 위아래 여백을 줄여 상자끼리 겹치지 않게 한다. 높이 760px 이하 랜딩 화면은 CONNECT 위를 지나가던 장식 가지선을 뺀다.
  - 검색칸 입력 글자는 16px(iOS 확대 방지), 안내 문구만 12px.
  - 검증(브라우저 크기 모사 + 터치 규칙 주입, 실제 기기 아님): 가로 1024×690·1133×664·1180×750·1194×764·1366×954, 세로 744×1063·768×954·820×1110·1024×1296, PC 1280×800·1500×960·1920×1080. 화면: 첫 안내·포털·랜딩·맹세·기록줄기(연구원·대응요원)·기록 항목 창·기록 열람 7탭(본문 끝까지 스크롤)·지구본·부속 자료·도판 확대·총람 00~12(끝까지 스크롤)·강의 모드. 글자 잘림·겹침·화면 밖·낱글자 세로 쪼개짐·검색 안내 잘림 0건.
- **아이패드: 상단 패널 없이 한 화면 (2026-12-02 사용자 지시: “이 부분 없이 기록줄기를 더 잘 보이게, 전체가 세로 스크롤 필요 없이”).** 11-30의 세로 배치(페이지 전체 내림)를 대체한다.
  - `tablet.css` 맨 끝 블록 `(min-width:700px) and (pointer:coarse)`: 주 입력이 손가락인 화면에서 상단 패널(`.subnav--tracks` — 지부 갈래도·관내 방송 칸·접속자 상황판·기록보관소·검색)을 숨기고, 페이지를 화면 높이(100dvh)에 고정해 기록줄기가 남은 높이를 모두 쓴다. 마우스·트랙패드가 주 입력인 PC와 터치 노트북은 그대로다.
  - 줄기 간격은 `layoutLanes`가 기록줄기 높이에 맞춰 늘리므로 네 줄기·한 줄기 포커스·서구 갈래 레인 모두 내부 세로 스크롤 없이 들어간다. 줄기 선택·해제는 줄기 이름 상자(FOCUS)를 누르고, 시대 이동은 머리줄의 시대 단추를 쓴다.
  - 아이패드에서는 검색칸과 관내 방송 문구 칸이 보이지 않는다(방송 음성·아래 띠 문구는 그대로).
  - 같은 날 추가 지시(“기록줄기 칸을 더 늘린다, 다른 구역 칸을 줄여서라도”): 상단바를 한 줄(휘장·IBA·기구명 / 접속 구분 / DISTORTION·조작·음량)로 줄이고 BUREAU·CASE NO.·STAMP·부제를 뺐다. 머리줄 여백, 본문 여백(6px), 아래 띠(좌우 상태 표시를 빼고 방송 문장만)를 줄였다. 1180×820 기준 기록줄기 높이 579→664px, 820×1180 기준 897→1024px.
  - 기록줄기 터치 영역은 `touch-action:pinch-zoom` — 한 손가락 이동은 모두 기록줄기 끌기로 받는다.
- **기록줄기 가로 이동을 부드럽게 (2026-12-02 사용자 지시: “아이패드에서 가로 스크롤이 너무 스무스하지 않다”).** 이전에는 손가락이 움직일 때마다 `setPanX`로 기록줄기 전체(노드 천여 개)를 다시 그렸다.
  - 끌기·휠 이동 중에는 React 상태를 바꾸지 않고 `.tl-inner`의 `transform: translate3d`만 화면 갱신마다 한 번 바꾼다(`panRef`·`liveRef`·`livePan`/`paintPan`). 손을 떼거나 휠이 160ms 멈추면 `commitPan`이 상태에 반영해 머리줄 시대·현재 위치·미니맵을 갱신한다. `.tl-inner`는 `left` 대신 `transform`으로 움직인다.
  - 손가락·펜으로 밀고 떼면 마지막 100ms 속도로 흐르다 서서히 멈춘다(관성, 프레임당 감쇠 0.94, 최대 6px/ms). 흐르는 중에 누르면 그 자리에서 멈추고, 그 누름은 노드 클릭으로 치지 않는다. 마우스 끌기는 놓은 자리에 바로 멈춘다.
  - 같은 날 추가 보고(“여전히 오른쪽으로 매우 끊긴다”)로 세 가지를 더 했다.
    1) 이동 값은 더 이상 React 상태(`panX`)가 아니다. `panRef`가 유일한 값이고 손을 뗄 때도 기록줄기 전체를 다시 그리지 않는다. 머리줄(시대 단추·현재 위치)만 `PanBound`가 `panStore`를 구독해 다시 그린다(움직이는 중엔 0.15초에 한 번). 시대 이동·키보드·세로 막대·선택 노드 이동은 `setPanTo`.
    2) 화면 밖 컬링(주 입력이 손가락인 화면만): 화면 앞뒤 한 폭+400px 바깥의 노드·이름표·지시선·눈금은 `.tl-off`(display:none). 요소의 인라인 left/width로 계산하고, 폭이 CSS로 정해지는 축 선은 보일 때 잰 폭을 기억한다. 렌더마다 다시 색인한다.
    3) 노드·이름표·지시선의 등장 애니메이션(forwards)이 끝나면 `.tl-viewport--settled`로 애니메이션을 떼고 마지막 모습을 `!important`로 고정한다(겉모습 동일 — 1952개 요소 비교 차이 0). 끝난 애니메이션 2천여 개가 남아 있던 것을 없앴다. 깜박임·맥박이 있는 `.is-glitching`·`.is-alwayslit`·`.is-risk`는 제외.
    - 검증(모사): 고대~현대 다섯 시대에서 화면 안 요소가 숨겨진 경우 0, 한 번 밀기 동안 긴 프레임(100ms 이상) 0(이전 333·217ms). PC 끌기·휠·화살표·시대 이동·노드 선택·배율·줄기 포커스 정상.
  - 사용자 기기: 아이패드 미니 6세대(구형 아님). 양방향 모두 끊긴다는 보고로 화면 전체 합성 부담을 뺐다: 화면 전체를 덮는 주사선 층(`body::before`)과 기록 열람·지도·맹세 화면 주사선의 `mix-blend-mode:multiply` 제거(검은 반투명 줄은 multiply와 normal이 같은 결과), 아이패드에서 `.tl-inner`의 물려받은 1px 빛 번짐(text-shadow) 제거, body 배경 `fixed` 해제.
  - 검증(크기 모사 + 같은 규칙 주입, 실제 기기 아님): 가로 1024×768·1180×820·1366×1024, 세로 768×1024·820×1180·1024×1366에서 페이지·기록줄기 세로 스크롤 0. 1024×768에서 한국·서구 포커스와 근대 화면도 0. PC 화면은 상단 패널 유지 확인.
- 2026-10-10: the era name next to ▸ RECORD STREAM (`.canvas__era`) is a button. It opens a menu of the 6 `TIMELINE_ERAS` and `goEra` pans there. A short era is centred; a long one is placed with its start near the left edge. ESC or an outside click closes the menu.

**2026-10-11 additions:**
- **정리 tab layout:** `NotesStructured` first renders a single half-width column to measure real heights. It then splits at a section boundary near the halfway point.
  - Splitting inside a section costs a penalty of max(180px, 15% of total). A section continued in the right column gets a `(이어서)` heading. If there is only one section, no heading is repeated and the right column is padded to line up.
  - It re-measures when the width changes. Below 752px it stays one column.
- **기록 항목 창(노드 클릭 시 뜨는 상세 패널, MemoryDetail)** closes on ESC (registered on the `IBA_ESC` stack, so a record dialog above it closes first) and on a click anywhere outside it — only when it is the top window; clicks on node markers/labels and timeline drags (>6px) don't close it (2026-10-16).
- Event field `hideYear: true` hides the year on the timeline label and places that label above the same-year node (used for 「이슬람 문화」 over 「이슬람교 성립」).

**2026-10-29 UI (commit 3313ff5):**
- No corner-bracket (꺽쇠) decorations on boxes. They are all hidden by a `display:none` override block at the end of the main `<style>`. Kept: the face reticle in the operator panel and the screen-corner frames on the portal.
- The minimap is a 3px line. (A tighter label/trunk gap was tried and reverted — the user meant some other "두 간격", still unclear.)
- No entry transition from the oath (briefing) to the timeline. The user asked for it to be removed.
- Access-mode switch: `.mode-glitch` + `is-mode-glitch`, a weaker version of the old landing title glitch (that screen was removed on 2026-12-23). Three random horizontal bands jump, 1–2px red/cyan RGB offset, 0.5s, colors swap at 60ms.
  - Rejected: flash/scan line/stamp, and the dim-lights → emergency-lamp version.
- Typewriter sfx (`key`/`carriageReturn`) follows the ambient toggle via `DENDRO_AUDIO.typing()`.
- **CONDITORES is the enemy, never an operation name.** 「제3층」 means the bureau's own restoration layer (fiction that must be labelled), not distortion. Response-zone broadcasts talk about 왜곡/정정.

**2026-11-18 시대 구분.** 유럽·미주 교과서의 전개에 맞춘 공통 여섯 단계다. 경계는 3500 BCE, 476 CE, 1300 CE경, 1642 CE, 1914 CE다. 노드 간격 계산은 별도의 연도별 배치 계수를 써서 시대 변경으로 간격이 과도하게 벌어지지 않게 한다.

**2026-12-07 사용자 지시.**
- **배속 승인 번호 입력:** 부서는 RS(연구원), 배속 연도는 26, 출입 관측소는 SIT로 고정한다. 이 세 칸은 점선 테두리의 읽기 전용 칸이다. 등록 일련번호 다섯 자리만 입력하며, 입력 칸이 열리면 그 칸에 바로 커서가 간다. `RS-26-20301-SIT`처럼 통째로 붙여 넣으면 일련번호 자리만 꺼낸다(`PortalView`의 `FIELDS[].fixed`).
- **총람 제한 열람 해제:** 제10장 다섯 층이 처음부터 모두 열린다. 처음부터 다 열려 있으면 해제 방송(V-ZN-013·014)은 하지 않는다. 예전 조건(1층은 00~12 탭을 모두 열람, n층은 n-1층을 끝까지 읽음)으로 되돌리려면 `window.D2_RESTRICT_RULES`만 바꾼다.
- **위험 기간 노드 표시:** 기간 노드(`NODE_GROUPS`의 괄호)의 `targetId` 노드에 `risk`가 있으면, 대응요원 접속에서 괄호 선과 이름표를 적색으로 그린다(`.tl-nodegroup.is-risk`). 현재 대상은 삼국·남북국·후삼국·무단 통치·‘문화 정치’·민족 말살 정책 6곳이다. 연구원 접속에서는 예전과 같다.
- **아이패드 버벅임 추가 최적화 (2026-12-07):** 측정은 744×1133 터치 모사(실제 기기 아님)에서 했다.
  - React·ReactDOM을 개발용(`*.development.js`)에서 배포용(`*.production.min.js`, 18.3.1)으로 바꿨다. 동작은 같고 다시 그리기가 빨라진다. 개발 중 경고를 보려면 잠시 되돌린다.
  - `window.TimelineCanvas = React.memo(TimelineCanvas)`로 감쌌다. App 상태(접속 전환 연출 띠, 기록 열람 창, 도판 확대)만 바뀔 때 노드 천여 개를 다시 만들지 않는다. 접속 전환 한 번에 만들던 요소가 약 3.4만 개에서 1.4만 개로 줄었다. TimelineCanvas에 넘기는 함수는 App에서 `useCallback`으로 고정해야 효과가 유지된다(`openMapRecord`).
  - `tablet.css` 손가락 화면 블록: 기록줄기 SVG 선의 빛 번짐 필터(`filter="url(#tva-glow)"`)를 끄고, 위험 노드 맥박을 box-shadow 애니메이션 대신 `::after` 빛 고리의 투명도 애니메이션(`tl-risk-glow`)으로 바꿨다. PC는 예전 그대로다.
  - 남은 선택지(사용자 결정 필요): JSX를 미리 변환해 두면 첫 로드에서 Babel(약 3MB) 내려받기·변환이 빠진다. 대신 수정할 때마다 변환 단계가 생긴다.

## 기록줄기 머리 오른쪽 칸 — 므네모시네 입자 (2026-12-23 사용자 지시)

- 「IBA · 기록보관소」 현황 표(ACTIVE·NODES·RANGE·FOCUS)와 「므네모시네 대조 · 질의」 줄을 없애고 사용자가 준 므네모시네 입자를 넣었다(`mnemosyne-particles.js`, `MnemoParticles`). 대응요원 접속도 같다.
- 입자를 누르면 파동이 퍼지며 대조 창이 열린다. `/` 키도 그대로다. 대조 창으로 들어가는 길이 이 둘뿐이므로 누르기 동작을 빼지 않는다.
- **기본 형태는 구형이다(2026-12-24 사용자 결정).** 고르는 단추는 두지 않는다(2026-12-23 사용자 결정).
- **클릭에는 반응하지 않는다(2026-12-24 사용자 결정).** 노드 선택, 기록 열기·닫기, 시대 이동 같은 동작과 잇지 않고, 7~22초 사이의 무작위 시각에 스스로 파동이나 휘돌기를 한다. 그때 60% 확률로 모래시계나 흩어짐으로 바뀌었다가 5초 뒤 구형으로 돌아온다. 간격과 확률은 `mnemosyne-particles.js`의 `GAP`·`TURN`이다. 포인터에 밀리는 움직임과 입자를 직접 누를 때와 대조 창에 질문을 보낼 때(`iba:ask`)의 파동은 그대로다.
- **대응요원 접속으로 바꾸면 입자의 약 5%가 글리치와 함께 붉은색(`--red`)으로 바뀌고 그 접속 동안 유지된다(2026-12-24 사용자 지시).** 연구원 접속으로 돌아오면 글리치와 함께 심록으로 돌아온다. 이 입자에서 심록이 아닌 색은 이것뿐이다.
- **관내 방송이 나오면 파동형이 되어 음성의 크기에 따라 물결친다(2026-12-24 사용자 지시).** 방송 중에는 다른 동작이 형태를 바꾸지 않는다. 음성을 껐으면 8초 동안 잔잔히 물결친 뒤 구형으로 돌아온다. 음량은 `VESTIGIA.voiceLevel()`에서 읽는다(`timeline-mnemosyne-voice.md`).
- **그리는 방식(2026-12-23 사용자 지시로 교체):** 이어진 얇은 면을 셰이더에서 비틀고 접어 막과 결을 만든다. 모래시계는 두 겹 막과 목을 지나는 모래 줄기, 구형은 몽글몽글한 덩어리, 흩어짐은 크게 펼친 주름 막이다. 형태가 바뀌는 동안 고운 가루로 풀렸다가 다시 뭉친다. 시작 형태(모래시계)와 심록 계열 색은 그대로다.
- 입자 수와 밀어내는 힘은 칸 크기에 맞춘다. 화면 주사율이 낮으면 입자가 줄어 성기게 보이므로 원본의 자동 품질 조절은 쓰지 않는다.

## 접속 점검 화면 (2026-12-23 사용자 지시)

- 「제1보존서고 접근 주의」 대문을 없애고, 사용자가 준 영상의 점검 화면 방식을 넣었다(`iba-system-check.js`, `SystemCheck`). 학습용 접속은 거치지 않는다.
- **접속 순서(2026-12-24 사용자 지시): 포털 → 맹세 → 접속 점검 → 본문의 「기록줄기 불러오기」 → 기록줄기.** 맹세가 입자보다 먼저 나온다. CONNECT 뒤의 로딩 화면(`Loader`)은 삭제했다. 다시 넣지 않는다. 본문의 「기록줄기 불러오기」 단추(누르면 로딩 → 줄기 펼침 → 노드 등장)는 함께 지웠다가 사용자 지시로 되돌렸다(2026-12-24). 줄기가 미리 떠 있으면 안 된다. 학습용은 단추 없이 바로 기록줄기다.
- **소리(2026-12-24 사용자 지시):** 맹세에서 「베스티기움 접속」을 누르면 배경음악이 바로 시작되고, 앰비언트와 관내 방송은 CONNECT 연출이 끝나 기록줄기에 들어선 뒤(`live`) 시작된다. 사용자가 꺼 둔 채널은 켜지 않는다.
- 「므네모시네를 눌러 접속 시작」 칸은 사용자 지시로 없앴다(2026-12-24). 다시 넣지 않는다.
- **입자는 누르기 전에는 퍼지지 않는다.** 접힌 구체가 기다리다가 클릭·Enter·Space를 받으면 파동이 구체 전체를 지나간 뒤(`T.open` 1초, 그동안의 클릭은 무시) 펼쳐지며 항목 13개를 확인하고 CONNECT를 기다린다. 도중의 클릭·Enter·Space는 끝으로 건너뛴다. 저절로 흩어졌다 뭉치던 단계는 없앴다.
- **물결은 누른 자리에서 시작한다(2026-12-24 사용자 지시).** `hitAt()`이 누른 점을 구체 표면의 방향으로 바꿔 셰이더의 `uHit`에 준다. 구체 밖을 누르면 가장 가까운 가장자리, Enter·Space는 정면이다. `hitAt()`의 `lump`와 원근 식은 셰이더와 같아야 하므로 함께 고친다.
- **전용 효과음(2026-12-24 사용자 지시, `audio-engine.js`):** 구체를 누름 `orbTouch`(묵직한 저음) → 퍼짐 `orbSpread` → 점검판 `checkOn` → 항목마다 `checkRow`(갈수록 조금 높아짐) → 완료 `checkClear` → 안내 문장 `sayTick` → CONNECT `archiveLoad` → 화면을 이룰 때 `archiveSpread`. 앰비언트를 꺼도 난다. 완료음에 `chime`을 쓰지 않는다(관내 방송 차임과 같은 소리다).
- 구체 아래에 이 입자가 므네모시네임(「MNEMOSYNE · 므네모시네 · VESTIGIUM 색인 및 대조 체계」)과 관리국 베스티기움(VESTIGIUM)에 접속한다는 문구를 둔다. 용어는 총람 「VESTIGIUM」·「MNEMOSYNE」 항목을 따른다.
- **CONNECT 연출(약 4~5초):** 입자가 화면 가득 퍼짐 → 그 뒤에서 `Terminal`을 띄움(view `enter`) → `sampleSite()`가 실제 화면의 글자·테두리·SVG 선을 읽어 입자 자리를 정함 → 입자가 모여 화면을 이룸 → 진짜 화면으로 바뀜. 「기록줄기 불러오기」 덮개(`.tl-intro`)가 있으면 그 밑의 줄기는 읽지 않아 입자가 단추 모양으로 모인다. 본문 배치를 바꿔도 연출은 따로 고칠 필요가 없다. 두 화면은 `App`에서 key로 고정한 한 나무에 있어야 입자가 끊기지 않는다. 움직임 줄이기 설정이나 WebGL2를 못 쓰는 환경에서는 짧은 흐려짐으로 대신한다.
- **점검 값은 지어내지 않는다.** `systemCheckRows()`가 불러온 자료에서 센다. 단순 열람은 명부 대조가 「생략」으로 나온다.
- 영상의 음성 안내·마이크·날씨는 넣지 않았다(음성은 V-BC 관내 방송에만 쓴다). 색은 심록 계열만 쓰고, 겹쳐도 하얗게 타지 않게 마지막 단계에서 초록 채널로 밝기를 누른다.
- WebGL2를 못 쓰면 입자만 빠지고 점검 목록과 CONNECT는 동작한다.
