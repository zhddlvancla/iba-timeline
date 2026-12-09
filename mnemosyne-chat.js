/* ============================================================================
 * MNEMOSYNE 대조 — 검색창 채팅의 답변 엔진 (window.IBA_MNEMO)
 * ============================================================================
 * 문장을 지어내지 않는다. 기록줄기 기록(TIMELINE_DATA·TIMELINE_DB)과 관리국 총람(#d2-doc)에서
 * 질문과 겹치는 문장을 찾아 원문 그대로 돌려준다(총람 제09장 MNEMOSYNE — 「찾고, 대조하고, 알린다. 쓰지 않는다」).
 *
 *   IBA_MNEMO.ask(q) → { groups:[{ kind:'node'|'canon', id?, tab?, title, meta, lines:[문자열] }], tokens }
 *                       groups가 비면 「본 문형 목록에 없는 요청입니다.」로 답한다
 *
 * 색인 대상 — 노드: body · 요약(notes) · 상세(overview: summary·terms·timeline)
 *             총람: 제00~12장 본문(제10장은 D2_RESTRICT_RULES로 열린 층만)
 * 색인하지 않는 것 — 왜곡 위험 보고(lumina)·위험 노트(risk.note)·부속 자료(annex)·연구원 기록(research)·출처 필드
 * 검색 — 글자 두 개 묶음(bigram) BM25. 노드 이름·총람 절 제목이 질문에 들어 있으면 가산한다.
 * ========================================================================== */
