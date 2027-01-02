# timeline-doc-mode

> timeline-app 기록 열람 "스캔 문서" 연출(db.docMode) — 탭 지도·요약·상세·자료·탐구, 위험 노드는 {{원본|왜곡}} 찾아 정정 + 대응반 전용 LUMINA 보고 탭, 검은 막대=LUMINA 접근 흔적

> 2026-12-07: 본문 `{{원본|왜곡}}` 클릭 정정은 쓰지 않는다. 마지막 사용처였던 발해도 원본으로 되돌렸고, 모든 위험 노드는 왜곡 위험 감지 보고(「왜곡 위험 발생 — 증축 진행 중」, 진행 현황)만 연다. 아래의 정정·봉인 설명은 당시 기록이다.

On 2026-09-22 the user asked to restyle 기록 열람 (SyncDialog) as scanned paper documents, first on 발해 (`k-balhae`, also a 위험 노드).

**2026-10-28: applied to EVERY record.** The user asked: 「모든 메인 노드를 발해 노드와 같이 변경 … 정리→요약, 개요→상세, 각 탭의 미감과 구성도 변경」.
- `db.docMode` no longer gates anything. Any node with a TIMELINE_DB record renders `DocView`.
- Tabs for every record: 지도 01 · 요약 02 · 상세 03 · 자료 04 · 탐구 05 · 연결 06 · 연구원 기록 07.
- 지도 탭은 종이 문서 없이 해당 기록의 지구본을 연다. 단일 연도는 고정하고, 기간이 명시된 기록은 그 기간 안에서, 별개 연도가 명시된 기록은 해당 연도들 중에서 선택한다. ESC로 지구본을 닫으면 이전 기록 탭으로 돌아간다.
- 기록줄기의 「위치 확인」에서는 전체 연도 범위와 현대 국경을 열 수 있다. 국가명은 한글로 표시하고 줌과 표시 공간을 기준으로 지도 위 이름의 겹침을 조정한다. 역사 경계 자료의 범위는 3400 BCE~2024 CE다.
- 국가·지역 명칭은 같은 대상임을 확인한 경우 기록줄기의 근거 교과서와 노드 표기에 맞춘다. 원자료 이름이 여러 시기를 아우르면 해당 기간에만 세부 명칭을 적용한다. 교과서에서 확인되지 않는 명칭은 기존 표기를 사용한다.
- 지구본에서 지역 또는 초록색 네모로 표시한 기록 지점을 선택하면 해당 시기와 장소에 연결된 IBA 등재 기록을 열 수 있다. 대표 위치의 출처와 지도 자료의 가공 내역은 [지도 자료 출처](../../assets/geography/ATTRIBUTION.md)에 있다.
- 국경은 평소 선만 그리고 면은 비운다. 지역을 선택하면 그 국경의 면이 켜진다. 노드의 지도 탭으로 열면 그 기록의 장소를 품은 국경만 처음부터 켜진다(노드 이름과 같은 국경 우선, 다음으로 괄호 없는 개별 정치체). 기록줄기의 「위치 확인」은 처음에 아무 면도 켜지 않는다. (2026-11-25 사용자 결정)
- 지구본은 PC와 가로 태블릿에 2열로 표시한다. 지도 자료는 웹과 로컬 HTML에서 같은 스크립트 파일을 불러온다.
  - 연결 was kept as a doc-styled 관련 기록 대조표. If the user wants 발해's original 5 tabs, it can be dropped.
- The 부속 자료 열람 button shows on every record, including 발해.
- The old CRT tab components (NotesTab/OverviewTab/SourcesTab/MapTab/ArtifactsTab/LinkedTab/ResearchTab) were deleted. `EntryList` remains only for AnnexModal.
- Doc numbers come from `docBase()`: `db.docNo`, or else `KR|EA|EU|WA-<yearCode>-<2 letters>`.
- 요약 supports `{t,sub}` items and `**cloze**` (highlighter style; blanks in 강의 모드), laid out in CSS columns.
- src-less artifacts/sources show as 「도판 결락」 plates (`DocVoid`).
- Sources render as 사료 blocks: quote, 해설, gallery.
- Doc breakpoints are `@container` rules on `.docx-desk`, so lecture mode stacks when the desk is ≤1000px.
- LUMINA/`{{}}` mechanics switch on only when the record has distortions (`docCountRedactions>0`). The LUMINA tab appears only if `db.lumina` exists.

