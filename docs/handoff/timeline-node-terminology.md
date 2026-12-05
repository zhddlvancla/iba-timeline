# timeline-node-terminology

> timeline-app 노드 명명 규칙 — 메인 노드 / 서브 노드 / 기간 노드(옛 주제 노드) / 위험 노드 정의

Node naming rules in timeline-app (`index.html`):

- **메인 노드 (Main node)**: has the '기록 열람 · VIEW RECORD' button (formerly 분기점 열람). It is `kind: 'turning'` and opens a detailed dossier (DB). Example: '로마'.
- **서브 노드 (Sub node)**: no 기록 열람. Its marker definition has `noSync: true`, usually with `kind: 'event'`. The right panel shows only the body text, with no dossier button. Example: '전국 시대'.
- **기간 노드 (Period node)** — renamed from 주제 노드 on 2026-10-20 (user: 「주제 노드라는 말은 없앤다」; never say 주제 노드 again): shown only as a bracket label over a span of years. Examples: '춘추·전국 시대', '위·진·남북조 시대', '로마의 평화(Pax Romana)', '로마: 군인 황제 시대', '교회 대분열 시대'. ('그리스 문화' was turned into a main node on 2026-10-20.)
  - It combines two pieces: ① the marker has `hidden: true` (no marker drawn on the track, `kind: 'event'`) ② a bracket entry (`startYear`/`endYear`/`label`/`targetId`) in the module-level `NODE_GROUPS`. `onClick` is generated automatically from `targetId`.
  - There is no `noSync`, so **기록 열람 is available** (it has a dossier like a main node). The DB entry must have `syncRatio`, otherwise the header shows NaN%.
  - The bracket renders below the track (+34); when the track is focused and the bracket falls inside a branch span it drops below the lowest branch lane (한국 삼국 → under 가야, 유럽 843~1500 → under 이탈리아).
- **위험 노드 (Risk node)**: a node LUMINA, the faction trying to distort history, is targeting. The event has a `risk: { by: 'LUMINA', level, note, evidence }` field. In the topbar's **대응반 접속** (`accessMode: 'response'`), its marker, label and leader switch from amber to red. The right panel shows a red '▲ 위험 노드' badge, the distortion note and the source evidence. Under **연구원 접속**, it looks the same as a normal node. `risk.kind` is the distortion type: '동북 공정' (고조선·고구려·발해), '식민 사관' (당파성론→숙종·환국, 정체성론→대동법, 타율성론→국권 피탈), '일본의 역사 왜곡' (독도→러·일 전쟁, 산미 증식 미화→‘문화 정치’, 강제 동원·위안부 부정→국가 총동원법). The source is the 한국사2 (동아출판) sections on 식민 사관 and 동아시아 역사 갈등.

Render logic: the `is-sync` class is added only when `!e.linkTo && !e.noSync`, so sub nodes never get `is-sync`. `tl-node--turn` is added only when `kind==='turning'`. `is-risk` is added only when response mode is on and `e.risk` exists. `hidden` nodes are dropped from the track render list, but `TIMELINE_DATA.events.find()` still finds them, so the right panel and dossier work normally.

**Why:** The user refers to nodes by these terms in future conversations.

**2026-11-18 중국 국가·왕조 표기.** 동아시아 줄기의 중국 국가·왕조 노드에는 `수(隋)`처럼 국가명에 한자를 병기한다. 같은 이름을 쓰는 남조·북조의 국가와 현대 중국의 국가명에도 적용한다. 역사 지구본의 해당 명칭도 노드와 맞춘다.


## 2026-12-03 — 한국 줄기 위험 노드 확대

