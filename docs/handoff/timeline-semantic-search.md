# timeline-semantic-search

> timeline-app 연관 기록 대조(검색창 Enter) — 브라우저 안 의미 검색, multilingual-e5-small Worker + search-index.js; 데이터 크게 바꾸면 색인 재생성

On 2026-10-09 the user wanted real AI in the search box, free. Of the two options offered they chose **A, semantic search in the browser**, over B, a Gemini free tier behind a proxy.

## 2026-12-09 — 검색창 → 므네모시네 대조 창

사용자 요청: 「검색 창을 누를 시 므네모시네와의 채팅창이 플로팅 … 기록줄기의 모든 내용, 그리고 총람에 근거하여 관리국과 세계관 설정에 대해 질문하면 답변」.

- 검색창은 이제 입력칸이 아니라 단추(`.subnav__search--ask`)다. 누르거나 `/` 키를 누르면 `<MnemoChat/>`(`.mnemo`)이 왼쪽에 뜬다. 창은 `ReactDOM.createPortal`로 body에 띄워, 확대 중 머리 패널이 접혀도 남는다. Esc로 닫는다(`useEscLayer`). 예전 글자 걸러내기(입력 중 노드 강조)와 Enter 연관 기록 팝업은 없앴다.
- **답은 지어내지 않는다.** `mnemosyne-chat.js`(`window.IBA_MNEMO.ask(q)`)가 기록줄기 기록과 총람 원문에서 질문과 겹치는 문장을 골라 그대로 돌려준다(총람 제09장 MNEMOSYNE: 「찾고, 대조하고, 알린다. 쓰지 않는다」와 같다). 노드별·총람 절별로 묶어 최대 4묶음, 첫 묶음 5문장·나머지 3문장. 노드 묶음에는 「노드로 이동」, 총람 묶음에는 「총람 제n장 열기」(`iba:canon` 이벤트 → TopBar가 `D2Doc initialTab`으로 연다. 강의 모드에서는 인장 잠금과 같이 V-ER-002).
- 색인 대상: 노드 body·요약(notes)·상세(overview summary·terms·timeline), 총람 `#d2-doc` 제00~12장(제10장은 `D2_RESTRICT_RULES`로 열린 층만). **색인하지 않는 것:** lumina(왜곡 위험 보고)·risk.note·annex·research·출처 필드. `redacted` 말소 구간은 화면과 같은 규칙으로 █ 처리하고 검색 낱말에서도 뺀다. `**`·`{{a|b}}`는 걷어 낸다.
- 검색: 한글 두 글자 묶음 BM25. 질문 낱말의 조사를 떼고, 물음 말투(무엇·어떻게·일어났나…)는 빼며, 「왜→배경·원인」「결과→영향·이후」 같은 물음 낱말을 절 제목으로 넓힌다. 노드 이름·총람 장/절 제목이 질문에 있으면 가산.
- **답하지 않는 조건:** 질문 낱말의 절반 이상이 기록에 없거나, 이름이 맞지 않은 기록에서 묶음 2/3 미만·낱말 통째 일치 50% 미만이면 「본 문형 목록에 없는 요청입니다.」(총람의 므네모시네 공식 문형). 「오늘 점심 메뉴 추천」「아무거나」는 이제 답하지 않는다.
- 강의 모드: 요약의 `**강조**`는 답에서도 `b.cloze` 빈칸이 된다(누르면 열림, notesEm 재사용). 총람의 굵은 글씨는 빈칸으로 만들지 않는다. 결과 머리·무응답은 VESTIGIA 문형 V-RD-006·V-ER-001을 `VESTIGIA.text()`로 쓴다(새 대사를 짓지 않는다).
- 문장 모델(e5)은 답마다 붙는 「뜻이 가까운 기록 대조」 단추를 눌렀을 때만 돌린다(처음 1회 약 118MB). 결과는 예전 sempop 행 모양으로 붙는다.
- 시험 질문: 갑신정변의 결과 / 왜 갑신정변이 일어났나 / 발해 왜곡(위험 문장 없음) / 관리국 지부(「지부가 없다」) / 므네모시네는 무엇인가 / 제0열람실 / 몫이란 / 오늘 점심 메뉴 추천(무응답).
- 생성형 LLM(문장을 새로 짓는 방식)은 쓰지 않았다. 바꾸려면 사용자 결정이 필요하다(비용·외부 서버·기록 밖 문장 위험).

