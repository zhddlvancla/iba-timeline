/* 파르테논 신전의 크기와 형태. 설명 글은 text.js에 있다.
   아래 숫자는 모두 미터이고, 화면에서는 K배로 키워 쓴다.
   좌표: x = 남쪽(긴 변), y = 위, -z = 동쪽(정면), 원점 = 땅바닥의 한가운데.
   기단의 폭과 길이, 바깥 기둥, 두 방의 크기는 자료를 따랐고, 자료에 없는 값에는 '어림'이라고 적었다. */
window.PARTHENON = (() => {
  const K = 5, HX = 15.44, HZ = 34.75, YS = 1.55, YF = 2.25;          // 맨 윗단의 절반 크기 30.88 × 69.5 m, 맨 윗단과 방 바닥의 높이(방 바닥은 어림)
  const CX = 14.43, CZ = 33.72, CH0 = 10.43, YA = YS + CH0;          // 바깥 기둥의 축, 기둥 높이, 들보 밑
  const YR = YA + 1.35, YC = YR + 1.35, YT = YA + 3.29;               // 프리즈 밑, 처마 밑, 처마 위
  const FX = 15.32, FZ = 34.61, SLOPE = .242, EAVE = 16.04, YTOP = YT + EAVE * SLOPE + .38;   // 들보의 바깥 면, 지붕 물매(박공의 폭과 높이에서), 처마 끝, 용마루
  const WI = 9.6, WO = 10.75, EI = -22.3, PW0 = 7.6, PW1 = 8.7, WE = 22.1, WL = 1.6, YCE = YF + 12.5;   // 안벽·바깥벽, 동쪽 방 앞벽, 두 방 사이 벽, 서쪽 방 끝, 앞뒤 벽 두께(어림), 천장
  const frontX = [2.148, 6.444, 10.74, CX], sideZ = [0, 4.29, 8.58, 12.87, 17.16, 21.45, 25.74, 30.03, CZ];
  const triF = [0, 2.148, 4.296, 6.444, 8.59, 10.74, 12.82, 14.9], triS = [...Array.from({ length: 15 }, (_, i) => i * 2.145), 32.11, 34.19];
  const DOOR = 2.45, DH = 9.8;                                         // 문의 폭의 절반과 높이(어림)
  const BASEZ = -5.5;                                                  // 신상 받침대의 가운데
  const lite = Math.min(innerWidth, innerHeight) < 600;
  /* 재질 번호는 look.js와 짝을 이룬다: 0 벽돌처럼 쌓은 대리석, 1 기둥, 2 바닥, 3 붉은 칠, 4 푸른 칠, 5 기와, 6 나무, 7 금, 8 상아,
     9 메토프, 10 프리즈, 11 조각의 옷, 12 조각의 살, 13 조각의 머리카락, 14 천장, 15 통돌, 16 청동 문, 17 석회암 기초 */
  function model(now) {
    const G = Mesh(K), { box, prism, quad, doric, shaft, lathe, figure, horse, limb } = G, seg = lite ? 3 : 4, both = [-1, 1];
    const col = (x, z, frac = 1) => doric(x, z, YS, CH0, .953, .74, 20, 1, 'columns', { seg, rows: now ? 6 : 5, frac });
    /* 기단 */
    [[1.4, 0, .51], [.7, .51, 1.02], [0, 1.02, YS]].forEach(([e, a, b], i) => box(-HX - e, HX + e, a, b, -HZ - e, HZ + e, 0, 'steps', { tm: 2, base: !i }));
    /* 바깥 기둥 46개 */
    const broken = { '-2': .52, '-1': .28, 0: .12, 1: .22, 2: .6 };   // 오늘날 남쪽 가운데(개략)
    for (const s of both) for (const x of frontX) for (const g of both) col(g * x, s * CZ);
    for (const g of both) for (let k = -7; k <= 7; k++) col(g * CX, Math.sign(k) * sideZ[Math.abs(k)], now && g > 0 ? broken[k] ?? 1 : 1);
    /* 들보: ax 'x'는 앞뒤 면, 'z'는 옆면. a~b 구간만 놓는다 */
    const rail = (ax, s, a, b) => {
      const D = ax === 'x' ? FZ : FX, bx = (u0, u1, y0, y1, d0, d1, m, o) => { const [p, q] = s > 0 ? [d0, d1] : [-d1, -d0]; ax === 'x' ? box(u0, u1, y0, y1, p, q, m, 'entab', o) : box(p, q, y0, y1, u0, u1, m, 'entab', o); };
      const list = (ax === 'x' ? triF : triS).flatMap(v => v ? [-v, v] : [0]).sort((p, q) => p - q), inn = ax === 'x' ? 0 : 1.78; a = Math.max(a, -(ax === 'x' ? FX : FZ)); b = Math.min(b, ax === 'x' ? FX : FZ);
      const a1 = Math.max(a, -(ax === 'x' ? FX : FZ - inn)), b1 = Math.min(b, ax === 'x' ? FX : FZ - inn);
      bx(a1, b1, YA, YR, D - 1.78, D, 15); bx(a1, b1, YR, YC, D - 1.78, D - .06, 15); bx(a, b, YR - .11, YR, D, D + .06, 3);
      const e = .72, c0 = a <= -(ax === 'x' ? FX : FZ) + .01 ? a - (ax === 'x' ? e : -1.78) : a, c1 = b >= (ax === 'x' ? FX : FZ) - .01 ? b + (ax === 'x' ? e : -1.78) : b; bx(c0, c1, YC + .06, YT, D - 1.78, D + e, 15); bx(a, b, YC, YC + .10, D - .06, D + .03, 3);
      const put = (t, w) => t - w / 2 >= a - .02 && t + w / 2 <= b + .02;
      list.forEach((t, i) => {
        if (put(t, .84)) { for (const o of [-.28, 0, .28]) bx(t + o - .105, t + o + .105, YR, YC, D - .06, D + .035, 4, { w: 1.4 }); bx(t - .42, t + .42, YR, YC, D - .1, D - .02, 4); bx(t - .42, t + .42, YC - .13, YC, D - .06, D + .045, 4); bx(t - .42, t + .42, YR - .19, YR - .11, D, D + .05, 4); bx(t - .42, t + .42, YC - .02, YC + .06, D + .06, D + e - .06, 4); }
        const r = list[i + 1]; if (r === undefined) return; const c = (t + r) / 2, h = (r - t) / 2 - .42; if (!put(c, h * 2)) return; bx(c - .42, c + .42, YC - .02, YC + .06, D + .06, D + e - .06, 4);
        const P = (u, y) => ax === 'x' ? [u, y, s * (D - .05)] : [s * (D - .05), y, u], side = ax === 'x' ? (s < 0 ? 0 : 1) : s > 0 ? 2 : 3;
        quad(P(c - h, YR), P(c + h, YR), P(c + h, YC - .12), P(c - h, YC - .12), ax === 'x' ? [0, 0, s] : [s, 0, 0], 9, 'entab', { uv: [[-1, -1], [1, -1], [1, 1], [-1, 1]], v: side + .02 + .96 * G.rnd(), w: 2 });
      });
    };
    for (const s of both) rail('x', s, -99, 99); rail('z', -1, -99, 99); if (now) { rail('z', 1, -99, -11.6); rail('z', 1, 11.6, 99); } else rail('z', 1, -99, 99);
    /* 박공과 조각 */
    const C = { cloth: 11, skin: 12, hair: 13, seat: 15 }, lim = x => (14.6 - Math.abs(x)) * SLOPE + YT;
    for (const s of both) {
      const zb = s * (FZ - 1.45), zf = s * (FZ - .85), out = s * (FZ + .72), east = s < 0, tri = (x0, x1) => prism([[x0, YT], [x1, YT], [x1, lim(x1)], [x0, lim(x0)]], zb, zf, now ? 15 : 4, 'pediment', { v: .3 });
      const rake = (x0, x1) => { const y = x => YT + (EAVE - Math.abs(x)) * SLOPE; prism([[x0, y(x0) - .28], [x1, y(x1) - .28], [x1, y(x1) + .30], [x0, y(x0) + .30]], zb, out, 15, 'pediment', { v: .5 }); };
      for (const g of both) { if (now && east) { tri(...[g * 9.4, g * 14.6].sort((a, b) => a - b)); rake(...[g * 9.2, g * EAVE].sort((a, b) => a - b)); } else { tri(...[0, g * 14.6].sort((a, b) => a - b)); rake(...[now ? g * 1.3 : 0, g * EAVE].sort((a, b) => a - b)); } }
      const zs = s * (FZ - .34), yaw = east ? Math.PI : 0, put = (pose, x, h, turn, o) => figure(pose, [x, YT, zs], h, yaw + turn, C, 'pediment', { seg: lite ? 12 : 18, w: 2.2, ...o });
      if (now) { if (east) { put('lie', 11.1, 1.75, 0, { mir: 1, seg: 14 }); horse([-13.0, YT - .1, zs], .85, Math.PI, 12, 'pediment'); } else { put('sit', -9.4, 1.8, .3, { seg: 14 }); put('sit', -8.7, 1.7, -.2, { seg: 14 }); } continue; }
      if (east) {   // 아테나의 탄생(배치는 개략)
        put('sit', 0, 3.7, 0, { arms: [.9, .2] }); put('stride', 1.9, 2.85, -.5, { arms: [.9, .5] }); put('stand', -1.9, 2.8, .4, { arms: [.3, .8] }); put('stand', 3.5, 2.45, -.3, { arms: [.2, .5] }); put('stand', -3.5, 2.45, .3, { arms: [.7, 0] });
        put('stride', 5.1, 2.1, -1, { arms: [.8, .8] }); put('stride', -5.1, 2.1, 1, { arms: [.6, .8], mir: -1 }); put('sit', 6.6, 2.3, -.5); put('sit', -6.6, 2.3, .5); put('sit', 7.9, 1.95, -.7); put('sit', -7.9, 1.95, .7); put('lie', 10.2, 1.9, 0, { mir: 1 }); put('lie', -10.0, 2, 0, { mir: -1 });
        for (const g of both) for (const e of [0, .22]) horse([g * 12.6 - e * g, YT - .12, zs + e], .92, g > 0 ? 0 : Math.PI, 12, 'pediment', { w: 2 });
      } else {      // 아테나와 포세이돈의 겨루기(배치는 개략)
        put('stride', -1.05, 3.05, -.7, { arms: [.9, .4], mir: -1 }); put('stride', 1.15, 3.05, .7, { arms: [.9, .4] }); for (const g of both) { for (const e of [0, .25]) horse([g * 3.5 + e, YT - .15, zs + e * .8], 2.2, g > 0 ? Math.PI : 0, 12, 'pediment', { w: 2 }); put('stand', g * 5.5, 2.05, -g * .5, { mir: g }); put('sit', g * 7, 2.25, -g * .4); put('sit', g * 8.3, 1.9, -g * .6); put('lie', g * 10.6, 1.8, 0, { mir: -g }); }
      }
    }
    /* 안쪽 건물 */
    const wall = (x0, x1, z0, z1, y0, y1, id = 'cella') => box(x0, x1, y0, y1, z0, z1, 0, id, { v: .4 });
    if (!now) box(-10.95, 10.95, YS, YF, -29.4, 29.4, 0, 'cella', { tm: 2 }); else box(-10.95, 10.95, YS, YF - .1, -29.4, 29.4, 0, 'cella', { tm: 2 });
    const YP = 12.2, YZ = 13.5, YZ1 = 14.52, YW = 14.9, porch = (s, fr) => { [2.09, 6.26, 9.95].forEach((x, i) => both.forEach((g, j) => doric(g * x, s * 28.3, YF, YP - YF, .825, .64, 20, 1, 'cella', { seg: 3, rows: 3, frac: fr ? fr[i * 2 + j] : 1 }))); };
    const friezeBand = (z0, z1) => { for (const g of both) for (let z = z0; z < z1 - .01; z += 3.2) { const e = Math.min(z1, z + 3.2), x = g * (WO + .03); quad([x, YZ, z], [x, YZ, e], [x, YZ1, e], [x, YZ1, z], [g, 0, 0], 10, 'frieze', { uv: [[z, 0], [e, 0], [e, 1], [z, 1]], v: g > 0 ? .3 : .7, w: 2 }); } };
    const friezeEnd = s => { const z = s * 29.18; quad([-WO, YZ, z], [WO, YZ, z], [WO, YZ1, z], [-WO, YZ1, z], [0, 0, s], 10, 'frieze', { uv: [[-WO, 0], [WO, 0], [WO, 1], [-WO, 1]], v: s > 0 ? .1 : .9, w: 2 }); };
    const cross = (z0, z1, id, door) => { if (door) { wall(-WI, -DOOR, z0, z1, YF, YW, id); wall(DOOR, WI, z0, z1, YF, YW, id); wall(-DOOR, DOOR, z0, z1, YF + DH, YW, id); } else wall(-WI, WI, z0, z1, YF, YW, id); };
    if (!now) {
      porch(-1); porch(1);
      for (const g of both) wall(...[g * WI, g * WO].sort((a, b) => a - b), -25, 25, YF, YW);
      for (const s of both) { box(-WO, WO, YP, YW, ...[s * 27.45, s * 29.15].sort((a, b) => a - b), 15, 'cella'); for (const g of both) box(...[g * 9.15, g * WO].sort((a, b) => a - b), YP, YW, ...[s * 25, s * 27.45].sort((a, b) => a - b), 15, 'cella'); friezeEnd(s); }
      friezeBand(-29.15, 29.15); for (const g of both) box(...[g * WO, g * (WO + .09)].sort((a, b) => a - b), YZ - .09, YZ, -29.15, 29.15, 3, 'frieze'); for (const s of both) box(-WO, WO, YZ - .09, YZ, ...[s * 29.15, s * 29.24].sort((a, b) => a - b), 3, 'frieze');
      cross(EI - WL, EI, 'cella', 1); cross(WE, WE + WL, 'cella', 1); cross(PW0, PW1, 'cella');
      for (const [z, s] of [[EI - WL, -1], [WE + WL, 1]]) for (const g of both) {   // 청동 문틀과 안으로 열린 문짝
        box(...[g * DOOR, g * (DOOR + .45)].sort((a, b) => a - b), YF, YF + DH + .4, ...[z, z + s * .12].sort((a, b) => a - b), 16, 'cella'); box(...[g * (DOOR - .14), g * DOOR].sort((a, b) => a - b), YF, YF + DH - .1, ...[z - s * WL, z - s * (WL + 2.3)].sort((a, b) => a - b), 16, 'cella');
      }
      for (const [z, s] of [[EI - WL, -1], [WE + WL, 1]]) box(-DOOR, DOOR, YF + DH, YF + DH + .4, ...[z, z + s * .12].sort((a, b) => a - b), 16, 'cella');
      /* 동쪽 방의 두 단 기둥열: 23자리 */
      const pts = []; for (let k = 0; k < 10; k++) for (const g of both) pts.push([g * 4.9, 3.4 - 2.6 * k]); pts.push([-2.45, 3.4], [0, 3.4], [2.45, 3.4]);
      for (const [x, z] of pts) { const f = x === 0 ? 2 : 0; doric(x, z, YF, 6.2, .56, .44, 16, 1, 'colonnade', { seg: 2, rows: 2, ent: .008, f }); doric(x, z, YF + 6.8, 4.9, .42, .34, 16, 1, 'colonnade', { seg: 2, rows: 2, ent: .006, f }); }
      for (const y of [YF + 6.2, YF + 11.7]) { for (const g of both) box(g * 4.9 - .45, g * 4.9 + .45, y, y + (y < 10 ? .6 : .8), -21.9, 3.85, 15, 'colonnade'); box(-4.45, 4.45, y, y + (y < 10 ? .6 : .8), 2.95, 3.85, 15, 'colonnade'); }
      /* 서쪽 방의 이오니아식 기둥 4개와 궤 */
      for (const x of [-3.3, 3.3]) for (const z of [12.2, 18.6]) {
        lathe(x, z, [[YF, .92], [YF + .14, .95], [YF + .2, .80], [YF + .34, .76], [YF + .4, .84], [YF + .54, .82], [YF + .6, .70]], 28, 1, 'west'); shaft(x, z, YF + .6, 11.0, .66, .55, 24, 1, 'west', { seg: 2, rows: 3, depth: .05 });
        const y = YF + 11.6; for (const g of both) limb([[x + g * .62, y + .16, z - .62, .30, .30], [x + g * .62, y + .16, z - .2, .22, .22], [x + g * .62, y + .16, z + .2, .22, .22], [x + g * .62, y + .16, z + .62, .30, .30]], [1, 0, 0], 16, 15, 'west', p => p, {}); box(x - .7, x + .7, y + .05, y + .45, z - .6, z + .6, 15, 'west'); box(x - .85, x + .85, y + .45, YCE - .4, z - .68, z + .68, 15, 'west');
      }
      for (const [x, z, a, b, h, m] of [[-8.3, 11, .9, .55, .9, 6], [-8.3, 13.6, .8, .6, 1.1, 6], [-8.4, 16.8, .7, 1.1, .8, 6], [-6, 9.6, .9, .45, .7, 6], [-1.2, 9.5, .6, .4, .75, 6], [-8.2, 20.2, .8, .8, 1.2, 6]]) { box(x - a, x + a, YF, YF + h, z - b, z + b, m, 'west'); box(x - a - .04, x + a + .04, YF + h - .16, YF + h - .05, z - b - .04, z + b + .04, 7, 'west'); }
      /* 천장과 지붕 */
      for (const g of both) box(...[g * WO, g * (FX - 1.7)].sort((a, b) => a - b), YW, YT - .1, -FZ + 1.7, FZ - 1.7, 14, 'ceiling', { f: 1 }); for (const s of both) box(-WO, WO, YW, YT - .1, ...[s * 25, s * (FZ - 1.7)].sort((a, b) => a - b), 14, 'ceiling', { f: 1 });
      box(-WO, WO, YCE, YCE + .16, -23.8, 23.6, 6, 'roof', { f: 1 }); for (let z = -20.7; z < 22; z += 2.6) if (z < PW0 - .5 || z > PW1 + .5) box(-WI, WI, YCE - .42, YCE, z - .24, z + .24, 6, 'roof', { f: 1 });
      const ry = x => YT + (EAVE - Math.abs(x)) * SLOPE; for (let z = -31.2; z < 32; z += 2.6) { for (const g of both) prism([[0, ry(0) - .42], [g * 15, ry(15) - .42], [g * 15, ry(15) - .1], [0, ry(0) - .1]], z - .16, z + .16, 6, 'roof', { f: 1 }); if (Math.abs(z) < 23) { box(-10.6, 10.6, YT - .12, YT + .30, z - .2, z + .2, 6, 'roof', { f: 1 }); for (const x of [-4.9, 0, 4.9]) box(x - .2, x + .2, YT + .3, ry(x) - .45, z - .19, z + .19, 6, 'roof', { f: 1 }); } }
      for (const x of [0, -5, 5, -10, 10]) box(x - .2, x + .2, ry(x) - .95 - (x ? 0 : .1), ry(x) - .42, -33, 33, 6, 'roof', { f: 1 });
      for (const g of both) prism([[0, ry(0) - .1], [g * (EAVE + .1), YT - .12], [g * (EAVE + .1), YT + .2], [0, YTOP]], -FZ - .74, FZ + .74, 5, 'roof', { f: 1, cap: 15 });
      for (const g of both) for (let z = -33.9; z < 34; z += 2.42) lathe(g * (EAVE + .05), z, [[YT + .15, .16], [YT + .32, .22], [YT + .48, .13], [YT + .58, .01]], 8, 7, 'roof', { f: 1, w: .6 });   // 처마 끝 장식
      for (const s of both) {   // 용마루 끝의 큰 덩굴무늬 장식과 귀퉁이 장식
        const z = s * (FZ + .3), T0 = p => p; for (let k = -5; k <= 5; k++) { const a = k * .30, L = 2.3 - Math.abs(k) * .19, X = u => Math.sin(a) * L * u + Math.sign(k) * .10 * Math.sin(u * 3), Y = u => YTOP - .1 + Math.cos(a) * L * u; limb([[0, YTOP - .2, z, .07, .06], [X(.4), Y(.4), z, .09, .05], [X(.8), Y(.8), z, .15, .05], [X(1), Y(1), z, .02, .02]], [Math.cos(a), -Math.sin(a), 0], 8, k % 2 ? 7 : 15, 'roof', T0, { f: 1 }); }
        for (const g of both) for (let k = -3; k <= 3; k++) { const a = k * .36 + g * .2, L = 1.15 - Math.abs(k) * .13, x = g * (EAVE - .2), y = YT + .3; limb([[x, y - .1, z, .05, .05], [x + Math.sin(a) * L * .6, y + Math.cos(a) * L * .6, z, .10, .04], [x + Math.sin(a) * L, y + Math.cos(a) * L, z, .01, .01]], [Math.cos(a), -Math.sin(a), 0], 6, k % 2 ? 7 : 15, 'roof', T0, { f: 1 }); }
      }
      /* 아테나 파르테노스 상: 받침까지 약 11.5 m */
      const W = { f: 2, w: 3 }, by = YF, gy = by + .95, S = 10.1, GO = { cloth: 7, skin: 8, hair: 7 }; box(-4.03, 4.03, by, gy, BASEZ - 2.05, BASEZ + 2.05, 15, 'athena', { f: 2 }); box(-3.6, 3.6, by + .25, by + .75, BASEZ - 2.1, BASEZ - 2.04, 7, 'athena', { f: 2 });
      figure('stand', [0, gy, BASEZ], S, Math.PI, GO, 'athena', { ...W, seg: 34, arms: [-.15, .75] });
      limb([[0, gy + S * .955, BASEZ - .1, .62, .70], [0, gy + S * 1.0, BASEZ - .02, .60, .70], [0, gy + S * 1.035, BASEZ + .02, .35, .45], [0, gy + S * 1.045, BASEZ + .02, .01, .01]], [1, 0, 0], 18, 7, 'athena', p => p, W);   // 투구
      for (const x of [-.32, 0, .32]) limb([[x, gy + S * 1.0, BASEZ - .7, .06, .10], [x, gy + S * 1.065, BASEZ - .35, .06, .22], [x, gy + S * 1.075, BASEZ + .25, .06, .24], [x, gy + S * .97, BASEZ + .8, .06, .2], [x, gy + S * .87, BASEZ + 1.0, .02, .05]], [1, 0, 0], 8, 7, 'athena', p => p, W);
      { const c = [-2.75, gy + 2.15, BASEZ - .1], g = []; for (let i = 0; i <= 6; i++) g.push(Array.from({ length: 40 }, (_, k) => { const a = k / 40 * 6.2832, r = 2.15 * i / 6; return [c[0] - .42 * (1 - (i / 6) ** 2) - .12, c[1] + Math.sin(a) * r, c[2] + Math.cos(a) * r]; })); G.skin(g, true, g.map(() => [c[0] + 3, c[1], c[2]]), 7, 'athena', W); G.skin(g.map(r => r.map(p => [p[0] + .1, p[1], p[2]])), true, g.map(() => [c[0] - 3, c[1], c[2]]), 7, 'athena', W); }   // 방패
      limb([[-3.1, gy, BASEZ - .6, .06, .06], [-2.6, gy + 6, BASEZ - .5, .06, .06], [-2.2, gy + 10.6, BASEZ - .4, .05, .05], [-2.15, gy + 11.1, BASEZ - .4, .13, .03], [-2.1, gy + 11.8, BASEZ - .4, .01, .01]], [1, 0, 0], 8, 7, 'athena', p => p, W);   // 창
      figure('stand', [2.35, gy + 6.75, BASEZ - 1.95], 1.75, -Math.PI * .6, GO, 'athena', { ...W, seg: 16 }); limb([[2.35, gy, BASEZ - 1.95, .30, .30], [2.35, gy + .3, BASEZ - 1.95, .24, .24], [2.35, gy + 6.2, BASEZ - 1.95, .20, .20], [2.35, gy + 6.45, BASEZ - 1.95, .34, .34], [2.35, gy + 6.75, BASEZ - 1.95, .36, .36]], [1, 0, 0], 16, 7, 'athena', p => p, W);   // 승리의 여신 니케와 받침 기둥
    } else {
      porch(1); porch(-1, [.55, 1, .34, .8, .22, 1]);
      box(-WO, WO, YP, YZ1, 27.45, 29.15, 15, 'cella'); friezeEnd(1); cross(WE, WE + WL, 'cella', 1);
      for (const g of both) {   // 옆벽: 서쪽은 높고 가운데는 무너져 낮다(개략)
        const xs = [g * WI, g * WO].sort((a, b) => a - b); for (let i = 0, z = -25; z < 24.9; z += 2.44, i++) { const u = (z + 25) / 50, h = u > .8 ? YW - YF - (1 - u) * 6 : u > .62 ? 3 + (u - .62) * 34 : u < .22 ? (g < 0 ? 4.4 : 3.2) - u * 9 : 1.1 + .9 * ((i * 7 + (g > 0 ? 3 : 0)) % 5) / 4, q = Math.round(h / .52) * .52; wall(...xs, z, Math.min(25, z + 2.44), YF - .1, YF + Math.min(q, YW - YF)); }
      }
      for (const [x0, x1, h] of [[-WI, -5, 1.04], [-5, -1.6, .52], [2.2, 6, .52], [6, WI, 1.56]]) wall(x0, x1, PW0, PW1, YF - .1, YF + h); box(-3.6, 3.6, YF - .1, YF + .12, BASEZ - 1.8, BASEZ + 1.8, 17, 'today');
      for (let i = 0; i < 46; i++) { const a = G.rnd(), x = (G.rnd() - .5) * 17, z = -20 + a * 38, s = .3 + .5 * G.rnd(); box(x - s, x + s, YF - .1, YF + .1 + .45 * G.rnd(), z - s * .7, z + s * .7, 15, 'today'); }
    }
    return G.quads;
  }
  /* 카메라가 파고들지 않게 쓰는 어림 높이 (화면 단위) */
  const sm = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  function cover(x, z, now) { x = Math.abs(x) / K; z = Math.abs(z) / K; const e = Math.max(x - 16, z - 35.4), top = now ? (z > 33 ? 19.5 : 15.5) : YTOP - x * SLOPE; return top * (1 - sm(0, 2.5, e)) * K; }

  /* ───────── 자른 면(x = 0). 점은 [z, y] ───────── */
  const R = (a, b, y0, y1) => [[a, y0], [b, y0], [b, y1], [a, y1]];
  function section(now) {
    const S = { stone: [], found: [], wood: [] }, ry = YT + EAVE * SLOPE, two = f => { for (const s of [-1, 1]) f(s); };
    S.found.push([[-36.2, 0], [-36.2, -5.4], [-30, -5.4], [-30, -4.7], [-18, -4.7], [-18, -4.1], [-4, -4.1], [-4, -3.5], [12, -3.5], [12, -2.9], [24, -2.9], [24, -2.3], [36.2, -2.3], [36.2, 0]]);
    S.stone.push(R(-36.15, 36.15, 0, .51), R(-35.45, 35.45, .51, 1.02), R(-HZ, HZ, 1.02, YS), R(-29.4, 29.4, YS, now ? YF - .1 : YF));
    two(s => { const b = (d0, d1, y0, y1) => S.stone.push(R(s * d0, s * d1, y0, y1)); b(FZ - 1.78, FZ, YA, YC); b(FZ - 1.78, FZ + .72, YC + .06, YT); b(FZ - .06, FZ + .03, YC, YC + .1); if (!now || s > 0) b(FZ - 1.45, FZ - .85, YT, YT + 14.6 * SLOPE); if (!now) { b(FZ - 1.45, FZ + .72, ry - .28, ry + .3); b(25, FZ - 1.7, 14.9, YT - .1); } });
    if (now) { S.stone.push(R(WE, WE + WL, YF + DH, 14.9), R(27.45, 29.15, 12.2, 14.52)); return S; }
    two(s => S.stone.push(R(s * 27.45, s * 29.15, 12.2, 14.9))); S.stone.push(R(EI - WL, EI, YF + DH, 14.9), R(WE, WE + WL, YF + DH, 14.9), R(PW0, PW1, YF, 14.9), R(2.95, 3.85, YF + 6.2, YF + 6.8), R(2.95, 3.85, YF + 11.7, YCE - .25), R(-FZ - .74, FZ + .74, ry - .1, YTOP));
    S.wood.push(R(-23.8, 23.6, YCE, YCE + .16), R(-33, 33, ry - 1.05, ry - .42)); for (let z = -20.7; z < 22; z += 2.6) if (z < PW0 - .5 || z > PW1 + .5) S.wood.push(R(z - .24, z + .24, YCE - .42, YCE)); for (let z = -31.2; z < 32; z += 2.6) { S.wood.push(R(z - .16, z + .16, ry - .42, ry - .1)); if (Math.abs(z) < 23) S.wood.push(R(z - .2, z + .2, YT - .12, YT + .3), R(z - .19, z + .19, YT + .3, ry - 1.05)); }
    return S;
  }
  /* 시작 화면에 깔리는 설계선 */
  const wire = [], W3 = (a, b) => wire.push([a.map(v => v * K), b.map(v => v * K)]);
  for (const [x, z, y] of [[HX + 1.4, HZ + 1.4, 0], [HX, HZ, YS], [WO, 29.15, YF], [FX, FZ, YA], [EAVE, 35.3, YT]]) for (const [a, b] of [[[1, 1], [1, -1]], [[1, -1], [-1, -1]], [[-1, -1], [-1, 1]], [[-1, 1], [1, 1]]]) W3([a[0] * x, y, a[1] * z], [b[0] * x, y, b[1] * z]);
  for (const s of [-1, 1]) { for (const g of [-1, 1]) W3([g * EAVE, YT, s * 35.3], [0, YTOP, s * 35.3]); for (const g of [-1, 1]) { for (const x of frontX) W3([g * x, YS, s * CZ], [g * x, YA, s * CZ]); for (const z of sideZ.slice(0, -1)) W3([g * CX, YS, s * z], [g * CX, YA, s * z]); } } W3([0, YTOP, -35.3], [0, YTOP, 35.3]);

  const TOP = 22, H = TOP * K, COURSES = 60;
  return {
    name: '파르테논 신전', K, H, HALF: HX * K, HALFZ: HZ * K, GRID: [-HZ * K, HZ * K], SEAM: [6, 2.6, 6.1], COURSES, CH: H / COURSES, CUT: 0, ORB: 92, GLOW: 1.25, SEATS: s => s.m === 6 || s.f === 1 && s.m === 14 ? .04 : { colonnade: .10, west: .05, cella: .30, frieze: .5, columns: 2.3, pediment: 1.6, entab: 1.7, athena: .5, steps: 1.1 }[s.id] ?? 1, POLAR: .5, NEAR: 14, model, cover, section, wire,
    dims: { K, YS, YF, YA, YR, YC, YT, YTOP, YCE, CX, CZ, HX, HZ, FX, FZ, WI, WO, EI, WE, WL, PW0, PW1, DH, EAVE, SLOPE, BASEZ },
    VIEWS: { start: { dir: [.80, .26, -1], target: [0, 80, 0], r: 96 }, outside: { dir: [.92, .235, -1], target: [4, 45, 2], r: 96, rw: 228 }, section: { dir: [1, .10, -.04], target: [0, 41, 0], r: 74, rw: 190 } },
    RISE: { dir: [.88, .40, -1], target: [0, 48, 0], r: 116, rw: 222 },
    maskBox: { z0: -37 * K, z1: 37 * K, y0: -6 * K, y1: 20.5 * K },
    pick: (id, t, S) => id === 'cella' && ![].some(p => p.id === 'cella') ? 'frieze' : [].some(p => p.id === id) ? id : null,
    parts: []
  };
})();