- The user asked for every Korea-track node **before liberation (1945)** to be a 위험 노드, with content drawn from searched 동북공정 (Chinese Northeast Project) and Japanese history-distortion material. Scope: 125 main nodes before 1945 plus the four period nodes (`k-era-samguk/mudan/munhwa/malsal`). 1945 nodes (`k-liberation`, `k-geonjun`, `k-moscow`) and everything after stay clean. Total risk nodes: 130 (incl. the older `k-russo-japan` sub node).
- `risk.kind` is one of `동북 공정` · `식민 사관` · `일본의 역사 왜곡`. Each has `note` (what LUMINA is trying to rewrite) and `evidence` (the real-world distortion it mirrors + `원본 기록:` the textbook fact).
- Every one of them also has `TIMELINE_DB[id].lumina` (claims = the distorted statements, evidence = event body + textbook facts, cite by kind). Source data and the apply script: `work/risk_data.py` → `work/risk_data.json`, `work/apply_risk.py`.
- **No `{{원본|왜곡}}` redactions were added** — textbook-derived text is untouched. A risk node without redactions now still shows the red LUMINA 왜곡 보고 tab in 대응요원 접속, rendered as a *blocked attempt* (차단 현황 table, no sealed tabs; guidance points the student to 상기 작전 보고). Nodes with redactions (발해 etc.) keep the old correct-to-unseal flow.
- Real-world anchors used (searched 2026-12-03): 동북공정 고구려·발해·부여 지방정권론, 요하문명론, 한사군 한반도설, 수·당 전쟁 국내전론, 고려의 고구려 계승 부정, 번속국론; 식민사관 정체성론(후쿠다 도쿠조)·타율성론·당파성론(시데하라 「한국정쟁지」)·금석병용기·삼국사기 초기기록 불신론·토지 국유론; 일본 교과서 임나일본부설 재등장(지유샤 2015), 칠지도 헌상설, 임진왜란 ‘조선 출병’, 강화도 조약·을사조약 합법론, 3·1 운동 축소(2017 검정), 관동 대지진 학살 각주 처리(2017)·일본 정부 ‘기록 없음’(2023), 강제 연행→동원 수정(2022·2025 검정), 아소 다로 창씨개명 발언(2003), 샌프란시스코 회의 교전국 불인정.

## 2026-12-04 — 왜곡 보고 탭 용어를 총람에 맞춤 · 개작 문장별 대조
- 사용자 지시: ‘LUMINA가 끼워 넣은 주장’이 총람 용어와 맞지 않는다 → 총람의 개축·개작·덧쓰다·원본으로 바꾼다. 저들의 주장과 대조 근거를 조금 더 자세히 보인다.
- 제목: 봉인 없는 노드는 `덧쓰려 한 문장 — 개작 시도`, 말소·정정 노드(발해)는 `덧쓰인 문장 — 개작 본문`. 지침·설명의 ‘끼워 넣은 주장’ → ‘덧쓰려 한 문장’, ‘LUMINA가 바꿔 쓴 문장’ → ‘덧쓰인 문장’. 부속 자료철 ‘열람 봉인/봉인 해제’ → ‘열람 제한/제한 해제’(총람의 봉인은 개축된 방). `risk.note`의 ‘끼워 넣어/넣으려’ → ‘끌어와 덧써/덧쓰려’(13곳).
- `db.lumina.claims` 항목은 문자열 또는 `{ t, from, check }`. `from` = 저들이 끌어온 기존 왜곡 논리(동북 공정의 지방 정권론, 식민 사학의 정체성·당파성·타율성론, 『일본서기』 각색, 일본 정부 주장 등), `check` = 대조(사료·고고 자료·학계 연구). 129개 노드 278문장 전부 채웠다. 원본은 `work/lumina/l1~l6.py` → `work/lumina_claims.json`, 적용 `work/patch_lumina.py`.
- 교과서에서 온 `evidence`(대조 근거 — 원본 기록)와 `cite`는 바꾸지 않았다.
- 총람(md와 앱 내장 사본) 제08장 「돌아오지 않은 자들」 벽의 끝자리 SIT 두 줄을 RVK·OLM으로 바꿨다. SIT는 학생(접속자) 코드의 끝자리다.