### 2026-12-09 보완 (사용자: 「API키 없이 지금 방식 유지, 므네모시네의 자연스러운 말투, 타자치는 효과, 다른 창을 띄우면 뒤로 투명하게·다시 누르면 돌아오게, 웹사이트를 끄기 전까지 이전 답변 유지」)
- 말투: `mnemoScript()`가 찾은 기록 앞뒤에 므네모시네의 이음말(「「갑신정변」 기록을 조회했습니다. 해당 항목을 원문대로 전합니다.」, 「관리국 총람 제09장 「…」 항에 다음과 같이 적혀 있습니다.」, 맺음말)을 붙인다. 질문마다 정해진 몇 문장 가운데 고른다. **기록 문장은 그대로**이고 새 사실을 넣지 않는다. 무응답은 V-ER-001 + 「기록에 남아 있는 이름이나 사건으로 다시 청구하십시오.」
- 타자 효과: 새 답만 16ms마다 3글자씩 친다(약 190자/초, 12글자마다 `sfx('key')`). 답을 누르면 끝까지 한 번에. 「노드로 이동」 단추는 그 묶음을 다 친 뒤 나온다. 강조어는 그 줄을 다 친 뒤 `notesEm`으로 바뀐다.
- 흐리기: 창 밖을 누르거나 「노드로 이동」·「총람 열기」를 누르면 `.mnemo.is-dim`(불투명도 .22, 안쪽 클릭 막음). 창을 다시 누르면 돌아온다.
- 기록 유지: `sessionStorage['iba.mnemo.log']` — 창을 닫거나 새로고침해도 남고, 탭을 닫으면 지워진다. 머리의 「기록 지움」으로 비운다.

### 2026-12-09 말투·타자 속도 재조정 (사용자: 「므네모시네 말투는 목소리만 음산하지 말투는 너무 차갑지 않게 … 앞뒤 말고 전체에 므네모시네 말투 … 므네모시네가 설명해 주는 것처럼. ~하십시오 말고. 관내 방송 말투가 므네모시네 말투다」, 「타자 너무 빠르다」)
- 말투 기준 = 관내 방송(V-BC)의 담담한 합니다체 평서문(「원인은 확인되지 않았습니다.」). 차갑게 명령하지 않고, **「~하십시오」를 쓰지 않는다**(「다시 물어 주시면 찾아보겠습니다.」).
- 답 전체를 므네모시네가 설명한다: 머리말 → 묶음 소개 → **기록 줄마다 앞에 해설 한 줄**(`mnemoNarr()`, `li.mnemo__say`) → 맺음말. 해설은 줄의 종류만 보고 고른다 — 연표(연도 — …)「연표에는 이렇게 남아 있습니다.」, 용어(이름 — 뜻)「용어 풀이가 남아 있습니다.」, 정리 항목은 머리말 낱말로 배경·전개·결과·한계·목적·성격·결성을 가려 「배경부터 전해 드리겠습니다.」 등, 본문 문장「본문에 적힌 문장입니다.」. 연표가 이어지면 해설을 줄인다. 총람 묶음은 두 줄마다 한 번만 잇는다.
- 기록 줄은 그대로 `notesEm`을 거친다(강의 모드 빈칸 유지). 해설에는 기록 내용·새 사실을 넣지 않으며 조사는 가변 낱말 뒤에 붙이지 않는다. 해설 문장은 VESTIGIA 목록·관내 음성에 넣지 않는다(음성은 V-BC 51개만).
- 첫 안내도 므네모시네 말투로 바꿨다: 「므네모시네입니다. 기록줄기의 기록과 관리국 총람을 대조해 드립니다. 기록에 적힌 문장은 고치지 않고 그대로 전하며, 그 사이를 제가 이어 설명합니다.」 뜻이 가까운 기록 결과·없음 문구도 같은 말투.
- 타자: 한 글자씩 약 26ms, 쉼표 0.09초, 문장 끝 0.24초, 해설·기록 한 줄 끝 0.36초(`mnemoFlat()`이 이어 붙인 글로 판단). 3글자마다 `sfx('key')`. 실측 약 3초에 70자(이전 약 190자/초). 답을 누르면 끝까지 한 번에, 저장된 이전 답은 다시 치지 않는다.