- Opt-in: `TIMELINE_DB[id].docMode = true` (+ `docNo`). Tabs are 지도·요약·상세·자료·탐구.
  - 요약 shows the former 정리 content (`notes`); 상세 shows the former 개요 content (`overview`). The 연결 tab is dropped.
  - Code lives in `DocView` / `DocText` / `DocPlate` in index.html, with CSS prefix `.docx-*`.
- Layout rules (2026-09-23):
  - Header: doc kind on the left, the node name large and centred, seal and stamp on the right. The page is not tilted and fills the full width.
  - Landscape images put their text below; portrait images put it beside.
  - 요약 uses 2 columns. 상세 has a lead box, then 핵심 개념 | vertical 연표. 지도: clicking the map opens a large modal.
- **Risk-node mechanic (user feedback 2026-09-26):** risk nodes must not simply hide text. They carry distorted content based on the node, and 대응반 finds and fixes it.
  - 데이터 문법은 `{{원본|왜곡}}`이며 지도·요약·상세 데이터에 사용한다. 지도 데이터의 왜곡은 대응요원 접속 시 「왜곡 보고 → 지리 조사 정정」에서, 보고서가 없는 기록은 상세 탭에서 정정한다. 왜곡을 눌러 줄을 긋고 원본을 옆에 표시한다.
  - Distortions must be the real claims of the risk kind (e.g. 동북공정: 말갈인 건국, 당의 지방 정권, 발해군왕, 홀한주 도독부). Originals stay textbook-accurate.
  - **Images inside risk nodes get no black treatment** — no ink over images (`inquiry.redact` was removed). Black appears only as `████` unreadable fields in the LUMINA report. The black-bar sweep on doc open was removed — don't re-add it.
  - **자료·탐구 are sealed in 대응반 mode.** Tabs are LUMINA · 지도 · 요약 · 상세. When every distortion is fixed (원본 복원), the 자료 and 탐구 tabs appear with a short RGB-split glitch (`sync-tab--unlock`) and a transition sfx. 연구원 mode always shows all 5 tabs. Fixes reset when the dialog closes.
  - **LUMINA 왜곡 보고 tab** is the first tab, left of 지도, styled red (`sync-tab--risk`). It appears only in 대응반 mode and is the default tab there. Data is `db.lumina`, and its 정정 현황 table lists 04/05 as 열람 봉인 → 봉인 해제.
- 발해 has 6 fixes (지도 1, 요약 3, 상세 2). Images come from 동아출판 한국사1 p.23, in `assets/w1/고대/한국/`.

**How to apply:** when extending to other risk nodes, write `{{원본|왜곡}}` pairs plus a `lumina` block, and keep the originals identical to textbook wording.

Related: [timeline-node-terminology](timeline-node-terminology.md)


## 2026-12-03 — 부속 자료 녹취록 · 상기 작전 보고 · 기록 두께 폐지

- **기록 두께 게이지 폐지.** 기록 열람 머리의 부속 자료 버튼은 `등재 N건`(= `db.annex.length`)만 보여 준다. `window.recordThickness`는 삭제했다.
- **부속 자료 = 연구원 녹취록.** `db.annex`에 `{ type:'녹취', no, date, place, speakers:[{code,role}], lines:[[code|'NOTE', text]], refs:[{t,u?}] }`를 넣으면 `AnnexTranscripts`가 문서 배경 없이 글씨만으로 그린다(녹취가 없으면 옛 EntryList). 내용은 노드별로 검색한 **비정설 가설**을 연구원들이 논하고, 평가관(EV)이 “주해로만, 확정 기록 유지”로 닫는 형식이다. 날짜는 `████. MM. DD.`(연도 판독 불가) — 1987 같은 실제 연도를 쓰면 최근 연구 인용과 시대가 어긋난다.
  - 원본: `work/annex/k1~k4.py`(한국 줄기 153건 완료), 공통 화자·형식 `work/annex/common.py`, 변환 `python3 work/annex/dump.py korea k1` → `k1.json`, 등재 `python3 work/annex/apply_annex.py work/annex/k1.json …`. 연구원 코드: 지부 번호 RS-4-xxxx(한국)·RS-2(동아시아)·RS-1(유럽·미주)·RS-3(서아시아·인도), 평가관 EV-n-00x.
  - 현대사(2003년 이후 정부)는 사료 보호기간 때문에 가설을 세우지 않고 “평가 보류”로 기록했다. 사법 판단이 내려진 사실(12·12·5·18 등)은 가설로 다루지 않는다.
  - (2026-12-04에 v2로 교체 — 아래 절 참고. `work/annex/`의 v1 원본과 `refs` 형식은 더 쓰지 않는다.)
