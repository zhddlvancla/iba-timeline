/* 기자 고원의 둘레: 대스핑크스와 그 둘레를 파낸 자리, 스핑크스 신전과 카프레의 하안 신전, 참배길, 장제전.
   스핑크스의 모형은 sphinx.js에 있고 만드는 방법은 work/blender/hq/sphinx.py에 있다. 단위 m, 원점은 대피라미드 밑면의 가운데 */
window.GizaSite = function ({ T, U, add, mat, scene, Pile, terr, fbm, h2, rnd, smooth, today, then, thenM, groundF, boxes, f, small, touch }) {
const S = GizaSite.S, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, site = new T.Group(); scene.add(site);
/* ───────── 바위를 파낸 자리 ───────── */
{
  const [x0, x1, z0, z1] = S.box, d = small ? 2.4 : 1, nx = Math.round((x1 - x0) / d), nz = Math.round((z1 - z0) / d), v = [], ix = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = x0 + i * d, z = z0 + j * d; v.push(x, GizaSite.dig(x, z, terr, fbm, smooth), z); }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals();
  add(g, groundF('#define PATCH\n'), site);
}
/* ───────── 스핑크스 ───────── */
const skin = mat('attribute vec4 aX;varying vec3 vW,vG,vQ;varying vec4 vL;void main(){vQ=position;vW=(modelMatrix*vec4(position,1.)).xyz;vG=normal;vL=vec4(aX.x*255.,aX.yzw);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}', `varying vec3 vW,vG,vQ;varying vec4 vL;
vec4 tri(vec3 p,vec3 w){return relief(p.zy)*w.x+relief(p.xz)*w.y+relief(p.xy)*w.z;}
void main(){if(uPass>.5){gl_FragColor=vec4(1.);return;}vec3 G=normalize(vG),w=pow(abs(G),vec3(4.));w/=w.x+w.y+w.z;float px=max(length(dFdx(vW)),length(dFdy(vW))),old=1.-uCased;
 vec4 t=tri(vQ*.16,w),t2=tri(vQ*.55+.3,w),t3=tri(vQ*.035,w);float wv=(t3.a-.5)*1.6,ly=ns(vec2((vQ.y+wv)*1.7,3.)),l2=ns(vec2((vQ.y+wv)*5.1,8.));
 float hd=smoothstep(12.6,14.,vQ.y),mas=smoothstep(1.5,1.9,vL.x)*(1.-smoothstep(2.1,2.5,vL.x)),face=smoothstep(.35,.65,vL.z);
 vec3 A=mix(vec3(.47,.345,.205),vec3(.63,.505,.335),clamp(ly*.7+l2*.35,0.,1.));A=mix(A,vec3(.55,.425,.285),hd*.7);A*=(.55+.9*t.a)*(.72+.56*t2.a)*(.78+.44*t3.a);
 vec2 d=(t.rg*2.-1.)*mix(1.5,.9,hd)+(t2.rg*2.-1.)*.9;float ao=.70+.30*smoothstep(.2,.6,t.b);
 vec3 a=abs(G);vec2 u=a.y>.75?vQ.xz:a.x>a.z?vQ.zy:vQ.xy;
 if(old>.5&&mas>.01){vec4 b=bk(u+vec2(.05*(ns(u*1.3)-.5),.10*(ns(vec2(u.x*.4,2.))-.5)),.46,1.0);float j=smoothstep(.022+px*.4,0.,b.x+.03*(t2.a-.5))*clamp(1.3-px*4.,0.,1.)*(.35+.65*t.a);vec3 M=mix(vec3(.50,.385,.245),vec3(.71,.59,.42),b.y)*(.55+.9*t.a)*(.72+.56*t2.a)*(.7+.6*t3.a);A=mix(A,M*(1.-.60*j),mas);d=mix(d,(t.rg*2.-1.)*.7+(vec2(b.y,fract(b.y*7.))-.5)*.16,mas);ao*=mix(1.,1.-.45*j,mas);}
 if(uCased>.5){   // 처음 모습: 고르게 다듬은 바위. 얼굴의 붉은 칠, 머리쓰개의 노랑과 파랑은 남은 흔적을 따른다
  A=mix(vec3(.60,.485,.325),vec3(.70,.585,.415),ly*.6+.2)*(.74+.52*t.a)*(.86+.28*t3.a);d*=.34;ao=1.;float wr=.72+.28*smoothstep(.25,.6,t.a);
  float lap=step(vQ.y,15.38)*step(51.,vQ.x),nem=smoothstep(.35,.65,vL.w),s=mix((vQ.y+.10*(vQ.x-46.))/.60,(abs(vQ.z))/.60,lap);s=abs(fract(s)-.5)*2.;s=mix(smoothstep(.5-px,.5+px,s),.5,smoothstep(.10,.35,px));
  A=mix(A,mix(vec3(.10,.17,.27),vec3(.62,.44,.16),s)*(.70+.5*t.a),nem*wr*.80);A=mix(A,vec3(.52,.235,.135)*(.74+.5*t.a),face*wr*.85);}
 A=mix(A,vec3(.60,.465,.300)*(.7+.5*t2.a),smoothstep(.75,.97,G.y)*.45*old);   // 등에 앉은 모래
 vec3 N=normalize(G+(w.x*vec3(0.,d.y,d.x)+w.y*vec3(d.x,0.,d.y)+w.z*vec3(d.x,d.y,0.))*.55);
 gl_FragColor=vec4(air(light(A,vW,N,ao*mix(.16,1.08,vL.y),sunlit(vW,G)),vW),1.);}`);