## 2026-12-04 — 일제 강점기 기간 노드 안의 메인 노드를 서브 노드로 전환
- 사용자 지시: 「문화 정치, 무단 통치, 민족 말살 정책 기간 노드 내의 내용이 메인 노드로 있는 경우 그 메인 노드는 서브 노드로 전환한다 / 기존의 위험 노드 내용은 모두 해당 기간 노드로 적용한다」.
- 기준(이번에 택한 읽기): 기간 노드 기록(정리·개요)에 **통치 정책 항목**으로 들어 있는 메인 노드. 9개를 `kind: 'event', noSync: true, focusOnly: true`로 바꿨다.
  - 무단 통치 `k-era-mudan` ← 회사령 `k-company-law` · 토지 조사 사업 `k-land-survey` · 조선 태형령 `k-flogging`
  - ‘문화 정치’ `k-era-munhwa` ← 산미 증식 계획 `k-sanmi` · 치안 유지법 `k-peace-law`
  - 민족 말살 정책 `k-era-malsal` ← 황국 신민 서사 `k-oath` · 국가 총동원법 `k-mobilization` · 일본식 성명 강요 `k-soshi` · 조선어 학회 사건 `k-joseoneo`
  - 기간 노드 기록에 이름은 나오지만 전환하지 않은 메인 노드: 국권 피탈·3·1 운동(기간의 시작·전환점), 물산 장려 운동·암태도 소작 쟁의·원산 총파업·신흥 강습소(민족 운동). 사용자가 원하면 같은 스크립트에 넣어 전환한다.
- 위험 노드: 9개의 `risk`를 떼어 기간 노드로 옮겼다. 기간 노드 `risk.note`는 옮긴 노드의 개작 시도를 한 문단으로 합쳤고, `risk.kind`는 두 유형을 함께 적는다(예: ‘일본의 역사 왜곡 · 식민 사관’). **`risk.evidence`는 이제 문자열 또는 배열**이다 — 배열이면 오른쪽 패널에 「기록명 — 근거」 문단으로 나뉘어 나온다.
- 왜곡 보고(`db.lumina`): 옮긴 주장마다 `on`(대상 기록) 필드를 붙여 기간 노드 claims 뒤에 이었다. 왜곡 보고 탭에 「대상 기록」 줄로 나온다. 기간 노드에 이미 같은 주장이 있던 1문장(내선일체 평등론)은 옮기지 않았다. evidence는 「기록명 — 문장」으로 붙였다.
- 부속 자료 녹취(`db.annex`) 18건도 기간 노드로 옮겼다(무단 6 · 문화 4 · 말살 8).
- 서브 노드가 된 9개의 DB 레코드는 앞선 메인→서브 전환과 같이 기간 노드로 합치고 지웠다: 개요 요약은 `\n\n` 문단으로 이어 붙임(개요 탭이 문단으로 나눠 그린다), 핵심 개념·연표·탐구 자료·도판·연결은 겹치지 않게 더함, 정리 절은 기간 노드 정리에 없는 줄이 있을 때만 절째로 붙임. 교과서 문장은 한 글자도 바꾸지 않았다(옮긴 문장 전부 기간 노드에 그대로 있음을 확인). `audit_notes.py` 건수가 393→449로 는 것은 원래 노드 id가 사라졌기 때문이다.
- 위험 노드 수 130 → 121(기록줄기에 보이는 위험 노드 126 → 117). 스크립트 `work/period_subs.py`(전환·위험 이동), `work/period_subs2.py`(레코드 병합).

## 2026-12-04 — 삼국~후삼국: 서브 노드 추가 · 나·당 연합 · 금관가야·대가야 · 발해 갈래 · 남북국·후삼국 기간 노드
- 사용자 지시 목록의 사건을 나라 갈래별 서브 노드로 추가했다(`kind: 'event', noSync: true, focusOnly: true`, 본문은 교과서 문장).
  - 고구려(sub 0): 낙랑군 축출 313 · 고국원왕 전사 371 · 천리장성 축조 631~647
  - 백제(sub 1): 마한 정복 4세기 후반 · 개로왕 전사 475(month 9) · 웅진 천도 475(month 10) — 같은 해 문주왕과 라벨이 겹쳐 달로 갈랐다(한성 함락 9월, 천도 10월)
  - 신라(원줄기): 진한 복속 3~4세기 · 우산국 정벌 512 · 이차돈 순교 527 · 나·당 전쟁 670~676 · 김흠돌의 난 681 · 김헌창의 난 822 · 원종·애노의 난 889 · 후백제 900 · 후고구려 901
  - 가야(sub 3): 변한 통합 3세기경
  - 이미 있어 넣지 않은 것: 사비 천도 · 관산성 전투(성왕 전사 포함) · 평양 천도 · 백강 전투 · 대가야 정복 · 금관가야 정복(= 금관가야 병합) · 옥저 정복(= 옥저 멸망). 한 사건은 한 노드 — 여러 나라가 얽힌 사건도 주체 쪽 갈래에 하나만 둔다.