- **작전 보고 탭**(`research`, OPERATION · 2026-12-07 「상기 작전 보고」에서 이름 변경)은 대응요원 접속에서만 보인다. 학생 보고는 교사가 구글 설문·클래스룸으로 받아 승인한 것만 `python3 tools/add_report.py reports.json`으로 등재한다. 입력 `[{node, code, date, op, body}]` → `db.research`에 `{type:'작전 보고', op, author_code, year, body}` 추가(중복 건너뜀). 학생 실명 금지, 등록 코드만.
- **위험 노드 왜곡 보고 탭**은 본문 `{{원본|왜곡}}`이 없어도 `db.lumina`가 있으면 대응요원 접속에서 열린다(개작 시도 차단형 — 봉인 없음, 차단 현황 표). 자세한 내용은 `timeline-node-terminology.md` 2026-12-03 절.

## 2026-12-04 — 부속 자료 녹취록 v2 (전 줄기 메인 노드)

사용자 지시: 가설 출처(refs)는 남기지 않는다 · 학계 가설과 연구만 쓰고 기사로 채우지 않는다 · 모든 줄기 모든 메인 노드에 적용 · 노드마다 가설을 최대한 여러 건 · 실제 대화를 녹취한 듯 자연스러운 대화체 · 각 메인 노드를 주제로 한 음모론도 함께 싣는다.

- **형식.** `{ type:'녹취', cat:'학설'|'음모론', topic, no:'TR-KR-0001', date:'████. MM. DD.', place, speakers:[{code,role}], lines:[[code|'NOTE', text]] }`. `refs`는 없다. `AnnexTranscripts`는 녹취마다 머리에 분류 칩과 `topic`을 보인다. `cat:'음모론'`은 화면에서 **‘대조 필요’** 칩(색 구분 없음)으로 보이고 “대조 필요 기록이다. 확정 기록과 무관하며 근거가 확인되지 않았다”로 닫는다. `AnnexModal` 부제에 `(학설 N · 대조 필요 M)`이 붙는다.
- **작성 원칙.** 학설은 학자·연구·발굴·문서 이름을 대화 속에서 밝힌다. 음모론은 실제로 유포된 것만 싣고, 반드시 학계·조사·판결의 반박을 함께 둔다(평가관 끝말 “대조 필요 기록으로만.”). 역사 부정 주장(위안부 자발설, 5·18 북한군 개입설, 아르메니아인 학살 부인, ‘잃어버린 대의’ 등)은 “역사 부정 주장으로 대조 기록에만 둔다.” 확정된 학살·판결은 가설로 다루지 않는다. 2003년 이후 한국 정부와 진행 중인 현재사는 “현재사 평가는 보류.”로 닫고, 공식 결정문·조사 결론이 있는 음모론만 대조 기록으로 둔다.
- **화자.** 지부별 R1 주해관·R2 고고 대조관·R3 사료 판독관·R4 근현대 주해관·EV 평가관 — 한국 RS-4/EV-4-003, 동아시아 RS-2/EV-2-001, 유럽·미주 RS-1/EV-1-002, 서아시아·인도 RS-3/EV-3-004. 번호 접두는 KR·EA·EU·WA.
- **현황.** 메인 노드 347개 전부 등재 — 한국 153개(370건)·유럽·미주 77개(195건)·동아시아 66개(147건)·서아시아·인도 51개(115건). 노드당 2건 이상이며, 박근혜·문재인 정부 두 노드만 현재사라 1건이다.
- **원본과 도구** (`work/`는 git 제외).
  - `work/annex2/common.py`(화자·지부·`H()`/`C()`), 원본 `ka1~ka7.py`(한국), `kb.py`(한국 보강), `we1~we4.py`(유럽·미주), `ea1~ea5.py`(동아시아), `wa1~wa3.py`(서아시아·인도).
  - 변환: `python3 dump.py <track> <모듈> <시작번호>` → `<모듈>.json`, 다음 번호를 출력한다.
  - 등재(교체): `python3 work/annex2/apply2.py work/annex2/we1.json …` — 노드의 annex를 통째로 바꾼다.
  - 등재(추가): `python3 work/annex2/merge2.py work/annex2/kb.json` — 기존 녹취 뒤에 같은 topic이 없는 것만 붙인다.
  - 다음 번호: KR 371, EU 202, EA 148, WA 116.

