/* 아테네의 지형과 도시의 뼈대. 단위는 미터이고 모두 실제 위치를 따른다(옮겨 놓은 것이 없다).
   좌표: x = 동쪽, y = 위, -z = 북쪽. 원점 = 파르테논의 한가운데, y = 0은 아고라의 땅(해발 약 57 m).
   건물의 자리는 경위도에서 셈했고, 언덕의 해발 높이를 점으로 두어 그 사이를 이었다. 성벽이 지나는 길과 집의 자리는 어림이다. */
window.GEO = (() => {
  const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let a = x - i, b = y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); return (h2(i, j) * (1 - a) + h2(i + 1, j) * a) * (1 - b) + (h2(i, j + 1) * (1 - a) + h2(i + 1, j + 1) * a) * b; };
  const fb = (x, y) => vn(x, y) * .5 + vn(x * 2.1 + 7, y * 2.1) * .3 + vn(x * 4.3, y * 4.3 + 3) * .2;
  const sm = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
  const SEA = 57, SEAY = -SEA;
  /* 아크로폴리스 둘레(성벽의 바깥선)와 도시 성벽 */
  const ACRO = [[-160, 13], [-163, -4], [-151, -11], [-151, -46], [-128, -53], [-100, -63], [-70, -79], [-42, -89], [-5, -93], [30, -89], [62, -81], [95, -67], [118, -48], [128, -20], [122, 8], [100, 27], [60, 34], [10, 36], [-50, 38], [-95, 35], [-125, 26], [-145, 17]];
  const wide = ([x, z]) => { const k = 1 + .23 * sm(470, 900, Math.hypot(x, z)) * sm(150, 420, Math.hypot(x + 680, z + 755)); return [x * k, z * k]; };
  const WALL = [[-700, -742], [-655, -775], [-560, -900], [-380, -1060], [-90, -1130], [200, -1110], [480, -1000], [700, -790], [850, -540], [905, -250], [890, 20], [800, 240], [690, 360], [500, 430], [310, 530], [90, 610], [-140, 610], [-330, 540], [-476, 470], [-600, 350], [-700, 180], [-790, 40], [-860, -120], [-905, -300], [-900, -470], [-810, -640]].map(wide);
  const poly = P => { const n = P.length; return (x, z) => { let d = 1e18, s = 1; for (let i = 0, j = n - 1; i < n; j = i++) { const ax = P[i][0], az = P[i][1], bx = P[j][0], bz = P[j][1], ex = bx - ax, ez = bz - az, wx = x - ax, wz = z - az, t = Math.min(1, Math.max(0, (wx * ex + wz * ez) / (ex * ex + ez * ez))), dx = wx - ex * t, dz = wz - ez * t; d = Math.min(d, dx * dx + dz * dz); if ((az <= z) !== (bz <= z) && x < ax + ex * (z - az) / ez) s = -s; } return s * Math.sqrt(d); }; };
  const acro = poly(ACRO), town = poly(WALL);   // 안쪽이 음수인 거리
  /* 해발 높이 [동, 남, 해발] */
  const PT = [[-20, -135, 111], [60, -128, 111], [-100, -108, 116], [150, -75, 111], [178, 0, 110], [150, 70, 100], [20, 92, 101], [-60, 95, 104], [-130, 70, 112], [-205, 0, 124], [-240, -22, 116], [107, 200, 87], [60, 200, 87], [190, 165, 88], [184, 100, 94],
    [-225, -150, 94], [-310, -50, 103], [-330, -130, 90], [-262, -180, 86], [-650, 20, 109], [-690, -60, 107], [-560, -40, 90], [-430, -30, 86], [-430, -140, 76], [-700, -230, 104], [-760, -130, 92], [-476, 452, 126], [-560, 230, 98], [-400, 300, 97], [-330, 420, 92],
    [-462, -457, 69], [-470, -400, 69], [-465, -500, 66], [-545, -450, 59], [-395, -466, 57], [-316, -540, 54], [-360, -400, 58], [-307, -322, 64], [-262, -318, 66.5], [-240, -410, 62], [-402, -385, 58.5], [-390, -330, 62], [-677, -758, 47], [-600, -680, 51], [-760, -810, 45], [-480, -620, 53],
    [-300, -800, 56], [0, -500, 76], [-150, -300, 84], [0, -250, 95], [300, -500, 85], [300, -150, 93], [500, -200, 88], [700, -500, 95], [0, -1000, 68], [400, -1000, 86], [-400, -1100, 54], [569, 236, 80], [620, 430, 66], [400, 540, 62], [200, 570, 63], [0, 480, 68], [-200, 330, 82], [0, 300, 77], [-300, 200, 96],
    [-900, -300, 60], [-1000, 100, 55], [-900, 500, 50], [-1000, -900, 38], [-500, 900, 45], [0, 1100, 42], [800, 1000, 72], [1200, 200, 112], [1150, -250, 122], [-3000, 0, 25], [-3000, -3000, 40], [-3500, 2500, 8], [-2000, 3500, 5], [0, 4600, 3], [3000, 3000, 90], [4000, 0, 180], [3000, -3000, 190], [0, -4000, 130], [1000, -1700, 130], [-1400, -1700, 45]].map(([x, z, h]) => [x, z, h - SEA]);
  const low0 = (x, z) => { let a = 0, b = 0; for (const p of PT) { const dx = x - p[0], dz = z - p[1], q = dx * dx + dz * dz + 900, w = 1 / (q * q); a += w * p[2]; b += w; } return a / b; };
  /* 같은 셈을 되풀이하지 않게 12 m 간격으로 한 번만 재어 두고 사이를 잇는다 */
  const LN = 300, LS = 12, lg = new Float32Array(LN * LN).fill(NaN), lat = (i, j) => { const k = j * LN + i; return lg[k] === lg[k] ? lg[k] : lg[k] = low0((i - LN / 2) * LS, (j - LN / 2) * LS); };
  const low = (x, z) => { const u = x / LS + LN / 2, v = z / LS + LN / 2; if (!(u >= 0 && v >= 0 && u < LN - 1 && v < LN - 1)) return low0(x, z); const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j; return (lat(i, j) * (1 - a) + lat(i + 1, j) * a) * (1 - b) + (lat(i, j + 1) * (1 - a) + lat(i + 1, j + 1) * a) * b; };
  const bump = (x, z, cx, cz, rx, rz, a) => { const c = Math.cos(a), s = Math.sin(a), u = ((x - cx) * c + (z - cz) * s) / rx, v = (-(x - cx) * s + (z - cz) * c) / rz; return Math.sqrt(u * u + v * v); };
  /* 평평하게 고른 터: 가운데, 반폭, 높이, 가장자리가 풀리는 너비 */
  const PADS = {
    heph: [-457, -457, 21, 13, 12.2, 9], stoaZ: [-397, -466, 9, 26, -.2, 7], royal: [-380, -511, 7, 11, -1.2, 5], poikile: [-316, -536, 21, 9, -2.4, 7], southS: [-307, -322, 43, 10, 6.6, 7], tholos: [-398, -387, 11, 11, 1.2, 5], boulO: [-404, -418, 13, 13, .8, 5], boulN: [-430, -416, 11, 13, 3.4, 4], aiak: [-372, -336, 15, 18, 3.2, 6], fount: [-256, -314, 11, 7, 9, 5],
    twelve: [-334, -477, 9, 9, -1.6, 6], dipylon: [-668, -762, 24, 22, -9.4, 12], odeion: [184, 100, 33, 36, 36.6, 8], skene: [107, 176, 30, 10, 33.6, 10], dionT: [92, 198, 12, 9, 31.6, 8], olymp: [569, 236, 60, 27, 23, 16], stoaA: [-246, -385, 13, 60, 5.4, 9]
  };
  const pads = Object.values(PADS);
  const TH = { x: 107, z: 143, y: 34, r0: 12.6 }, PN = { x: -612, z: -58, y: 39.5 };   // 극장의 춤 마당, 프닉스의 연단
  /* 극장: 마당을 세 쪽에서 둘러싼 비탈. 반환 [비탈인 정도, 높이] */
  const cavea = (x, z, now) => { const dx = x - TH.x, dz = z - TH.z, r = now ? Math.hypot(dx, dz) : Math.max(Math.hypot(Math.max(Math.abs(dx) - 7, 0), Math.max(-dz - 5, 0)) + 7, 0), a = Math.atan2(-dz, Math.abs(dx)); const k = sm(-.30, -.12, a) * sm(80, 62, r); return [dz > 12 ? 0 : k, TH.y + Math.max(r - TH.r0, 0) * .40]; };
  /* 아크로폴리스 위의 땅: 서쪽 문에서 동쪽으로 오르고, 북쪽이 낮다 */
  const top = (x, z) => mix(86.6, 98.9, sm(-132, -44, x - z * .15)) - 2.6 * sm(60, 124, x) - 3.9 * sm(-34, -58, z) * sm(-120, -60, x) - 1.8 * sm(20, 34, z) - 2.6 * sm(-74, -84, z) * sm(-70, -30, x);
  const rockRaw = (x, z) => (fb(x / 9, z / 9) - .5) * 1.1 + (fb(x / 3.1 + 5, z / 3.1) - .5) * .35;
  const flatAcro = (x, z) => { const r = (a, b, c, d, w) => 1 - sm(0, w, Math.max(a - x, x - b, c - z, z - d)); return Math.max(r(-41, 41, -21, 21, 7), r(-31, -3, -77, -58, 4), r(-154, -119, -40, 8, 5), r(-73, -63, -24, -14, 3), r(22, 42, -52, -36, 4)); };
  const far = (x, z) => { const d = Math.hypot(x, z); if (d < 1500) return 0; const r = (cx, cz, rx, rz, a, h) => { const q = bump(x, z, cx, cz, rx, rz, a); return q > 1 ? 0 : h * Math.pow(1 - q, 1.15) * (.55 + .9 * fb(x / 700 + cx, z / 700)) + h * .22 * sm(1, .4, q) * (1 - Math.abs(2 * vn(x / 420 + 3, z / 420 + cx) - 1)); };
    return r(6900, 900, 2200, 6400, .22, 860) + r(-9300, -4700, 2100, 5200, .30, 470) + r(5600, -7200, 3600, 2300, .35, 900) + r(-2600, -8600, 4200, 2100, -.12, 980) + r(2300, -2500, 1100, 700, .8, 190); };
  /* 바다: 남서쪽 팔레론 만과 피레우스 곶 */
  const coast = (x, z) => { const u = (x * -.42 + z * .9) - 5200 + 420 * Math.sin(x / 1500 + 1) + 260 * Math.sin(x / 620), p = bump(x, z, -7000, 3350, 1700, 1250, -.5); return Math.max(-u / 900, 1.15 - p); };   // 양수면 뭍
  function terr(x, z, now) {
    const d = Math.hypot(x, z); let y = low(x, z);
    if (d < 2600) {
      // 리카베토스, 아레오파고스, 무세이온
      let q = bump(x, z, 1326, -698, 420, 300, -.5); if (q < 1) y = Math.max(y, mix(y, 222, Math.pow(1 - q, 1.05)) + (fb(x / 40, z / 40) - .5) * 26 * (1 - q) * Math.min(1, q * 5));
      q = bump(x, z, -258, -82, 92, 40, -.45); if (q < 1.25) { const e = q + (fb(x / 17, z / 17) - .5) * .42; y = mix(y, 57.4 + (fb(x / 11, z / 11) - .5) * 5 - 9 * sm(-235, -330, x), sm(1.12, .62, e)); }
      q = bump(x, z, -476, 452, 210, 150, .7); if (q < 1) y += 21 * Math.pow(sm(1, 0, q), 1.2);
      const rough = sm(.06, .25, Math.abs(y - low(x + 9, z + 7)) / 11); y += (fb(x / 26, z / 26) - .5) * (1.1 + 4 * rough);
      { const s = d < 330 ? acro(x, z) : 999; if (s < 95) {   // 바위산: 둘레는 절벽, 서쪽은 비탈길
        const T = top(x, z), west = sm(-146, -168, x) * sm(40, 14, Math.abs(z + 8)), edge = T - 5.5 - 3.5 * fb(x / 20 + 2, z / 20), foot = y + sm(95, 16, s) * (4 + 9 * fb(x / 34, z / 34 + 6));
        if (s < 0) y = T + rockRaw(x, z) * (1 - flatAcro(x, z)) * (now ? 1 : .6); else { const e = s + (fb(x / 13, z / 13) - .5) * 11 * sm(0, 7, s), c = sm(20, 1, e), st = (Math.floor(c * 4.99) + sm(.35, .95, c * 4.99 % 1)) / 5; y = mix(foot, edge, mix(c, st, .55)) + (fb(x / 5, z / 5) - .5) * 2.4 * sm(0, 4, s) * sm(30, 12, s); if (west > 0) y = mix(y, mix(86.4, 66.5, sm(-150, -222, x)), west); } } }
      if (Math.abs(x - TH.x) < 90 && Math.abs(z - TH.z) < 90) { const [k, h] = cavea(x, z, now), e = Math.hypot(x - TH.x, z - TH.z); y = mix(y, (y > h ? h : Math.min(h, y + 8)), k * sm(-2, -12, 24 - acro(x, z) - 20)); y = mix(y, TH.y, sm(20, 14.5, e)); }
      { const dx = x - PN.x, dz = z - PN.z, r = Math.hypot(dx, dz); if (r < 90) { const k = sm(88, 62, r) * sm(-40, -4, dz + Math.abs(dx) * .12); y = mix(y, PN.y + Math.max(0, r - 9) * .125, k); } }
      for (const p of pads) { if (now ? p === PADS.skene : p === PADS.stoaA) continue; const q = Math.max(Math.abs(x - p[0]) - p[2], Math.abs(z - p[1]) - p[3]); if (q < p[5]) y = mix(p[4], y, sm(0, p[5], q)); }
      y += 0;
    } else y += (fb(x / 160, z / 160) - .5) * 16 * sm(2600, 3600, d);
    const c = coast(x, z), F = far(x, z); y = Math.max(y, SEAY + 3); return c < .0 && F < 40 ? SEAY - 6 : mix(SEAY - 6, y, sm(0, .16, c)) + F;
  }
  /* 길: 판아테나이아 길과 큰길 [점들, 폭의 절반] */
  const ROADS = [
    [[[-690, -772], [-640, -735], [-520, -640], [-420, -560], [-352, -506], [-310, -440], [-268, -372], [-232, -318], [-205, -240], [-186, -165], [-178, -100], [-196, -52], [-214, -12], [-176, -6], [-146, -20]], 5.5],
    [[[-700, -735], [-610, -650], [-510, -545], [-432, -505], [-392, -512]], 3.2], [[[-178, -100], [-70, -128], [60, -132], [165, -80], [196, 10], [212, 90], [150, 212], [20, 210], [-90, 130], [-170, 50], [-214, -12]], 3],
    [[[165, -80], [330, -120], [560, -200], [905, -250]], 3.4], [[[150, 212], [330, 225], [520, 290], [690, 360]], 3.2], [[[60, -132], [30, -330], [-10, -620], [-90, -1130]], 3.4], [[[-232, -318], [30, -330], [330, -420], [700, -790]], 3.2], [[[-316, -560], [-300, -760], [-380, -1060]], 3],
    [[[-390, -310], [-440, -170], [-520, -60], [-570, -70]], 3.2], [[[-440, -170], [-620, -250], [-905, -300]], 3.2], [[[-214, -12], [-330, 30], [-430, 120], [-400, 300], [-330, 540]], 3.2], [[[20, 210], [0, 380], [-20, 610]], 3], [[[-430, 120], [-560, 130], [-700, 180]], 3]
  ].map(([P, w]) => [P.map(wide), w]);
  const roadD = (x, z) => { let b = 1e9; for (const [P, w] of ROADS) for (let i = 1; i < P.length; i++) { const ax = P[i - 1][0], az = P[i - 1][1], ex = P[i][0] - ax, ez = P[i][1] - az, t = Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez))), d = Math.hypot(x - ax - ex * t, z - az - ez * t) - w; if (d < b) b = d; } return b; };
  const AGORA = poly([[-478, -520], [-420, -545], [-300, -560], [-226, -478], [-226, -300], [-330, -298], [-400, -300], [-446, -360], [-486, -420]]);
  /* 집이 들어서지 않는 곳 */
  const open = (x, z) => Math.hypot(x, z) < 280 && acro(x, z) < 42 || AGORA(x, z) < 9 || bump(x, z, -258, -82, 92, 40, -.45) < 1.3 || Math.hypot(x - TH.x, (z - TH.z) * .9) < 82 || Math.abs(x - 184) < 46 && Math.abs(z - 100) < 50 || Math.hypot(x + 618, z + 18) < 92 || bump(x, z, -476, 452, 150, 110, .7) < 1 || Math.hypot(x + 700, z + 230) < 46 || Math.abs(x - 569) < 75 && Math.abs(z - 236) < 42 || Math.hypot(x + 668, z + 750) < 42;
  const slope = (x, z) => Math.hypot(terr(x + 7, z) - terr(x - 7, z), terr(x, z + 7) - terr(x, z - 7)) / 14;
  /* 집: [x, y, z, 도는 각, 종류 0~5, 폭, 깊이, 난수] */
  /* 극장의 나무 의자: 세 쪽에서 춤 마당을 둘러싼다. [x, y, z, 도는 각, 길이의 반] */
  const benches = () => { const out = [], ry = r => TH.y + (r - TH.r0) * .40; for (let i = 0; i < 27; i++) { const r = TH.r0 + 1.6 + i * 1.72, y = ry(r) - .1, P = [[r, 9], [r, -5]]; for (let k = 1; k < 7; k++) { const a = k / 7 * Math.PI / 2; P.push([7 + Math.cos(a) * (r - 7), -5 - Math.sin(a) * (r - 7)]); } P.push([7, -5 - (r - 7)]); const F = [...P, ...P.map(([x, z]) => [-x, z]).reverse()]; if (i > 18) { F.shift(); F.pop(); }
    for (let k = 0; k < F.length - 1; k++) { const p = F[k], q = F[k + 1], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < .3) continue; const n = Math.max(1, Math.round(L / 6)); for (let j = 0; j < n; j++) { if ((k * 3 + j) % 5 === 2 && L > 5) continue; const c = (j + .5) / n, x = TH.x + mix(p[0], q[0], c), z = TH.z + mix(p[1], q[1], c); if (acro(x, z) < 22 || x > 146 && z > 62 && z < 138 || Math.abs(terr(x, z, false) - y) > .5) continue; out.push([x, y, z, Math.atan2(-(q[1] - p[1]), q[0] - p[0]), L / n / 2 - .12]); } } } return out; };
  let _h; const houses = () => {
    if (_h) return _h; _h = []; const GX = 15.6, GZ = 14.6;
    for (let bi = -34; bi <= 34; bi++) for (let bj = -42; bj <= 26; bj++) for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      const u = bi * (GX * 2 + 4.6) + (i - .5) * GX, v = bj * (GZ * 2 + 5) + (j - .5) * GZ, wx = 70 * (fb(u / 380 + 3, v / 380) - .5), wz = 70 * (fb(u / 380 + 9, v / 380 + 4) - .5), x = u + wx, z = v + wz, s = h2(u, v);
      if (town(x, z) > -13 || open(x, z) || roadD(x, z) < 9.4 || s < .035) continue; const sl = slope(x, z); if (sl > .36) continue;
      const a = Math.atan2(fb((u + 20) / 380 + 9, v / 380 + 4) - fb((u - 20) / 380 + 9, v / 380 + 4), .57) + (h2(u, v + 5) - .5) * .05; let y = 1e9, t = -1e9; for (const [p, q] of [[-7, -7], [7, -7], [7, 7], [-7, 7]]) { const e = terr(x + p, z + q); y = Math.min(y, e); t = Math.max(t, e); }
      _h.push([x, (y + t) / 2 - .15, z, a + (j ? Math.PI : 0), Math.floor(h2(v, u) * 6) % 6, GX - .1, GZ - .1, s]);
    } return _h;
  };
  return { h2, vn, fb, sm, mix, SEAY, ACRO, WALL, acro, town, terr, top, cavea, PADS, TH, PN, ROADS, roadD, AGORA, open, houses, benches, coast, bump };
})();