- `k-nadang`은 id를 그대로 두고 **나·당 연합**(648~676, 외교) 메인 노드로 바꿨다. 정리 탭은 이미 「백제 공격 → 멸망(660) / 고구려 공격 → 멸망(668) / 나·당 전쟁 — 매소성·기벌포 / 삼국 통일(676)」 구조. 개요 요약 앞에 나·당 연합 문단을 붙였다.
- 금관가야 `k-geumgwan`(42~532) · 대가야 `k-daegaya`(42~562): 가야 갈래(sub 3) 메인 노드. 정리 탭은 수능 한국사 연표 정리(2022 개정) 가야 칸 그대로. 위험 노드(일본의 역사 왜곡 · 임나일본부설).
- 발해 갈래: `sub: 4`, `SUB_OFFSET[4] = -2u`(고구려 갈래 높이 — 원줄기 라벨 자리를 남기려 백제 높이보다 위). 698~926에서만 갈라진다(`BH_BRANCH`·`BH_END`, 판정은 `koreaSubOn(e)`). 통일신라는 원줄기. 발해·대조영·무왕·문왕·선왕·발해 멸망이 sub 4.
- 기간 노드: 남북국 시대 `k-era-nambuk`(698~926) · 후삼국 시대 `k-era-husamguk`(900~936, 겹치는 구간 때문에 `row: 1`). 둘 다 위험 노드(동북 공정).
- 부속 자료 녹취 TR-KR-0368~0378(4노드 11건). 스크립트 `work/samguk_add.py`, `work/annex2/kc.py`.
- ~~알려진 한계: 최소 배율(60%)에서 900~901 라벨 하나가 겹친다~~ → 2026-12-05 해결(아래 항목). 배율은 −/+ 20% 단위라 60% 다음은 80%다.

## 2026-12-05 — 한국 포커스 60%의 900~901 라벨 겹침 해결
- 원인: 900년 묶음의 ‘후백제’가 오른쪽으로 비켜 901년 마커 바로 위에 앉았다. 같은 901년 마커에서 먼저 나간 ‘후고구려’ 지시선의 마커 위 짧은 기둥(`mk`)과 가로 통로가 ‘궁예’ 지시선의 출발을 막았다. 그래서 궁예가 빈자리를 끝내 못 찾고 마커 위에 그냥 놓였다(높이는 충분했다).
- 수정(`index.html` 라벨 배치 `positioned`): **포커스한 줄기**에서 라벨 하나가 모든 탐색에 실패해 마커 위에 그냥 놓이게 될 때만, 그 라벨의 자리를 한 번 더 찾는다. 이때는 같은 마커에서 나가는 지시선끼리 `mk` 기둥을 함께 쓸 수 있다(`relaxStub`, 기본 거리 `MAX_DX`까지). 배치 전체를 다시 돌리지 않는다. 처음에는 배치를 통째로 4번 더 돌렸는데 계산이 눈에 띄게 느려져 이 방식으로 바꿨다.
- 이 경우가 없는 화면(전체 보기 포함)은 배치가 바뀌지 않는다. 1280×800 전체 보기 50개 설정, 1500×960과 1133×690의 지부 포커스 화면을 수정 전후로 비교해 확인했다.
- 바뀐 화면(1280×800·1133×690 기준):
  - 한국 포커스 60%: 900~901 묶음 등
  - 유럽 포커스: 80% 이상에서 1918 오스트리아 공화국·킬 군항 해군의 봉기의 쌓는 순서, 60%에서는 1791·1792 라벨 높이