### 2026-12-04 오전 수정
- 사용자 지시: 음모론은 붉은색 없이 ‘대조 필요’로 표시한다. 데이터의 `cat` 값은 `'음모론'` 그대로 두고 화면 표시만 바꿨다. 평가관 끝말 “음모론 대조 기록”은 두 사본과 `work/annex2` 원본 모두 “대조 필요 기록”으로 바꿨다.
- 사용자 지시: **21세기 메인 노드의 부속 자료는 보안상 열람 불가.** 대상은 노무현·이명박·박근혜·문재인·윤석열 정부, 러시아의 우크라이나 공격, 시리아 내전 7개 노드다. annex를 `{ type:'봉인', grade, no:'TR-KR-S2003', place, lines:[…], reason, release }` 한 건으로 바꿨다(`work/annex2/seal.json`, apply2로 교체 등재). 이전 녹취(천안함·부정 선거 대조 기록 포함)는 화면에 나오지 않는다. 봉인 노드는 머리 버튼이 `봉인 · 열람 불가`, 창 부제가 `연구원 녹취 · 보안 봉인 · 열람 불가`이고, 봉인은 등재로 치지 않아 제1종 말소를 걷지 않는다.
- 노드 주제와 어긋났던 녹취 교체: `w-world-order`(1989 이후 탈냉전 질서 — 후쿠야마·헌팅턴, 소련 해체 원인, 해체 공작설), `w-papal-decline`(아비뇽 교황청, 대분열·공의회주의, 우물 독살 음모론). 원본 `we5.py`.

### 2026-12-04 — 녹취를 총람 설정에 맞춤 (`work/annex2/canonize.py`)
사용자 지시: 지부 장소 삭제 · 연구원 코드 끝자리를 SIT 외 무작위로 · 직함을 총람대로 · 토론을 맺지 않는다(연구일 때도 잡담일 때도 있다) · 봉인 대신 총람 설정 · 녹취는 이견의 한 형태 · 기록줄기에 등재되는 정식 기록이 아니다 · 정식 기록이 아니므로 판정 같은 의견이 나와도 된다.
- **장소**: 지부 대신 서고의 연대 서가(총람 제07장 — 서고에서는 위치를 연대로 말한다). `13세기 서가 · 몽골 제국 구획`, `… 구획 · 벽 주해 앞`, `연구과 거점 · 열람대` 중 하나를 노드 연도로 정한다.
- **화자**: 모두 연구과 `연구원`. 코드는 총람 형식 `RS-[배속 연도]-[일련번호]-[끝자리]`, 예 `RS-84-92770-YMJ`. 옛 화자 16명을 한 사람씩 고정 코드로 바꿨다(끝자리 SIT 제외). 주해관·대조관·판독관 같은 직함은 없앴다(‘대조관’은 대조관실 직함이라 쓰지 않는다).
- **맺음말 삭제**: 평가관(EV) 줄 815개를 지웠다. 녹취는 토론을 결론짓지 않는다. 대사 속 ‘기록해요/대조 기록으로 남긴다’ 같은 정식 등재 말투도 잡담 말투로 고쳤다.
- **이견·비정식 기록 표시**: 녹취 머리 `이견 · 녹취 · TR-…`, 끝줄 “연구과 녹취는 기록줄기에 등재된 정식 기록이 아니다”, 창 부제 `연구원 녹취 · 이견 · 정식 기록 아님 · N건`, 머리 버튼 `녹취 N건`. 녹취는 정식 등재가 아니므로 제1종 말소를 걷지 않는다(`redactText`의 annexed 판정에서 제외).
- **21세기 노드**: type `봉인` → `제한`(`제한 열람 · 열람 유보`, 문서 번호 `MB-████-████`, 해제 조건은 제10장의 층별 순차 해제). 총람의 ‘봉인’은 개축이 확인된 방(제07장 · 봉인 서가)이라 쓰지 않는다.
- 새 녹취를 넣을 때: `dump.py` → `apply2.py`/`merge2.py` 뒤에 반드시 `python3 work/annex2/canonize.py`를 돌린다(같은 옛 코드는 같은 새 코드로 바뀐다. 이미 바뀐 항목은 건드리지 않는다).


