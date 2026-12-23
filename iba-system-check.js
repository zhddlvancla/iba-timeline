/* IBA 접속 점검 화면 — 대외판에서 승인 번호를 넣은 뒤 나온다(2026-12-23 사용자 지시, 옛 「제1보존서고 접근 주의」 대문 대신).
 * 입자 구체가 펼쳐지며 접속 점검 항목을 하나씩 확인하고, 가루로 흩어졌다가 다시 뭉친 뒤 CONNECT를 기다린다.
 * 점검이 끝나도 저절로 넘어가지 않는다. 점검 도중 Enter·Space·클릭은 끝으로 건너뛰고, 끝난 뒤 Enter·Space·C·CONNECT는 접속이다.
 * WebGL2를 쓸 수 없어도 점검 목록과 CONNECT는 그대로 동작한다. 색은 심록 계열만 쓴다.
 * window.IBA_SYSCHECK.mount(host, { rows:[[이름, 값]], agent, dept, lines:[문장], onConnect }) → { destroy } */
(function () {
'use strict';
window.IBA_SYSCHECK = { mount };

/* 시각(초). 0 = 점검 시작. LEAD 동안은 접힌 구체만 보인다 */
const LEAD = .9;
const T = { panel: .15, open: .8, rows: 1.5, step: .19, shrink: 4.5, hud: 4.6, cloud: 5.1, reform: 6.7, clear: 8.4 };
const TAU = { open: .42, rad: .2, cloud: .24, hud: .3, gold: 1.2, grain: .5, speed: .3, glow: .35 };

const VS = `#version 300 es
precision highp float;
uniform float N,uPh,uOpen,uRad,uCloud,uGold,uGrain,uRip,uGlow,uPx,uClk;
uniform vec2 uC,uS;           // 중심(px), 화면(px)
uniform float uU;             // 화면 높이 단위(px)
out vec3 vC;
float h(uint x){x+=uint(gl_VertexID)*8u;x=x*747796405u+2891336453u;x=((x>>((x>>28u)+4u))^x)*277803737u;x=(x>>22u)^x;return float(x)/4294967295.;}
mat2 R(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
// 구면을 연속 함수로 여러 번 비틀어 접는다 → 얇은 막과 실 모양이 생긴다
vec3 w1(vec3 p,float A,float f,vec3 o){return A*(sin(f*p+o)-.75*sin(o));}   // 중심이 떠내려가지 않게 상수항을 뺀다
vec3 fold(vec3 p,float t){
  p+=w1(p.yzx,.60,1.9,vec3(0.,1.7,3.9)+t*vec3(.9,.7,.8));
  p+=w1(p.zxy,.50,2.6,vec3(2.1,.4,5.2)-t*vec3(.6,.9,.5));
  p+=w1(p.yzx,.33,3.7,vec3(4.4,2.6,.9)+t*vec3(.8,.5,1.));
  p+=w1(p.zxy,.17,5.6,vec3(1.3,3.3,2.2)-t*vec3(1.1,.7,.9));
  p+=w1(p.yzx,.06,10.5,vec3(3.3,.3,1.2)+t*vec3(.9,1.2,.7));
  return p;
}
float lump(vec3 p,float t){
  p+=.25*sin(2.*p.yzx+t*.7);
  float a=sin(4.1*p.x+t)*sin(3.8*p.y+1.3-t*.6)+sin(3.9*p.y+2.+t*.5)*sin(4.1*p.z+t*.8)+sin(3.7*p.z+.7)*sin(4.*p.x+4.-t*.7);
  return sqrt(a*a+.22)-.72;      // 골이 안쪽으로 파인 둥근 덩어리
}
void main(){
  float i=float(gl_VertexID),y=1.-2.*(i+.5)/N,s=sqrt(1.-y*y),a=float(uint(gl_VertexID)*2654435769u)/4294967296.*6.2831853;
  vec3 n=vec3(cos(a)*s,y,sin(a)*s);
  n=normalize(n+(vec3(h(5u),h(6u),h(7u))-.5)*.02);   // 격자 무늬 제거
  float r1=h(1u),r2=h(2u),r3=h(3u),r4=h(4u);
  // 대기 상태: 울퉁불퉁한 구름 구체
  vec3 t1=normalize(cross(n,vec3(.31,.93,.17))),t2=cross(n,t1),na=normalize(n+t1*.03),nb=normalize(n+t2*.03);
  vec3 rest=n*(1.04+.125*lump(n,uPh*.8));
  vec3 sn=normalize(cross(na*(1.04+.125*lump(na,uPh*.8))-rest,nb*(1.04+.125*lump(nb,uPh*.8))-rest));
  sn*=sign(dot(sn,n));                       // 변형된 표면의 실제 법선
  float d=length(n-normalize(vec3(-.25,-.9,.5)));
  float w=exp(-pow((d-uRip*2.6)*3.2,2.))*step(uRip,1.4)*(1.-uRip*.6);
  rest+=n*w*.05*sin(d*42.-uRip*30.);
  rest*=.19;
  // 열린 상태
  vec3 o=fold(n*1.02,uPh);
  o.xz=R(uPh*.22)*o.xz;
  vec3 j=(vec3(r1,r2,r3)+vec3(r2,r3,r4)-1.);
  o=mix(o,o*.92+j*.5*(.3+r4),uCloud);
  o+=j*(.025+uGrain*.07);
  o*=.76;
  vec3 q=o*o; float m=pow(dot(q,q),.25),k=m<.72?m:.72+.28*tanh((m-.72)/.28);
  o*=k/max(m,1e-4);
  o*=uRad;
  float e=clamp(uOpen*1.25-r4*.12-.12*(n.y*.5+.5),0.,1.); e=e*e*(3.-2.*e);
  vec3 p=mix(rest,o,e);
  float z=1./(1.-p.z*.55);
  vec2 c=uC+p.xy*z*uU;
  gl_Position=vec4(c/uS*2.-1.,0.,1.);
  // 왼쪽 위는 밝은 민트, 오른쪽 아래는 짙은 초록
  vec2 u=p.xy/mix(.19,uRad,e);
  float g=smoothstep(-.75,.75,dot(u,vec2(-.62,.78))+.25*p.z/.3);
  vec3 warm=mix(vec3(.42,.94,.61),vec3(.52,.98,.70),uGold),cool=mix(vec3(.15,.56,.31),vec3(.14,.58,.33),uGold);
  vec3 restC=mix(vec3(.14,.50,.28),vec3(.44,.96,.63),smoothstep(-.62,.5,dot(u,vec2(-.62,.6))+.45*sn.z));
  vec3 col=mix(restC,mix(cool,warm,g),e);
  col=mix(col,vec3(.38,.90,.60),uCloud*.7*e);
  vec2 gc=vec2(sin(uClk*1.7)*.12-.18,-.28);
  float gw=exp(-dot(u-gc,u-gc)*9.)*uGlow;
  col=mix(col,vec3(.56,1.,.72),gw*.8);
  col=mix(col,vec3(.56,1.,.72),clamp(w*.9,0.,1.)*(1.-e));
  float b=mix(.34+.34*max(n.z,0.)*smoothstep(-.7,.5,dot(u,vec2(-.6,.6))+.4*n.z),.50,e);
  b*=mix(smoothstep(-.1,.25,sn.z)*(.42+.6*max(sn.z,0.)),1.,e);   // 뒷면은 어둡게 → 속이 찬 덩어리로 보인다
  b*=1.+gw*1.3+w*1.6*(1.-e);
  b*=mix(1.,(.62+.75*exp(-dot(u,u)*2.5))*min(1.,pow(k/max(m,1e-4),3.2)*1.1),uCloud*e);
  float big=step(1.-.22*uGrain,r2);             // 말하는 동안 알갱이가 굵고 성기게 보인다
  b*=mix(1.,mix(.55,1.7,big),uGrain*e);
  b*=mix(.85+.3*r3,.55+.9*r3,e);
  vC=col*b;
  gl_PointSize=uPx*(1.+.35*big*e)*mix(1.,z,.6)*mix(1.55,1.+.45*uCloud,e);
}`;
const FS = `#version 300 es
precision highp float;in vec3 vC;out vec4 o;
void main(){vec2 p=gl_PointCoord*2.-1.;o=vec4(vC*smoothstep(1.15,.35,dot(p,p)),1.);}`;
const VQ = `#version 300 es
out vec2 v;void main(){v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,0.,1.);}`;
/* 밝기는 초록 채널 하나로 누르고 색 비율은 지킨다 → 많이 겹쳐도 하얗게 타지 않는다 */
const FQ = `#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform sampler2D T;uniform vec2 uC,uS;uniform float uU,uHalo;
vec3 L(vec2 p,float l){vec2 e=exp2(l)/uS*.5;return .25*(textureLod(T,p+e,l).rgb+textureLod(T,p-e,l).rgb+textureLod(T,p+vec2(e.x,-e.y),l).rgb+textureLod(T,p+vec2(-e.x,e.y),l).rgb);}
void main(){
  vec3 c=textureLod(T,v,0.).rgb;
  c+=L(v,2.)*.10+L(v,4.)*.10+L(v,6.)*.10;
  vec2 d=(v*uS-uC)/uU;
  vec3 bg=vec3(.0157,.0314,.0235)+vec3(.006,.040,.022)*exp(-dot(d,d)*3.2)*uHalo;
  c=bg+c/max(c.g,1e-4)*(1.-exp(-c.g*1.05))*.80;
  c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5)-.5)/255.;
  o=vec4(c,1.);
}`;

const CHECK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 8.6 6 12.6 14 3.6"/></svg>';

function mount(host, opt) {
  const N = opt.rows.length, slow = matchMedia('(prefers-reduced-motion:reduce)').matches ? .35 : 1;
  const sfx = k => window.DENDRO_AUDIO && window.DENDRO_AUDIO.sfx(k);

  /* ── 화면 ── */
  const root = document.createElement('div');
  root.className = 'syscheck';
  root.innerHTML = `
    <canvas data-e="gl" aria-hidden="true"></canvas><canvas data-e="fx" aria-hidden="true"></canvas>
    <div class="sc-hud" data-e="hud">
      <div class="sc-kicker">▸ INTERNATIONAL BUREAU OF ARCHIVES</div>
      <div class="sc-grant">CLEARANCE GRANTED</div>
      <div class="sc-agent"><span>ACCESSING AGENT</span><b data-e="agent"></b><span data-e="dept"></span></div>
    </div>
    <section class="sc-panel" data-e="panel" hidden aria-label="접속 점검">
      <h1>SYSTEM CHECK</h1>
      <div class="sc-sub"><span data-e="count"></span><button type="button" data-e="skip">건너뛰기</button></div>
      <ul data-e="rows"></ul>
      <div class="sc-clear" data-e="clear" hidden>
        <h2>${CHECK}<span>ARCHIVE ACCESS</span></h2>
        <button type="button" class="sc-connect" data-e="connect"><span>◆</span><span>CONNECT</span></button>
      </div>
    </section>
    <div class="sc-say" data-e="say" aria-live="polite"></div>`;
  host.appendChild(root);
  const el = {}; root.querySelectorAll('[data-e]').forEach(e => { el[e.dataset.e] = e; });
  el.agent.textContent = opt.agent; el.dept.textContent = opt.dept;
  const rows = opt.rows.map(([l, v]) => {
    const li = document.createElement('li'); li.hidden = true;
    li.innerHTML = `<span class="m">${CHECK}</span><span class="l"></span><span class="p"></span>`;
    li.children[1].textContent = l; li.children[2].textContent = v;
    el.rows.appendChild(li); return li;
  });
  const lines = opt.lines.map(t => { const p = document.createElement('p'); el.say.appendChild(p); return { p, t }; });

  /* ── 상태 ── */
  const P = { open: 0, rad: .3, cloud: 0, hud: 0, gold: 0, grain: 0, speed: .3, glow: 0 };
  let run = -LEAD, phase = 3.1, clock = 0, ripple = 9, leaving = false, dead = false, leaveTimer = 0;
  const said = lines.reduce((a, l) => a + l.t.length, 0) * .045 + 1.2;   // 안내 문장이 찍히는 동안 알갱이가 거칠어진다
  function targets() {
    const g = { open: 0, rad: .3, cloud: 0, hud: 0, gold: 0, grain: 0, speed: .3, glow: 0 }, r = run;
    if (r > T.open) { g.open = 1; g.rad = .4; g.speed = .55; }
    if (r > T.hud) g.hud = 1;
    if (r > T.shrink && r < T.cloud) g.rad = .29;
    if (r > T.cloud && r < T.reform) { g.cloud = 1; g.rad = .38; g.speed = 1.1; g.glow = r > T.cloud + .5 ? 1 : 0; }
    if (r > T.reform) g.gold = 1;
    if (r > T.clear && r < T.clear + said) g.grain = 1;
    if (leaving) { g.cloud = 1; g.rad = .62; g.speed = 1.6; g.hud = 0; }
    return g;
  }
  function step(dt) {
    clock += dt; ripple += dt;
    if (run < 0 && run + dt >= 0) ripple = 0;
    run += dt;
    const g = targets();
    for (const k in P) P[k] += (g[k] - P[k]) * (1 - Math.exp(-dt / TAU[k]));
    phase += dt * P.speed * slow;
  }

  /* ── 동작 ── */
  function skip() { if (run < T.clear) run = T.clear; }
  function connect() {
    if (leaving || run < T.clear) return;
    leaving = true; root.classList.add('is-leaving');
    leaveTimer = setTimeout(opt.onConnect, 900);
  }
  function onKey(e) {
    const enter = e.key === 'Enter' || e.key === ' ';
    if (e.metaKey || e.ctrlKey || e.altKey || !(enter || e.key.toLowerCase() === 'c')) return;
    e.preventDefault();
    if (e.repeat) return;
    if (run >= T.clear) connect(); else if (enter) skip();
  }
  addEventListener('keydown', onKey);
  root.addEventListener('click', e => { if (el.connect.contains(e.target)) connect(); else skip(); });

  /* ── 글자 갱신: 값이 바뀔 때만 DOM을 만진다 ── */
  const cache = {};
  const set = (k, v, f) => { if (cache[k] !== v) { cache[k] = v; f(v); } };
  const rowAt = i => T.rows + i * T.step;
  function paint() {
    const r = run, done = r >= T.clear;
    set('panel', r > T.panel, v => { el.panel.hidden = !v; });
    let vis = 0;
    rows.forEach((li, i) => {
      const a = r - rowAt(i); if (a > 0) vis++;
      set('r' + i, a <= 0 ? 0 : a < T.step ? 1 : a < T.step * 2 ? 2 : 3, s => {
        li.hidden = !s; li.className = ['', '', 'hit', 'ok'][s];
        if (s === 2) sfx('key');
      });
    });
    set('count', vis ? `${Math.min(N, vis)} / ${N}` : '접속 점검', v => { el.count.textContent = v; });
    set('clear', done, v => {
      el.clear.hidden = !v; el.skip.style.visibility = v ? 'hidden' : '';
      if (v) { sfx('chime'); el.connect.focus({ preventScroll: true }); }
    });
    let n = Math.max(0, Math.floor((r - T.clear - .3) / .045));
    lines.forEach((l, i) => {
      const k = Math.min(l.t.length, n); n = Math.max(0, n - l.t.length - 6);
      set('s' + i, k, v => { l.p.textContent = l.t.slice(0, v); });
    });
    set('hud', P.hud.toFixed(2), v => { el.hud.style.opacity = v; });
  }

  /* ── 입자 (WebGL2) ── */
  const cv = el.gl;
  let gl = null;
  try { gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' }); } catch (e) { gl = null; }
  let W = 1, H = 1, U = 1, CX = 0, CY = 0, dpr = 1, count = 0, prog, quad, tex, fbo, UL, QL, hdr = false;
  function program(v, f) {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
      const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); gl.attachShader(p, sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(sh));
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
    return p;
  }
  const locs = (p, names) => Object.fromEntries(names.split(' ').map(n => [n, gl.getUniformLocation(p, n)]));
  function initGL() {
    hdr = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
    prog = program(VS, FS); quad = program(VQ, FQ);
    UL = locs(prog, 'N uPh uOpen uRad uCloud uGold uGrain uRip uGlow uPx uClk uC uS uU');
    QL = locs(quad, 'T uC uS uU uHalo');
    gl.bindVertexArray(gl.createVertexArray());
    tex = fbo = null;
  }
  function resize() {
    W = host.clientWidth || innerWidth; H = host.clientHeight || innerHeight;
    dpr = Math.min(devicePixelRatio || 1, 1.5);
    U = Math.min(H * .94, W * .6);
    CX = W * (W / H < 1.7 ? .45 : .5); CY = H * .48;       // 창이 좁으면 오른쪽 점검 목록과 겹치지 않게 왼쪽으로
    root.style.setProperty('--u', H / 100 + 'px');
    for (const c of [cv, el.fx]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
    makeStars();
    if (!gl || gl.isContextLost()) return;
    count = Math.round(Math.max(120000, Math.min(240000, U * U * dpr * dpr * .28)));
    if (tex) gl.deleteTexture(tex);
    if (fbo) gl.deleteFramebuffer(fbo);
    tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(Math.max(cv.width, cv.height))) + 1, hdr ? gl.RGBA16F : gl.RGBA8, cv.width, cv.height);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  }
  function drawOrb() {
    if (!gl || gl.isContextLost() || !fbo) return;
    gl.viewport(0, 0, cv.width, cv.height);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    gl.useProgram(prog);
    const f = (n, v) => gl.uniform1f(UL[n], v), px = U * dpr;
    f('N', count); f('uPh', phase); f('uOpen', P.open); f('uRad', P.rad); f('uCloud', P.cloud);
    f('uGold', P.gold); f('uGrain', P.grain); f('uRip', ripple); f('uGlow', P.glow); f('uClk', clock);
    f('uU', px); f('uPx', Math.max(1.5, px / 620));
    gl.uniform2f(UL.uC, CX * dpr, (H - CY) * dpr); gl.uniform2f(UL.uS, cv.width, cv.height);
    gl.drawArrays(gl.POINTS, 0, count);
    gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.bindTexture(gl.TEXTURE_2D, tex); gl.generateMipmap(gl.TEXTURE_2D);
    gl.useProgram(quad);
    gl.uniform2f(QL.uC, CX * dpr, (H - CY) * dpr); gl.uniform2f(QL.uS, cv.width, cv.height);
    gl.uniform1f(QL.uU, px); gl.uniform1f(QL.uHalo, 1 - .5 * P.open);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /* ── 떠다니는 티끌 · 네 기록줄기 가닥 · 점검 항목으로 이어지는 실 (2D) ── */
  const fx = el.fx.getContext('2d');
  let stars = [];
  function makeStars() {
    let s = 19871205; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    stars = Array.from({ length: Math.round(W * H / 4200) }, (_, i) => {
      const big = i % 16 === 0;
      return { x: rnd() * W, y: rnd() * H, r: big ? 1.3 + rnd() * .9 : .5 + rnd() * .5, a: .25 + rnd() * .4,
        v: big ? 3 + rnd() * 6 : .4, d: rnd() * 6.28, c: rnd() < .5 ? '86,207,133' : '47,174,94' };
    });
  }
  function drawFx() {
    const c = fx; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
    for (const s of stars) {
      const x = ((s.x + Math.cos(s.d) * s.v * clock) % W + W) % W, y = ((s.y + Math.sin(s.d) * s.v * clock) % H + H) % H;
      c.fillStyle = `rgba(${s.c},${s.a * (.8 + .2 * Math.sin(clock * 1.3 + s.d * 5))})`;
      c.beginPath(); c.arc(x, y, s.r, 0, 7); c.fill();
    }
    if (P.hud > .01) {
      c.globalCompositeOperation = 'lighter'; c.lineWidth = 1.2;
      for (const side of [-1, 1]) for (let i = 0; i < 4; i++) {
        const x0 = CX + side * U * P.rad * .62, x1 = side < 0 ? -10 : el.panel.offsetLeft - 14, col = i % 2 ? '86,207,133' : '47,174,94';
        const g = c.createLinearGradient(x0, 0, x1, 0);
        g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(.22, `rgba(${col},${.5 * P.hud})`);
        g.addColorStop(.6, `rgba(${col},${.22 * P.hud})`); g.addColorStop(1, `rgba(${col},${side < 0 ? .08 * P.hud : 0})`);
        c.strokeStyle = g; c.beginPath();
        for (let j = 0; j <= 48; j++) {
          const t = j / 48, amp = U * (.035 + .075 * Math.sin(Math.PI * Math.min(1, t * 1.15)));
          c.lineTo(x0 + (x1 - x0) * t, CY + amp * Math.sin(t * 2.7 + i * .5 + side * 1.1 + clock * .38)
            + U * .03 * Math.sin(t * 5 - clock * .5 + i * 1.7) + (i - 1.5) * U * .014 * (1 - t * .5));
        }
        c.stroke();
      }
      c.globalCompositeOperation = 'source-over';
    }
    if (run > T.rows - .5 && run < rowAt(N) + .6) tethers(c);
  }
  function tethers(c) {
    const b = root.getBoundingClientRect(), k0 = W / Math.max(1, b.width), lr = el.rows.getBoundingClientRect(), u = U / 100;
    const px = (lr.left - b.left) * k0 + 5, top = (lr.top - b.top) * k0, pitch = rows[0].offsetHeight || 2.69 * u;
    rows.forEach((_, i) => {
      const land = rowAt(i) + T.step, t = (run - land + .62) / .62;
      if (t <= 0 || t > 1.5) return;
      const ty = top + pitch * (i + .5), sx = CX + U * .34, sy = CY + U * (-.02 + .13 * Math.sin(i * 1.9) + i * .008);
      const e = Math.min(1, t), k = e * e * (3 - 2 * e), fade = t > 1 ? 1 - (t - 1) / .5 : 1;
      const at = v => [sx + (px - sx) * v, sy + (ty - sy) * v + Math.sin(v * 3.14) * u * (3 * Math.sin(i * 2.3)) + Math.sin(v * 19 + i) * u * .25];
      c.fillStyle = `rgba(111,217,154,${.8 * fade})`;
      for (let v = Math.max(0, t - 1) * 1.6; v < k; v += .042) { const [x, y] = at(v); c.beginPath(); c.arc(x, y, u * (.09 + .06 * ((v * 100 | 0) % 3)), 0, 7); c.fill(); }
      if (t < 1) {
        const [x, y] = at(k), g = c.createRadialGradient(x, y, 0, x, y, u * 1.5);
        g.addColorStop(0, 'rgba(160,240,190,1)'); g.addColorStop(.3, 'rgba(111,217,154,.85)'); g.addColorStop(.45, 'rgba(86,207,133,.25)'); g.addColorStop(1, 'rgba(47,174,94,0)');
        c.fillStyle = g; c.beginPath(); c.arc(x, y, u * 1.5, 0, 7); c.fill();
      }
    });
  }

  /* ── 루프 ── */
  if (gl) {
    try { initGL(); } catch (e) { console.error('접속 점검 화면:', e); gl = null; }
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); fbo = null; });
    cv.addEventListener('webglcontextrestored', () => { if (!dead) { initGL(); resize(); } });
  }
  resize();
  addEventListener('resize', resize);
  let prev = performance.now(), raf = requestAnimationFrame(function loop(now) {
    raf = requestAnimationFrame(loop);
    let dt = Math.min(.25, Math.max(0, (now - prev) / 1000)); prev = now;
    while (dt > 0) { step(Math.min(dt, 1 / 30)); dt -= 1 / 30; }
    paint(); drawOrb(); drawFx();
  });

  return {
    destroy() {
      dead = true; cancelAnimationFrame(raf); clearTimeout(leaveTimer);
      removeEventListener('resize', resize); removeEventListener('keydown', onKey);
      if (gl) { const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); }
      root.remove();
    }
  };
}
})();
