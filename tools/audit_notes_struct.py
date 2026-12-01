"""요약 탭 재구성 검사 — 구분점·하위 구분점을 다시 나눈 뒤에도 기준 커밋의 요약 내용이 빠짐없이 남았는지 확인한다.

    python3 tools/audit_notes_struct.py            # 기준: HEAD
    python3 tools/audit_notes_struct.py <commit>   # 예: 재구성 직전 커밋

‘라벨: 내용’을 ◆라벨 / ·내용으로 나누거나, 항목을 다른 구분점 아래로 옮기거나, 같은 노드 안의 중복 문장을 하나로 합친 것은
정상이다. 같은 노드의 새 요약 어디에도 내용이 없으면 ‘빠짐’으로 보고한다. 공백·**강조**·쌍점은 비교에서 무시한다.
"""
import os, re, subprocess, sys, tempfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dump_db import load, ROOT

ref = sys.argv[1] if len(sys.argv) > 1 else 'HEAD'
src = subprocess.run(['git', '-C', ROOT, 'show', ref + ':timeline-content.js'], capture_output=True, text=True, check=True).stdout
with tempfile.NamedTemporaryFile('w', suffix='.js', delete=False, encoding='utf-8') as t: t.write(src)
old = load(t.name)['db']; cur = load()['db']; os.unlink(t.name)


def strs(n):
    out = []
    for s in (n or {}).get('sections', []):
        if s.get('head'): out.append(s['head'])
        if s.get('body'): out.append(s['body'])
        for x in s.get('list', []) or []:
            if isinstance(x, str): out.append(x)
            else: out.append(x['t']); out.extend(x.get('sub', []))
    return out


norm = lambda s: re.sub(r'[\s:：*]', '', s)
tot = dict(same=0, moved=0, lost=0); lost = []; changed = 0
for k, r in old.items():
    a = strs(r.get('notes')); b = strs((cur.get(k) or {}).get('notes'))
    if a == b: tot['same'] += len(a); continue
    changed += 1
    flat = norm(''.join(b)); pieces = [norm(x) for x in b]
    for t in a:
        n = norm(t)
        if not n or n in flat: tot['same'] += 1; continue
        # 라벨과 내용이 갈라져 다른 자리에 있는 경우: 쌍점·대시 앞뒤 조각이 각각 남아 있으면 이동
        parts = [norm(p) for p in re.split(r'[:：]| — ', t, maxsplit=1)]
        if all(p and p in flat for p in parts): tot['moved'] += 1; continue
        tot['lost'] += 1; lost.append((k, t))
print('재구성된 노드:', changed, '| 그대로·분리 보존:', tot['same'], '| 이동 보존:', tot['moved'], '| 빠짐:', tot['lost'])
for k, t in lost: print('  빠짐', k, '|', t[:120])
