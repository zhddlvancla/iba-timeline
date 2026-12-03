"""상기 작전 보고 등재 — 학생(연구원)이 낸 보고 중 교사(평가관)가 통과시킨 것을 해당 노드의 db.research 끝에 쌓는다.

    python3 tools/add_report.py reports.json
reports.json = [
  { "node": "k-gojoseon", "code": "RS-26-20301-SIT", "date": "2026-12-10", "op": "OP-0001",
    "body": "덧쓰인 서술: … / 원본: … / 차이: … / 결과: 상기됨" }
]
- code 는 학생이 사이트에 접속할 때 입력한 등록 코드. 실명은 넣지 않는다.
- 같은 node·code·date·body 가 이미 있으면 건너뛴다(중복 등재 방지).
- 탭은 대응요원 접속에서만 보인다.
"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dump_db import load
from rec_json import set_fields

reps = json.load(open(sys.argv[1], encoding='utf-8'))
db = load()['db']
cur = {}
for r in reps:
    n = r['node']
    assert n in db, '없는 노드: ' + n
    L = cur.setdefault(n, list(db[n].get('research') or []))
    item = {'type': '작전 보고', 'op': r.get('op', ''), 'author_code': r['code'], 'year': r.get('date', ''), 'body': r['body']}
    if any(x.get('author_code') == item['author_code'] and x.get('year') == item['year'] and x.get('body') == item['body'] for x in L):
        continue
    L.append(item)
set_fields([(n, 'research', L) for n, L in cur.items()])
print('등재 노드', len(cur), '· 보고', sum(len(v) for v in cur.values()), '건(누적)')
