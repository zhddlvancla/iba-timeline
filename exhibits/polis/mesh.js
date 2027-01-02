/* 건물을 이루는 면을 쌓아 가는 도구. 숫자는 미터이고, 목록에는 K배로 키워 담는다.
   면 하나 = { p: 꼭짓점 4개, n: 방향, m: 재질, id: 설명 항목, vn: 둥근 면의 꼭짓점 방향, uv, v: 덩어리마다 다른 값, f: 1 지붕 2 자르지 않음, w: 입자를 뿌리는 양 } */
window.Mesh = K => {
  const quads = [], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); }, up = v => v.map(c => c * K);
  let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const quad = (a, b, c, d, hint, m, id, o = {}) => {
    let n = cr(sub(c, a), sub(d, b)), uv = o.uv; if (Math.hypot(...n) < 1e-7) return; n = unit(n);
    if (dot(n, hint) < 0) { n = n.map(v => -v); [b, d] = [d, b]; if (uv) uv = [uv[0], uv[3], uv[2], uv[1]]; }
    quads.push({ p: [a, b, c, d].map(up), n, m, id, ...o, uv, vn: undefined });
  };
  const box = (x0, x1, y0, y1, z0, z1, m, id, o = {}) => {
    const P = (i, j, k) => [i ? x1 : x0, j ? y1 : y0, k ? z1 : z0], { tm = m, bm = m, base, ...q } = o; q.v ??= rnd();
    quad(P(0, 0, 0), P(0, 1, 0), P(0, 1, 1), P(0, 0, 1), [-1, 0, 0], m, id, q); quad(P(1, 0, 0), P(1, 1, 0), P(1, 1, 1), P(1, 0, 1), [1, 0, 0], m, id, q);
    quad(P(0, 0, 0), P(1, 0, 0), P(1, 1, 0), P(0, 1, 0), [0, 0, -1], m, id, q); quad(P(0, 0, 1), P(1, 0, 1), P(1, 1, 1), P(0, 1, 1), [0, 0, 1], m, id, q);
    quad(P(0, 1, 0), P(1, 1, 0), P(1, 1, 1), P(0, 1, 1), [0, 1, 0], tm, id, q); if (!base) quad(P(0, 0, 0), P(1, 0, 0), P(1, 0, 1), P(0, 0, 1), [0, -1, 0], bm, id, q);
  };
  // 볼록한 단면 [x, y]를 z 방향으로 늘인 기둥꼴. ax가 'x'면 단면은 [z, y]이고 x 방향으로 늘인다. mats: 변마다 다른 재질
  const prism = (poly, a, b, m, id, o = {}) => {
    const { ax = 'z', mats, cap = m, ...q } = o; q.v ??= rnd(); const P = ([s, y], t) => ax === 'z' ? [s, y, t] : [t, y, s], n = poly.length, cx = poly.reduce((s, p) => s + p[0], 0) / n, cy = poly.reduce((s, p) => s + p[1], 0) / n;
    poly.forEach((p, i) => { const r = poly[(i + 1) % n], mx = (p[0] + r[0]) / 2 - cx, my = (p[1] + r[1]) / 2 - cy; let nx = r[1] - p[1], ny = p[0] - r[0]; if (nx * mx + ny * my < 0) { nx = -nx; ny = -ny; } quad(P(p, a), P(r, a), P(r, b), P(p, b), ax === 'z' ? [nx, ny, 0] : [0, ny, nx], mats?.[i] ?? m, id, q); });
    for (const [t, s] of [[a, Math.sign(a - b)], [b, Math.sign(b - a)]]) for (let i = 1; i < n - 1; i += 2) quad(P(poly[0], t), P(poly[i], t), P(poly[i + 1], t), P(poly[Math.min(i + 2, n - 1)] === poly[i + 1] ? poly[0] : poly[i + 2], t), ax === 'z' ? [0, 0, s] : [s, 0, 0], cap, id, q);
  };
  // 점의 그물을 부드러운 면으로 잇는다. g[i][k], closed: k 방향으로 이어 붙임, out(점): 바깥쪽을 알려 주는 점
  const skin = (g, closed, axis, m, id, o = {}) => {
    const R = g.length, C = g[0].length, at = (i, k) => g[Math.max(0, Math.min(R - 1, i))][closed ? (k + C) % C : Math.max(0, Math.min(C - 1, k))], { uvs, ...q } = o; q.v ??= rnd();
    const nor = g.map((r, i) => r.map((p, k) => { let n = cr(sub(at(i, k + 1), at(i, k - 1)), sub(at(i + 1, k), at(i - 1, k))); if (Math.hypot(...n) < 1e-9) n = sub(p, axis[Math.max(0, Math.min(R - 1, i === 0 ? 1 : i - 1))]).map((v, j) => sub(p, axis[i])[j] || v); n = unit(n); return dot(n, sub(p, axis[i])) < -1e-6 ? n.map(v => -v) : n; }));
    for (let i = 0; i < R - 1; i++) for (let k = 0; k < (closed ? C : C - 1); k++) {
      const j = (k + 1) % C, p = [g[i][k], g[i][j], g[i + 1][j], g[i + 1][k]], n = cr(sub(p[2], p[0]), sub(p[3], p[1])); if (Math.hypot(...n) < 1e-9) continue; const h = nor[i][k], s = dot(n, h) < 0 ? -1 : 1;
      quads.push({ p: p.map(up), n: unit(n).map(v => v * s), m, id, ...q, vn: [nor[i][k], nor[i][j], nor[i + 1][j], nor[i + 1][k]], uv: uvs && [uvs(i, k), uvs(i, k + 1), uvs(i + 1, k + 1), uvs(i + 1, k)] });
    }
  };
  // 옆모습 [y, 반지름]을 돌려 만든 둥근 것
  const lathe = (x, z, prof, seg, m, id, o) => skin(prof.map(([y, r]) => Array.from({ length: seg }, (_, k) => { const a = k / seg * 6.28318; return [x + Math.cos(a) * r, y, z + Math.sin(a) * r]; })), true, prof.map(([y]) => [x, y, z]), m, id, o);
  /* 기둥 몸통: 세로 홈 n줄, 가운데가 살짝 부푼 배흘림. frac < 1이면 부러진 기둥 */
  const shaft = (x, z, y0, h, rb, rt, n, m, id, { seg = 4, rows = 4, frac = 1, depth = .055, ent = .018, ...o } = {}) => {
    o.v ??= rnd(); const R = s => rb + (rt - rb) * s + ent * 4 * s * (1 - s), ys = Array.from({ length: rows + 1 }, (_, i) => i / rows * frac), ax = ys.map(s => [x, y0 + s * h, z]);
    for (let f = 0; f < n; f++) skin(ys.map(s => Array.from({ length: seg + 1 }, (_, k) => { const a = (f + k / seg) / n * 6.28318, r = R(s) * (1 - depth * Math.sin(Math.PI * k / seg)); return [x + Math.cos(a) * r, y0 + s * h, z + Math.sin(a) * r]; })), false, ax, m, id, { ...o, uvs: (i, k) => [(f + k / seg) / n, ys[i] * h] });
    if (frac < 1) for (let k = 0; k < 12; k += 2) { const P = j => { const a = j / 12 * 6.28318; return [x + Math.cos(a) * R(frac) * .97, y0 + frac * h + .12 * rnd(), z + Math.sin(a) * R(frac) * .97]; }; quad([x, y0 + frac * h + .05, z], P(k), P(k + 1), P(k + 2), [0, 1, 0], m, id, o); }
  };
  const doric = (x, z, y0, h, rb, rt, n, m, id, o = {}) => {
    const c = rb * .9, a = c * .42; shaft(x, z, y0, h - c, rb, rt, n, m, id, o); if ((o.frac ?? 1) < 1) return; const q = { f: o.f, v: o.v, w: o.w };
    lathe(x, z, [[y0 + h - c, rt * .985], [y0 + h - c * .84, rt * 1.0], [y0 + h - c * .80, rt * 1.06], [y0 + h - c * .62, rt * 1.22], [y0 + h - c * .48, rt * 1.36], [y0 + h - a, rt * 1.40]], 28, m, id, q); const e = rt * 1.42; box(x - e, x + e, y0 + h - a, y0 + h, z - e, z + e, m, id, q);
  };
  /* 팔다리와 옷자락: 길 [x, y, z, 폭, 두께]를 따라가는 둥근 관. tf: 자리 옮김, side: 폭의 방향 */
  const limb = (path, side, seg, m, id, tf, { fold = 0, waves = 11, ...o } = {}) => {
    const g = [], ax = []; o.v ??= rnd(); const ph = rnd() * 6;
    path.forEach(([x, y, z, a, b], i) => {
      const q = path[Math.max(0, i - 1)], r = path[Math.min(path.length - 1, i + 1)], t = unit([r[0] - q[0], r[1] - q[1], r[2] - q[2]]), s = dot(side, t), u = unit(side.map((v, j) => v - s * t[j])), w = cr(t, u), F = Array.isArray(fold) ? fold[i] : fold;
      g.push(Array.from({ length: seg }, (_, k) => { const c = k / seg * 6.28318, e = 1 + F * Math.sin(c * waves + ph + Math.sin(c * 2 + i * .35) * .7); return tf([0, 1, 2].map(j => [x, y, z][j] + (u[j] * Math.cos(c) * a + w[j] * Math.sin(c) * b) * e)); })); ax.push(tf([x, y, z]));
    }); skin(g, true, ax, m, id, o);
  };
  /* 사람 조각. pose: stand 옷 입은 선 사람, stride 걷는 사람, sit 앉은 사람, lie 비스듬히 누운 사람. c: { 옷, 살, 머리 } 재질, s: 키, yaw: 바라보는 쪽(0 = +z) */
  const figure = (pose, pos, s, yaw, c, id, o = {}) => {
    const { seg = 18, mir = 1, arms = [.4, -.2], ...q } = o, cs = Math.cos(yaw), sn = Math.sin(yaw), tf = ([x, y, z]) => { x *= mir; return [pos[0] + (x * cs + z * sn) * s, pos[1] + y * s, pos[2] + (-x * sn + z * cs) * s]; }, S = [1, 0, 0], v = q.v ?? rnd(), L = (p, m, sg, e = {}, sd = S) => limb(p, sd, sg, m, id, tf, { ...q, v, ...e });
    const head = (x, y, z) => { L([[x, y - .075, z - .005, .03, .032], [x, y - .05, z, .036, .042], [x, y - .012, z + .004, .046, .056], [x, y + .025, z + .002, .047, .058], [x, y + .055, z - .004, .034, .044], [x, y + .07, z - .008, .002, .002]], c.skin, 10); L([[x, y - .045, z - .032, .034, .02], [x, y, z - .022, .052, .046], [x, y + .04, z - .014, .049, .056], [x, y + .078, z - .01, .004, .004]], c.hair, 10); };
    const torso = (x, y, z, dx, dz) => { L([[x, y, z, .105, .085], [x + dx * .3, y + .10, z + dz * .3, .10, .078], [x + dx * .7, y + .20, z + dz * .7, .125, .088], [x + dx, y + .27, z + dz, .135, .066], [x + dx, y + .305, z + dz, .05, .042], [x + dx, y + .34, z + dz, .032, .032]], c.cloth, seg + 14, { fold: [.07, .09, .08, .05, .02, 0], waves: 7 }); head(x + dx * 1.1, y + .40, z + dz * 1.1 + .01); };
    const arm = (sx, x, y, z, e, h) => { const m = [x + sx * (.145 + .05 * Math.abs(e)), y - .15 + .16 * Math.max(0, e), z + .04 + .05 * Math.abs(e)]; L([[x + sx * .125, y, z, .036, .036], [(x + sx * .125 + m[0]) / 2, (y + m[1]) / 2, (z + m[2]) / 2, .034, .034], [...m, .027, .027]], c.skin, 8); L([[...m, .027, .027], [m[0] + sx * .06 * (1 - h), m[1] - .10 + .22 * h, m[2] + .10, .021, .021], [m[0] + sx * .07 * (1 - h), m[1] - .13 + .29 * h, m[2] + .125, .016, .022]], c.skin, 8); };
    if (pose === 'stand' || pose === 'stride') {
      const k = pose === 'stride' ? 1 : 0; L([[-.05 * k, 0, 0, .155 + .10 * k, .115], [-.045 * k, .06, 0, .148 + .085 * k, .108], [-.03 * k, .22, 0, .138 + .05 * k, .105], [-.01 * k, .38, 0, .13 + .015 * k, .10], [0, .50, 0, .125, .097], [0, .56, 0, .108, .088]], c.cloth, seg * 2 + 14, { fold: [.17, .17, .15, .11, .08, .06], waves: 11 });
      L([[-.01 * k, .44, 0, .150, .118], [0, .50, 0, .140, .108], [0, .565, 0, .118, .092], [0, .60, 0, .100, .080]], c.cloth, seg * 2 + 14, { fold: [.13, .11, .07, .03], waves: 10 });   // 허리띠 위로 접어 내린 옷자락
      torso(0, .55, 0, .05 * k, 0); arm(1, .05 * k, .80, 0, arms[0], .8); arm(-1, .05 * k, .80, 0, arms[1], .1);
    } else if (pose === 'sit') {
      L([[0, .02, .21, .14, .06], [0, .15, .23, .135, .07], [0, .28, .235, .13, .085], [0, .345, .17, .13, .085], [0, .35, .04, .135, .09], [0, .36, -.06, .125, .085]], c.cloth, seg * 2 + 10, { fold: [.18, .17, .13, .09, .07, .05], waves: 9 }); torso(0, .36, -.03, 0, -.02);
      arm(1, 0, .61, -.05, arms[0], .4); arm(-1, 0, .61, -.05, arms[1], .1); const P = (a, b, d, e, f, g) => { const A = tf([a, d, f]), G = tf([b, e, g]); box(Math.min(A[0], G[0]), Math.max(A[0], G[0]), A[1], G[1], Math.min(A[2], G[2]), Math.max(A[2], G[2]), c.seat ?? c.skin, id, { ...q, v }); }; P(-.13, .13, 0, .29, -.13, .12);
    } else {   // 누운 사람: 머리는 +x 쪽
      L([[-.52, .05, .03, .035, .04], [-.40, .10, .02, .05, .05], [-.26, .20, .02, .062, .062], [-.12, .13, .02, .085, .085], [0, .11, 0, .10, .10]], c.cloth, seg, { fold: .07, waves: 8 }, [0, 0, 1]); L([[-.58, .035, -.05, .03, .035], [-.36, .06, -.06, .05, .05], [-.05, .10, -.04, .09, .09]], c.cloth, seg, { fold: .06, waves: 8 }, [0, 0, 1]);
      L([[-.03, .11, 0, .10, .09], [.10, .17, 0, .10, .085], [.20, .27, 0, .115, .09], [.25, .35, 0, .10, .06], [.265, .385, 0, .034, .034], [.275, .41, 0, .03, .03]], c.skin, seg, {}, [0, 0, 1]); head(.285, .46, .01);
      L([[.24, .33, -.10, .036, .036], [.36, .19, -.10, .032, .032], [.42, .03, -.06, .024, .024]], c.skin, 8, {}, [0, 0, 1]); L([[.23, .33, .10, .036, .036], [.12, .24, .17, .030, .030], [-.05, .24, .16, .02, .02]], c.skin, 8, {}, [0, 0, 1]);
    }
  };
  // 말의 머리와 목: 박공의 귀퉁이에 둔다
  const horse = (pos, s, yaw, m, id, o = {}) => { const cs = Math.cos(yaw), sn = Math.sin(yaw), tf = ([x, y, z]) => [pos[0] + (x * cs + z * sn) * s, pos[1] + y * s, pos[2] + (-x * sn + z * cs) * s]; limb([[-.35, -.05, 0, .16, .30], [-.12, .30, 0, .12, .24], [.10, .62, 0, .10, .19], [.24, .74, 0, .10, .16], [.42, .62, 0, .085, .13], [.60, .46, 0, .06, .085], [.70, .38, 0, .05, .07], [.74, .35, 0, .01, .01]], [0, 0, 1], 12, m, id, tf, o); for (const g of [-1, 1]) limb([[.14, .84, g * .06, .02, .035], [.13, .96, g * .07, .004, .004]], [0, 0, 1], 6, m, id, tf, o); };
  return { quads, quad, box, prism, skin, lathe, shaft, doric, limb, figure, horse, rnd };
};
/* 둘레 장면에서도 같은 도구로 만든 것을 여러 개 놓을 수 있게 한다 */
