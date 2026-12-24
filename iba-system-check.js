/* IBA 접속 점검 화면 — 맹세 다음에 나온다(2026-12-23 사용자 지시, 2026-12-24 순서·연출 변경).
 * 1. 대기: 접힌 입자 구체(므네모시네)가 누르기를 기다린다. 누른 자리에서 물결이 일어(Enter·Space는 정면) 구체 전체를 지나간 뒤 입자가 퍼지고 점검이 시작된다.
 * 2. 점검: 펼쳐진 입자가 항목을 하나씩 확인하고 CONNECT를 기다린다. 도중의 클릭·Enter·Space는 끝으로 건너뛴다.
 * 3. CONNECT(Enter·Space·C): 입자가 화면 가득 퍼지고 → 그 뒤에서 기록줄기를 띄운 다음(onConnect) →
 *    실제 화면의 글자·테두리·줄기를 읽어 입자가 그 자리로 모이며 화면을 이루고 → 진짜 화면으로 바뀐다(onDone).
 * 저절로 넘어가는 단계는 없다. WebGL2를 쓸 수 없거나 움직임 줄이기 설정이면 3은 짧은 흐려짐으로 대신한다. 색은 심록 계열만 쓴다.
 * window.IBA_SYSCHECK.mount(host, { rows:[[이름, 값]], agent, dept, lines:[문장], site:()=>요소, onConnect, onDone }) → { destroy } */
