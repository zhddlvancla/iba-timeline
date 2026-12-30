/* 모헨조다로의 크기와 형태. 설명 글은 text.js에 있다.
   아래 숫자는 모두 미터이고, 화면에서는 K배로 키워 쓴다.
   좌표: x = 동쪽, y = 위, -z = 북쪽, 원점 = 대욕장 물통의 한가운데(시가지 땅 높이).
   물통의 크기, 대욕장 건물의 폭과 길이, 벽돌 단 27개의 배치는 자료를 따랐고, 나머지 벽의 자리와 높이는 어림했다.
   시가지는 실제로 성채에서 동쪽으로 더 떨어져 있다. 한눈에 보이게 가까이 옮겨 놓았다. */
window.BUILDING = (() => {
  const K = 4, G0 = 2.6, YF = 3.6, YB = YF - 2.4, RH = 3.5;                // 성채의 땅, 대욕장 바닥, 물통 바닥, 방의 높이(어림)
  const BX = 16, BZ = 28, TX = 3.5, TZ = 6;                                // 건물 32 × 56 m, 물통 7 × 12 m
  const CX = 6.6, CZ = 9.4, VX = 10.4, VZ = 13.2, WX = -7.6;               // 기둥의 줄, 안벽, 서쪽 벽
  const GX0 = -79, GX1 = -29, GZ0 = -13, GZ1 = 14, GT = G0 + 1.5;          // 벽돌 단 27개의 터 50 × 27 m
  const NX0 = -16, NX1 = -1.4, NZ0 = -43.2, NZ1 = -34, NY = G0 + .4;       // 북쪽의 작은 목욕방
  const WELL = [12.9, 2.0], HW = [45, 28.2];                               // 대욕장의 우물, 집의 우물
  const lite = Math.min(screen.width, screen.height) < 600;
  const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let a = x - i, b = y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); return (h2(i, j) * (1 - a) + h2(i + 1, j) * a) * (1 - b) + (h2(i, j + 1) * (1 - a) + h2(i + 1, j + 1) * a) * b; };
  const ROOFS = [];                                                         // 지붕이 덮은 자리: 그늘을 셈하는 데 쓴다
  /* 재질 번호는 look.js와 짝을 이룬다: 0 구운 벽돌, 1 진흙 미장, 2 바닥 벽돌, 3 나무, 4 진흙 벽돌, 5 역청, 6 세워 깐 벽돌, 7 갈대 자리, 8 질그릇, 9 하수도 덮개, 10 세운 나무 */
  function model(now) {
    const G = Mesh(K), { box, prism, quad, lathe } = G, both = [-1, 1];
    if (!now) ROOFS.length = 0;
    /* 벽: 긴 쪽을 따라 문을 낸다. 오늘날에는 토막마다 높이가 다르게 허물어져 있다 */
    const wall = (x0, x1, z0, z1, y0, h, id, { doors = [], m = 0, low = .55, dh = 2.1, w = 1 } = {}) => {
      const X = x1 - x0 > z1 - z0, a0 = X ? x0 : z0, a1 = X ? x1 : z1, put = (a, b, ya, yb, mm, o) => X ? box(a, b, ya, yb, z0, z1, mm, id, o) : box(x0, x1, ya, yb, a, b, mm, id, o);
      const seg = (a, b) => {
        if (b - a < .05) return; if (!now) return put(a, b, y0, y0 + h, m, { w });
        const n = Math.max(1, Math.round((b - a) / 1.15)); for (let i = 0; i < n; i++) { const p = a + (b - a) * i / n, q = a + (b - a) * (i + 1) / n, c = (p + q) / 2, k = vn((X ? c : x0) * .32 + 5, (X ? z0 : c) * .32) * .75 + h2(c * 3.1, X ? z0 : x0) * .25; put(p, q, y0, y0 + Math.max(.24, Math.round(h * low * (.25 + 1.0 * k) / .16) * .16), m, { w }); }
      };
      let c = a0; for (const [d, dw] of [...doors].sort((p, q) => p[0] - q[0])) { const l = d - dw / 2, r = d + dw / 2; seg(c, l); if (!now) { put(l - .15, r + .15, y0 + dh, y0 + dh + .16, 3, { w: .3 }); put(l, r, y0 + dh + .16, y0 + h, m, { w }); } c = r; } seg(c, a1);
    };
    /* 평지붕: 나무 들보 위에 갈대 자리를 깔고 진흙을 바른다 */
    const roof = (x0, x1, z0, z1, y, id, { par = [], ends = [] } = {}) => {
      if (now) return; ROOFS.push([x0, x1, z0, z1, y]); box(x0, x1, y, y + .36, z0, z1, 1, id, { f: 1, bm: 7, w: .55 });
      for (const s of par) { const t = .34, p = s === 'n' ? [x0, x1, z0, z0 + t] : s === 's' ? [x0, x1, z1 - t, z1] : s === 'w' ? [x0, x0 + t, z0, z1] : [x1 - t, x1, z0, z1]; box(p[0], p[1], y + .36, y + .98, p[2], p[3], 1, id, { f: 1, w: .8 }); }
      for (const s of ends) { const ax = s === 'n' || s === 's', a = ax ? x0 : z0, b = ax ? x1 : z1, n = Math.round((b - a) / 1.3); for (let i = 0; i < n; i++) { const c = a + (i + .5) * (b - a) / n, q = s === 'n' ? z0 : s === 's' ? z1 : s === 'w' ? x0 : x1, o = s === 'n' || s === 'w' ? -.42 : .42, l = Math.min(q, q + o), r = Math.max(q, q + o); ax ? box(c - .09, c + .09, y - .1, y + .1, l, r, 3, id, { f: 1, w: .3 }) : box(l, r, y - .1, y + .1, c - .09, c + .09, 3, id, { f: 1, w: .3 }); } }
    };
    const pot = (x, z, y, s, id = 'house') => lathe(x, z, [[y, .10 * s], [y + .1 * s, .22 * s], [y + .30 * s, .30 * s], [y + .48 * s, .24 * s], [y + .57 * s, .13 * s], [y + .66 * s, .17 * s], [y + .64 * s, .12 * s], [y + .5 * s, .10 * s]], 14, 8, id, { w: .2 });
    const ring = (x, z, y0, y1, r0, r1, id, w = 1) => { lathe(x, z, [[y0, r1], [y1 - .03, r1], [y1, r1 - .03], [y1, r0 + .02], [y1 - .03, r0], [y0, r0]], 30, 0, id, { w }); };

    /* ── 대욕장 ── */
    const P = { w: .5 }, base = (x0, x1, z0, z1) => box(x0, x1, 0, YF, z0, z1, 0, 'platform', { tm: 2, base: 1, ...P });
    base(-BX, BX, -BZ, -TZ); base(-BX, BX, TZ, BZ); base(TX, BX, -TZ, TZ); base(-BX, -TX, -TZ, TZ);
    box(-TX, TX, YB - .3, YB, -TZ, TZ, 6, 'tank', { base: 1, w: 1.4 });
    for (const [x0, x1, z0, z1] of [[-TX, -TX + .03, -TZ, TZ], [TX - .03, TX, -TZ, TZ], [-TX, TX, -TZ, -TZ + .03], [-TX, TX, TZ - .03, TZ]]) box(x0, x1, YB, YF + .03, z0, z1, 6, 'tank', { w: 1.4 });
    for (const s of both) { for (let i = 0; i < 9; i++) { const y = YF - .25 * (i + 1) + .1, z0 = s * (TZ - i * .24), z1 = s * (TZ - (i + 1) * .24); box(-TX, TX, YB, y, Math.min(z0, z1), Math.max(z0, z1), 6, 'stairs', { w: 1.2 }); if (!now) box(-TX + .02, TX - .02, y, y + .045, Math.min(z0, z1) - (s > 0 ? .03 : 0), Math.max(z0, z1) + (s < 0 ? .03 : 0), 3, 'stairs', { w: .4 }); } box(-TX, TX, YB, YB + .38, ...[s * (TZ - 2.16), s * (TZ - 3.2)].sort((a, b) => a - b), 6, 'stairs'); }
    quad([-TX + .04, YB + .02, 2.3], [-TX + .04, YB + .02, 2.75], [-TX + .04, YB + .55, 2.75], [-TX + .04, YB + .55, 2.3], [1, 0, 0], 5, 'drain');   // 남서쪽의 물 빠지는 구멍
    for (const [x0, x1, z0, z1] of [[-TX - .5, TX + .5, -TZ - .5, -TZ], [-TX - .5, TX + .5, TZ, TZ + .5], [-TX - .5, -TX, -TZ, TZ], [TX, TX + .5, -TZ, TZ]]) box(x0, x1, YF, YF + .035, z0, z1, 6, 'tank', { w: .8 });
    const pier = (x, z, a, b) => { const h = now ? .5 + 1.5 * vn(x * .4 + 9, z * .4) : 2.62; box(x - a, x + a, YF, YF + h, z - b, z + b, 0, 'court', { w: 1.6 }); box(x - a - .13, x + a + .13, YF, YF + h, z - b + .16, z + b - .16, 0, 'court', { w: 1.2 }); };
    const px = [-5.8, -2.9 + .25, -.0 - 1.35 + .0, 1.35, 2.65, 5.8].filter((_, i) => i !== 2 && i !== 3), row = [-5.4, -1.8, 1.8, 5.4];
    for (const s of both) for (const x of row) pier(x, s * CZ, .58, .48);
    for (let i = 0; i < 6; i++) pier(CX + 1.1, -7.3 + i * 2.92, .48, .58); for (const s of both) pier(CX + 1.1, s * CZ, .58, .58);
    if (!now) { for (const s of both) box(WX, CX + 1.7, YF + 2.62, YF + RH, s * CZ - .42, s * CZ + .42, 3, 'court', { w: .5 }); box(CX + .68, CX + 1.52, YF + 2.62, YF + RH, -CZ, CZ, 3, 'court', { w: .5 }); }
    const B0 = { low: .62 };
    wall(-BX, BX, BZ - 1.6, BZ, YF, RH, 'court', { ...B0, doors: [[-7.2, 1.9], [7.2, 1.9]] }); wall(-BX, BX, -BZ, -BZ + 1.6, YF, RH, 'court', B0); wall(-BX, -BX + 1.6, -BZ + 1.6, BZ - 1.6, YF, RH, 'court', B0); wall(BX - 1.5, BX, -BZ + 1.6, BZ - 1.6, YF, RH, 'court', { ...B0, doors: [[-20, 1.4]] });
    wall(VX, VX + .9, -VZ - 1, VZ + 1, YF, RH, 'court', { doors: [-11, -6.6, -2.2, 2.2, 6.6, 11].map(z => [z, 1.1]) }); for (const s of both) wall(WX - 1.2, BX - 1.5, s > 0 ? VZ : -VZ - 1, s > 0 ? VZ + 1 : -VZ, YF, RH, 'court', { doors: [[-3.6, 1.6], [3.6, 1.6]] });
    wall(WX - 1.2, WX, -VZ, VZ, YF, RH, 'court', { doors: [[-10.6, 1.2], [10.6, 1.2]] }); for (const z of [-8.8, -4.4, 0, 4.4, 8.8]) wall(VX + .9, BX - 1.5, z - .3, z + .3, YF, RH, 'court');
    for (const s of both) { for (const x of [-9.5, 9.5]) wall(x - .4, x + .4, ...(s > 0 ? [VZ + 1, BZ - 1.6] : [-BZ + 1.6, -VZ - 1]), YF, RH, 'court', { doors: [[s * 18, 1.3]] }); wall(-9.1, 9.1, s * 20.5 - .4, s * 20.5 + .4, YF, RH, 'court', { doors: [[-6, 1.4], [6, 1.4]] }); }
    if (now) { ring(...WELL, 0, YF + .55, .80, 1.15, 'bwell'); } else ring(...WELL, 0, YF + .62, .80, 1.15, 'bwell'); ring(...WELL, YF - .1, YF + .22, 1.35, 1.62, 'bwell');
    const R0 = YF + RH; roof(-BX, BX, -BZ, -CZ + .42, R0, 'court', { par: ['n', 'e', 'w', 's'], ends: ['n'] }); roof(-BX, BX, CZ - .42, BZ, R0, 'court', { par: ['n', 'e', 'w', 's'], ends: ['s'] }); roof(CX + .68, BX, -CZ + .42, CZ - .42, R0, 'court', { par: ['w', 'e'], ends: ['e'] }); roof(-BX, WX, -CZ + .42, CZ - .42, R0, 'court', { par: ['w', 'e'], ends: ['w'] });
    /* 굽은 천장 모양으로 벽돌을 내밀어 쌓은 하수도: 서쪽으로 나간다 */
    { const zc = 5.2, y0 = .75, L = [[.62, 1.15], [.47, .2], [.32, .2], [.17, .2]], x0 = -19.4, x1 = -BX + .02; let y = y0;
      for (const [hw, h] of L) { for (const s of both) box(x0, x1, y, y + h, ...[zc + s * hw, zc + s * 1.55].sort((a, b) => a - b), 0, 'drain', { w: 1.2 }); y += h; } box(x0 - .1, x1, y, y + .35, zc - 1.6, zc + 1.6, 0, 'drain'); box(x0 - 1.8, x1, y0 - .2, y0, zc - 1.6, zc + 1.6, 6, 'drain'); quad([x1 - .02, y0, zc - .62], [x1 - .02, y0, zc + .62], [x1 - .02, y, zc + .17], [x1 - .02, y, zc - .17], [-1, 0, 0], 5, 'drain'); }

    /* ── 북쪽의 작은 목욕방 여덟 칸 ── */
    { const id = 'baths', h = 2.9, zm = (NZ0 + NZ1) / 2; box(NX0, NX1, 0, NY, NZ0, NZ1, 0, id, { tm: 6, base: 1, w: .6 });
      wall(NX0, NX1, NZ1 - .6, NZ1, NY, h, id); wall(NX0, NX1, NZ0, NZ0 + .6, NY, h, id); wall(NX1 - .6, NX1, NZ0 + .6, NZ1 - .6, NY, h, id, { doors: [[zm, 1.2]] }); wall(NX0, NX0 + .6, NZ0 + .6, NZ1 - .6, NY, h, id);
      const w = (NX1 - NX0 - 1.2) / 4; for (const s of both) { const zi = zm + s * .85, a = Math.min(zi, zi + s * .5), b = Math.max(zi, zi + s * .5); wall(NX0 + .6, NX1 - .6, a, b, NY, h, id, { doors: [0, 1, 2, 3].map(i => [NX0 + .6 + w * (i + (s > 0 ? .3 : .7)), .8]) }); for (let i = 1; i < 4; i++) { const x = NX0 + .6 + w * i; wall(x - .25, x + .25, ...(s > 0 ? [b, NZ1 - .6] : [NZ0 + .6, a]), NY, h, id); } }
      box(NX0 + .7, NX1 + 1.4, NY - .02, NY + .03, zm - .32, zm + .32, 9, id, { w: .5 }); roof(NX0, NX1, NZ0, NZ1, NY + h, id, { par: ['n', 's', 'e', 'w'], ends: ['s'] }); }

    /* ── 벽돌 단 27개: 예전에는 곡물 창고라고 불렀다 ── */
    { const id = 'granary', g = .9, bw = (GX1 - GX0 - 8 * g) / 9, bd = (GZ1 - GZ0 - 2 * g) / 3;
      for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) { const x = GX0 + i * (bw + g), z = GZ0 + j * (bd + g), t = now ? GT - .9 * vn(i * .9 + 3, j * 1.3) : GT; now ? [0, 1, 2, 3].forEach(v => [0, 1].forEach(u => box(x + bw * u / 2, x + bw * (u + 1) / 2, 0, Math.max(G0 + .1, t - .55 * h2(i * 2 + u, j * 4 + v)), z + bd * v / 4, z + bd * (v + 1) / 4, 0, id, { base: 1, w: .8 }))) : box(x, x + bw, 0, t, z, z + bd, 0, id, { base: 1, w: .8 });
        if (now) { if (h2(i, j) > .72) box(x + .2, x + bw * (.3 + .3 * h2(j, i)), G0, t + .2 + .5 * h2(i, j + 4), z + .2, z + bd * (.2 + .3 * h2(i + 5, j)), 0, id); continue; }
        for (const u of [.12, .88]) for (const v of [.08, .5, .92]) box(x + bw * u - .16, x + bw * u + .16, GT, GT + 4.4, z + bd * v - .16, z + bd * v + .16, 10, id, { w: 1.1 }); box(x + .2, x + bw - .2, GT, GT + .12, z + .15, z + bd - .15, 3, id, { w: .3 }); }
      if (!now) { for (let j = 0; j < 3; j++) for (const v of [.08, .92]) { const z = GZ0 + j * (bd + g) + bd * v; box(GX0, GX1, GT + 4.2, GT + 4.5, z - .16, z + .16, 3, id, { w: .4 }); }
        for (const [z0, z1] of [[GZ0 + .55, GZ0 + .67], [GZ1 - .67, GZ1 - .55]]) for (let i = 0; i < 9; i++) { const x = GX0 + i * (bw + g); box(x + bw * .12, x + bw * .88, GT, GT + 1.5, z0, z1, 7, id, { w: .5 }); }
        roof(GX0 - .7, GX1 + .7, GZ0 - .7, GZ1 + .7, GT + 4.5, id, { ends: ['n', 's', 'e', 'w'] }); } }

    /* ── 성채의 단 ── */
    for (const [x0, x1, z0, z1] of [[29, 31.4, -10, 62], [31.4, 79, -12.4, -10], [76.6, 79, -62, -12.4]]) box(x0, x1, 0, G0 + .5, z0, z1, 4, 'platform', { base: 1, w: .35 });

    if (!now) for (const [x, z, y, id, k] of [[-12, -19, YF + RH, 'court', 0], [11, 20, YF + RH, 'court', 0], [-3, 23, YF + RH, 'court', 1], [5, -22, YF + RH, 'court', 1], [-12.4, 6, YF + RH, 'court', 2], [13, -5, YF + RH, 'court', 2], [58, 4.6, 3.5, 'street', 0], [45, 15.6, 3.5, 'street', 1], [57, 35, 3.64, 'house', 1], [45, 22.6, 3.64, 'house', 2], [85, -1.4, 3.4, 'street', 0], [72, 9, 3.4, 'street', 2], [83, 27, 6.2, 'street', 1], [72, 17, 6.2, 'street', 0], [85, 44, 3.6, 'street', 1], [72, 34, 3.6, 'street', 2], [51, 53, 3.5, 'street', 1]]) {
      const e = y + .36; if (k === 0) { box(x - 1.3, x + 1.3, e, e + .34, z - .75, z - .55, 1, id, { f: 1 }); box(x - 1.3, x + 1.3, e, e + .34, z + .55, z + .75, 1, id, { f: 1 }); box(x - 1.3, x - 1.1, e, e + .34, z - .55, z + .55, 1, id, { f: 1 }); box(x - 1.1, x + 1.2, e, e + .02, z - .55, z + .55, 5, id, { f: 1 }); }
      if (k === 1) { box(x - 1.2, x + 1.2, e, e + .05, z - .8, z + .8, 7, id, { f: 1 }); box(x + 1.5, x + 3.3, e, e + .05, z - .3, z + 1, 7, id, { f: 1 }); }
      if (k === 2) { for (const u of both) for (const v of both) box(x + u * 1.5 - .06, x + u * 1.5 + .06, e, e + 2.1, z + v * 1.1 - .06, z + v * 1.1 + .06, 10, id, { f: 1 }); box(x - 1.8, x + 1.8, e + 2.1, e + 2.18, z - 1.4, z + 1.4, 7, id, { f: 1 }); pot(x - .6, z + .3, e, 1, id); pot(x + .2, z - .4, e, .8, id); }
    }

    /* ── 시가지: 큰길, 골목, 집 ── */
    const SX0 = 60, SX1 = 69;   // 큰길의 폭 9 m
    const house = (x0, x1, z0, z1, h, c, o = {}) => {   // c: 안뜰 [x0, x1, z0, z1]
      const id = 'street', t = .62, q = { low: .62, w: .8 }; wall(x0, x1, z0, z0 + t, 0, h, id, { ...q, doors: o.n || [] }); wall(x0, x1, z1 - t, z1, 0, h, id, { ...q, doors: o.s || [] }); wall(x0, x0 + t, z0 + t, z1 - t, 0, h, id, q); wall(x1 - t, x1, z0 + t, z1 - t, 0, h, id, q);
      const [a, b, d, e] = c, y = 0; box(x0 + t, x1 - t, 0, .12, z0 + t, z1 - t, 2, id, { base: 1, w: .2 }); wall(a - .45, b + .45, d - .45, d, y, h, id, { ...q, doors: [[(a + b) / 2, 1.1]] }); wall(a - .45, b + .45, e, e + .45, y, h, id, { ...q, doors: [[(a + b) / 2 + .8, 1.1]] }); wall(a - .45, a, d, e, y, h, id, { ...q, doors: [[(d + e) / 2, 1.1]] }); wall(b, b + .45, d, e, y, h, id, q);
      if (now) { wall(x0 + t, a - .45, (d + e) / 2 - .25, (d + e) / 2 + .25, 0, h, id, q); wall(b + .45, x1 - t, d + 1, d + 1.5, 0, h, id, q); wall(a, a + .5, z0 + t, d - .45, 0, h, id, q); }
      roof(x0, x1, z0, d, h, id, { par: ['n', 's', 'e', 'w'], ends: [] }); roof(x0, x1, e, z1, h, id, { par: ['n', 's', 'e', 'w'], ends: ['s'] }); roof(x0, a, d, e, h, id, { par: ['w', 'e'] }); roof(b, x1, d, e, h, id, { par: ['w', 'e'], ends: ['e'] });
    };
    house(42, 60, 2, 18, 3.5, [48, 54, 7, 12.5], { s: [[45, 1.1]] }); house(69, 87, -4, 12, 3.4, [75, 81, 1, 7], { s: [[78, 1.1]] }); house(69, 87, 14.2, 29, 6.2, [74, 80, 18.6, 24.4], { n: [[82, 1.1]] }); house(69, 87, 31.2, 47, 3.6, [75, 82, 36, 42], { n: [[73, 1.1]] }); house(42, 60, 40.4, 55, 3.5, [48, 55, 45, 50], { n: [[46, 1.1]] });
    /* 자세히 보는 집: 문은 골목으로 나고, 방이 안뜰을 둘러싼다 */
    { const id = 'house', X0 = 42, X1 = 60, Z0 = 20.2, Z1 = 38.2, h = 3.5, t = .7, q = { low: .72 }; box(X0, X1, 0, .14, Z0, Z1, 2, id, { base: 1, w: .4 });
      wall(X0, X1, Z0, Z0 + t, .14, h, id, { ...q, doors: [[51.3, 1.2]] }); wall(X0, X1, Z1 - t, Z1, .14, h, id, q); wall(X0, X0 + t, Z0 + t, Z1 - t, .14, h, id, q); wall(X1 - t, X1, Z0 + t, Z1 - t, .14, h, id, q);
      wall(47.4, 47.9, Z0 + t, Z1 - t, .14, h, id, { ...q, doors: [[22.6, 1], [28.2, 1.3], [35, 1]] }); wall(54.6, 55.1, Z0 + t, Z1 - t, .14, h, id, { ...q, doors: [[26.5, 1], [31, 1], [35.6, 1]] }); wall(47.9, 54.6, 25, 25.5, .14, h, id, { ...q, doors: [[49.4, 1.2]] }); wall(47.9, 54.6, 32.4, 32.9, .14, h, id, { ...q, doors: [[51, 1.2]] });
      wall(X0 + t, 47.4, 25, 25.5, .14, h, id, q); wall(X0 + t, 47.4, 31, 31.5, .14, h, id, q); wall(55.1, X1 - t, 24.6, 25.1, .14, h, 'bathroom', { ...q, doors: [[56.1, .9]] }); wall(55.1, X1 - t, 28.6, 29, .14, h, id, q); wall(55.1, X1 - t, 33.6, 34, .14, h, id, q);
      box(56.7, 59.2, .14, .30, 21, 23.9, 6, 'bathroom', { w: 1.5 }); for (const [a, b, c, d] of [[56.55, 59.3, 23.9, 24.02], [56.55, 56.7, 21, 23.9]]) box(a, b, .14, .40, c, d, 6, 'bathroom'); box(58.6, 58.85, .30, .325, 20.2, 23.6, 5, 'bathroom', { w: .5 });
      ring(HW[0], HW[1], .14, now ? 1.5 : .95, .52, .84, 'well', 1.6); box(HW[0] - 1.7, HW[0] + 1.7, .14, .20, HW[1] - 1.7, HW[1] + 1.7, 6, 'well');
      if (!now) { for (let i = 0; i < 13; i++) box(53.5, 54.6, .14, .14 + .27 * (i + 1), 32.4 - .27 * (i + 1) - .2, 32.4 - .27 * i - .2, 0, id, { w: .4 }); for (const [x, z, s] of [[48.6, 31.6, 1.3], [49.5, 31.9, 1], [48.5, 30.6, .8], [46.8, 26.2, 1.1], [43.4, 30.3, 1.2], [43.4, 29.4, .9]]) pot(x, z, .16, s);
        box(50.4, 52.4, .14, .19, 26.4, 28, 7, id, { w: .3 }); roof(X0, X1, Z0, 25.25, h + .14, id, { par: ['n', 's', 'e', 'w'] }); roof(X0, X1, 32.65, Z1, h + .14, id, { par: ['n', 's', 'e', 'w'], ends: ['s'] }); roof(54.6, X1, 25.25, 32.65, h + .14, id, { par: ['w', 'e'], ends: ['e'] }); } }
    /* 덮개를 덮은 하수도: 골목에서 큰길로 이어진다 */
    { const id = 'sewer', dr = (ax, c, a, b) => { const bx = (u0, u1, y0, y1, d0, d1, m, o) => ax === 'x' ? box(u0, u1, y0, y1, c + d0, c + d1, m, id, o) : box(c + d0, c + d1, y0, y1, u0, u1, m, id, o); bx(a, b, 0, .13, -.62, -.30, 0, { base: 1 }); bx(a, b, 0, .13, .30, .62, 0, { base: 1 }); bx(a, b, .004, .02, -.3, .3, 5, { base: 1 }); const n = Math.round((b - a) / .62); for (let i = 0; i < n; i++) { const gap = i % 13 === 9 || i % 13 === 10 || now && h2(i, c) > .55; if (gap) continue; const u = a + (b - a) * i / n; bx(u + .02, u + (b - a) / n - .02, .13, .24, -.52, .52, 9, { w: 1.6 }); } };
      dr('x', 19.6, 42, 60.4); dr('z', 61, -8, 56); dr('z', 68, -8, 56); dr('x', 13.2, 69, 87); dr('x', 30.2, 69, 87); box(60.1, 62, 0, .36, 18.6, 20.6, 0, id, { base: 1, tm: 5 }); for (const [a, b, c, d] of [[60, 62.1, 18.5, 18.8], [60, 62.1, 20.4, 20.7], [60, 60.3, 18.8, 20.4], [61.8, 62.1, 18.8, 20.4]]) box(a, b, 0, .52, c, d, 0, id, { base: 1 }); }
    if (!now) {   // 큰길의 소달구지
      const id = 'street', cx = 65.4, cz = 25, disc = x => prism(Array.from({ length: 20 }, (_, i) => { const a = i / 20 * 6.28318; return [cz + Math.cos(a) * .62, .62 + Math.sin(a) * .62]; }), x - .06, x + .06, 3, id, { ax: 'x', w: .5 }); disc(cx - .85); disc(cx + .85); box(cx - .95, cx + .95, .58, .66, cz - .06, cz + .06, 3, id); box(cx - .7, cx + .7, .78, .88, cz - 1.5, cz + 1.4, 3, id); for (const s of both) box(cx + s * .7 - .05, cx + s * .7 + .05, .88, 1.3, cz - 1.5, cz + 1.4, 7, id); box(cx - .06, cx + .06, .74, .84, cz + 1.4, cz + 4, 3, id); for (const [x, z] of [[-.3, -.9], [.3, -.8], [-.3, 0], [.3, .1], [0, .8]]) pot(cx + x, cz + z, .88, .95, id);
    } else {
      /* 뒷날의 불탑과 드러난 우물 */
      const id = 'stupa', cx = 52, cz = -36; for (let i = 0; i < 7; i++) { const e = 15 - i * 1.35; box(cx - e * 1.1, cx + e * 1.1, 0, G0 + .5 + i * .72, cz - e, cz + e, 4, id, { base: 1, w: .3 }); }
      lathe(cx, cz, [[7.2, 5.4], [8.6, 5.3], [8.8, 5.0], [10.4, 4.75], [11.6, 4.3], [12.2, 3.2], [12.1, 1.6], [11.2, 1.4], [10.6, 0]], 40, 4, id, { w: .8 }); for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283, r = 10 + 3 * h2(i, 2); box(cx + Math.cos(a) * r - .8, cx + Math.cos(a) * r + .8, G0 + 1, G0 + 3.2 + 2.4 * h2(i, 7), cz + Math.sin(a) * r - .4, cz + Math.sin(a) * r + .4, 0, id, { w: .4 }); }
      ring(51, 10, 0, 3.4, .5, .86, 'well'); ring(78, 38.4, 0, 4.1, .52, .9, 'well'); ring(77, 21.5, 0, 2.4, .5, .84, 'well');
    }
    return G.quads;
  }
  /* 카메라가 파고들지 않게 쓰는 어림 높이 (화면 단위) */
  const sm = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const hill = (x, z) => G0 * Math.max(sm(93, 85, -x) * sm(31, 29.6, x), sm(93, 85, -x) * sm(79, 77.4, x) * sm(-10.2, -11.8, z)) * sm(84, 66, Math.abs(z));
  function cover(x, z, now) {
    x /= K; z /= K; const r = (x0, x1, z0, z1, h) => h * (1 - sm(0, 1.6, Math.max(x0 - x, x - x1, z0 - z, z - z1))); const court = x > WX && x < CX + .6 && Math.abs(z) < CZ - .5;
    return Math.max(hill(x, z), now ? r(-BX, BX, -BZ, BZ, 5.2) : court ? YF : r(-BX, BX, -BZ, BZ, 8.2), r(NX0, NX1, NZ0, NZ1, now ? 4.4 : 7), r(GX0, GX1, GZ0, GZ1, now ? 4.8 : 9.4), r(42, 60, 2, 18, now ? 1.6 : 4.6), r(69, 87, -4, 47, now ? 2 : 7.2), r(42, 60, 20.2, 38.2, now ? 1.4 : x > 47.9 && x < 54.6 && z > 25.5 && z < 32.4 ? 1 : 4.6), r(42, 60, 40.4, 55, now ? 1.6 : 4.6), now ? r(38, 66, -50, -22, 12.4) : 0) * K;
  }
  /* 자른 면(x = 0). 점은 [z, y] */
  const R = (a, b, y0, y1) => [[a, y0], [b, y0], [b, y1], [a, y1]];
  function section(now) {
    const S = { fill: [], brick: [], wood: [], tar: [] }, R0 = YF + RH, two = f => { for (const s of [-1, 1]) f(s); };
    S.fill.push(R(-BZ, BZ, 0, YB - .5)); two(s => S.fill.push(R(s * (TZ + 1.55), s * BZ, 0, YF - .16), R(s * TZ, s * (TZ + 1.55), 0, YB - .5)));
    S.brick.push(R(-TZ - 1.55, TZ + 1.55, YB - .5, YB)); two(s => { S.brick.push(R(s * TZ, s * (TZ + 1.55), YB, YF), R(s * (TZ + 1.5), s * BZ, YF - .16, YF)); for (let i = 0; i < 9; i++) S.brick.push(R(s * (TZ - i * .24), s * (TZ - (i + 1) * .24), YB, YF - .25 * (i + 1) + .1)); S.brick.push(R(s * (TZ - 2.16), s * (TZ - 3.2), YB, YB + .38)); });
    S.tar.push(R(-TZ - 1.02, TZ + 1.02, YB - .36, YB - .28)); two(s => S.tar.push(R(s * (TZ + .92), s * (TZ + 1.02), YB - .36, YF - .06)));
    const wallAt = (a, b, h, s) => S.brick.push(R(s * a, s * b, YF, YF + (now ? .5 + 1.1 * h2(a, s) : h)));
    two(s => { wallAt(BZ - 1.6, BZ, RH, s); wallAt(VZ, VZ + 1, RH, s); wallAt(20.1, 20.9, RH, s); });
    if (!now) two(s => { S.wood.push(R(s * (CZ - .42), s * (CZ + .42), YF + 2.62, R0), R(s * (CZ - .42), s * BZ, R0, R0 + .14)); S.fill.push(R(s * (CZ - .42), s * BZ, R0 + .14, R0 + .36), R(s * (BZ - .34), s * BZ, R0 + .36, R0 + .98), R(s * (CZ - .42), s * (CZ - .08), R0 + .36, R0 + .98)); });
    return S;
  }
  /* 시작 화면에 깔리는 설계선 */
  const wire = [], W3 = (a, b) => wire.push([a.map(v => v * K), b.map(v => v * K)]), rect = (x0, x1, z0, z1, y) => { W3([x0, y, z0], [x1, y, z0]); W3([x1, y, z0], [x1, y, z1]); W3([x1, y, z1], [x0, y, z1]); W3([x0, y, z1], [x0, y, z0]); };
  for (const y of [0, YF + RH]) rect(-BX, BX, -BZ, BZ, y); for (const [x, z] of [[-BX, -BZ], [BX, -BZ], [BX, BZ], [-BX, BZ]]) W3([x, 0, z], [x, YF + RH, z]); rect(-TX, TX, -TZ, TZ, YF); rect(-TX, TX, -TZ, TZ, YB); rect(WX, CX, -CZ, CZ, YF); rect(NX0, NX1, NZ0, NZ1, 0);
  for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) { const w = 4.76, d = 8.4; rect(GX0 + i * (w + .9), GX0 + i * (w + .9) + w, GZ0 + j * (d + .9), GZ0 + j * (d + .9) + d, 0); }
  for (const [a, b, c, d] of [[42, 60, 2, 18], [42, 60, 20.2, 38.2], [42, 60, 40.4, 55], [69, 87, -4, 12], [69, 87, 14.2, 29], [69, 87, 31.2, 47]]) rect(a, b, c, d, 0);

  const TOP = 9.4, H = TOP * K, COURSES = 48;
  return {
    name: '모헨조다로 유적', K, H, HALF: 88 * K, HALFZ: 60 * K, GRID: [-46 * K, 56 * K], SEAM: [2.3, .62, 2.3], COURSES, CH: H / COURSES, CUT: 0, ORB: 92, GLOW: 2.5, POLAR: .22, NEAR: 7, ROOFS, model, cover, section, hill,
    SEATS: s => (s.m === 3 ? .35 : 1) * ({ court: 1.5, tank: 3, stairs: 2.4, granary: .75, street: .6, house: .9, platform: .7, sewer: 1.2 }[s.id] ?? 1),
    wire, dims: { K, G0, YF, YB, RH, BX, BZ, TX, TZ, CX, CZ, WX, VX, VZ, GX0, GX1, GZ0, GZ1, GT, NX0, NX1, NZ0, NZ1, NY, WELL, HW },
    VIEWS: { start: { dir: [.45, .34, 1], target: [0, 72, 0], r: 96 }, outside: { dir: [.50, .84, 1], target: [2, 10, 6], r: 56, rw: 132 }, section: { dir: [1, .13, .04], target: [0, 42, 0], r: 38, rw: 114 } },
    RISE: { dir: [.42, .74, 1], target: [26, 16, 14], r: 104, rw: 430 },
    maskBox: { z0: -30 * K, z1: 30 * K, y0: -.5 * K, y1: 9 * K },
    pick: (id, t, S) => BUILDING.parts.some(p => p.id === id) ? id : null,
    ...window.TEXT(K)
  };
})();
