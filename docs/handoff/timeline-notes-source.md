# timeline-notes-source

> 한국 줄기 정리 탭의 원본은 iCloud 넘버스 파일 「수능 한국사 연표 정리(2022 개정 작업).numbers」. 내용이 텍스트 상자에 있어 CSV로는 비고, AppleScript로 text items를 뽑아야 함

The 정리 (notes) tab for Korea nodes comes from the user's Numbers file:
비공개 iCloud 자료 폴더 안의 `넘버스/한국사/수능 한국사 연표 정리(2022 개정 작업).numbers`. 개인 폴더 경로는 공개 저장소에 기록하지 않는다.

- The file has 13 sheets, from 선사 to 민주주의.
- The content sits in **text boxes over an empty table**. A CSV export only gives the table headers.
- To extract it: open the document via AppleScript (`tell application "Numbers"`). For each sheet, read the `text items` (`object text`, `position`, `width`) and the table column widths. Then close the document with `saving no`.
  - Indentation is lost, so the heading/child hierarchy has to be judged by hand.
  - Many boxes are duplicated, so dedupe them.
- In the source, `[x]` means emphasis. Convert it to `**x**` in notes.

**Done 2026-10-11:**
- 131 Korea main nodes were filled. Notes format: `{ head, list:[str | {t, sub}] }`.
- Nodes that already had notes from the same file were left alone: the governments, the 1945–48 nodes, and 발해.
- Still empty: 관동 대지진 and 여수·순천 10·19 사건. The file has no content for them.

Related: [timeline-node-standard](timeline-node-standard.md)

**World tracks (2026-10-27):** 정리 for west/eastasia/westasia main + period nodes comes from `넘버스/세계사/세계사 연표(수능특강+천재교육)` (PDF + .numbers). Use `pdftotext -raw` of the PDF: topic blocks are complete there but titles sit apart from their content and the 고대 columns wrap mid-word. Prefer the Numbers text-box line when it is a longer version of the same line, because the PDF clips some line ends. 140 nodes were filled with the file's wording only, keeping its headings (一./I./1.). The 48 ancient nodes that already had notes were left alone. The file has no content for 구석기·신석기 (west and westasia), 촐라, 응우옌, 베트남 민주 공화국, 인도·파키스탄 분리 독립, 이스라엘, 오슬로, 시리아, or 우크라이나, so those stay empty.

## 요약 탭 구분점 재구성 (2026-12-01)

사용자 요청: “구분점과 하위 구분점을 제대로 분류하여 전체적으로 다시 정리”. 규칙은 사용자가 시범 5개 노드를 보고 승인했다.

1. 3단계: 섹션 머리(큰 주제) → ◆ 구분점 → · 하위 구분점.
2. 한 섹션 안에 ◆ 항목과 일반 줄(-)을 섞지 않는다. ‘라벨: 내용’(또는 ‘라벨 — 내용’) 줄은 ◆라벨 / ·내용으로 나눈다.
3. 라벨 없는 줄이 ◆ 사이에 끼면 짧은 분류 라벨(◆배경·◆전개·◆결과·◆사회 등)을 붙여 묶는다.
4. 잘못 놓인 항목은 제자리로 옮기고 배경 → 전개 → 결과 순서로 둔다. 같은 노드 안의 중복은 합친다.
5. 교과서 문장 자체는 바꾸지 않는다. `**강조**`, `{{a|b}}` 표기를 유지한다.
6. 라벨이 거의 없는 순수 서술형 섹션(일반 줄만 있는 섹션)은 그대로 둔다. 문단형 `{ head, body }` 섹션도 그대로다.

결과: 353개 노드 중 268개 재구성, 85개는 이미 규칙에 맞아 유지. 전 노드에서 ◆와 일반 줄이 섞인 섹션 0, 하위 항목 없는 ◆ 0.
검사: `python3 tools/audit_notes_struct.py <재구성 직전 커밋>` → 빠짐 0이어야 한다. 기존 `tools/audit_notes.py`의 ‘원문과 글자가 다른 문장’ 건수는 줄 분리 때문에 늘어나는 것이 정상이다(비교 기준이 바뀐 것).
알려진 원자료 특이점(손대지 않음): `w-macedonia`의 “BC.338” 표기와 섹션 순서.