## 왜곡 보고 탭 — 대조 삭제와 끌어온 논리 상세화 (2026-12-06)

- **사용자 지시:** 대조와 대조 근거는 학생이 직접 해야 하는 활동이다. 왜곡 보고에 두면 힌트가 너무 많아지므로 없앤다. 대신 「끌어온 논리」에는 LUMINA가 무엇을 구체적으로 개작하려 했는지 자세히 쓰고, 이를 전체 위험 노드에 적용한다.
- **화면 변경**(`DocView`의 `tab === 'lumina'`):
  - 문장마다 붙어 있던 「대조」 줄을 지웠다.
  - 「대조 근거 — 원본 기록」 칸을 지웠다.
  - 두 칸(`docx-cols--detail`)이던 배치를 한 칸으로 바꿨다.
  - 끝에 붙던 출처 꼬리말(`대조 근거는 … 참고.`)을 지웠다.
  - 대응 지침 두 줄(덧쓰인 문장이 들어간 경우와 개작이 차단된 경우)은 「끌어온 논리」를 읽은 뒤 지도·요약·상세의 원본과 직접 대조하라는 문구로 고쳤다.
- **데이터 변경**(두 사본, 기록 124개):
  - `lumina.claims` 항목을 `{t, on?, from}` 형태로 바꿨다. `check` 필드는 지웠다.
  - `lumina.evidence` 필드도 지웠다. 공개 저장소에서 데이터 파일을 열어도 대조 결과가 보이지 않게 하려는 것이다.
  - `cite`는 화면에 표시하지 않는 데이터 필드로 남겼다.
  - 지운 대조 내용의 원본은 공개되지 않는 `work/lumina/l1~l6.py`에 그대로 남아 있다.
- **`from` 작성 원칙:**
  - 저들(LUMINA) 쪽 논리만 쓴다.
    - 어떤 기존 왜곡 논리를 끌어왔는가. 출처가 분명한 것만 적는다(정체성론과 후쿠다 도쿠조, 『삼국사기』 초기 기록 불신론과 쓰다 소키치, 동북 공정 2002~2007, 『일본서기』 해당 기사 등).
    - 원본의 어느 대목을 겨냥했는가.
    - 그 대목을 무엇으로 지우거나 바꾸거나 부풀렸는가.
    - 어떤 결론을 노렸는가.
  - 반박이나 원본에 실린 바른 내용은 쓰지 않는다. 예컨대 발해 기록에서 『구당서』의 “고려 별종” 기사는 빼고, 『신당서』의 “속말 말갈” 기사만 앞세운다고 쓴다.
  - 원본에 실린 바른 내용을 단정하는 꼬리절도 쓰지 않는다(‘조선인에게만 적용된 태형’, ‘침략의 성격을 지우려’ 같은 표현은 고쳐 썼다). 겨냥한 대목이나 주제의 이름만 밝힌다.
  - 문장 수는 2~4문장, 글자 수는 평균 109자(68~190자)다.
  - 작성 원본은 `work/lumina/from_dbgj.py`(동북 공정), `from_smsg.py`(식민 사관), `from_ilbon.py`(일본의 역사 왜곡)에 있다. 반영 스크립트는 `work/patch_lumina_from.py`다.