(function () {
  'use strict';

  /* ── 글 다듬기 ── */
  function clean(s) {
    return String(s == null ? '' : s)
      .replace(/\{\{([^|}]*)\|[^}]*\}\}/g, '$1')
      .replace(/\{\{([^}]*)\}\}/g, '$1')
      .replace(/<[^>]+>/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }
  /* 강조 표시(**)는 답에 남겨 강의 모드에서 빈칸이 되게 한다. 찾기·제목에는 걷어 낸 글을 쓴다 */
  function plain(s) { return clean(s).replace(/\*\*/g, ''); }
  function yearText(y) {
    if (typeof y !== 'number') return String(y || '');
    return y < 0 ? (-y) + ' BCE' : y + ' CE';
  }

  /* ── 토큰 — 한글은 두 글자 묶음, 영문·숫자는 단어 ── */
  var HANGUL = /[가-힣]/;
  /* 질문 말투에서 생기는 묶음은 뺀다 */
  var STOP = {};
  ['무엇', '엇인', '인가', '인지', '어떻', '떻게', '알려', '려줘', '려주', '주세', '세요', '설명', '명해', '대해', '해서',
   '해줘', '이야', '니까', '습니', '나요', '는가', '었나', '었는', '했나', '했는', '하는', '있나', '있는', '누구', '언제',
   '어디', '디서', '왜곡', '말해', '궁금', '금해', '좀더', '자세', '세히', '뭐야', '뭔가', '어느', '느것', '무슨', '이란',
   '란무', '이었', '였나', '되었', '었다', '한다', '하다', '되나', '의미', '미는',
   '일어', '어났', '어난', '났나', '났는', '났어', '났을', '생겼', '겼나', '했어', '했을', '하나', '되는', '됐나'
  ].forEach(function (w) { STOP[w] = 1; });
  /* '왜곡'·'의미' 같은 낱말 자체는 질문의 뜻일 수 있으나, 위험 보고를 색인하지 않으므로 묶음에서 뺀다 */

  /* 질문 낱말 끝의 조사를 한 번 뗀다 (갑신정변의 → 갑신정변, 결과는 → 결과) */
  var JOSA = /(에서는|에서|으로|이란|에게|와의|과의|이다|은|는|이|가|을|를|의|에|와|과|도|로|란|야)$/;
  /* 질문에 흔한 물음 낱말 — 기록의 절 제목(배경·영향·전개…)으로도 찾는다 */
  var ALIAS = {
    '결과': ['영향', '이후'], '원인': ['배경', '계기'], '배경': ['원인', '계기'], '계기': ['배경'],
    '영향': ['결과', '의의'], '의의': ['영향', '한계'], '과정': ['전개'], '전개': ['과정'], '내용': ['개혁', '정책']
  };

  /* 물음 낱말 — 낱말 자체는 찾지 않고 뜻만 넘긴다(왜 → 배경·원인) */
  var QWORD = { '왜': 1, '어떻게': 1, '무엇': 1, '누구': 1, '언제': 1, '어디': 1, '뭐': 1 };
  ALIAS['왜'] = ['배경', '원인'];

  function tokens(s, forQuery) {
    var out = [];
    var runs = String(s).toLowerCase().match(/[가-힣]+|[a-z0-9]+/g) || [];
    if (forQuery) {
      runs = runs.map(function (r) { return (HANGUL.test(r) && r.length > 2) ? r.replace(JOSA, '') : r; });
      runs.slice().forEach(function (r) { (ALIAS[r] || []).forEach(function (a) { runs.push(a); }); });
      runs = runs.filter(function (r) { return !QWORD[r]; });
    }
    runs.forEach(function (r) {
      if (HANGUL.test(r)) {
        if (r.length === 1) { out.push(r); return; }   // 몫·집 같은 한 글자 낱말
        for (var i = 0; i < r.length - 1; i++) {
          var b = r.slice(i, i + 2);
          if (forQuery && STOP[b]) continue;
          out.push(b);
        }
      } else if (r.length >= 2 || /\d/.test(r)) {
        out.push(r);
      }
    });
    return out;
  }

  /* ── 색인 ── */
  var IDX = null;   // { P:[passage], df:{}, avg, N }

  function addPassage(list, doc, text, ctx) {
    text = clean(text);
    var pt = text.replace(/\*\*/g, '');
    if (!pt || pt.length < 2) return;
    var tk = tokens(pt + ' ' + plain(ctx || ''), false);
    if (!tk.length) return;
    var tf = {};
    tk.forEach(function (t) { tf[t] = (tf[t] || 0) + 1; });
    list.push({ doc: doc, text: text, plain: pt, tf: tf, len: tk.length, ord: list.length });
  }

  function buildNodes(P, docs) {
    var D = window.TIMELINE_DATA, DB = window.TIMELINE_DB || {};
    if (!D || !D.events) return;
    D.events.forEach(function (e) {
      var r = DB[e.id] || {};
      var key = 'n:' + e.id;
      /* 말소 구간(redacted)은 화면처럼 가린다 — 제1종은 부속 자료가 등재되면 걷힌다 */
      var annexN = (r.annex || []).filter(function (a) { return a && a.type !== '제한'; }).length;
      var hide = (r.redacted || []).filter(function (x) { return x && x.text && (x.kind === 2 || !annexN); }).map(function (x) { return plain(x.text); });
      var add = function (list, k, text, ctx) {
        text = clean(text);
        hide.forEach(function (h) { text = text.split(h).join(h.replace(/\S/g, '█')); });
        addPassage(list, k, text, ctx);
      };
      var yl = e.yearLabel || yearText(e.year);
      docs[key] = { kind: 'node', id: e.id, title: plain(e.label), meta: [e.state, yl].filter(Boolean).join(' · '),
                    names: [plain(e.label).replace(/\s*[(（].*$/, '').replace(/\s/g, '')] };
      if (e.body) clean(e.body).split(/(?<=[.。])\s+/).forEach(function (s) { add(P, key, s); });
      var n = r.notes;
      if (n) {
        if (n.summary) add(P, key, n.summary);
        (n.sections || []).forEach(function (sec) {
          var head = plain(sec.head || '');
          if (sec.body) add(P, key, (head ? head + ' — ' : '') + sec.body, '');
          (sec.list || []).forEach(function (it) {
            if (typeof it === 'string') { add(P, key, it, head); return; }
            if (!it) return;
            var subs = (it.sub || []).map(clean).filter(Boolean);
            add(P, key, clean(it.t) + (subs.length ? ' — ' + subs.join(' / ') : ''), head);
          });
        });
      }
      var o = r.overview;
      if (o) {
        if (o.summary) add(P, key, o.summary);
        (o.terms || []).forEach(function (t) { if (t) add(P, key, clean(t.label) + ' — ' + clean(t.def)); });
        (o.timeline || []).forEach(function (t) {
          if (t) add(P, key, (t.yl || (t.y != null ? yearText(t.y) : '')) + ' — ' + clean(t.label));
        });
      }
    });
  }

  function layerOpen(n) {
    var rules = window.D2_RESTRICT_RULES;
    if (!rules || !rules[n]) return false;
    try {
      for (var i = 1; i <= n; i++) {
        if (!rules[i] || !rules[i]({ seenTabs: new Set(), readLayers: new Set(), now: new Date() })) return false;
      }
      return true;
    } catch (e) { return false; }
  }

  function buildCanon(P, docs) {
    var el = document.getElementById('d2-doc');
    if (!el) return;
    var lines = el.textContent.split('\n');
    var ch = null, chTitle = '', h2 = '', h3 = '', inFence = false, skip = false, key = null;
    function open() {
      var path = [h2, h3].filter(Boolean).join(' › ');
      key = 'c:' + ch + '|' + path;
      if (!docs[key]) {
        docs[key] = { kind: 'canon', tab: ch, title: chTitle + (path ? ' › ' + path : ''), meta: '관리국 총람',
                      names: [chTitle.replace(/^제\d\d장 · /, ''), h2, h3].map(function (x) { return String(x || '').replace(/\s/g, ''); }) };
      }
    }
    lines.forEach(function (raw) {
      var line = raw.replace(/\s+$/, '');
      if (/^```/.test(line)) { inFence = !inFence; return; }
      var m;
      if (!inFence && (m = line.match(/^# 제(\d\d)장 · (.+)$/))) {
        ch = m[1]; chTitle = '제' + m[1] + '장 · ' + m[2].trim(); h2 = ''; h3 = ''; skip = false; open(); return;
      }
      if (!inFence && /^# /.test(line)) { ch = null; return; }   // 표지·열람 종료
      if (!ch) return;
      if (!inFence && (m = line.match(/^## (.+)$/))) {
        h2 = m[1].trim(); h3 = '';
        var lm = h2.match(/^제한 열람 제(\d)층/);
        skip = ch === '10' && !!lm && !layerOpen(+lm[1]);
        open(); return;
      }
      if (!inFence && (m = line.match(/^###+ (.+)$/))) { h3 = m[1].trim(); open(); return; }
      if (skip) return;
      var t = line.trim();
      if (!t || /^-{3,}$/.test(t) || /^\|[\s:|-]+\|$/.test(t) || /^!\[/.test(t)) return;
      if (/^\|/.test(t)) {
        t = t.replace(/^\||\|$/g, '').split('|').map(function (c) { return c.trim(); }).filter(Boolean).join(' — ');
      }
      t = t.replace(/^>\s?/, '').replace(/^[-*]\s+/, '').replace(/^\d+\.\s+/, '');
      if (inFence) t = t.replace(/[│┃┌┐└┘├┤┬┴┼]/g, ' ').replace(/─{2,}/g, ' ').replace(/^[\s—-]+|[\s—-]+$/g, '').replace(/\s{2,}/g, ' — ');
      addPassage(P, key, t.replace(/\*\*/g, ""), h3 || h2);   // 총람의 굵은 글씨는 빈칸이 아니다
    });
  }

  function build() {
    if (IDX) return IDX;
    var P = [], docs = {};
    buildNodes(P, docs);
    buildCanon(P, docs);
    var df = {}, total = 0;
    P.forEach(function (p) { total += p.len; for (var t in p.tf) df[t] = (df[t] || 0) + 1; });
    IDX = { P: P, docs: docs, df: df, N: P.length, avg: total / Math.max(1, P.length) };
    return IDX;
  }

  /* ── 대조 ── */
  var K1 = 1.2, B = 0.6;

  function ask(q) {
    var I = build();
    var qt = tokens(q, true);
    var uniq = [];
    qt.forEach(function (t) { if (uniq.indexOf(t) < 0 && I.df[t]) uniq.push(t); });
    var known = uniq.length, asked = qt.filter(function (t, i) { return qt.indexOf(t) === i; }).length;
    if (!known || known / Math.max(1, asked) < 0.5) return { groups: [], tokens: qt };   // 기록에 없는 낱말이 절반을 넘으면 답하지 않는다

    var idf = {};
    uniq.forEach(function (t) { idf[t] = Math.log(1 + (I.N - I.df[t] + 0.5) / (I.df[t] + 0.5)); });
    var qflat = String(q).replace(/\s/g, '').toLowerCase();
    /* 질문의 뜻 낱말 — 띄어쓰기 단위, 조사를 떼고 물음 말투만으로 된 낱말은 뺀다 */
    var words = String(q).toLowerCase().split(/\s+/).map(function (w) {
      w = w.replace(/[^가-힣a-z0-9·]/g, '');
      return (/[가-힣]/.test(w) && w.length > 2) ? w.replace(JOSA, '') : w;
    }).filter(function (w) { return !QWORD[w] && (w.length >= 2 || /[가-힣]/.test(w)) && tokens(w, true).length > 0; });
    var wordLen = words.reduce(function (a, w) { return a + w.length; }, 0);

    var byDoc = {};
    I.P.forEach(function (p) {
      var s = 0, hit = 0;
      for (var i = 0; i < uniq.length; i++) {
        var f = p.tf[uniq[i]];
        if (!f) continue;
        hit++;
        s += idf[uniq[i]] * (f * (K1 + 1)) / (f + K1 * (1 - B + B * p.len / I.avg));
      }
      if (!s) return;
      var d = byDoc[p.doc] || (byDoc[p.doc] = { key: p.doc, rows: [], cover: {} });
      d.rows.push({ p: p, s: s });
      for (var j = 0; j < uniq.length; j++) if (p.tf[uniq[j]]) d.cover[uniq[j]] = 1;
    });

    var docs = Object.keys(byDoc).map(function (k) {
      var d = byDoc[k], meta = I.docs[k];
      d.rows.sort(function (a, b) { return b.s - a.s; });
      var top = d.rows.slice(0, 4);
      var score = top[0].s + 0.25 * top.slice(1).reduce(function (a, r) { return a + r.s; }, 0);
      var cover = Object.keys(d.cover).length / Math.max(uniq.length, asked);   // 기록에 없는 질문 낱말도 분모에 넣는다
      score *= 0.4 + cover;
      /* 노드 이름·총람 절 제목이 질문에 그대로 들어 있으면 그 기록을 먼저 */
      var named = [];
      (meta.names || []).forEach(function (nm) {
        nm = nm.toLowerCase().replace(/[·—›()]/g, '');
        if (nm.length >= 2 && qflat.indexOf(nm) >= 0) named.push(nm);
      });
      if (named.length) score *= 2.2;
      if (meta.kind === 'canon' && named.indexOf(String(meta.names[0] || '').toLowerCase().replace(/[·—›()]/g, '')) >= 0) score *= 1.3;   // 장 제목이 맞으면 그 장을 먼저
      d.named = named.length > 0;
      /* 이름이 맞은 기록 안에서는 이름 말고 남은 낱말(결과·원인 등)이 든 문장을 먼저 고른다 */
      var nameTk = {};
      named.forEach(function (nm) { tokens(nm, true).forEach(function (t) { nameTk[t] = 1; }); });
      var rest = uniq.filter(function (t) { return !nameTk[t]; });
      if (named.length && rest.length) {
        d.rows.forEach(function (r) {
          var x = 0;
          rest.forEach(function (t) { if (r.p.tf[t]) x += idf[t]; });
          r.s = r.s * 0.3 + x;
        });
        d.rows.sort(function (a, b) { return b.s - a.s; });
      }
      /* 낱말이 기록에 통째로 들어 있는 비율 — 글자 묶음만 우연히 겹친 질문(「아무거나」 등)을 거른다 */
      var body = (meta.title + ' ' + d.rows.map(function (r) { return r.p.plain; }).join(' ')).toLowerCase().replace(/\s/g, '');
      var wl = 0;
      words.forEach(function (w) { if (body.indexOf(w) >= 0) wl += w.length; });
      d.wordCover = wordLen ? wl / wordLen : 0;
      d.score = score; d.coverN = cover; d.meta = meta;
      return d;
    }).sort(function (a, b) { return b.score - a.score; });

    /* 이름이 맞지 않은 기록은 질문 낱말의 2/3 이상이 들어 있어야 답으로 친다 */
    docs = docs.filter(function (d) { return d.coverN >= (d.named ? 0.5 : 0.66) && d.wordCover >= 0.5; });
    if (!docs.length) return { groups: [], tokens: qt };
    var best = docs[0].score;
    var groups = [];
    for (var i = 0; i < docs.length && groups.length < 4; i++) {
      var d = docs[i];
      if (d.score < best * 0.45) continue;
      var lim = groups.length ? 3 : 5;
      var rows = d.rows.filter(function (r) { return r.s >= d.rows[0].s * 0.35; }).slice(0, lim);
      rows.sort(function (a, b) { return a.p.ord - b.p.ord; });   // 원래 순서대로 읽히게
      var seen = {}, lines = [];
      rows.forEach(function (r) { if (!seen[r.p.plain]) { seen[r.p.plain] = 1; lines.push(r.p.text); } });   // 줄에는 ** 강조 표시가 남아 있다
      groups.push({ kind: d.meta.kind, id: d.meta.id, tab: d.meta.tab, title: d.meta.title, meta: d.meta.meta, lines: lines });
    }
    return { groups: groups, tokens: qt };
  }

  window.IBA_MNEMO = { ask: ask, build: build, _tokens: tokens };
})();
