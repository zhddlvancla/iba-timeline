"""TIMELINE_DB 레코드의 한 필드를 JSON 값으로 통째로 넣거나 바꾼다 (두 파일 모두). JSON은 JS에서도 그대로 유효하다.

    import sys; sys.path.insert(0, 'tools')
    from rec_json import set_field, get_field
    set_field('k-balhae', 'annex', [...])           # 없으면 레코드 끝에 추가, 있으면 교체
"""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tl import FILES, read, write, rec_bounds, match_close


def _js(v, ind=4):
    s = json.dumps(v, ensure_ascii=False, indent=2)
    return s.replace('\n', '\n' + ' ' * ind)


def _set(txt, node, key, value):
    s, e = rec_bounds(txt, node); seg = txt[s:e]
    m = re.search(r"\n    %s: ([\[{])" % re.escape(key), seg)
    lit = _js(value)
    if m:
        j = s + m.end() - 1
        k = match_close(txt, j, m.group(1), ']' if m.group(1) == '[' else '}')
        return txt[:j] + lit + txt[k + 1:]
    k = seg.rfind('\n  }')
    return txt[:s] + seg[:k].rstrip().rstrip(',') + ",\n    %s: %s" % (key, lit) + seg[k:] + txt[e:]


def set_fields(changes):
    """changes = [(node, key, value), ...] — 두 파일에 한 번에 쓴다"""
    for f in FILES:
        txt = read(f)
        for node, key, value in changes:
            txt = _set(txt, node, key, value)
        write(f, txt)


def set_field(node, key, value): set_fields([(node, key, value)])