- 의미 검색 색인(`search-index.js`)에는 lumina 글이 들어 있지 않아 다시 만들지 않았다.
- **남은 것:** `k-russo-japan`은 위험 노드이지만 lumina 기록이 없어서 그대로 두었다.
- **2026-12-06 추가 (사용자 지시 “네, 지워 주세요”):**
  - 대응요원 접속 상세 패널의 「원본 기록 근거」 칸(`.detail__risk-foot`)과 그 CSS를 지웠다.
  - 두 데이터 사본에서 `risk.evidence` 125건(문자열 122건, 배열 3건)도 지웠다. 패널에는 `risk.note`(상황)만 남는다.
  - 같이 고친 것: `rec_json.set_fields`는 따옴표 없는 키(`lumina:`)만 찾는다. 그래서 JSON 형식으로 쓰인 레코드 4곳(k-geumgwan, k-daegaya, k-era-nambuk, k-era-husamguk)에는 옛 `"lumina"` 블록이 남아 있었고, 그 뒤에 새 `lumina`가 하나 더 붙어 키가 둘이 되었다. JS는 뒤의 값을 쓰므로 화면은 새 값이었지만, 옛 블록에 대조 내용이 남아 있어 지웠다. 앞으로 `set_fields`로 고칠 때는 따옴표 키 레코드가 있는지 확인한다.

## 도판 열람 (EXHIBIT) — 2026-12-15

- 사용자가 만든 3D 그림 열람 페이지(「아테네 학당」→「소크라테스의 죽음」)를 VESTIGIUM 미감으로 바꿔 `exhibits/athens/index.html`에 두었다. 관리국 구성원이 VESTIGIUM에서 도판을 여는 설정이므로 수업 활용·수업 질문 문구는 빼고 「열람 주해」로 바꿨다.
- 그림 파일은 `exhibits/athens/`의 `pic.jpg`·`pic2.jpg`(그림)와 `dep.png`·`dep2.png`(깊이 지도). 없는 WebGL 대체 그림도 `pic.jpg`를 쓴다. three.js는 CDN r128.
- 연결은 DB가 아니라 `index.html`의 `window.IBA_EXHIBITS`에서만 한다: `w-renaissance` → 시작 장면 0(아테네 학당), `w-greek-culture` → 시작 장면 12(소크라테스의 죽음). 메인 노드이므로 버튼은 상세 패널이 아니라 기록 열람 창 머리의 ANNEX 옆 「EXHIBIT · 도판 열람」이다.
- 창은 `IbaExhibitDialog`(지구본 창과 같은 `tl-mapmodal` 틀, iframe `?embed=1#s<n>`). `embed=1`이면 전시 페이지가 자기 상단 바를 숨긴다. iframe 안의 ESC는 같은 출처 iframe 창에 건 keydown으로 닫는다.
- 출처 표시 금지 규칙에 따라 원본의 「퍼블릭 도메인·위키미디어 커먼즈」 문장을 뺐고, 「기원전 399년」은 「399 BCE」로 고쳤다. 인물 비정·해석 문장은 원문의 유보 표현 그대로 둔다.

### 유럽·미주 고대 도판 열람 3건 — 2026-12-15

- 사용자 지시: Google Arts & Culture의 작품으로 같은 구성을 더 만든다. Arts & Culture는 **작품 고르기에만** 쓰고, 파일은 소장 기관의 공개 다운로드(Met Open Access, NGA IIIF)에서 받는다. 공개 저장소이고 화면에 출처를 쓰지 않으므로 CC0·퍼블릭 도메인만 쓴다(CC BY·비상업·권리 미표시 제외). 작품·권리·근거 목록은 `exhibits/ATTRIBUTION.md`.
- 공통 엔진: `exhibits/_shared/exhibit.js`·`exhibit.css`. 각 전시 `index.html`은 `window.EXHIBIT`(그림 1~2점, 장면 배열)만 둔다. 그림이 둘이면 아치·통로 너머 방 B가 생긴다. 깊이 지도는 쓰지 않는다(첫 전시도 D:0이라 효과가 없었다). 밝은 종이 소묘에서 주사선이 도드라져 새 전시의 주사선은 첫 전시의 절반 농도다. athens는 손대지 않았다.
- 연결: `w-greco-persian` → `thermopylae`(다비드 「테르모필레의 레오니다스」 습작), `w-athens` → `parthenon`(기퍼드 「파르테논 신전의 폐허」), `w-rome-emp` → `rome`(판니니 「고대 로마」 → 「판테온 내부」).
- 설명 근거: 파르테논·판테온은 NGA 해설, 레오니다스는 Met 작품 정보와 위키백과 항목. 「고대 로마」는 해설문을 얻지 못해 그림 속 유명 기념물·조각의 식별과 일반 사실만 적고, 주문자·인물 신원은 쓰지 않았다.
- 장면 상자는 그림 픽셀(긴 변 2000px) 기준이다. 새 전시를 만들 때는 모든 상자를 그림 위에 한꺼번에 그려 보는 임시 화면으로 위치를 확인한 뒤 지운다.

