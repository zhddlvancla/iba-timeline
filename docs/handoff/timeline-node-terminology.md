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

