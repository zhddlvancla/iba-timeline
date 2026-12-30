/* 건축물 데이터. 크기, 형태, 설명 글, 카메라 위치가 모두 여기 있다.
   아래 숫자는 모두 미터이고, 화면에서는 K배로 키워 쓴다.
   좌표: x = 남동쪽(긴 변), y = 위, z = 남서쪽, 원점 = 첫째 단 밑면의 중심. 계단은 북동쪽(-z)에 있다.
   치수는 Woolley, Ur Excavations V (1939) 11장을 따랐고, 자료에 없는 값에는 '어림'이라고 적었다. */
window.BUILDING = (() => {
  const K = 4, BAT = .177;                       // 벽은 10 m 올라갈 때 1.77 m 안으로 기운다
  const Y1 = 11, Y2 = 16.7, Y3 = 19.6, TOP = 25.4, LAND = 12;   // 첫째·둘째 단 윗면, 셋째 단(어림), 신전 꼭대기(어림), 계단이 만나는 자리
  const T1 = { hx: 31.25, hz: 21.5 }, T2 = { hx: 19.15, hz: 14.15 }, T3 = { hx: 11.3, hz: 6.95 }, SH = { hx: 5.6, hz: 3.8 };
  const GZ0 = -26, GZ1 = -19.6, RUN = 28;        // 문의 앞뒤, 계단의 수평 거리
  const inset = (y, y0) => BAT * (y - y0);

  /* ───────── 형태: 사각형 면의 목록 ─────────
     m: 0 구멍이 난 첫째 단 벽, 1 구운 벽돌 벽, 2 벽돌 바닥, 3 진흙 벽돌, 4 어두운 문 안쪽 */
  const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let a = x - i, b = y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); return (h2(i, j) * (1 - a) + h2(i + 1, j) * a) * (1 - b) + (h2(i, j + 1) * (1 - a) + h2(i + 1, j + 1) * a) * b; };
  const fbm = (x, y) => vn(x, y) * .5 + vn(x * 2.1 + 7, y * 2.1) * .3 + vn(x * 4.3, y * 4.3 + 3) * .2;
  const sm = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  // 오늘날 첫째 단 위에 남은 흙더미의 높이
  function mound(x, z) {
    const e = Math.min(18.6 - Math.abs(x), 13.6 - Math.abs(z)); if (e <= 0) return 0;
    const n = fbm(x * .16 + 5, z * .16 + 2), g = Math.abs(fbm(x * .33 + 30, z * .33) - .5) * 2, w = e + (n - .5) * 5;
    return Math.max(.02, 1.35 * sm(0, .5, e) + 1.7 * sm(2.2, 4.6, w) + 2.4 * sm(4.6, 8.5, w) - .9 * (1 - g) * sm(1, 4, e) + (n - .5) * 1.6 * sm(1, 5, e));
  }
  function model(now) {
    const quads = [], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const quad = (a, b, c, d, hint, m, id) => {
      let n = cr(sub(c, a), sub(d, b)); const l = Math.hypot(...n); if (l < 1e-6) return; n = n.map(v => v / l);
      if (n[0] * hint[0] + n[1] * hint[1] + n[2] * hint[2] < 0) { n = n.map(v => -v); [b, d] = [d, b]; }
      quads.push({ p: [a, b, c, d].map(q => q.map(v => v * K)), n, m, id });
    };
    const box = (x0, x1, y0, y1, z0, z1, m, id, tm = 2) => {
      const P = (i, j, k) => [i ? x1 : x0, j ? y1 : y0, k ? z1 : z0];
      quad(P(0, 0, 0), P(0, 1, 0), P(0, 1, 1), P(0, 0, 1), [-1, 0, 0], m, id); quad(P(1, 0, 0), P(1, 1, 0), P(1, 1, 1), P(1, 0, 1), [1, 0, 0], m, id);
      quad(P(0, 0, 0), P(1, 0, 0), P(1, 1, 0), P(0, 1, 0), [0, 0, -1], m, id); quad(P(0, 0, 1), P(1, 0, 1), P(1, 1, 1), P(0, 1, 1), [0, 0, 1], m, id);
      quad(P(0, 1, 0), P(1, 1, 0), P(1, 1, 1), P(0, 1, 1), [0, 1, 0], tm, id); if (y0 > 0) quad(P(0, 0, 0), P(1, 0, 0), P(1, 0, 1), P(0, 0, 1), [0, -1, 0], m, id);
    };
    // 기운 벽과 얕은 버팀벽으로 된 단. nx, nz: 긴 변과 짧은 변의 우묵한 칸 수, w·g·d: 버팀벽 폭, 칸 폭, 깊이
    const tier = ({ hx, hz, y0, y1, bat = BAT, nx, nz, w, g, d, m, id, x = 0, z = 0 }) => {
      const side = (L0, L, n) => { const c = L0 - (n * g + (n - 1) * w) / 2, r = [[-L, 0]]; for (let i = 0; i < n; i++) { const a = -L0 + c + i * (g + w); r.push([a, 0], [a, d], [a + g, d], [a + g, 0]); } r.push([L, 0]); return r; };
      const t = bat * (y1 - y0), X = hx - t, Z = hz - t;
      for (const [L0, D0, L1, D1, n, ax, s] of [[hx, hz, X, Z, nx, 'z', 1], [hx, hz, X, Z, nx, 'z', -1], [hz, hx, Z, X, nz, 'x', 1], [hz, hx, Z, X, nz, 'x', -1]]) {
        const a = side(L0, L0, n), b = side(L0, L1, n), P = (u, o, y) => ax === 'z' ? [x + u, y, z + s * o] : [x + s * o, y, z + u], N = ax === 'z' ? [0, 0, s] : [s, 0, 0], E = ax === 'z' ? [1, 0, 0] : [0, 0, 1];
        for (let i = 0; i < a.length - 1; i++) {
          const [p, q, r, e] = [a[i], a[i + 1], b[i], b[i + 1]], hint = p[1] === q[1] ? N : E.map(v => v * (q[1] > p[1] ? 1 : -1));
          quad(P(p[0], D0 - p[1], y0), P(q[0], D0 - q[1], y0), P(e[0], D1 - e[1], y1), P(r[0], D1 - r[1], y1), hint, m, id);
          if (p[1] === 0 && q[1] === 0) quad(P(r[0], D1, y1), P(e[0], D1, y1), P(e[0], D1 - d, y1), P(r[0], D1 - d, y1), [0, 1, 0], 2, id);
        }
      }
      quad([x - X + d, y1, z - Z + d], [x + X - d, y1, z - Z + d], [x + X - d, y1, z + Z - d], [x - X + d, y1, z + Z - d], [0, 1, 0], 2, id);
    };
    const parapet = (X, Z, y, h, t, gap, id) => { box(-X, X, y, y + h, Z - t, Z, 1, id); box(-X, -X + t, y, y + h, -Z + t, Z - t, 1, id); box(X - t, X, y, y + h, -Z + t, Z - t, 1, id); box(-X, -gap, y, y + h, -Z, -Z + t, 1, id); box(gap, X, y, y + h, -Z, -Z + t, 1, id); };
    // 계단: (s0, y0)에서 (s1, y1)까지 n단. ax: 오르는 방향의 축, c: 옆 방향의 가운데, w: 디딤판 폭의 절반, sides: 난간을 두는 쪽
    const flight = ({ ax, c, w, s0, y0, s1, y1, n, base = 0, bal, bh, sides = [-1, 1], id }) => {
      const P = (s, y, t) => ax === 'z' ? [c + t, y, s] : [s, y, c + t], ds = (s1 - s0) / n, dy = (y1 - y0) / n, k = Math.sign(ds), F = P(-k, 0, -c), U = [0, 1, 0];
      for (let i = 0; i < n; i++) { const a = s0 + i * ds, y = y0 + i * dy; quad(P(a, y, -w), P(a, y, w), P(a, y + dy, w), P(a, y + dy, -w), F, 1, id); quad(P(a, y + dy, -w), P(a, y + dy, w), P(a + ds, y + dy, w), P(a + ds, y + dy, -w), U, 2, id); }
      for (const g of sides) {
        const i = g * w, o = g * (w + bal), O = P(0, 0, g - c), I = O.map(v => -v);
        for (const [t, hint] of [[i, I], [o, O]]) quad(P(s0, base, t), P(s1, base, t), P(s1, y1 + bh, t), P(s0, y0 + bh, t), hint, 1, id);
        quad(P(s0, y0 + bh, i), P(s0, y0 + bh, o), P(s1, y1 + bh, o), P(s1, y1 + bh, i), U, 2, id); quad(P(s0, base, i), P(s0, base, o), P(s0, y0 + bh, o), P(s0, y0 + bh, i), F, 1, id); quad(P(s1, base, i), P(s1, base, o), P(s1, y1 + bh, o), P(s1, y1 + bh, i), F.map(v => -v), 1, id);
      }
    };
    tier({ ...T1, y0: 0, y1: Y1, nx: 8, nz: 5, w: 2.6, g: 4.4, d: .45, m: 0, id: 'tier1' });
    const r1 = inset(Y1, 0) + .08; parapet(T1.hx - r1, T1.hz - r1, Y1, now ? .55 : .9, .6, 3.6, 'tier1');
    flight({ ax: 'z', c: 0, w: 1.75, s0: GZ0 - RUN, y0: 0, s1: GZ0, y1: LAND, n: 100, bal: .9, bh: .85, id: 'stairs' });
    for (const g of [-1, 1]) {
      flight({ ax: 'x', c: -21.9, w: 2.3, s0: g * (3.6 + RUN), y0: 0, s1: g * 3.6, y1: LAND, n: 100, bal: .9, bh: .85, sides: [-1], id: 'stairs' });
      tier({ x: g * 9.65, z: -29.45, hx: 7, hz: 4.35, y0: 0, y1: 8.3, bat: .06, nx: 2, nz: 1, w: 1.8, g: 3, d: .3, m: 1, id: 'stairs' });   // 계단 사이를 채운 단
    }
    box(-3.6, 3.6, 0, LAND, GZ0, GZ1, 1, 'gate');
    if (now) {
      for (const x of [-3.6, 1.5]) for (const z of [GZ0, GZ1 - 1.7]) box(x, x + 2.1, LAND, LAND + 1.1 + .5 * h2(x, z), z, z + 1.7, 1, 'today');
      const nx = 124, nz = 92, X = 18.6, Z = 13.6, P = (i, j) => { const x = -X + 2 * X * i / nx, z = -Z + 2 * Z * j / nz; return [x, Y1 + mound(x, z), z]; };
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) quad(P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), [0, 1, 0], 3, 'today');
    } else {
      for (const x of [-3.6, 2.2 - .9]) for (const z of [GZ0, GZ1 - 1.5]) box(x, x + 2.3, LAND, 15.2, z, z + 1.5, 1, 'gate');   // 사방으로 난 문
      box(-3.6, 3.6, 15.2, 17, GZ0, GZ1, 1, 'gate'); for (const [a, b, c, e] of [[-3.6, 3.6, GZ0, GZ0 + .5], [-3.6, 3.6, GZ1 - .5, GZ1], [-3.6, -3.1, GZ0 + .5, GZ1 - .5], [3.1, 3.6, GZ0 + .5, GZ1 - .5]]) box(a, b, 17, 17.7, c, e, 1, 'gate');
      tier({ ...T2, y0: Y1, y1: Y2, nx: 8, nz: 6, w: 1.6, g: 2.4, d: .15, m: 1, id: 'upper' }); const r2 = inset(Y2, Y1) + .06; parapet(T2.hx - r2, T2.hz - r2, Y2, .8, .5, 2, 'upper');
      flight({ ax: 'z', c: 0, w: 1.5, s0: GZ1, y0: LAND, s1: -13.2, y1: Y2, n: 28, base: Y1, bal: .5, bh: .8, id: 'upper' });
      tier({ ...T3, y0: Y2, y1: Y3, nx: 4, nz: 2, w: 1.6, g: 2.4, d: .15, m: 1, id: 'upper' }); const r3 = inset(Y3, Y2) + .06; parapet(T3.hx - r3, T3.hz - r3, Y3, .7, .45, 1.9, 'upper');
      flight({ ax: 'z', c: 0, w: 1.45, s0: -11.2, y0: Y2, s1: -6.45, y1: Y3, n: 19, base: Y2, bal: .45, bh: .75, id: 'upper' });
      tier({ ...SH, y0: Y3, y1: 24.8, bat: .02, nx: 4, nz: 3, w: .9, g: 1.2, d: .22, m: 1, id: 'shrine' }); parapet(SH.hx - .12, SH.hz - .12, 24.8, .6, .4, 0, 'shrine');
      const z = -SH.hz - .02; quad([-.75, Y3, z], [.75, Y3, z], [.75, Y3 + 2.6, z], [-.75, Y3 + 2.6, z], [0, 0, -1], 4, 'shrine');
      box(-1.15, -.75, Y3, Y3 + 2.95, z - .16, z + .2, 1, 'shrine'); box(.75, 1.15, Y3, Y3 + 2.95, z - .16, z + .2, 1, 'shrine'); box(-.75, .75, Y3 + 2.6, Y3 + 2.95, z - .16, z + .2, 1, 'shrine');
    }
    return quads;
  }
  /* 카메라가 파고들지 않게 쓰는 어림 높이 (화면 단위) */
  function cover(x, z, now) {
    x = Math.abs(x) / K; z /= K; let h = 0; const put = (dx, dz, y) => { h = Math.max(h, y * (1 - sm(0, 3, Math.max(dx, dz)))); };
    put(x - T1.hx, Math.abs(z) - T1.hz, Y1 + 1); put(x - 16.6, Math.abs(z + 29) - 5, 9); put(x - 3.6, Math.abs(z + 22.8) - 3.2, now ? 13.5 : 18); if (x < 4) put(x - 2.7, Math.abs(z + 40) - 14, 1 + LAND * Math.max(0, Math.min(1, (z + 54) / 28)));
    if (now) put(x - 16, Math.abs(z) - 11, 17.5); else { put(x - T2.hx, Math.abs(z) - T2.hz, Y2 + 1); put(x - T3.hx, Math.abs(z) - T3.hz, Y3 + 1); put(x - SH.hx, Math.abs(z) - SH.hz, TOP); }
    return h * K;
  }

  /* ───────── 자른 면(x = 0): solid 몸체, brick 구운 벽돌, hole 빈 곳. 점은 [z, y] ───────── */
  const box2 = (a, b, y0, y1) => [[a, y0], [b, y0], [b, y1], [a, y1]];
  const slab = (h, y0, y1) => { const t = inset(y1, y0); return [[h, y0], [h - t, y1], [-h + t, y1], [-h, y0]]; };
  const skin = (h, y0, y1, w) => { const t = inset(y1, y0); return [1, -1].map(s => [[s * h, y0], [s * (h - t), y1], [s * (h - t - w), y1], [s * (h - w), y0]]); };
  const steps = (s0, y0, s1, y1, n, base) => { const r = [[s0, base], [s0, y0]]; for (let i = 0; i < n; i++) { const y = y0 + (i + 1) * (y1 - y0) / n; r.push([s0 + i * (s1 - s0) / n, y], [s0 + (i + 1) * (s1 - s0) / n, y]); } r.push([s1, base]); return r; };
  const under = (s0, y0, s1, y1, base, d) => [[s0 + d * 2.2, base], [s1, y1 - d], [s1, base]];   // 계단 안쪽의 진흙 벽돌
  function section(now) {
    const S = { solid: [], brick: [], mud: [], hole: [] }, r1 = inset(Y1, 0) + .08;
    S.solid.push(slab(T1.hz, 0, Y1)); S.brick.push(...skin(T1.hz, 0, Y1, 2.5), box2(-19, 19, Y1 - .35, Y1), box2(T1.hz - r1 - .6, T1.hz - r1, Y1, Y1 + (now ? .55 : .9)));
    S.brick.push(steps(GZ0 - RUN, 0, GZ0, LAND, 100, 0), box2(GZ0, GZ1, 0, LAND)); S.mud.push(under(GZ0 - RUN, 0, GZ0, LAND, 0, 1.3), box2(GZ0, -21.6, 0, LAND - 1.3));
    if (now) { const p = [[-13.6, Y1]]; for (let i = 0; i <= 120; i++) { const z = -13.6 + 27.2 * i / 120; p.push([z, Y1 + mound(0, z)]); } p.push([13.6, Y1]); S.solid.push(p); }
    else {
      const r2 = inset(Y2, Y1) + .06, r3 = inset(Y3, Y2) + .06;
      S.brick.push(box2(GZ0, GZ1, 15.2, 17), box2(GZ0, GZ0 + .5, 17, 17.7), box2(GZ1 - .5, GZ1, 17, 17.7)); S.hole.push(box2(GZ0 + 1.5, GZ1 - 1.5, 15, 16.4));
      S.solid.push(slab(T2.hz, Y1, Y2)); S.brick.push(...skin(T2.hz, Y1, Y2, 1.15), box2(-12.8, 12.8, Y2 - .3, Y2), box2(T2.hz - r2 - .5, T2.hz - r2, Y2, Y2 + .8), steps(GZ1, LAND, -13.2, Y2, 28, Y1));
      S.solid.push(slab(T3.hz, Y2, Y3)); S.brick.push(...skin(T3.hz, Y2, Y3, 1.3), box2(-6.4, 6.4, Y3 - .3, Y3), box2(T3.hz - r3 - .45, T3.hz - r3, Y3, Y3 + .7), steps(-11.2, Y2, -6.45, Y3, 19, Y2));
      S.brick.push(box2(-SH.hz + .1, SH.hz - .1, Y3, 24.8), box2(SH.hz - .52, SH.hz - .12, 24.8, TOP), box2(-SH.hz + .12, -SH.hz + .52, 24.8, TOP)); S.hole.push(box2(-SH.hz + 1, SH.hz - 1, Y3, 24.2), box2(-SH.hz - .3, -SH.hz + 1.1, Y3, Y3 + 2.6));
    }
    return S;
  }

  /* ───────── 카메라와 설명 ───────── */
  const sc = q => q.map(v => v * K);
  const sec = (z, y, r, cased = true) => ({ mode: 'section', target: [0, y * K, z * K], r: r * K, cased });
  const ext = (dir, target, r, cased, rw) => ({ mode: 'outside', dir, target: sc(target), r: r * K, ...(cased === undefined ? {} : { cased }), ...(rw ? { rw: rw * K } : {}) });
  const area = (...polys) => polys.map(pts => ({ kind: 'area', pts: pts.map(sc) }));
  const line = (...ls) => ls.map(pts => ({ kind: 'line', pts: pts.map(sc) }));
  const ghost = pts => ({ kind: 'ghost', pts: pts.map(sc) });
  const at = (...p) => sc(p);

  const parts = [
    { id: 'purpose', group: '건설 배경', name: '왜 지었을까', view: ext([.5, .34, -1], [0, 9, -8], 25, undefined, 44),
      text: '달의 신 난나를 모시려고 지은 신전이다. 우르 사람들은 난나를 도시의 수호신으로 섬겼다. 지구라트는 이처럼 벽돌로 단을 층층이 쌓고 꼭대기에 신을 모신 메소포타미아의 신전이다.',
      log: [
        ['주해', 'RS-14-77235-JYN', '메소포타미아는 여러 신을 믿는 다신교 사회였다. 도시마다 섬기는 수호신이 있었고, 신전은 도시의 중심이었다. 단을 높이 쌓은 데에는 하늘의 신에게 가까이 다가가려는 바람이 담겼다고 본다.'],
        ['주해', 'RS-88-88688-GEW', '발굴자 울리는 평야에 만든 ‘인공 산’\u2060이라고 풀이했다. 산 위에서 신을 섬기던 사람들이 평야로 옮겨 와 산을 대신할 건물을 지었다는 것이다.'],
        ['이견', 'RS-22-97524-PKJ', '한 학자의 해석이므로 그대로 받아들이기는 어렵다.']],
      facts: [['모신 신', '달의 신 난나'], ['쓰임', '신전']],
      terms: [['지구라트', '메소포타미아에서 벽돌을 계단 모양으로 쌓아 만든 신전'], ['다신교', '여러 신을 함께 믿는 종교']] },
    { id: 'builder', group: '건설 배경', name: '누가 지었을까', view: ext([1, .42, -.75], [2, 8, -4], 25, undefined, 42),
      text: '우르 제3왕조를 세운 왕 우르남무가 짓기 시작했고, 아들 슐기가 완성했다. 수메르인의 도시 우르가 메소포타미아 남부를 이끌던 때의 일이다.',
      log: [
        ['주해', 'RS-88-88688-GEW', '근거는 벽돌과 기록이다. 겉벽의 구운 벽돌에는 우르남무의 이름을 새긴 도장이 찍혀 있다. 약 1,500년 뒤 이곳을 고친 왕 나보니두스는, 우르남무가 짓다가 끝내지 못한 것을 슐기가 완성했다는 글을 남겼다.'],
        ['주해', 'RS-22-97524-PKJ', '이 시대의 왕은 신을 대신해 도시를 다스린다고 내세웠다. 왕에게 신전을 짓는 일은 신앙이면서 자신의 권위를 보이는 일이기도 했다.']],
      facts: [['시작', '우르남무'], ['완성', '슐기'], ['시기', '21세기 BCE 무렵 (우르 제3왕조)']],
      terms: [['신권 정치', '통치자가 신이거나 신의 뜻을 대신한다고 내세워 다스리는 정치']] },
    { id: 'compare', group: '건설 배경', name: '피라미드와 다른 점', view: ext([.16, .34, -1], [0, 8, -14], 25, undefined, 44),
      text: '모양은 비슷해 보여도 쓰임이 다르다. 이집트의 피라미드는 왕의 무덤이고, 지구라트는 신을 모시는 신전이다.',
      log: [
        ['주해', 'RS-22-97524-PKJ', '쓰임이 다르니 구조도 다르다. 피라미드는 왕의 시신을 지켜야 했으므로 안에 방과 통로를 두고 입구를 막았다. 지구라트에서는 사람이 꼭대기의 신전까지 올라가야 했으므로 계단을 바깥에 크게 냈고, 단의 속은 방 없이 꽉 채웠다.'],
        ['주해', 'RS-14-77235-JYN', '재료도 다르다. 이집트에서는 가까운 채석장의 돌을 썼고, 돌이 귀한 메소포타미아에서는 강가의 진흙으로 벽돌을 만들었다.']],
      bars: [['우르의 지구라트', 62.5, '62.5 m'], ['쿠푸왕의 피라미드', 230.3, '약 230 m']],
      facts: [['쓰임', '무덤이 아닌 신전'], ['막대의 값', '밑면의 긴 변']] },

    { id: 'tier1', group: '외부', name: '첫째 단', at: at(20, 7, -20.4), n: [0, 0, -1], main: 1, view: ext([1, .3, .62], [4, 6, 0], 17, undefined, 38),
      text: '가장 크고 오늘날까지 가장 잘 남아 있는 단이다. 위에서 보면 한쪽이 긴 직사각형이며, 네 변이 아니라 네 모서리가 동서남북을 향한다.',
      log: [
        ['주해', 'RS-14-77235-JYN', '우르남무 때의 구운 벽돌이 이 단에 남아 있어, 처음 지었을 때의 크기와 짓는 방법을 알려 준다.'],
        ['주해', 'RS-88-88688-GEW', '계단은 북동쪽 면에만 있고, 나머지 세 면은 오를 수 없는 벽이다. 신전으로 가는 길을 한쪽으로 모은 설계이다.']],
      facts: [['밑면', '62.5 × 43 m'], ['높이', '약 11 m']] },
    { id: 'upper', group: '외부', name: '둘째 단과 셋째 단', at: at(14, 14.5, -13.8), n: [0, 0, -1], main: 1, view: ext([1, .62, -.8], [1, 16, 0], 13, true, 24),
      text: '위로 갈수록 좁아지는 단 두 개를 첫째 단 위에 더 올렸다. 둘째 단은 아랫부분만, 셋째 단은 속을 채운 진흙 벽돌만 조금 남아 있다.',
      log: [
        ['주해', 'RS-88-88688-GEW', '남은 벽의 자리와 계단의 기울기로 원래 크기를 셈했다. 둘째 단은 바닥에서 약 5.7 m 솟아 있었다고 추정한다.'],
        ['주해', 'RS-22-97524-PKJ', '위의 단은 가운데에 놓았지만 둘레의 폭은 같지 않다. 짧은 변 쪽의 빈터가 긴 변 쪽보다 훨씬 넓다.']],
      open: '셋째 단의 높이는 확실하지 않다.',
      facts: [['둘째 단 속 몸체', '36 × 26 m'], ['셋째 단 속 몸체', '20 × 11.3 m'], ['둘째 단에 남은 벽', '높이 약 1.4 m']] },
    { id: 'walls', group: '외부', name: '기운 벽과 버팀벽', at: at(31, 6, 8), n: [1, 0, 0], main: 1, view: ext([1, .16, -.55], [30, 5.4, 0], 6.6),
      text: '벽은 곧게 서지 않고 위로 갈수록 조금씩 안쪽으로 기울어 있다. 벽면에는 얕게 튀어나온 버팀벽이 일정한 간격으로 늘어서 있다.',
      log: [
        ['주해', 'RS-22-97524-PKJ', '아래가 넓고 위가 좁으면 무게 중심이 낮아 쉽게 무너지지 않는다. 안쪽을 채운 흙벽돌이 바깥으로 미는 힘을 견디는 데에도 유리하다.'],
        ['주해', 'RS-14-77235-JYN', '버팀벽은 깊이가 0.45 m로 얕다. 햇빛을 받으면 넓고 밋밋한 벽에 세로로 그림자가 져 벽면이 나뉘어 보인다. 메소포타미아의 신전 벽에서 자주 볼 수 있는 모습이다.']],
      facts: [['벽의 기울기', '10 m 오를 때 1.77 m 안으로'], ['버팀벽 폭', '2.6 m'], ['버팀벽 간격', '4.4 m']] },
    { id: 'stairs', group: '외부', name: '세 갈래 계단', at: at(0, 6.4, -39), n: [0, 0, -1], main: 2, view: ext([.42, .36, -1], [0, 5.5, -30], 15, undefined, 33),
      text: '북동쪽 면에 큰 계단 세 개가 있다. 하나는 가운데에서 곧게 뻗어 나오고, 둘은 양쪽 모서리에서 벽을 따라 올라온다. 세 계단은 첫째 단 위의 문에서 만난다.',
      log: [
        ['주해', 'RS-14-77235-JYN', '울리는 계단마다 100단씩 있었다고 적었다. 가운데 계단은 앞으로 28 m를 가며 12 m를 오른다. 계단 사이의 모퉁이는 벽돌로 채운 단이 메우고 있다.'],
        ['주해', 'RS-88-88688-GEW', '울리는 달의 신을 위한 제사 때 행렬이 세 계단으로 나뉘어 올랐으리라고 상상했다.']],
      facts: [['계단 수', '3개'], ['단수', '저마다 100단 (울리의 기록)'], ['오르는 높이', '약 12 m'], ['수평 거리', '약 28 m']] },
    { id: 'gate', group: '외부', name: '계단이 만나는 문', at: at(0, 15.8, -26), n: [0, 0, -1], main: 1, view: ext([.55, .4, -1], [0, 14, -22], 7.5, true),
      text: '세 계단의 꼭대기에 서 있던 네모난 벽돌 탑이다. 네 면에 모두 문이 있어, 세 계단으로 온 사람이 안에서 만나 뒤쪽 문으로 나가 위의 단으로 올랐다.',
      log: [
        ['주해', 'RS-88-88688-GEW', '신전에 가려면 누구나 이 문을 지나야 했다. 꼭대기 신전에 신관만 드나들었다면, 이 문이 드나드는 사람을 가리는 자리였을 것이다.']],
      open: '지금은 네 귀퉁이의 기둥 아랫부분만 남아 탑의 높이와 지붕 모양은 알 수 없다.',
      facts: [['문이 선 높이', '약 12 m'], ['문', '네 면에 하나씩']] },
    { id: 'shrine', group: '외부', name: '꼭대기 신전', at: at(0, 23, -3.8), n: [0, 0, -1], main: 2, view: ext([.6, .5, -1], [0, 21, -2], 8, true),
      text: '맨 위에 난나를 모시는 작은 신전이 있었다고 본다. 일반인은 들어갈 수 없고 신관만 드나드는 곳이었으리라고 짐작한다.',
      log: [
        ['주해', 'RS-22-97524-PKJ', '계단이 위로 이어진 점과 다른 기록을 근거로 신전이 있었으리라고 추정한다.'],
        ['주해', 'RS-14-77235-JYN', '지구라트의 원래 높이를 자료마다 약 21 m에서 30 m까지 다르게 적는 까닭도 꼭대기의 모습을 모르기 때문이다.']],
      open: '신전은 흔적이 전혀 남아 있지 않다. 크기와 모양은 알 수 없다.',
      facts: [['남은 흔적', '없음'], ['지구라트의 처음 높이', '약 21~30 m (추정)']] },

    { id: 'core', group: '속', name: '진흙 벽돌 몸체', at: at(0, 5, 3), main: 2, view: sec(3, 6.5, 11.5),
      shapes: area([[19, 0], [17.05, Y1 - .35], [-17.05, Y1 - .35], [-19, 0]]),
      text: '안에는 방도 통로도 없다. 햇볕에 말린 진흙 벽돌을 진흙으로 붙여 속을 꽉 채웠다.',
      log: [
        ['주해', 'RS-14-77235-JYN', '메소포타미아 남부는 두 강이 실어 온 흙이 쌓인 평야라서 돌과 큰 나무가 귀했다. 그 대신 진흙은 어디에나 있었다. 말린 벽돌은 굽는 연료가 들지 않아 많은 양을 만들기에 좋았다.'],
        ['주해', 'RS-88-88688-GEW', '진흙 벽돌은 물에 약해 비를 맞으면 허물어진다. 그래서 더 단단한 겉벽이 필요했다.']],
      facts: [['벽돌 크기', '약 25 × 16 × 7 cm'], ['붙인 재료', '진흙']] },
    { id: 'skin', group: '속', name: '구운 벽돌과 역청', at: at(0, 5.5, 19.2), main: 2, view: sec(19, 5.4, 3.6),
      shapes: area(...skin(T1.hz, 0, Y1, 2.5)),
      text: '바깥쪽은 가마에 구운 벽돌로 두껍게 둘렀다. 벽돌 사이에는 역청을 발랐다. 역청은 땅에서 나는 검고 끈끈한 물질로, 오늘날의 아스팔트와 비슷하다.',
      log: [
        ['주해', 'RS-88-88688-GEW', '구운 벽돌은 물에 잘 풀어지지 않고, 역청은 벽돌을 붙이면서 물이 스며드는 것을 막는다. 약한 속을 단단한 껍질로 감싼 구조이다. 이 껍질 덕분에 첫째 단이 4,000년 넘게 버틸 수 있었다.'],
        ['주해', 'RS-22-97524-PKJ', '벽돌을 구우려면 연료가 많이 들기 때문에 비바람을 맞는 겉에만 썼다고 볼 수 있다.']],
      facts: [['겉벽 두께', '윗부분에서 약 2.5 m'], ['벽돌 크기', '한 변 약 30 cm, 두께 7~8 cm'], ['첫째 단에 쓴 구운 벽돌', '약 72만 장 (추정)']] },
    { id: 'holes', group: '속', name: '물 빠지는 구멍', at: at(0, 7.2, 20.3), main: 1, view: sec(19.6, 7, 3),
      shapes: line(...[1, 2, 3, 4, 5, 6, 7, 8].map(i => { const y = i * 1.2, z = T1.hz - inset(y, 0); return [[z, y], [z - 2.5, y]]; })),
      text: '구운 벽돌로 쌓은 겉벽에는 작고 네모난 구멍이 줄지어 뚫려 있다. 구멍은 벽을 지나 진흙 벽돌 몸체까지 이어진다.',
      log: [
        ['주해', 'RS-22-97524-PKJ', '속의 진흙 벽돌이 물을 먹으면 부풀어 겉벽을 밀어낼 수 있다. 그래서 습기를 밖으로 빼려고 만든 구멍으로 본다.'],
        ['주해', 'RS-14-77235-JYN', '울리는 처음에 겨울비 때문이라고 했다가, 나중에는 단 위에 심은 나무에 준 물 때문이라고 생각을 바꾸었다.'],
        ['이견', 'RS-88-88688-GEW', '나무를 심었다는 생각은 아직 가설이다.']],
      open: '구멍으로 빼려던 물이 어디서 왔는지는 의견이 갈린다.',
      facts: [['줄 사이 높이', '1.2 m'], ['있는 곳', '첫째 단의 겉벽']] },
    { id: 'older', group: '속', name: '더 오래된 지구라트', at: at(0, 4, -5), main: 1, view: sec(-3, 6, 15),
      shapes: [ghost([[11.5, .1], [10.4, 7], [-10.4, 7], [-11.5, .1]])],
      text: '우르남무의 지구라트 안에는 그보다 먼저 있던 작은 지구라트가 들어 있을 것으로 본다. 아직 눈으로 확인하지는 못했다.',
      log: [
        ['주해', 'RS-14-77235-JYN', '울리는 둘레에서 더 오래된 시대의 벽을 찾아내고, 옛 신전을 헐지 않고 그 위에 새로 지었다고 생각했다.']],
      open: '확인하려면 지금 남아 있는 지구라트를 헐어야 하므로, 이 생각은 가설로 남아 있다.',
      facts: [['근거', '둘레에서 나온 더 오래된 벽'], ['확인', '되지 않음']] },

    { id: 'raise', group: '건설과 그 뒤', name: '벽돌 쌓기', view: ext([1, .5, -.9], [0, 9, -8], 25, true, 42), replay: 1,
      text: '진흙을 틀에 넣어 똑같은 크기로 찍어 낸 벽돌을 한 층씩 쌓았다. 첫째 단만 해도 부피가 약 2만 7천 m³에 이른다.',
      log: [
        ['주해', 'RS-88-88688-GEW', '돌은 캐고 다듬어야 하지만, 벽돌은 같은 크기로 많이 만들 수 있어 여러 사람이 일을 나누기 좋다. 진흙을 개고, 틀에 찍어 말리고, 나르고, 굽고, 쌓는 사람이 모두 필요했다.'],
        ['주해', 'RS-22-97524-PKJ', '이런 규모로 보아 왕이 백성에게 부역을 시켜 많은 일손을 모았으리라고 짐작할 수 있다.']],
      open: '몇 명이 얼마 동안 일했는지는 확실하지 않다.',
      facts: [['첫째 단의 부피', '약 2만 7천 m³ (계산값)'], ['구운 벽돌 한 장', '무거운 것은 약 15 kg']],
      terms: [['부역', '나라가 백성에게 의무로 시키던 노동']] },
    { id: 'nabonidus', group: '건설과 그 뒤', name: '나보니두스의 복원', at: at(4, 17, -4), n: [0, 1, 0], view: ext([.8, .55, -1], [0, 13.5, -2], 14, false, 25),
      text: '약 1,500년이 지난 6세기 BCE에 신바빌로니아의 마지막 왕 나보니두스가 낡은 지구라트를 고쳤다. 첫째 단은 남기고 그 위를 새로 지었다.',
      log: [
        ['주해', 'RS-22-97524-PKJ', '나보니두스는 고친 까닭과 처음 지은 왕의 이름을 점토 원통에 쐐기 문자로 새겨 건물 속에 묻었다. 이 기록은 지구라트를 누가 짓기 시작해 누가 완성했는지 알려 주는 중요한 근거이다.'],
        ['주해', 'RS-14-77235-JYN', '푸른 유약을 바른 벽돌도 나왔다. 울리는 나보니두스가 지은 꼭대기 신전의 벽돌로 보았다.']],
      open: '새로 지은 위쪽이 몇 단이었는지는 셋이라는 견해와 일곱이라는 견해가 엇갈린다.',
      facts: [['시기', '6세기 BCE'], ['남긴 기록', '점토 원통']],
      terms: [['쐐기 문자', '점토판에 갈대 따위로 눌러 쓴, 쐐기 모양의 메소포타미아 문자']] },
    { id: 'dig', group: '건설과 그 뒤', name: '발굴', view: ext([-.7, .4, -1], [0, 7, -8], 24, false, 42),
      text: '19세기 중반 영국의 테일러가 이곳을 파다가 나보니두스의 점토 원통을 찾았다. 그 글 덕분에 이곳이 옛 도시 우르임을 알게 되었다. 1922년부터 1934년까지는 울리가 이끈 조사단이 도시 곳곳을 발굴했다.',
      log: [
        ['주해', 'RS-14-77235-JYN', '울리가 발굴을 시작할 때 지구라트는 무너진 벽돌과 흙에 덮여 있었다. 조사단은 흙을 걷어 내며 벽돌에 찍힌 이름을 비교해, 어느 부분을 어느 왕이 지었는지 가려냈다.'],
        ['주해', 'RS-88-88688-GEW', '건물의 모양뿐 아니라 거기에 남은 글까지 함께 읽어야 역사를 되살릴 수 있음을 보여 준다.']],
      facts: [['우르임을 밝힌 때', '1850년대'], ['울리의 발굴', '1922~1934년']] },
    { id: 'today', group: '건설과 그 뒤', name: '오늘날의 모습', at: at(8, 16, -6), n: [0, 1, 0], main: 1, view: ext([.7, .42, -1], [0, 7.5, -8], 22, false, 42),
      text: '세 단 가운데 첫째 단만 제 모습을 갖추고 있고, 그 위에는 허물어진 벽돌 더미가 남아 있다. 지금 보이는 매끈한 앞면과 계단은 20세기 후반에 이라크 정부가 새로 쌓은 부분이 많다.',
      log: [
        ['주해', 'RS-88-88688-GEW', '사진으로 보는 지구라트에는 고대의 벽돌과 현대의 벽돌이 섞여 있다. 유적을 볼 때는 어디까지가 원래 것인지 따져 보아야 한다.'],
        ['주해', 'RS-22-97524-PKJ', '1991년 걸프 전쟁 때에는 총탄에 맞아 벽에 많은 자국이 남았다. 우르는 2016년에 이라크 남부의 습지와 함께 유네스코 세계 유산이 되었다. 2026년 5월에는 바람과 소금기에 상한 곳을 고치는 공사가 시작되었다고 보도되었다.']],
      facts: [['남은 단', '첫째 단'], ['위치', '이라크 남부 나시리야 부근'], ['세계 유산', '2016년 등재']] }
  ];

  const H = TOP * K, COURSES = 60, e1 = inset(Y1, 0), e2 = inset(Y2, Y1), e3 = inset(Y3, Y2);
  const wire = [];   // 시작 화면에 깔리는 설계선
  for (const [t, y0, y1, e] of [[T1, 0, Y1, e1], [T2, Y1, Y2, e2], [T3, Y2, Y3, e3], [SH, Y3, TOP, 0]]) for (let i = 0; i < 4; i++) {
    const c = [[1, 1], [1, -1], [-1, -1], [-1, 1]], a = c[i], b = c[(i + 1) % 4], P = (q, y, d) => sc([q[0] * (t.hx - d), y, q[1] * (t.hz - d)]);
    wire.push([P(a, y0, 0), P(b, y0, 0)], [P(a, y1, e), P(b, y1, e)], [P(a, y0, 0), P(a, y1, e)]);
  }
  for (const x of [-2.65, 2.65]) wire.push([at(x, 0, GZ0 - RUN), at(x, LAND, GZ0)]); for (const g of [-1, 1]) wire.push([at(g * 31.6, 0, -24.2), at(g * 3.6, LAND, -24.2)]);
  const plan = y => { y /= K; const [t, y0] = y < Y1 ? [T1, 0] : y < Y2 ? [T2, Y1] : y < Y3 ? [T3, Y2] : [SH, Y3], d = y < Y3 ? inset(y, y0) + .4 : .3; return [(t.hx - d) * K, (t.hz - d) * K]; };   // 높이 y에서 밑면의 절반

  return {
    name: '우르의 지구라트', K, H, HALF: T1.hx * K, HALFZ: T1.hz * K, COURSES, CH: H / COURSES, CUT: 0, TIERS: [Y1 * K, Y2 * K, Y3 * K], FRONT: (GZ0 - RUN) * K, plan, cover, model, section, wire, parts,
    maskBox: { z0: -56 * K, z1: 23 * K, y0: -1 * K, y1: 26.5 * K },
    docNo: 'WA-B2100-UR', era: '21세기 BCE 무렵', site: '이라크 우르',
    VIEWS: { start: { dir: [.72, .24, -1], target: [0, 92, 0], r: 96 }, outside: { dir: [.70, .36, -1], target: [0, 32, -36], r: 98, rw: 184 }, section: { dir: [1, .07, .05], target: [0, 62, -64], r: 74, rw: 162 } },
    RISE: { dir: [.80, .44, -1], target: [0, 42, -46], r: 116, rw: 190 }, NEAR: 14,
    pick: (id, t, S) => id === 'tier1' && Math.abs(t.face.normal.y) < .5 && S.sel === 'tier1' ? 'walls' : parts.some(p => p.id === id) ? id : null,
    intro: '21세기 BCE 무렵 메소포타미아의 도시 우르에 세운 신전이다. 진흙 벽돌로 속을 채우고 구운 벽돌로 겉을 감싼 단을 세 층 쌓아, 달의 신 난나를 모셨다. 지금은 첫째 단이 가장 잘 남아 있다.',
    key: [['밑면', '62.5 × 43 m'], ['첫째 단 높이', '약 11 m'], ['처음 높이', '약 21~30 m (추정)'], ['재료', '진흙 벽돌, 구운 벽돌, 역청'], ['유네스코 세계 유산', '2016년 등재']]
  };
})();