### 도판 열람 조정 — 2026-12-16

- 사용자 지시 네 가지를 반영했다. 위 2026-12-15 항목의 연결 목록보다 이 항목이 우선한다.
  1. `w-fr-liberal`(프랑스의 자유주의 운동)에 `exhibits/liberty/`(들라크루아 「민중을 이끄는 자유의 여신」)를 붙였다. 7월 혁명 `w-july`는 기록 열람이 없는 서브 노드라 그 기록을 담은 기간 노드에 연결했다.
  2. 테르모필레 전시는 메트로폴리탄의 습작 소묘 대신 루브르의 완성 유화(1814)로 바꾸고 장면을 다시 짰다.
  3. 파르테논 전시(`exhibits/parthenon/`, `w-athens`)는 삭제했다.
  4. 판니니 「판테온 내부」는 로마 전시에서 떼어 `exhibits/pantheon/`으로 만들고 `w-rome-found`(로마)에 붙였다. `w-rome-emp`(로마 제정)에는 「고대 로마」 한 점만 남는다.
- 루브르 소장 유화 두 점은 위키미디어 커먼즈의 PD-Art 촬영본을 썼다(작품 고르기만 Arts & Culture라는 원칙과 별개로, 사용자가 작품을 직접 지정했다).

### 유적 3D 도판 — 2026-12-30

- 사용자 지시로 세 유적의 3D 도판을 문명 노드의 「도판 열람」에 붙였다.
  - `w-egypt-civ`(이집트 문명) → `exhibits/giza/`, `s-mesopotamia`(메소포타미아 문명) → `exhibits/ur/`, `s-indus`(인도 문명) → `exhibits/mohenjo/`
- 세 폴더는 Mac의 작업 폴더(`pyramid`·`ziggurat`·`mohenjo`, 공개하지 않음)에서 `python3 work/blender/kit/site_put.py <날짜>`로 만든다. **`exhibits/` 안을 바로 고치면 다음에 덮인다.** 날짜는 새 파일을 받게 하는 `?v=` 값이다.
- 글을 고칠 때는 작업 폴더와 `work/blender/out/before-1230c/`의 같은 파일을 함께 고친다. 장면을 다시 만들면 뒤의 파일에서 새로 쓴다.
- 사실 점검에서 도판의 글과 교과서 기록이 다른 곳: 우르의 지구라트는 도판이 21세기 BCE(우르 제3왕조), 상세 탭의 교과서 문장이 2200 BCE경이다. 교과서 문장은 고치지 않는다.
- 화면에 출처나 정확도 표시를 넣지 않는다.

### 아테네 폴리스 3D 도판 — 2027-01-02

- 사용자 지시로 `w-athens`(아테네)의 「도판 열람」에 `exhibits/polis/`를 붙였다. 2026-12-16에 지운 것은 기퍼드의 그림 전시이며, 이 항목이 우선한다.
- 작업 폴더는 `athens`(공개하지 않음)이고 `python3 work/blender/kit/site_put.py <날짜> polis`로 옮긴다. **`exhibits/athens`는 「아테네 학당」 전시이므로 이름을 `polis`로 했다.** 폴더를 적지 않고 실행하면 giza·ur·mohenjo만 다시 만든다.
- 도판의 시점은 406 BCE 무렵이다. 교과서와 다른 곳: 반원형 돌 극장은 4세기 BCE에 완성되었으므로 원래 모습에는 비탈의 나무 의자로 나타냈다.
- 인구는 전쟁 전의 추정 범위로 적는다(전체 30만~40만, 성인 남자 시민 4만~6만). 한 값으로 줄이지 않는다. 흔히 쓰는 전체 25만~30만, 시민 3만은 주로 4세기 BCE의 추정이라 쓰지 않는다.
- 땅 높이, 골목과 집의 자리, 건물 색, 나무 극장과 무대, 아테나 프로마코스상 등은 추정이다. 화면에는 표시하지 않는다.