- 계산 비용(1133×690 유럽 포커스, 배율 버튼 한 번): 60%에서 약 +55ms, 나머지 배율은 약 +10ms.
- 검사:
  - 대상: 1280×800(전체 보기와 4개 지부 × 배율 10단계, 대응요원 접속 포함), 1440×900·1500×960·1920×1080·1133×690(4개 지부 × 10단계)
  - 결과: 한국은 모든 해상도·배율에서 겹침 0
  - 1133×690은 터치 판정이 없는 데스크톱 배치라, 실제 아이패드 배치와 화면 높이가 다르다.
- 수정 전부터 있던 겹침(이번 범위 밖, 남겨 둠):
  - 전체 보기 60%(1280×800에서 57쌍), 80%(16쌍)
  - ~~유럽 포커스 60%: 1918 제1차 세계대전 종전/킬 군항 해군의 봉기~~ → 2026-12-05 해결(아래 항목)
  - ~~1500×960 유럽 포커스: 1990 세계 질서의 재편/독일 통일(100%를 포함한 모든 배율), 60·80%의 1848·1946~1947·1991 묶음~~ → 2026-12-05 해결(아래 항목)
  - 검사 스크립트는 `work/label_sweep.js`(로컬 전용)에 있다.

## 2026-12-05 — 1500×960 유럽 포커스 1990 묶음 등 1px 겹침 해결
- 원인: 배치 계산은 메인 라벨(이름 상자 + 연도 뱃지) 높이를 51px로 어림하는데, 실제 화면에서는 52px였다(이름 28 + 간격 2 + 연도 22). 위아래로 딱 붙게 쌓인 라벨이 1px씩 겹쳤다. 계산은 겹침을 모르므로 대체 배치(fallback)도 일어나지 않았다.
- 수정: `.tl-nodelabel`의 이름–연도 간격 `gap`을 2px에서 1px로 줄였다. 실제 높이가 추정치 51과 같아진다. 배치 계산은 그대로라 라벨 위치는 하나도 바뀌지 않는다(1500×960 전 설정 50개의 위치 서명이 수정 전과 같음). 두 줄 라벨은 실제 71, 추정 72로 여유가 있다.
- 결과: 1500×960 유럽 포커스의 1990 세계 질서의 재편/독일 통일, 1990/1991, 1848 사회주의/2월 혁명, 1946/1947 겹침이 모두 사라졌다.
- 대응요원 접속(위험 라벨은 색만 바뀌고 크기는 같다, 실측 51·두 줄 71)에서도 1500×960 유럽 포커스 겹침 0. 두 줄 메인 라벨 실측: 대한민국 임시 정부 건국 강령 발표 71.
- 남은 겹침(이번 범위 밖): 전체 보기 60%(1280×800 57쌍, 1500×960 3쌍)·80%(1280×800 16쌍), 1280×800 유럽 포커스 60%의 1918 제1차 세계대전 종전/킬 군항 해군의 봉기. 1500×960의 3쌍은 모두 대체 배치(fallback) 라벨이 낀 쌍이다(1280×800 쌍은 대조하지 않음).
- 라벨 CSS의 크기(줄 높이·여백·테두리·간격)를 바꾸면 `estHeight`·`estWidth`도 함께 맞춘다.