(function () {
'use strict';
window.IBA_SYSCHECK = { mount };

/* 시각(초). 0 = 구체를 누른 순간 */
const T = { open: 1, panel: 1.6, rows: 2.2, step: .19, hud: 4.8, clear: 5.4 };   // open: 누른 파동이 구체를 다 지나간(약 1초) 뒤에 펼친다. 줄이면 파동이 중간에 끊긴다
/* CONNECT 뒤의 시각(초): 퍼짐 → enter에 기록줄기를 띄움(1초쯤 멈추므로 다 퍼진 뒤에) → 등장 애니메이션이 끝난 뒤(settle) 화면을 읽음 → 모임 → 걷힘 */
const X = { burst: 1.1, enter: 1.15, settle: .6, gather: 1.7, veil: .7, limit: 9000 };
const TAU = { open: .42, rad: .2, cloud: .24, hud: .3, gold: 1.2, grain: .5, speed: .3, glow: .35 };

const VS = `#version 300 es
precision highp float;
uniform float N,uPh,uOpen,uRad,uCloud,uGold,uGrain,uRip,uGlow,uPx,uClk;
uniform vec2 uC,uS;           // 중심(px), 화면(px)
uniform float uU;             // 화면 높이 단위(px)
uniform vec3 uHit;            // 누른 자리(구면 방향) — 물결이 시작되는 곳
uniform float uBurst,uGather,uDot; uniform int uTn; uniform highp sampler2D uT; uniform sampler2D uTc;   // CONNECT 연출: 퍼짐·모임·목표점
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
  float d=length(n-uHit),fr=d-uRip*2.6;     // fr: 물결 앞머리까지의 거리. 앞은 짧게, 지나간 뒤는 길게 남아 동심원이 여러 겹 보인다
  float w=exp(-pow(fr*(fr>0.?3.4:2.2),2.))*step(uRip,1.4)*(1.-uRip*.6),wv=sin(d*38.-uRip*62.);
  rest+=n*w*.055*wv;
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
  col=mix(col,vec3(.56,1.,.72),clamp(w*(.6+.4*wv),0.,1.)*(1.-e));
  float b=mix(.34+.34*max(n.z,0.)*smoothstep(-.7,.5,dot(u,vec2(-.6,.6))+.4*n.z),.50,e);
  b*=mix(smoothstep(-.1,.25,sn.z)*(.42+.6*max(sn.z,0.)),1.,e);   // 뒷면은 어둡게 → 속이 찬 덩어리로 보인다
  b*=1.+gw*1.3+w*(1.3+1.2*wv)*(1.-e);
  b*=mix(1.,(.62+.75*exp(-dot(u,u)*2.5))*min(1.,pow(k/max(m,1e-4),3.2)*1.1),uCloud*e);
  float big=step(1.-.22*uGrain,r2);             // 말하는 동안 알갱이가 굵고 성기게 보인다
  b*=mix(1.,mix(.55,1.7,big),uGrain*e);
  b*=mix(.85+.3*r3,.55+.9*r3,e);
  vC=col*b;
  gl_PointSize=uPx*(1.+.35*big*e)*mix(1.,z,.6)*mix(1.55,1.+.45*uCloud,e);
  // CONNECT: 화면 가득 퍼졌다가(eb) 실제 화면의 글자·테두리 자리로 모인다(eg)
  if(uBurst>0.){
    float eb=smoothstep(0.,1.,clamp(uBurst*1.4-r4*.4,0.,1.));
    vec2 far=vec2(h(0u),r3)*uS*1.06-uS*.03+uU*.02*vec2(sin(uClk*.9+r1*6.28),cos(uClk*.8+r2*6.28));
    vec2 v=far-c; c+=v*eb+vec2(-v.y,v.x)*.22*sin(3.14159*eb);
    vC=mix(vC,mix(vec3(.10,.42,.24),vec3(.40,.95,.62),r3*r3)*(.25+.9*r1*r1)
      *(.35+1.1*smoothstep(-.9,1.3,sin(far.x/uU*5.+uClk*.5+1.7*sin(far.y/uU*4.-uClk*.4))+.6*sin(far.y/uU*7.+far.x/uU*3.))),eb);   // 고르게 깔리지 않고 구름처럼 결이 지게
    if(uTn>0&&uGather>0.){
      int k=gl_VertexID%uTn; ivec2 q2=ivec2(k&1023,k>>10);
      float eg=clamp(uGather*1.45-r2*.45,0.,1.); eg=eg*eg*(3.-2.*eg);
      v=texelFetch(uT,q2,0).xy-c; c+=v*eg+vec2(-v.y,v.x)*.16*sin(3.14159*eg);
      vC=mix(vC,texelFetch(uTc,q2,0).rgb*1.1,eg*eg);
      gl_PointSize=mix(gl_PointSize,uDot,eg);
    }
  }
  gl_Position=vec4(c/uS*2.-1.,0.,1.);
}`;
const FS = `#version 300 es
precision highp float;in vec3 vC;out vec4 o;
void main(){vec2 p=gl_PointCoord*2.-1.;o=vec4(vC*smoothstep(1.15,.35,dot(p,p)),1.);}`;
const VQ = `#version 300 es
out vec2 v;void main(){v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,0.,1.);}`;
/* 밝기는 초록 채널 하나로 누르고 색 비율은 지킨다 → 많이 겹쳐도 하얗게 타지 않는다 */
const FQ = `#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform sampler2D T;uniform vec2 uC,uS;uniform float uU,uHalo,uBg,uPart,uSharp;
vec3 L(vec2 p,float l){vec2 e=exp2(l)/uS*.5;return .25*(textureLod(T,p+e,l).rgb+textureLod(T,p-e,l).rgb+textureLod(T,p+vec2(e.x,-e.y),l).rgb+textureLod(T,p+vec2(-e.x,e.y),l).rgb);}
void main(){
  vec3 c=textureLod(T,v,0.).rgb;
  c+=(L(v,2.)+L(v,4.)+L(v,6.))*.10*uSharp;
  vec2 d=(v*uS-uC)/uU;
  vec3 bg=vec3(.0157,.0314,.0235)+vec3(.006,.040,.022)*exp(-dot(d,d)*3.2)*uHalo;
  c=c/max(c.g,1e-4)*(1.-exp(-c.g*1.05))*.80*uPart+bg*uBg;
  c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5)-.5)/255.*uBg;
  o=vec4(c,clamp(max(uBg,max(c.r,max(c.g,c.b))),0.,1.));   // 배경(uBg)이 걷히면 뒤의 기록줄기가 비친다
}`;

const CHECK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 8.6 6 12.6 14 3.6"/></svg>';

/* 기록줄기 화면을 2D 그림판에 옮겨 그려(테두리·글자·선·점) 입자가 앉을 자리와 색을 뽑는다.
 * 보이는 것만, 스크롤 칸 밖은 잘라 낸다. 모양이 조금 달라도 곧 진짜 화면으로 바뀌므로 그림자·배경은 옮기지 않는다 */
function sampleSite(site, W, H, scale, max) {
  const cv = document.createElement('canvas'); cv.width = Math.round(W * scale); cv.height = Math.round(H * scale);
  const c = cv.getContext('2d', { willReadFrequently: true }), range = document.createRange();
  const seen = v => v && v !== 'none' && v !== 'transparent' && !/, 0\)$/.test(v);
  const base = () => c.setTransform(scale, 0, 0, scale, 0, 0);
  function word(t, r, cs) {
    c.fillStyle = cs.color; c.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    if ('letterSpacing' in c) c.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing;
    c.fillText(cs.textTransform === 'uppercase' ? t.toUpperCase() : t, r.left, r.top + c.measureText(t).fontBoundingBoxAscent);
  }
  function text(node, cs, clip) {
    const t = node.data; if (!t.trim()) return;
    range.selectNodeContents(node);
    const rs = range.getClientRects(); if (!rs.length) return;
    const b = range.getBoundingClientRect();
    if (b.right < clip[0] || b.left > clip[2] || b.bottom < clip[1] || b.top > clip[3]) return;
    if (rs.length === 1) { word(t.replace(/\s+/g, ' ').trim(), rs[0], cs); return; }
    for (const m of t.matchAll(/\S+/g)) { range.setStart(node, m.index); range.setEnd(node, m.index + m[0].length); word(m[0], range.getBoundingClientRect(), cs); }
  }
  function shape(el, cs) {
    const m = el.getScreenCTM && el.getScreenCTM(); if (!m) return;
    const g = n => el[n].baseVal.value, p = new Path2D();
    if (el.tagName === 'path') p.addPath(new Path2D(el.getAttribute('d') || ''));
    else if (el.tagName === 'line') { p.moveTo(g('x1'), g('y1')); p.lineTo(g('x2'), g('y2')); }
    else if (el.tagName === 'circle') p.arc(g('cx'), g('cy'), g('r'), 0, 7);
    else if (el.tagName === 'rect') p.rect(g('x'), g('y'), g('width'), g('height'));
    else if (el.points) [...el.points].forEach((q, i) => i ? p.lineTo(q.x, q.y) : p.moveTo(q.x, q.y));
    else return;
    c.transform(m.a, m.b, m.c, m.d, m.e, m.f);
    c.globalAlpha = Math.min(1, +cs.opacity || 0);
    if (seen(cs.stroke)) { c.strokeStyle = cs.stroke; c.lineWidth = parseFloat(cs.strokeWidth) || 1; c.stroke(p); }
    c.globalAlpha = 1; base();
  }
  function walk(el, clip) {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || +cs.opacity < .05) return;
    const r = el.getBoundingClientRect(), svg = el instanceof SVGElement;
    const out = r.right < clip[0] || r.left > clip[2] || r.bottom < clip[1] || r.top > clip[3];
    if (out && (!el.children.length || cs.overflowX !== 'visible')) return;
    if (!out && cs.visibility !== 'hidden') {
      if (svg) { if (el.tagName !== 'svg') shape(el, cs); }
      else {
        const w = ['Top', 'Right', 'Bottom', 'Left'].map(k => cs[`border${k}Style`] !== 'none' && seen(cs[`border${k}Color`]) ? parseFloat(cs[`border${k}Width`]) : 0);
        const bar = (k, x, y, a, b) => { c.fillStyle = cs[`border${k}Color`]; c.fillRect(x, y, a, b); };
        if (w[0]) bar('Top', r.left, r.top, r.width, w[0]);
        if (w[1]) bar('Right', r.right - w[1], r.top, w[1], r.height);
        if (w[2]) bar('Bottom', r.left, r.bottom - w[2], r.width, w[2]);
        if (w[3]) bar('Left', r.left, r.top, w[3], r.height);
      }
    }
    if (!svg && cs.overflowX !== 'visible') {
      clip = [Math.max(clip[0], r.left), Math.max(clip[1], r.top), Math.min(clip[2], r.right), Math.min(clip[3], r.bottom)];
      if (clip[2] <= clip[0] || clip[3] <= clip[1]) return;
      c.save(); c.beginPath(); c.rect(clip[0], clip[1], clip[2] - clip[0], clip[3] - clip[1]); c.clip();
      kids(el, cs, clip); c.restore();
    } else kids(el, cs, clip);
  }
  function kids(el, cs, clip) {
    const cover = el.querySelector(':scope > .tl-intro');   // 「기록줄기 불러오기」 덮개가 있으면 그 밑의 줄기는 그리지 않는다
    if (cover) { walk(cover, clip); return; }
    for (const n of el.childNodes) if (n.nodeType === 1) walk(n, clip); else if (n.nodeType === 3 && !(el instanceof SVGElement) && cs.visibility !== 'hidden') text(n, cs, clip);
  }
  base(); walk(site, [0, 0, W, H]);
  // 므네모시네 칸 — 입자 한 무리는 본문의 구형으로 이어진다
  const orb = site.querySelector('.subnav__mnemo-stage'), o = orb && orb.getBoundingClientRect();
  if (o && o.width) {
    const R = Math.min(o.width, o.height) * .4, x = o.left + o.width / 2, y = o.top + o.height / 2, g = c.createRadialGradient(x - R * .35, y - R * .4, 0, x, y, R);
    g.addColorStop(0, 'rgb(127,224,171)'); g.addColorStop(.5, 'rgb(46,158,107)'); g.addColorStop(1, 'rgb(18,84,54)');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, R, 0, 7); c.fill();
  }
  const d = c.getImageData(0, 0, cv.width, cv.height).data, hit = [];
  for (let i = 3; i < d.length; i += 4) if (d[i] > 70) hit.push(i >> 2);
  for (let i = hit.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0, t = hit[i]; hit[i] = hit[j]; hit[j] = t; }
  const n = Math.min(hit.length, max), rows = Math.ceil(n / 1024), pos = new Float32Array(rows * 2048), col = new Uint8Array(rows * 4096);
  for (let i = 0; i < n; i++) {
    const q = hit[i], x = q % cv.width, y = q / cv.width | 0, a = d[q * 4 + 3] / 255;
    pos[i * 2] = (x + .5) / scale; pos[i * 2 + 1] = H - (y + .5) / scale;
    for (let k = 0; k < 3; k++) col[i * 4 + k] = d[q * 4 + k] * a;
    col[i * 4 + 3] = 255;
  }
  return { n, rows, pos, col };
}

