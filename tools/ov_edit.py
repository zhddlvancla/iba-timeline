"""상세 탭(overview.terms · overview.timeline) 보강 도구 — 두 파일(index.html, timeline-content.js)에 똑같이 쓴다.

    import sys; sys.path.insert(0, 'tools')
    from ov_edit import *
    term('k-goryeo', '전시과', '관리에게 관품에 따라 전지와 시지의 수조권을 지급한 제도.')
    tl('k-goryeo', 976, '시정 전시과 실시')
    write()
기존 항목은 지우거나 고치지 않는다. 같은 label(공백 무시)의 용어, 같은 해·같은 label의 연표 항목은 건너뛴다.
연표는 연도 순서를 유지해 끼워 넣는다. 음수 연도는 BCE.
"""
import copy, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tl import FILES, read, write as _write, rec_bounds, match_close
from dump_db import load

DB = load()['db']
CH = {}
SKIP = []


def _ov(node):
    if node not in CH:
        CH[node] = copy.deepcopy(DB[node].get('overview') or {})
        CH[node].setdefault('terms', []); CH[node].setdefault('timeline', [])
    return CH[node]


def _n(s): return re.sub(r'[\s·()「」『』]', '', s)


def term(node, label, d):
    o = _ov(node)
    if any(_n(t['label']) == _n(label) for t in o['terms']): SKIP.append((node, label)); return
    o['terms'].append({'label': label, 'def': d})


def tl(node, y, label, yl=None):
    """y: 배치용 정수 연도(정확한 해가 없으면 근사 위치만, 화면에는 yl을 보인다). yl: 화면 표기(예: '2세기')."""
    o = _ov(node); L = o['timeline']
    if any(_n(e['label']).lstrip('◆') == _n(label) for e in L): SKIP.append((node, y, label)); return
    i = len(L)
    for k, e in enumerate(L):
        if isinstance(e.get('y'), (int, float)) and e['y'] > y: i = k; break
    e = {'y': y, 'label': label}
    if yl: e['yl'] = yl
    L.insert(i, e)


def sort_tl(node):
    """연표를 연도순으로 안정 정렬한다. y가 없는 항목은 바로 앞 항목의 자리를 따른다."""
    L = _ov(node)['timeline']; key = []; last = -10**9
    for e in L:
        if isinstance(e.get('y'), (int, float)): last = e['y']
        key.append(last)
    L[:] = [e for _, e in sorted(zip(key, L), key=lambda p: p[0])]


def _q(s): return "'" + s.replace('\\', '\\\\').replace("'", "\\'") + "'"


def _arr(key, items, ind):
    if key == 'terms': rows = ["{ label: %s, def: %s }" % (_q(t['label']), _q(t['def'])) for t in items]
    else:
        rows = []
        for e in items:
            extra = ''.join(", %s: %s" % (k, _q(v) if isinstance(v, str) else repr(v)) for k, v in e.items() if k not in ('y', 'label'))
            head = ("y: %s, " % e['y']) if 'y' in e else ''
            rows.append("{ %slabel: %s%s }" % (head, _q(e['label']), extra))
    if not rows: return "%s: []" % key
    return "%s: [\n%s\n%s]" % (key, ',\n'.join(' ' * (ind + 2) + r for r in rows), ' ' * ind)


def _put(txt, node, key, items):
    s, e = rec_bounds(txt, node)
    m = re.search(r'\n\s+"?overview"?: \{', txt[s:e])
    assert m, (node, 'overview 없음')
    ob = s + m.end() - 1; oc = match_close(txt, ob, '{', '}')
    m2 = re.search(r'\n(\s+)"?%s"?: \[' % key, txt[ob:oc])
    if m2:
        a = ob + m2.start() + 1; ind = len(m2.group(1)); b = match_close(txt, ob + m2.end() - 1) + 1
        return txt[:a] + ' ' * ind + _arr(key, items, ind) + txt[b:]
    # 키가 없으면 overview 끝에 붙인다
    j = oc
    while txt[j - 1] in ' \n': j -= 1
    sep = '' if txt[j - 1] in '{,' else ','
    return txt[:j] + sep + '\n      ' + _arr(key, items, 6) + txt[j:]


def write():
    for f in FILES:
        txt = read(f)
        for node, o in CH.items():
            for key in ('terms', 'timeline'):
                if o[key] != (DB[node].get('overview') or {}).get(key, []):
                    txt = _put(txt, node, key, o[key])
        _write(f, txt)
    print('overview 보강 노드', len(CH), '/ 중복이라 건너뜀', len(SKIP))