## 이전 방식 (2026-10-09 ~ 2026-12-08)

**How it worked:**
- The search box (`.subnav__search`) filtered by keyword as you typed. **Enter** opened `<SemanticPop/>` (`.sempop`) with up to 6 related records, each showing RO code, year, label and a 1–5 relevance bar.
- Clicking a result clears the query, turns its track on and calls `window.__tmbJumpToNode(id)`, which focuses the track and selects the node.
- The placeholder is 「검색 · ⏎ 연관 대조」. Longer text clips at 1280.

**Files** (all whitelisted in `.gitignore`):
- `semantic-worker.js`
  - A module Worker that imports `@huggingface/transformers@3.5.1` from jsdelivr and runs `Xenova/multilingual-e5-small` with dtype q8. The model is about 118MB, downloaded from Hugging Face once and kept in the browser cache.
  - Messages are processed **serially**. Concurrent runs hung the ONNX session.
- `semantic-search.js` provides `window.IBA_SEMANTIC`: `ensure` / `search` / `docText` / `buildIndex`, plus the `iba:semantic` event.
  - Scores are z-scores across all records, with a lexical boost (label match +1.5, label token +0.8, body token +0.4). Results need z ≥ 2.0.
- `search-index.js` holds the precomputed int8 vectors and an FNV hash of each record's text.
  - At runtime, records whose hash mismatches are re-embedded on the fly (~0.3 s each in the Worker).
  - After big data changes, rebuild it: run `await IBA_SEMANTIC.buildIndex()` in the console (about 90 s) and save the returned string as `search-index.js`.
  - After rebuilding, bump the default `IBA_SEARCH_INDEX_VER` in semantic-search.js (browser cache) and the script `?v=`. It was rebuilt on 2026-10-09 with 296 records after the 삼국 시대 nodes.
  - Saving trick used: a one-shot local python POST receiver on port 5599 ((old session scratchpad, gone) `recv_server.py`), run with run_in_background.

**Testing notes:**
- The browser pane often reports `visibilityState: hidden`. Then rAF and CSS animations stall and screenshots are stale, but Worker and timer code still runs, so verify through the DOM.
- At 1280×800 with a track focused, or in lecture mode, the subnav collapses (tl-tight), so the search box isn't visible. That is existing behaviour.
- The `__enter()` helper in `localStorage.__h` now fills the approval-code boxes (RS-26-20301-SIT) and submits them.

**Limits to remember:**
- Junk queries such as 「오늘 점심 메뉴」 still return weak matches.
- Results only point to existing records; nothing is generated, which fits the no-guessing rule.

Related: [timeline-history-data-rules](timeline-history-data-rules.md) [timeline-dendro-canon](timeline-dendro-canon.md) [timeline-ui-conventions](timeline-ui-conventions.md)

### 2026-12-09 일반 대화 응답
- 사용자 결정: 므네모시네가 「안녕하세요」「당신은 누구입니까」 같은 일반 대화에도 답한다.
- `index.html`의 `MNEMO_SMALL`·`mnemoSmall()`이 발화 전체가 인사·정체·이름·기계 여부·도움말·감사·작별·안부일 때만 답한다. 인사 뒤에 질문이 붙으면 인사 한 줄 뒤에 나머지를 그대로 조회한다.
- 답은 총람 MNEMOSYNE 항의 범위(찾고·대조하고·알린다, 쓰지 않는다, 정체는 알 수 없다) 안에서만 쓰고 새 설정을 만들지 않는다. 「누구」 질문에는 자기소개 뒤에 총람 MNEMOSYNE 항을 그대로 붙인다.
- VESTIGIA 문형·관내 방송 음성에는 넣지 않는다. 일반 대화 답에는 「뜻이 가까운 기록 대조」 버튼을 띄우지 않는다. 그 밖의 말은 지금처럼 V-ER-001.