skin.fragmentShader = skin.fragmentShader.replace('varying vec3 vW,vG,vQ;', GizaSite.BK + 'varying vec3 vW,vG,vQ;');
for (const [k, p] of [['sphinxNow', today], ['sphinxWas', then]]) RELIC.open(k).then(d => {
  const g = new T.BufferGeometry(); g.setIndex(new T.BufferAttribute(d.index, 1)); g.setAttribute('position', new T.BufferAttribute(d.pos, 3)); g.setAttribute('normal', new T.InterleavedBufferAttribute(new T.InterleavedBuffer(d.nor, 4), 3, 0, true)); g.setAttribute('aX', new T.BufferAttribute(d.ex, 4, true));
  const m = add(g, skin, p); m.position.set(S.x0, S.y, S.z); m.updateMatrixWorld(); touch();
});
/* ───────── 신전과 참배길 ───────── */
const V = { x0: 366, x1: 411, z0: S.z + 27, z1: S.z + 72 }, P = { x0: 367, x1: 417, z0: S.z - 23.5, z1: S.z + 21.5 }, K = { x0: -205, x1: -94, z0: 331, z1: 378 }, G = { x0: 127, x1: 166, z0: -26, z1: 26 }, floor = S.y - 1.6;
const way = [[K.x1, 354], [366, S.z + 38]], along = t => { const x = mix(way[0][0], way[1][0], t), z = mix(way[0][1], way[1][1], t); return [x, GizaSite.dig(x, z, terr, fbm, smooth), z]; };
{   // 오늘날: 허물어진 큰 돌벽
  const p = new Pile(), wall = (ax, az, bx, bz, th, y0, top, key) => {   // 바깥이 진행 방향의 오른쪽
    const L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, ry = Math.atan2(-uz, ux); for (let y = 0, r = 0; y < top; r++) { const h = 1.25 + .75 * h2(r, key); for (let s = 0; s < L - .2;) { const l = Math.min(L - s, 2.1 + 2.6 * rnd()), m = s + l / 2, lim = top * (.45 + .95 * fbm(m / 11 + key * 7, key)); if (y < lim) { const w = rnd() * .22; p.put(ax + ux * m - uz * -w, y0 + y, az + uz * m + ux * -w, 3, (rnd() - .5) * .02, ry, (rnd() - .5) * .02, l - .05, h - .03, th - rnd() * .5, 0); } s += l; } y += h; }
  }, ring = (q, th, y0, top, key) => { wall(q.x0, q.z1, q.x1, q.z1, th, y0, top, key); wall(q.x1, q.z1, q.x1, q.z0, th, y0, top, key + 1); wall(q.x1, q.z0, q.x0, q.z0, th, y0, top, key + 2); wall(q.x0, q.z0, q.x0, q.z1, th, y0, top, key + 3); };
  ring(V, 5.2, floor, 12.5, 1); ring(P, 4.4, floor, 7.5, 11); const yk = terr((K.x0 + K.x1) / 2, 354) - .6; ring(K, 4, yk, 6.5, 21);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) if (i % 5 === 0 || j % 5 === 0) p.put(P.x0 + 11 + i * 5.6, floor, P.z0 + 9.5 + j * 5.2 + 1, 3, 0, 0, 0, 2.1, 2 + 3 * h2(i, j), 2.1, 0);
  for (let i = small ? 60 : 240; i--;) { const t = rnd(), [x, , z] = along(t), s = (rnd() - .5) * 26, k = .35 + 1.1 * rnd() ** 3; p.put(x, GizaSite.dig(x, z + s, terr, fbm, smooth) - .2, z + s, 2, rnd() * .4, rnd() * 6.3, rnd() * .4, k * 1.6, k, k * 1.4, 0); }
  const n = small ? 90 : 230, ry = -Math.atan2(way[1][1] - way[0][1], way[1][0] - way[0][0]); for (let i = 0; i < n; i++) for (let r = -1; r < 2; r++) { const t = (i + .5) / n, [x, y, z] = along(t); if (rnd() < .94) p.put(x + .16 * r, y - .75 + .1 * rnd(), z + r * 2.0 + 1, 3, 0, ry, 0, 460 / n - .06, 1.05, 1.96, 0); }
  p.mesh(today);
}
{   // 처음 지었을 때
  const v = [], q4 = (a, b, c, d) => v.push(...a, ...b, ...c, ...a, ...c, ...d), slab = (x0, x1, y0, y1, z0, z1, k = .5) => { const a = [x0, y0, z0], b = [x1, y0, z0], c = [x1, y0, z1], d = [x0, y0, z1], e = [x0 + k, y1, z0 + k], g = [x1 - k, y1, z0 + k], h = [x1 - k, y1, z1 - k], i = [x0 + k, y1, z1 - k]; q4(a, e, g, b); q4(b, g, h, c); q4(c, h, i, d); q4(d, i, e, a); q4(e, i, h, g); };
  const court = (q, y0, h, c) => { slab(q.x0, q.x1, y0, y0 + h, q.z0, c[2]); slab(q.x0, q.x1, y0, y0 + h, c[3], q.z1); slab(q.x0, c[0], y0, y0 + h, c[2], c[3], 0); slab(c[1], q.x1, y0, y0 + h, c[2], c[3], 0); };
  slab(V.x0, V.x1, floor, floor + 13, V.z0, V.z1, .8); slab(V.x0 + 14, V.x1 - 14, floor + 12.8, floor + 14.4, V.z0 + 12, V.z1 - 12, .2);
  court(P, floor, 8.6, [P.x0 + 13, P.x1 - 11, P.z0 + 10, P.z1 - 10]); for (let i = 0; i < 7; i++) for (const z of [P.z0 + 10.4, P.z1 - 11.9]) slab(P.x0 + 15 + i * 3.6, P.x0 + 16.5 + i * 3.6, floor, floor + 7, z, z + 1.5, 0);
  const yk = terr((K.x0 + K.x1) / 2, 354) - .6; court(K, yk, 9.5, [K.x0 + 36, K.x0 + 66, K.z0 + 11, K.z1 - 11]); court(G, terr(146, 0) - .6, 8.5, [G.x0 + 8, G.x1 - 8, G.z0 + 8, G.z1 - 8]);
  const n = 80, nx = (way[1][1] - way[0][1]) / 462, nz = 1; for (let i = 0; i < n; i++) { const A = along(i / n), C = along((i + 1) / n), e = (p, s, h, k) => [p[0] - nx * s * k, p[1] - 1 + h, p[2] + nz * s * k], a = [e(A, 3.4, 0, 1), e(A, 3.1, 5, 1), e(A, 3.1, 5, -1), e(A, 3.4, 0, -1)], c = [e(C, 3.4, 0, 1), e(C, 3.1, 5, 1), e(C, 3.1, 5, -1), e(C, 3.4, 0, -1)]; for (let j = 0; j < 3; j++) q4(a[j], a[j + 1], c[j + 1], c[j]); }
  const g = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); add(g, thenM, then);
}
{   // 화강암: 하안 신전의 기둥과 문
  const b = [], put = (x, y, z, w, h, d, o) => o.push(new T.BoxGeometry(w, h, d).translate(x, y + h / 2, z).toNonIndexed()), zc = (V.z0 + V.z1) / 2, dark = [];
  for (let i = 0; i < 6; i++) put(V.x1 - 17, floor, zc - 11 + i * 4.4, 1.15, 4.3, 1.15, b); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) put(V.x1 - 21.5 - i * 3.3, floor, zc + s * 2.2, 1.15, 4.3, 1.15, b);
  for (const s of [-1, 1]) { put(V.x1 + .05, floor, zc + s * 14, .5, 6.4, 5, b); put(V.x1 + .14, floor, zc + s * 14, .5, 5, 2.8, dark); }
  const merge = o => { const n = o.reduce((a, g) => a + g.attributes.position.count, 0), g = new T.BufferGeometry(); for (const k of ['position', 'normal']) { const a = new Float32Array(n * 3); let i = 0; for (const q of o) { a.set(q.attributes[k].array, i); i += q.attributes[k].array.length; } g.setAttribute(k, new T.BufferAttribute(a, 3)); } return g; };
  const gm = (c) => mat('varying vec3 vW,vG;void main(){vW=position;vG=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', `varying vec3 vW,vG;void main(){if(uPass>.5){gl_FragColor=vec4(1.);return;}vec3 N=normalize(vG),a=abs(N);vec2 u=a.y>.5?vW.xz:a.x>.5?vW.zy:vW.xy;vec3 A=granite(u*.4,.3)*${c};gl_FragColor=vec4(air(light(A,vW,N,.8,sunlit(vW,N)),vW),1.);}`);
  add(merge(b), gm('1.'), site); add(merge(dark), gm('.05'), site);
  const ba = new T.PlaneGeometry(G.x1 - G.x0, G.z1 - G.z0).rotateX(-Math.PI / 2).translate((G.x0 + G.x1) / 2, terr(146, 0) + .25, 0);   // 대피라미드 장제전의 현무암 바닥
  add(ba, mat('varying vec3 vW;void main(){vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', GizaSite.BK + 'varying vec3 vW;void main(){if(uCutOn>.5)discard;if(uPass>.5){gl_FragColor=vec4(1.);return;}float e=min(min(vW.x-127.,166.-vW.x),26.-abs(vW.z))+7.*(ns(vW.xz*.23)-.62);if(e<0.)discard;vec4 b=bk(vW.xz,1.7,2.4),t=relief(vW.xz*.2+b.y);vec3 A=mix(vec3(.085,.080,.078),vec3(.15,.138,.125),b.y)*(.6+.8*t.a);A=mix(A,vec3(.47,.35,.21)*(.6+.7*t.a),smoothstep(.45,.75,relief(vW.xz*.03).a*.6+t.b*.4)*.8+.5*smoothstep(.09,0.,b.x)*.6);vec3 N=normalize(vec3((t.r-.5)*.8,1.,(t.g-.5)*.8));gl_FragColor=vec4(air(light(A,vW,N,.9,sunlit(vW,vec3(0.,1.,0.))),vW),1.);}'), today);
}
return { site };
};
/* 땅의 높이: 고원은 동쪽 골짜기로 내려가고, 스핑크스 둘레는 바위를 파낸 자리이다 */
Object.assign(GizaSite, {
  S: { x0: 288, x: 324, z: 433, y: -41, box: [216, 452, 346, 530] },
  drop(x, z, smooth) { const k = smooth(110, 420, z), a = 400 - 550 * k, b = 540 - 150 * k, u = Math.min(1, Math.max(0, (x - a) / (b - a))); return 43 * (u * .62 + .38 * u * u * (3 - 2 * u)); },
  calm(x, z, smooth) { return smooth(260, 60, Math.hypot(Math.max(0, Math.abs(x - 140) - 280), Math.max(0, Math.abs(z - 420) - 90))); },
  dig(x, z, terr, fbm, smooth) {
    const S = GizaSite.S, [x0, x1, z0, z1] = S.box; let h = terr(x, z); if (x < x0 || x > x1 || z < z0 || z > z1) return h;
    const lx = x - S.x0, lz = z - S.z, rim = 5.5 * smooth(-60, -14, lx) * smooth(70, 20, lx) * smooth(62, 24, Math.abs(lz)); h += rim + (fbm(x / 7, z / 7) - .5) * 1.2;
    const e = Math.min(lx + 9 + 2.4 * (fbm(z / 6, 5) - .5), lz + 21 + 2.8 * (fbm(x / 7, 9) - .5), 16.5 + .10 * (70 - lx) * (lx < 70 ? .4 : 0) + 2.4 * (fbm(x / 6, 2) - .5) - lz), t = smooth(-1.6, .7, e) * smooth(140, 78, lx);
    h = h + (S.y + .12 * (fbm(x / 3, z / 3) - .5) - h) * t; const low = S.y - 1.6 + .5 * (fbm(x / 9, z / 9) - .5), q = smooth(74, 80, lx) * smooth(-34, -27, lz) * smooth(84, 76, lz); h += (low - h) * q;
    const b = Math.min(x - x0, x1 - x, z - z0, z1 - z); return h - .5 * smooth(9, 0, b);
  }
});
