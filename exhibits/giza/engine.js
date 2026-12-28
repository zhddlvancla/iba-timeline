/* 상태, 설명 패널, 카메라, 이름표, 누르기. window.BUILDING(giza.js)을 읽고, 
   쌓는 동안은 mnemosyne.js, 완성 뒤의 실제 모습은 real.js, 둘 사이는 짧게 겹쳐 바꾼다. 효과음은 sound.js. */
{
const B = window.BUILDING, $ = id => document.getElementById(id);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const recNo = p => String(B.parts.indexOf(p) + 1).padStart(2, '0');
const part = id => B.parts.find(p => p.id === id);

/* ───────── 상태 ───────── */
const S = {
  build: 0, playing: false, started: false,   // build: 0 = 구체, 1 = 다 쌓음
  real: false, open: false,                    // 실제 모습인지, 설명 칸이 열렸는지
  mode: 'outside', cased: true, look: true, sel: null   // cased: 지금 보이는 겉면, look: 사용자가 고른 겉면(처음은 원래 모습)
};
const SECONDS = 12;

/* ───────── 설명 패널 (WebGL 없이도 동작) ───────── */
const groups = [...new Set(B.parts.map(p => p.group))];
const kv = rows => { const t = el('table', 'docx-kv'); for (const [k, v] of rows) { const r = el('tr'), h = el('th', '', k); h.scope = 'row'; r.append(h, el('td', '', v)); t.append(r); } return t; };
const head = t => el('h3', 'docx-h', t + ':');
function sheet(no, name, sub, body) {   // 관리국 문서 한 장: 웹사이트 기록 열람의 상세 탭과 같은 틀
  const a = el('article', 'docx-page'), scan = el('span', 'docx-scan'), meta = el('header', 'docx-meta'), top = el('div', 'docx-head'), kind = el('div', 'docx-head__kind'), txt = el('span', 'docx-head__txt'), node = el('div', 'docx-head__node'), seal = el('span', 'docx-seal');
  scan.setAttribute('aria-hidden', 'true'); meta.append(el('span', '', '국제기록보존기구 관리국 · 기록 보관소'), el('span', '', `문서 ${B.docNo}-${no}`));
  const en = el('small', '', 'RESEARCH RECORD'); en.lang = 'en'; txt.append(el('b', '', '연구 기록'), en); kind.append(el('span', 'docx-head__no', no), txt);
  node.append(el('h2', '', name), el('div', '', sub)); seal.innerHTML = `<svg viewBox="0 0 400 400" aria-hidden="true">${IBA_EMBLEM.internal({ color: '#2b5e40', bg: '#e8e5dc' })}</svg>`;
  top.append(kind, seal, node); a.append(scan, meta, top, ...body, el('footer', 'docx-foot', +no ? `— ${+no} / ${B.parts.length} —` : `— 기록 ${B.parts.length}건 —`)); return a;
}
function renderPanel() {
  const box = $('body'), p = S.sel && part(S.sel), body = [];
  box.replaceChildren(); $('panel').scrollTop = 0;
  if (p) {
    const back = el('button', 'back', '기록 목록'); back.id = 'back'; back.onclick = () => select(null);
    body.push(head(/^건설/.test(p.group) ? '조사' : '관찰'), el('p', 'docx-p docx-lead', p.text), kv(p.facts));
    if (p.bars) {
      const max = Math.max(...p.bars.map(b => b[1])), w = el('div', 'bars');
      for (const [n, v, t] of p.bars) {
        const r = el('div'), i = el('i'); i.style.width = Math.max(.6, v / max * 100) + '%';
        r.append(el('span', '', n), el('span', '', t), i); w.append(r);
      }
      body.push(w);
    }
    const log = el('ol', 'docx-log');   // 연구원 주해. 이견은 앞 글 아래로 한 단 들인다
    for (const [type, code, t] of p.log) {
      const re = type === '이견', li = el('li', re ? 'is-reply' : ''), m = el('div', 'docx-log__meta'); m.append(el('span', 'docx-log__type', type), el('span', '', code)); li.append(m, el('p', 'docx-p docx-p--sm', t)); log.append(li);
    }
    body.push(head('연구원 주해'), log);
    if (p.open) body.push(head('남은 물음'), el('p', 'docx-p', p.open));
    if (p.terms) { const t = el('dl', 'docx-terms'); for (const [k, v] of p.terms) { const d = el('div'); d.append(el('dt', '', k), el('dd', '', v)); t.append(d); } body.push(head('용어'), t); }
    if (p.replay) { const r = el('button', 'again', '축조 과정 다시 보기'); r.id = 'again'; r.onclick = play; body.push(r); }
    const i = B.parts.indexOf(p), nav = el('nav'), n = B.parts.length;
    nav.setAttribute('aria-label', '기록 넘기기');
    for (const [d, w] of [[-1, '이전'], [1, '다음']]) {
      const q = B.parts[(i + d + n) % n], b = el('button'); b.id = d < 0 ? 'prev' : 'next';
      b.append(el('small', '', w), q.name); b.onclick = () => select(q.id); nav.append(b);
    }
    box.append(back, sheet(recNo(p), p.name, `${B.name} · ${p.group}`, [...body, nav]));
  } else {
    body.push(head('개요'), el('p', 'docx-p docx-lead', B.intro), kv(B.key));
    for (const g of groups) {
      const ul = el('ul', 'docx-xref');
      for (const q of B.parts.filter(x => x.group === g)) {
        const li = el('li'), b = el('button'); b.id = 'p-' + q.id;
        b.append(el('span', 'no', recNo(q)), el('span', 'nm', q.name), el('small', '', q.facts[0].join(' '))); b.onclick = () => select(q.id); li.append(b); ul.append(li);
      }
      body.push(head(g), ul);
    }
    box.append(sheet('00', B.name, `${B.era} · ${B.site}`, body));
  }
}
function syncUI() {
  document.body.className = [S.started ? 'started' : '', S.open ? 'built' : '', S.real ? 'real' : '', S.mode === 'section' ? 'cut' : ''].join(' ');
  $('m-out').setAttribute('aria-pressed', S.mode === 'outside'); $('m-sec').setAttribute('aria-pressed', S.mode === 'section');
  $('c-old').setAttribute('aria-pressed', S.cased); $('c-now').setAttribute('aria-pressed', !S.cased);
  $('panel').inert = !S.open;
}

/* ───────── 장면 ───────── */
let R = null;
function scene3d() {
  const T = THREE, canvas = $('view'), small = Math.min(screen.width, screen.height) < 600, DEG = Math.PI / 360;
  const gl = new T.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
  const ext = n => gl.getContext().getExtension(n);
  if (!gl.capabilities.isWebGL2 || !(ext('EXT_color_buffer_float') || ext('EXT_color_buffer_half_float'))) throw Error('WebGL2 필요');
  let pr = Math.min(devicePixelRatio, small ? 2 : 1.75), thin = 1;
  const cam = new T.PerspectiveCamera(32, 1, 2, 12000), M = Mnemosyne(T, gl, cam, B, small), U = M.U, a = B.HALF;
  let RL = null, fade = null, hold = 0;   // 실제 모습, 겹쳐 바뀌는 중인지, 바뀌기 전 머무는 시간
  const world = { real: false, cut: false, cased: false, sel: null };   // 지금 화면에 그려진 상태. S는 사용자가 고른 상태
  const ctl = new T.OrbitControls(cam, canvas);
  Object.assign(ctl, { enableDamping: true, dampingFactor: .07, minDistance: 14, maxDistance: 1800, enablePan: false, autoRotateSpeed: .35 });

  /* ───── 카메라 ───── */
  const off = { x: 0, y: 0 }, goalOff = { x: 0, y: 0 }, edge = { t: 0, b: 0, r: 0 }; let W = 1, Hh = 1, fly = null, orbN = 1;
  const frame = () => {   // 조작 띠와 기록이 가리지 않는 영역
    const open = S.real, r = $('panel').getBoundingClientRect(), phone = innerWidth < 640;
    edge.r = open && !phone ? r.width : 0;
    edge.b = !open ? 0 : (phone ? r.height : 0) + $('bar').offsetHeight;
    goalOff.x = edge.r / 2; goalOff.y = (edge.b - edge.t) / 2;
    return { w: W - edge.r, h: Math.max(160, Hh - edge.t - edge.b - 24) };
  };
  function pose(v) {
    const f = frame(), tan = Math.tan(cam.fov * DEG), d = Math.max((v.rw || v.r * 1.12) * Hh / f.w, v.r * Hh / f.h) / tan;
    const dir = new T.Vector3(...(v.dir || [1, .1, .1])).normalize();
    return { target: new T.Vector3(...v.target), sph: new T.Spherical().setFromVector3(dir.multiplyScalar(d)) };
  }
  const VIEWS = { start: { dir: [1, .24, -.72], target: [0, 92, 0], r: 96 }, outside: { dir: [1, .17, -.66], target: [0, 60, 0], r: 128, rw: 184 }, section: { dir: [1, .07, .05], target: [B.CUT, 52, 0], r: 112 } };
  function go(v, time = 1.7) {
    const to = pose(v), from = { target: ctl.target.clone(), sph: new T.Spherical().setFromVector3(cam.position.clone().sub(ctl.target)) };
    let d = to.sph.theta - from.sph.theta; d = Math.atan2(Math.sin(d), Math.cos(d)); fly = { from, to, d, t: 0, time: still ? .001 : time }; ctl.autoRotate = false;
  }
  // 외관에서는 몸체 안으로 들어가지 않을 만큼만 다가간다
  const limits = () => { const s = world.cut, q = ctl.target; ctl.maxDistance = world.sel && part(world.sel).view.far || 1800; ctl.minDistance = s ? 14 : Math.max(14, (B.half(q.y) - Math.max(Math.abs(q.x), Math.abs(q.z))) * 1.6); ctl.minAzimuthAngle = s ? .45 : -Infinity; ctl.maxAzimuthAngle = s ? 2.69 : Infinity; ctl.minPolarAngle = .75; ctl.maxPolarAngle = s ? 1.72 : 1.53; };
  function stepFly(dt) {
    if (!fly) return; fly.t = Math.min(1, fly.t + dt / fly.time); const e = smooth(0, 1, fly.t), { from, to, d } = fly;
    ctl.target.lerpVectors(from.target, to.target, e);
    cam.position.setFromSpherical(new T.Spherical(Math.exp(mix(Math.log(from.sph.radius), Math.log(to.sph.radius), e)), mix(from.sph.phi, to.sph.phi, e), from.sph.theta + d * e)).add(ctl.target);
    if (world.real && !world.cut) {   // 외관에서는 몸체를 뚫지 않고 바깥으로 돌아간다
      const p = cam.position, wide = Math.max(Math.abs(p.x), Math.abs(p.z), 1), need = a * (1 - Math.max(p.y, 0) / B.H) + 26 * Math.sin(Math.PI * e);
      if (wide < need) { p.x *= need / wide; p.z *= need / wide; }
    }
    if (fly.t >= 1) fly = null;
  }
  const page = () => new T.WebGLRenderTarget(4, 4, { minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false }), old = page(), now = page();   // 겹칠 두 화면
  const mixU = { a: { value: old.texture }, b: { value: now.texture }, t: { value: 0 } }, mixScene = new T.Scene(), flat = new T.Camera();
  {
    const q = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: mixU, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 v;uniform sampler2D a,b;uniform float t;void main(){gl_FragColor=vec4(mix(texture2D(a,v).rgb,texture2D(b,v).rgb,t),1.);}' }));
    q.frustumCulled = false; mixScene.add(q);
  }
  const blend = (t, target = null) => { mixU.t.value = t * t * (3 - 2 * t); gl.setRenderTarget(target); gl.render(mixScene, flat); };
  function size() {
    W = innerWidth; Hh = innerHeight; gl.setPixelRatio(pr); gl.setSize(W, Hh, false); cam.aspect = W / Hh; cam.updateProjectionMatrix();
    const w = Math.round(W * pr), h = Math.round(Hh * pr); M.resize(w, h); old.setSize(w, h); now.setSize(w, h); if (RL) RL.resize(w, h); U.uPx.value = Math.max(1.5, Math.min(Hh * .94, W * .6) * pr / 620);
    orbN = clamp(Math.min(240000, Math.pow(Math.min(Hh * .94, W * .6) * pr, 2) * .25) / M.N, .25, 1.02);
  }

  /* ───── 이름표 ───── */
  const tags = B.parts.filter(p => p.shapes || p.id === 'entrance').map(p => {
    const b = el('button', 'chip', p.name); b.tabIndex = -1; b.onclick = () => select(p.id); $('chips').append(b);
    const l = document.createElementNS('http://www.w3.org/2000/svg', 'line'); $('leads').append(l); return { p, b, l, w: 0 };
  });
  const v3 = new T.Vector3();
  function layChips(show) {
    const done = [], top = edge.t + 24, f = { w: W - off.x * 2, h: Hh - edge.b }, phone = f.w < 480, rows = [];
    for (const t of tags) {
      const { p } = t, sect = world.cut && show, on = p.id === S.sel;
      let vis = p.shapes ? sect && (on || (S.sel ? !phone && p.main : phone ? p.main === 2 : p.main)) : !world.cut && show && on;
      if (vis) { v3.set(...p.at).project(cam); t.x = (v3.x + 1) / 2 * W; t.y = (1 - v3.y) / 2 * Hh; vis = v3.z < 1 && t.x > 8 && t.x < f.w - 8 && t.y > top && t.y < f.h - 14; }
      t.b.style.visibility = t.l.style.visibility = vis ? 'visible' : 'hidden'; t.b.classList.toggle('on', on);
      if (vis) { t.w = t.w || t.b.offsetWidth; rows.push(t); }
    }
    rows.sort((x, y) => (y.p.id === S.sel) - (x.p.id === S.sel) || x.y - y.y);
    for (const t of rows) {
      let best = null;   // 겹치지 않는 가장 가까운 자리
      for (const [dx, dy] of [[0, -34], [70, -30], [-70, -30], [84, 4], [-84, 4], [0, 38], [96, -62], [-96, -62], [0, -70], [110, 40], [-110, 40], [130, -94], [-130, -94], [0, -106], [150, 0], [-150, 0]]) {
        const x = clamp(t.x + dx, t.w / 2 + 8, f.w - t.w / 2 - 8), y = clamp(t.y + dy, top, f.h - 22);
        if (!done.some(o => Math.abs(o.x - x) < (o.w + t.w) / 2 + 6 && Math.abs(o.y - y) < 34)) { best = [x, y]; break; }
      }
      if (!best) { t.b.style.visibility = t.l.style.visibility = 'hidden'; continue; }
      done.push({ x: best[0], y: best[1], w: t.w }); t.b.style.transform = `translate(${Math.round(best[0] - t.w / 2)}px,${Math.round(best[1] - 15)}px)`;
      for (const [k, v] of [['x1', t.x], ['y1', t.y], ['x2', best[0]], ['y2', best[1]]]) t.l.setAttribute(k, v);
    }
  }

  /* ───── 매 프레임: 쌓기 정도(S.build)만으로 모양이 정해진다 ───── */
  const vd = new T.Vector3(), rt = new T.Vector3(), hitP = new T.Vector3();
  function focus() {   // 보고 있는 면과 확대 정도 → 입자를 어디에 모을지
    vd.copy(cam.position).sub(ctl.target); const d = vd.length(); vd.divideScalar(d);
    const sx = vd.x < 0 ? -1 : 1, sz = vd.z < 0 ? -1 : 1, h = Math.hypot(vd.x, vd.z) || 1;
    const c = cam.position, front = q => q * B.H + c.y * a > a * B.H ? 1 : 0;   // 카메라가 면의 앞쪽에 있을 때만 그 면이 보인다
    const nx = front(sx * c.x) * Math.max(0, .786 * Math.abs(vd.x) + .618 * vd.y), nz = front(sz * c.z) * Math.max(0, .786 * Math.abs(vd.z) + .618 * vd.y);
    U.uSgn.value.set(sx, sz); // 높은 곳에서는 같은 축의 반대편 면도 보인다. 그 몫만큼 입자를 나눠 보낸다
    const back = (q, w) => front(-Math.abs(q)) * Math.max(0, -.786 * Math.abs(w) + .618 * vd.y), bx = back(c.x, vd.x), bz = back(c.z, vd.z);
    U.uShare.value = clamp((nx + bx) / (nx + bx + nz + bz || 1), 0, 1); U.uBack.value.set(bx / (nx + bx || 1), bz / (nz + bz || 1));
    const at = (n, k) => { const den = -n.dot(vd), t = Math.abs(den) < .05 ? d : (k - n.dot(cam.position)) / den; return hitP.copy(cam.position).addScaledVector(vd, -clamp(t, d * .3, d * 2)); };
    let p = at(v3.set(sx * B.H, a, 0), a * B.H); U.uFocX.value.set(clamp(p.z, -a, a), clamp(p.y, 0, B.H)); let dist = p.distanceTo(c);
    p = at(v3.set(0, a, sz * B.H), a * B.H); U.uFocZ.value.set(clamp(p.x, -a, a), clamp(p.y, 0, B.H)); if (nz > nx) dist = p.distanceTo(c);
    const vis = 2 * Math.min(dist, d * 1.3) * Math.tan(cam.fov * DEG), wide = vis * Math.min(1.5, Math.max(.6, (W - edge.r) / Hh));
    U.uPxm.value = vis / Hh; U.uLod.value = Math.log2(wide) + .15; U.uLoc.value = 1 - smooth(95, 165, wide);
    rt.set(vd.z, 0, -vd.x).divideScalar(h); U.uSun.value.set(vd.x / h * .42, .56, vd.z / h * .42).addScaledVector(rt, -.74).normalize();   // 빛은 언제나 보는 사람의 왼쪽 위에서 온다
    const cover = M.N * thin * Math.pow(U.uPx.value * vis / Hh / pr, 2);   // 화면에서 입자가 겹치는 정도. 많이 겹칠수록 어둡게 해 돌의 결을 살린다
    U.uGain.value = Math.min(1, Math.pow(9e4 / cover, .75));
  }
  function look() {
    const p = S.build; U.uP.value = p; U.uOpen.value = smooth(.07, .25, p); U.uFin.value = smooth(.92, 1, p);
    U.uOC.value.y = mix(96, 112, U.uOpen.value); U.uPlan.value = 1 - smooth(.2, .75, p); U.uOrbN.value = mix(orbN, 1.02, U.uOpen.value); U.uFar.value = smooth(.25, .8, p) * .8;
    const y = B.H * Math.pow(clamp((p - .385) / .55), 1 / .85), lv = Math.floor(y / B.CH) * B.CH; U.uDeck.value = p < 1 && lv > 0 && lv < B.NOW ? lv : -1;
    M.steps.visible = lv > 0; M.far.visible = p > .25;
  }

  /* ───── 두 세계와 장면 바꾸기 ───── */
  const shiftView = (x = 0, y = 0) => cam.setViewOffset(W, Hh, off.x + x, off.y + y, W, Hh);
  function makeReal() {   // 시작 화면이 뜬 뒤 미리 만들고, 셰이더도 한 번씩 돌려 바뀔 때 멈칫하지 않게 한다
    if (RL) return; RL = Real(T, gl, cam, B, small); RL.resize(Math.round(W * pr), Math.round(Hh * pr));
    for (const [c, o] of [[true, false], [false, true], [false, false]]) { RL.set(c, o); RL.draw(now); }
    const tiny = new T.WebGLRenderTarget(4, 4); blend(.5, tiny); tiny.dispose(); RL.touch();
  }
  function apply() {   // 고른 상태를 장면에 옮긴다
    const cut = S.real && S.mode === 'section', flip = S.real && (!world.real || world.cut !== cut || world.cased !== S.cased);
    Object.assign(world, { real: S.real, cut, cased: S.cased, sel: S.sel }); if (!S.real) return limits();
    makeReal(); if (flip) RL.set(cut, S.cased);
    for (const id in RL.partIx) RL.U.uOn.value[RL.partIx[id]] = !S.sel || !cut ? 1 : id === S.sel ? 1.8 : .32;
    RL.U.uDim.value = cut && S.sel && S.sel !== 'core' ? .68 : 1; RL.touch(); limits();
  }
  const reach = () => cam.position.distanceTo(ctl.target);
  function drawWorld(target = null) {
    if (!world.real) { look(); focus(); M.draw(target); return; }
    RL.U.uLW.value = 3.4 * reach() * Math.tan(cam.fov * DEG) / Hh;
    if (RL.probe(cam.matrixWorld.elements.map((v, i) => Math.round(i > 11 ? v / reach() * 6e3 : v * 6e3)).concat(off.x.toFixed(1), off.y.toFixed(1), W, Hh).join())) { const [x, y] = RL.jitter(); shiftView(x / pr, y / pr); RL.draw(target); shiftView(); } else if (target || stale) RL.draw(target);
    stale = !!target;
  }
  let stale = true;   // 화면에 마지막으로 그린 것이 실제 모습이 아니면 다시 그려야 한다
  const wanted = () => S.real ? (S.sel ? viewOf(part(S.sel)) : VIEWS[S.mode]) : VIEWS.outside;
  function sync() {   // 장면의 상태가 바뀌면 짧게 겹쳐 바꾸고, 같은 장면 안이면 카메라만 옮긴다
    if (fade) return;   // 끝나면 다시 맞춘다
    const cut = S.real && S.mode === 'section';
    if (world.real !== S.real || S.real && (world.cut !== cut || world.cased !== S.cased)) change(world.cut !== cut);
    else { apply(); go(wanted()); }
  }
  function change(jump) {   // jump: 외관과 단면은 볼 수 있는 자리가 달라 새 자리에서 겹친다. 나머지는 제자리에서 바꾼 뒤 옮긴다
    if (S.real && !world.real) Sound.done(); else if (S.real) Sound.sweep();
    makeReal(); fly = null; ctl.enabled = false; ctl.autoRotate = false; cam.updateMatrixWorld(); shiftView(); layChips(false); drawWorld(old); apply();
    if (jump) { const p = pose(wanted()); off.x = goalOff.x; off.y = goalOff.y; ctl.target.copy(p.target); cam.position.setFromSpherical(p.sph).add(p.target); cam.lookAt(p.target); }
    fade = { t: 0, time: still ? .25 : .5 };
  }
  function near() { const n = clamp(reach() * .03, .7, 14); if (Math.abs(n - cam.near) > .04 * n) { cam.near = n; cam.updateProjectionMatrix(); } }
  const clock = new T.Clock(); let hover = 0, hoverGoal = 0, glow = 0, glowGoal = 0;
  function render(dt) {
    const slow = still ? .25 : 1; U.uClk.value += dt * slow; U.uPh.value += dt * slow * mix(.3, .55, U.uOpen.value); if (S.started) U.uRip.value += dt; U.uRing.value += dt;
    hover += (hoverGoal - hover) * Math.min(1, dt * 5); U.uHover.value = hover * (1 - smooth(0, .15, S.build)); glow += (glowGoal - glow) * Math.min(1, dt * 7); U.uGlow.value = glow * (1 - smooth(0, .15, S.build)) * .8;
    if (fade) fade.t = Math.min(1, fade.t + dt / fade.time);
    else {
      const g = Math.min(1, still ? 1 : dt * 4); for (const k of ['x', 'y']) off[k] = Math.abs(goalOff[k] - off[k]) < .3 ? goalOff[k] : off[k] + (goalOff[k] - off[k]) * g;
      if (fly) { ctl.enabled = false; stepFly(dt); cam.lookAt(ctl.target); if (!fly) { limits(); ctl.enabled = true; } } else ctl.update();
    }
    near(); shiftView(); cam.updateMatrixWorld();
    v3.set(0, S.build > .3 ? 60 : U.uOC.value.y, 0).project(cam); M.Z.uC.value.set((v3.x + 1) / 2 * W * pr, (v3.y + 1) / 2 * Hh * pr);
    v3.copy(ctl.target).sub(cam.position).setY(0).normalize().multiplyScalar(5000).add(cam.position).setY(0).project(cam); M.Z.uHz.value = (v3.y + 1) / 2;
    if (fade) {
      drawWorld(now); blend(fade.t); stale = true;
      if (fade.t >= 1) {
        fade = null; limits(); ctl.enabled = true; if (S.real && !S.open) { S.open = true; syncUI(); }
        sync(); if (!fade && S.playing) go(RISE, 6);
      }
    } else drawWorld();
    layChips(S.open && !fade);
  }
  const RISE = { ...VIEWS.outside, dir: [1, .3, -.62], target: [0, 70, 0], r: 134 };   // 쌓는 동안의 카메라
  const course = () => Math.floor(B.H * Math.pow(clamp((S.build - .385) / .55), 1 / .85) / B.CH);
  let avg = .016;
  function tick() {
    requestAnimationFrame(tick); const dt = clock.getDelta();
    // 느린 기기에서는 해상도를 먼저, 그다음 입자 수를 줄인다
    if (dt < .12 && !fade && (!world.real || RL.n < 8) && (avg = avg * .96 + dt * .04) > .04) { avg = .016; if (pr > 1) { pr = Math.max(1, pr * .8); size(); } else if (thin > .4) M.thin(thin *= .75); }
    step(Math.min(dt, .1));
  }
  function step(dt) {
    if (S.playing && !fade) {
      const n = course(); setBuild(S.build + dt / SECONDS); if (course() > n) Sound.stone(course() / B.COURSES);   // 한 단이 놓일 때마다
    }
    Sound.bed(!S.playing || fade ? 0 : S.build < .3 ? 1 : .4);
    if (hold > 0 && (hold -= dt) <= 0) { S.real = true; syncUI(); sync(); }
    render(dt);
  }

  /* ───── 누르기와 끌기 ───── */
  const ray = new T.Raycaster(), ndc = new T.Vector2(), plane = new T.Plane(), hit = new T.Vector3(), ball = new T.Sphere();
  const aim = e => { ndc.set(e.clientX / W * 2 - 1, 1 - e.clientY / Hh * 2); ray.setFromCamera(ndc, cam); };
  const onGround = () => ray.ray.intersectPlane(plane.set(new T.Vector3(0, 1, 0), 0), hit);
  function touchOrb(aimed) {   // 누른 자리(구면 방향)에서 물결이 시작된다. 구체 밖이면 가장 가까운 가장자리
    const c = U.uOC.value, r = U.uOR.value.x * 1.02, q = new T.Vector3(); let v = new T.Vector3(0, 0, 1);
    if (aimed) {
      if (!ray.ray.intersectSphere(ball.set(c, r), q)) ray.ray.closestPointToPoint(c, q);
      const m = cam.matrixWorldInverse; q.sub(c).transformDirection(m); v = q;
    }
    U.uHit.value.copy(v); U.uRip.value = 0; U.uRing.value = 0;
  }
  const folded = () => !S.started;   // 구체를 눌러야만 시작한다
  const onOrb = () => ray.ray.intersectSphere(ball.set(U.uOC.value, U.uOR.value.x * 1.08), hitP) !== null;
  const segd = (p, a0, b0) => { const vx = b0[0] - a0[0], vy = b0[1] - a0[1], t = clamp(((p[0] - a0[0]) * vx + (p[1] - a0[1]) * vy) / (vx * vx + vy * vy || 1)); return Math.hypot(p[0] - a0[0] - vx * t, p[1] - a0[1] - vy * t); };
  function pick() {
    if (world.cut) {
      if (!ray.ray.intersectPlane(plane.set(new T.Vector3(1, 0, 0), -B.CUT), hit)) return null;
      const q = [hit.z, hit.y]; let best = null, bd = cam.position.distanceTo(hit) * .012 + .3;
      for (const p of B.parts) for (const s of p.shapes || []) {
        const n = s.pts.length; let d = 1e9, ins = false;
        for (let i = 0; i < (s.kind === 'line' ? n - 1 : n); i++) { const u = s.pts[i], w = s.pts[(i + 1) % n]; d = Math.min(d, segd(q, u, w)); if (s.kind !== 'line' && (u[1] > q[1]) !== (w[1] > q[1]) && q[0] < (w[0] - u[0]) * (q[1] - u[1]) / (w[1] - u[1]) + u[0]) ins = !ins; }
        if (ins) d = 0; if (d < bd) { bd = d; best = p.id; }
      }
      return best || (hit.y > 0 && Math.abs(hit.z) < a * (1 - hit.y / B.H) ? 'core' : null);
    }
    const t = ray.intersectObject(RL.casing)[0]; if (!t) return null;
    if (!world.cased && t.point.distanceTo(new T.Vector3(B.CUT, 20, -99)) < 12) return 'entrance';
    return S.cased ? 'casing' : 'core';
  }
  let down = null;
  canvas.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY, performance.now(), e.isPrimary]; if (fly && world.real) { fly = null; limits(); ctl.enabled = true; } if (world.real) ctl.autoRotate = false; });
  canvas.addEventListener('pointermove', e => {
    if (!folded()) { glowGoal = hoverGoal = 0; canvas.style.cursor = ''; return; }
    aim(e); hoverGoal = 1; glowGoal = onOrb() ? 1 : 0; canvas.style.cursor = glowGoal && !e.buttons ? 'pointer' : ''; if (onGround()) U.uMouse.value.copy(hit);
  });
  canvas.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && folded()) { e.preventDefault(); play(); } });
  canvas.addEventListener('focus', () => { if (folded() && canvas.matches(':focus-visible')) glowGoal = 1; }); canvas.addEventListener('blur', () => glowGoal = 0);   // 자판으로 고르면 테두리 대신 구체가 밝아진다
  canvas.addEventListener('pointerleave', () => hoverGoal = glowGoal = 0);
  canvas.addEventListener('pointerup', e => {
    if (!down || !down[3] || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6 || performance.now() - down[2] > 500 || fade) return; aim(e);
    if (folded()) { if (onOrb()) { canvas.style.cursor = ''; glowGoal = hoverGoal = 0; play(true); } }
    else if (S.playing) setBuild(1);
    else if (S.build >= 1 && !S.real) { if (hold > 0) hold = .001; }
    else if (S.build < 1) { if (still) setBuild(1); else { S.playing = true; syncUI(); } }
    else { const id = pick(); if (id) select(id, true); }
  });
  addEventListener('resize', () => { size(); if (fade) fade.t = 1; else if (S.real || !fly) go(S.started ? wanted() : VIEWS.start, .5); });   // 앞 화면은 크기가 바뀌면 지워지므로 바로 끝낸다
  const viewOf = p => p.view.mode === 'section' ? { dir: [1, .1, .1], ...p.view } : p.view;

  size(); { const p = pose(VIEWS.start); ctl.target.copy(p.target); cam.position.setFromSpherical(p.sph).add(p.target); off.x = goalOff.x; off.y = goalOff.y; } limits(); ctl.autoRotate = !still;
  R = { gl, cam, ctl, M, U, off, go, VIEWS, RISE, sync, step, touchOrb, world, arrive() { hold = still ? .001 : .55; }, stay() { hold = 0; }, get RL() { return RL; }, get fade() { return fade; }, get info() { return { pr, thin, avg }; } };
  tick(); setTimeout(makeReal, 120);
}