function mount(host, opt) {
  const N = opt.rows.length, calm = matchMedia('(prefers-reduced-motion:reduce)').matches, slow = calm ? .35 : 1;
  const sfx = (k, v) => window.DENDRO_AUDIO && window.DENDRO_AUDIO.sfx(k, v);

  /* ── 화면 ── */
  const root = document.createElement('div');
  root.className = 'syscheck is-waiting';
  root.innerHTML = `
    <canvas data-e="gl" aria-hidden="true"></canvas><canvas data-e="fx" aria-hidden="true"></canvas>
    <div class="sc-hud" data-e="hud">
      <div class="sc-kicker">▸ INTERNATIONAL BUREAU OF ARCHIVES</div>
      <div class="sc-grant">ACCESSING VESTIGIUM</div>
      <div class="sc-agent"><span>ACCESSING AGENT</span><b data-e="agent"></b><span data-e="dept"></span></div>
    </div>
    <div class="sc-id">
      <b>MNEMOSYNE</b><span>므네모시네 · VESTIGIUM 색인 및 대조 체계</span>
      <span class="sc-to" data-e="to">국제기록보존기구 관리국 베스티기움(VESTIGIUM)에 접속합니다</span>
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
  let started = false, run = -1, phase = 3.1, clock = 0, ripple = 9, dead = false;
  let hit = [0, 0, 1];   // 물결이 시작되는 곳. 기본은 정면
  let leaving = false, leave = 0, entered = 0, gather = 0, veil = 1, done = false, limitTimer = 0, fadeTimer = 0;   // CONNECT 뒤
  const said = lines.reduce((a, l) => a + l.t.length, 0) * .045 + 1.2;   // 안내 문장이 찍히는 동안 알갱이가 거칠어진다
  function targets() {
    const g = { open: 0, rad: .3, cloud: 0, hud: 0, gold: 0, grain: 0, speed: .3, glow: 0 }, r = run;
    if (r > T.open) { g.open = 1; g.rad = .37; g.speed = .55; }
    if (r > T.hud) { g.hud = 1; g.gold = 1; g.rad = .34; }
    if (r > T.clear && r < T.clear + said) g.grain = 1;
    if (leaving) { g.cloud = 1; g.rad = .62; g.speed = 1.6; g.hud = 0; }
    return g;
  }
  function step(dt) {
    clock += dt; ripple += dt;
    if (started) run += dt;
    if (leaving) stepLeave(dt);
    const g = targets();
    for (const k in P) P[k] += (g[k] - P[k]) * (1 - Math.exp(-dt / TAU[k]));
    phase += dt * P.speed * slow;
  }

  /* ── CONNECT 연출 ── */
  function enter() { if (!entered) { entered = leave || .001; opt.onConnect(); } }
  function finish() {
    if (done) return;
    enter(); done = true; clearTimeout(limitTimer); opt.onDone();
  }
  function fade() {   // 입자를 쓸 수 없을 때
    enter(); host.style.background = 'transparent'; host.style.pointerEvents = 'none';
    root.classList.add('is-fading'); fadeTimer = setTimeout(finish, 550);
  }
  const plain = () => calm || !gl || gl.isContextLost();
  function stepLeave(dt) {
    leave += dt;
    if (done || plain()) return;
    if (!entered) { if (leave >= X.enter) enter(); return; }
    if (!TN) {
      if (leave < entered + X.settle) return;
      const site = opt.site();
      try { if (site) upload(sampleSite(site, W, H, dpr, count)); } catch (e) { console.error('접속 연출:', e); }
      if (!TN) { TN = -1; fade(); return; }
      host.style.background = 'transparent'; sfx('archiveSpread');
      prev = performance.now();   // 화면을 읽느라 멈춘 시간은 모이는 연출에서 뺀다
      clearTimeout(limitTimer); limitTimer = setTimeout(finish, X.limit);
    }
    if (TN < 0) return;
    gather = Math.min(1, gather + dt / X.gather);
    if (gather > .8) { host.style.pointerEvents = 'none'; veil = Math.max(0, veil - dt / X.veil); }
    if (!veil) finish();
  }

  /* ── 동작 ── */
  function start() { started = true; run = 0; ripple = 0; root.classList.remove('is-waiting'); sfx('orbTouch'); }
  /* 화면의 누른 점 → 대기 구체 표면의 방향. 셰이더(VS)의 lump·원근 식과 같아야 한다. 구체 밖이면 가장 가까운 가장자리 */
  function lump(x, y, z, t) {
    const S = Math.sin, a = x + .25 * S(2 * y + t * .7), b = y + .25 * S(2 * z + t * .7), c = z + .25 * S(2 * x + t * .7);
    const v = S(4.1 * a + t) * S(3.8 * b + 1.3 - t * .6) + S(3.9 * b + 2 + t * .5) * S(4.1 * c + t * .8) + S(3.7 * c + .7) * S(4 * a + 4 - t * .7);
    return Math.sqrt(v * v + .22) - .72;
  }
  function hitAt(e) {
    const b = root.getBoundingClientRect(), k = W / Math.max(1, b.width);
    const sx = ((e.clientX - b.left) * k - CX) / U, sy = (CY - (e.clientY - b.top) * k) / U;
    for (let z = .3; z > -.12; z -= .002) {   // 앞에서 뒤로 가며 처음 닿는 표면
      const q = 1 - z * .55, x = sx * q, y = sy * q, m = Math.hypot(x, y, z) || 1e-6;
      if (m <= .19 * (1.04 + .125 * lump(x / m, y / m, z / m, phase * .8))) return [x / m, y / m, z / m];
    }
    const m = Math.hypot(sx, sy) || 1; return [sx / m, sy / m, 0];
  }
  function skip() { if (run > T.open && run < T.clear) run = T.clear; }
  function connect() {
    if (leaving || run < T.clear) return;
    leaving = true; root.classList.add('is-leaving'); removeEventListener('keydown', onKey);
    sfx(plain() ? 'connect' : 'archiveLoad');
    limitTimer = setTimeout(finish, X.limit);   // 창이 가려져 그리기가 멈춰도 갇히지 않는다
    if (plain()) fadeTimer = setTimeout(fade, 350);
  }
  function onKey(e) {
    const go = e.key === 'Enter' || e.key === ' ';
    if (e.metaKey || e.ctrlKey || e.altKey || !(go || e.key.toLowerCase() === 'c')) return;
    e.preventDefault();
    if (e.repeat) return;
    if (!started) { if (go) start(); } else if (run >= T.clear) connect(); else if (go) skip();
  }
  addEventListener('keydown', onKey);
  root.addEventListener('click', e => { if (!started) { hit = hitAt(e); start(); } else if (el.connect.contains(e.target)) connect(); else skip(); });

  /* ── 글자 갱신: 값이 바뀔 때만 DOM을 만진다 ── */
  const cache = {};
  const set = (k, v, f) => { if (cache[k] !== v) { cache[k] = v; f(v); } };
  const rowAt = i => T.rows + i * T.step;
  function paint() {
    const r = run, ready = r >= T.clear;
    set('place', r > T.open, v => { place(); if (v) sfx('orbSpread'); });
    set('panel', r > T.panel, v => { el.panel.hidden = !v; if (v && !ready) sfx('checkOn'); });
    let vis = 0;
    rows.forEach((li, i) => {
      const a = r - rowAt(i); if (a > 0) vis++;
      set('r' + i, a <= 0 ? 0 : a < T.step ? 1 : a < T.step * 2 ? 2 : 3, s => {
        li.hidden = !s; li.className = ['', '', 'hit', 'ok'][s];
        if (s === 2 && !ready) sfx('checkRow', i / Math.max(1, N - 1));
      });
    });
    set('count', vis ? `${Math.min(N, vis)} / ${N}` : '접속 점검', v => { el.count.textContent = v; });
    set('clear', ready, v => {
      el.clear.hidden = !v; el.skip.style.visibility = v ? 'hidden' : '';
      if (v) { sfx('checkClear'); el.connect.focus({ preventScroll: true }); }
    });
    let n = Math.max(0, Math.floor((r - T.clear - .3) / .045));
    lines.forEach((l, i) => {
      const k = Math.min(l.t.length, n); n = Math.max(0, n - l.t.length - 6);
      set('s' + i, k, v => { l.p.textContent = l.t.slice(0, v); if (v % 3 === 1 && !leaving) sfx('sayTick'); });
    });
    set('to', leaving ? 2 : ready ? 1 : 0, v => { if (v === 1) el.to.textContent = '베스티기움(VESTIGIUM) 접속 준비 완료'; });
    set('hud', P.hud.toFixed(2), v => { el.hud.style.opacity = v; });
  }

  /* ── 입자 (WebGL2) ── */
  const cv = el.gl;
  let gl = null;
  try { gl = cv.getContext('webgl2', { antialias: false, alpha: true, powerPreference: 'high-performance' }); } catch (e) { gl = null; }
  let W = 1, H = 1, U = 1, CX = 0, CY = 0, dpr = 1, count = 0, prog, quad, tex, fbo, UL, QL, hdr = false;
  let TN = 0, tPos = null, tCol = null;   // 목표점 수(0 = 아직, -1 = 쓸 수 없음)와 텍스처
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
    UL = locs(prog, 'N uPh uOpen uRad uCloud uGold uGrain uRip uGlow uPx uClk uC uS uU uHit uBurst uGather uDot uTn uT uTc');
    QL = locs(quad, 'T uC uS uU uHalo uBg uPart uSharp');
    gl.bindVertexArray(gl.createVertexArray());
    tex = fbo = null;
  }
  function upload(t) {
    if (!t.n) return;
    const make = (unit, inner, format, type, data) => {
      const x = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, x);
      gl.texImage2D(gl.TEXTURE_2D, 0, inner, 1024, t.rows, 0, format, type, data);
      for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
      gl.activeTexture(gl.TEXTURE0); return x;
    };
    for (let i = 0; i < t.pos.length; i++) t.pos[i] *= dpr;
    tPos = make(1, gl.RG32F, gl.RG, gl.FLOAT, t.pos); tCol = make(2, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, t.col);
    TN = t.n;
  }
  /* 이름표 자리 — 구체가 접혀 있을 때와 펼쳐졌을 때 */
  function place() {
    root.style.setProperty('--cx', CX + 'px');
    root.style.setProperty('--ny', CY + U * (run > T.open ? .4 : .25) + 'px');
  }
  function resize() {
    W = host.clientWidth || innerWidth; H = host.clientHeight || innerHeight;
    dpr = Math.min(devicePixelRatio || 1, 1.5);
    U = Math.min(H * .94, W * .6);
    CX = W * (W / H < 1.7 ? .45 : .5); CY = H * .48;       // 창이 좁으면 오른쪽 점검 목록과 겹치지 않게 왼쪽으로
    root.style.setProperty('--u', H / 100 + 'px'); place();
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
    f('uBurst', leaving ? Math.min(1, leave / X.burst) : 0); f('uGather', gather); f('uDot', Math.max(1, dpr) * 1.25);
    gl.uniform1i(UL.uTn, Math.max(0, TN)); gl.uniform1i(UL.uT, 1); gl.uniform1i(UL.uTc, 2);
    gl.uniform3fv(UL.uHit, hit); gl.uniform2f(UL.uC, CX * dpr, (H - CY) * dpr); gl.uniform2f(UL.uS, cv.width, cv.height);
    gl.drawArrays(gl.POINTS, 0, count);
    gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.bindTexture(gl.TEXTURE_2D, tex); gl.generateMipmap(gl.TEXTURE_2D);
    gl.useProgram(quad);
    gl.uniform2f(QL.uC, CX * dpr, (H - CY) * dpr); gl.uniform2f(QL.uS, cv.width, cv.height);
    gl.uniform1f(QL.uU, px); gl.uniform1f(QL.uHalo, 1 - .5 * P.open);
    gl.uniform1f(QL.uBg, veil); gl.uniform1f(QL.uPart, Math.min(1, veil * 1.6)); gl.uniform1f(QL.uSharp, 1 - .85 * gather);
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
    c.globalAlpha = Math.min(1, Math.max(0, 1 - gather * 1.4));
    if (c.globalAlpha) for (const s of stars) {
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
    if (leaving) return;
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
      dead = true; cancelAnimationFrame(raf); clearTimeout(limitTimer); clearTimeout(fadeTimer);
      removeEventListener('resize', resize); removeEventListener('keydown', onKey);
      if (gl) { const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); }
      root.remove();
    }
  };
}
})();