## 2026-12-05 — 유럽 포커스 60%의 1918 겹침 해결(같은 해 노드는 위 레인부터 배치)
- 원인: 1918년 11월 마커 하나에 서브 노드 셋이 몰린다(본선 제1차 세계대전 종전, 독일 갈래 킬 군항 해군의 봉기·오스트리아 공화국). 60%에서는 본선과 독일 갈래가 28px밖에 떨어지지 않아, 독일 갈래 라벨이 본선 마커를 넘어 올라가 본선 라벨 자리에 앉는다. 데이터 순서대로 독일 갈래 두 라벨이 먼저 놓이면, 지시선 두 개가 마커 양옆으로 내려온다. 그러면 본선 ‘종전’은 지시선을 낼 길이 없어 마커 위에 겹쳐 놓였다. 반대 순서 시도는 다른 곳(1789·1792 등)에서 실패가 더 많아 선택되지 않았다.
- 수정(`index.html` `positioned`의 배치 순서): 같은 연도(같은 `posYear`)에 레인이 다른 노드가 있으면 **위 레인(`subDy`가 작은 쪽)을 먼저** 놓는다. 오름차순·내림차순 시도와 실패 노드 우선 재시도에 모두 적용한다(`upFirst`, `descOf`). 같은 레인 안의 순서는 그대로다.
- 포커스가 없으면 `subDy`가 모두 0이라 전체 보기 배치는 바뀌지 않는다. 1280×800·1500×960 전체 보기 10단계의 위치 서명이 수정 전과 같다.
- 바뀐 화면: 유럽 포커스뿐이다(한국·동아시아는 그리는 순서만 바뀌고 위치·지시선은 같다. 서아시아는 순서도 같다).
  - 1280×800: 80% 이상에서 843 동·중프랑크, 1685 제임스 2세·낭트 칙령 폐지, 1815 빈 체제·부르셴샤프트, 1918 묶음, 1939 제2차 세계 대전 발발·폴란드 침공, 1945 얄타 회담 등 12개. 60%에서는 1918, 1989~1990 묶음 9개.
  - 1500×960: 60%에서 6개.
  - 같은 해에 본선 노드가 있으면 그 라벨이 마커 바로 위에 앉고, 갈래 라벨은 옆으로 비켜 지시선으로 잇는다.
- 검사:
  - 유럽 포커스 겹침 0: 1280×800·1440×900·1500×960·1920×1080·1133×690, 1280×800 대응요원 접속 60·100%
  - 1280×800·1500×960 전 설정에서 새 겹침·잘림 없음, 한국 포커스 겹침 0 유지
  - ~~1133×690 유럽 포커스에서 아래 갈래(이탈리아·러시아) 라벨 44~47개가 화면 아래로 잘리는 것은 수정 전과 같다. 1133×690은 터치 판정이 없는 데스크톱 배치라 실제 아이패드 배치와 다르다.~~
    - 정정(같은 날): 잘림이 아니다. 데스크톱 배치는 상단 패널을 두고 기록줄기 안을 세로로 스크롤하는 설계다(`timeline-ui-conventions.md` 태블릿 가로·PC 공통 화면). 1133×690 유럽 포커스 배율 10단계 모두 기록줄기 높이 248px·내용 높이 418px이고, 스크롤로 닿지 않는 라벨은 0개다.
    - 아이패드 배치(`pointer:coarse` 규칙을 주입한 크기 모사, 실제 기기 아님) 1133×690·1133×664에서는 네 지부 포커스 × 배율 10단계 모두 잘림·겹침 0이다. 문제는 전체 보기 60·80%의 기존 겹침뿐이다(1133×690 기준 60% 22쌍·80% 4쌍, 1133×664 기준 31쌍·5쌍).
  - 계산 시간: 측정 중 브라우저가 느려져 정밀 비교는 못 했다(두 버전 모두 배율 버튼 한 번에 약 3.8초). 바뀐 것은 정렬 기준 하나이고 시도·재시도 횟수(최대 3회)는 같다.
- 시도했다 뺀 것:
  - 같은 마커 지시선의 가로 통로 끝을 잘라 내는 판정
  - `relaxStub`으로 찾은 자리를 fallback으로 세지 않기
  - 순위를 겹침(stuck) 수부터 보기
  - 이 셋은 다른 시도가 이기게 만들어 1789 묶음에 새 겹침을 만들었다. 순서 변경 하나로 충분해서 넣지 않았다.
- 남은 겹침(이번 범위 밖): 전체 보기 60%(1280×800 57쌍, 1500×960 3쌍)·80%(1280×800 16쌍).