/* ───────── 동작 ───────── */
function setBuild(v) {
  S.build = clamp(v);
  if (S.build >= 1) {
    S.playing = false; if (S.real) return;
    if (R) R.arrive(); else { S.real = S.open = true; renderPanel(); syncUI(); }
  } else {
    if (R) R.stay(); if (!S.real) return;   // 다시 입자로 돌아간다
    Object.assign(S, { real: false, open: false, sel: null, mode: 'outside', cased: true, look: true }); renderPanel(); syncUI(); if (R) R.sync();
  }
}
function play(aimed) {
  S.started = true; setBuild(0); syncUI();
  if (still || !R) { setBuild(1); syncUI(); return; }
  Sound.touch(); R.touchOrb(aimed === true); S.playing = true; syncUI(); if (!R.fade) R.go(R.RISE, 6);
}
function select(id, fromScene) {
  if (!S.open) return; S.sel = id; const p = id && part(id);
  if (p) S.mode = p.view.mode; S.cased = p?.view.cased ?? S.look;   // 겉돌이 없어야 보이는 부위만 잠시 오늘날 모습으로 연다
  if (fromScene === true) Sound.tap();   // 버튼을 누른 소리는 sound.js가 낸다. 장면을 눌러 고를 때만 여기서 낸다
  renderPanel(); syncUI(); if (R) R.sync();
  if (!fromScene) { const f = $(id ? 'back' : 'panel'); f && f.focus({ preventScroll: true }); }
}
const setMode = m => { S.mode = m; select(null, 'mode'); };
const setCased = v => { S.cased = S.look = v; if (S.sel === 'casing' && !v || ['core', 'entrance'].includes(S.sel) && v) S.sel = null, renderPanel(); syncUI(); if (R) R.sync(); };
$('m-out').onclick = () => setMode('outside'); $('m-sec').onclick = () => setMode('section');
$('c-old').onclick = () => setCased(true); $('c-now').onclick = () => setCased(false);
/* 기록을 펼친 채 ESC를 누르면 목록으로만 돌아간다. 웹사이트의 도판 열람 창도 이 창의 ESC를 듣고 닫히므로, 여기서 처리한 ESC는 넘기지 않는다 */
addEventListener('keydown', e => { if (e.key === 'Escape' && S.sel) { e.preventDefault(); e.stopImmediatePropagation(); select(null); } });
$('snd').onclick = () => { Sound.on = !Sound.on; $('snd').setAttribute('aria-pressed', Sound.on); };
renderPanel(); syncUI();
try { scene3d(); } catch (err) {
  console.error(err); S.started = true; S.fail = true; setBuild(1); syncUI();
  document.documentElement.classList.add('fail'); $('panel').prepend(el('p', 'notice', '이 브라우저에서는 3D 화면을 열 수 없어 설명만 보여 드립니다.'));
}
window.builder = { // 콘솔에서 장면을 직접 움직일 때 쓴다
  S, setBuild, select, setMode, play, get R() { return R; } };
}
