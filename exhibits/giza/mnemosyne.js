/* 므네모시네 입자로 건축물을 그린다. 구체·막의 모양과 색, 빛번짐은 국제기록보존기구 웹사이트의
   iba-system-check.js에서 옮겼고, 막에서 풀려나온 입자가 피라미드의 돌 자리로 가서 앉는 부분을 더했다.
   입자는 모두 셰이더에서 움직이며, 가까이 가면 보이는 범위로 다시 모여 성기지 않다.
   다 쌓인 뒤의 실제 모습은 real.js가 맡는다.
   Mnemosyne(T, gl, cam, B, small) → { U, Z, steps, far, resize, thin, draw } */
window.Mnemosyne = function (T, gl, cam, B, small) {
'use strict';
const HALF = B.HALF, H = B.H, CH = B.CH;
const f = v => { const s = String(+v.toFixed(5)); return /[.e]/.test(s) ? s : s + '.'; };
const V2 = (x = 0, y = 0) => ({ value: new T.Vector2(x, y) }), V3 = (x = 0, y = 0, z = 0) => ({ value: new T.Vector3(x, y, z) }), F = v => ({ value: v });

const U = {
  uP: F(0), uPh: F(3.1), uClk: F(0), uOpen: F(0), uRip: F(9), uHit: V3(0, 0, 1), uGlow: F(0), uOC: V3(0, 96, 0), uOR: V2(50, 92), uPx: F(1.5),
  uTop: F(B.NOW), uDeck: F(-1), uFin: F(0),
  uShare: F(.6), uSgn: V2(1, -1), uBack: V2(), uFocX: V2(), uFocZ: V2(), uLod: F(9), uLoc: F(0), uPxm: F(.3), uSun: V3(.6, .5, .3), uGain: F(1), uOrbN: F(1),
  uMouse: V3(), uHover: F(0), uClick: V2(), uRing: F(9), uPlan: F(1), uFar: F(1)
};
const HEAD = `uniform float uP,uPh,uClk,uOpen,uRip,uGlow,uPx,uTop,uDeck,uFin,uShare,uLod,uLoc,uPxm,uGain,uHover,uRing,uPlan,uFar,uOrbN;
uniform vec3 uHit,uOC,uSun,uMouse;uniform vec2 uOR,uSgn,uBack,uFocX,uFocZ,uClick;
#define HALF ${f(HALF)}
#define HH ${f(H)}
#define CH ${f(CH)}
`;
const LIB = `
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return ns(p)*.5+ns(p*2.1+7.)*.3+ns(p*4.3+3.)*.2;}
// 돌쌓기: x = 줄눈의 어둡기(멀면 옅다), y = 돌마다 다른 값
vec2 bk(vec2 p,float h,float w,float px){float r=floor(p.y/h),ww=w*(.8+.5*h1(vec2(r,3.)));float x=p.x/ww+h1(vec2(r,9.))*7.;
 vec2 g=vec2(fract(x)*ww,fract(p.y/h)*h),d=min(g,vec2(ww,h)-g);float t=.045*h+px*.35;
 return vec2((1.-smoothstep(t*.5,t*1.6,min(d.x,d.y)))*clamp(1.5-px*7./h,0.,1.),h1(vec2(floor(x),r)));}
float sideC(float y){return HALF*(1.-(floor(y/CH)+1.)*CH/HH)-.7;}   // 계단 겉면
vec3 mint(float t){return mix(mix(vec3(.10,.42,.24),vec3(.20,.70,.42),smoothstep(0.,.45,t)),vec3(.48,.97,.67),smoothstep(.35,1.,t));}
`;
/* 므네모시네: 접힌 구체 → 펼쳐진 막 */
const ORB = `
mat2 R2(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
vec3 w1(vec3 p,float A,float f,vec3 o){return A*(sin(f*p+o)-.75*sin(o));}
vec3 fold(vec3 p,float t){
 p+=w1(p.yzx,.60,1.9,vec3(0.,1.7,3.9)+t*vec3(.9,.7,.8));
 p+=w1(p.zxy,.50,2.6,vec3(2.1,.4,5.2)-t*vec3(.6,.9,.5));
 p+=w1(p.yzx,.33,3.7,vec3(4.4,2.6,.9)+t*vec3(.8,.5,1.));
 p+=w1(p.zxy,.17,5.6,vec3(1.3,3.3,2.2)-t*vec3(1.1,.7,.9));
 p+=w1(p.yzx,.06,10.5,vec3(3.3,.3,1.2)+t*vec3(.9,1.2,.7));
 return p;}
float lump(vec3 p,float t){
 p+=.25*sin(2.*p.yzx+t*.7);
 float a=sin(4.1*p.x+t)*sin(3.8*p.y+1.3-t*.6)+sin(3.9*p.y+2.+t*.5)*sin(4.1*p.z+t*.8)+sin(3.7*p.z+.7)*sin(4.*p.x+4.-t*.7);
 return 1.04+.125*(sqrt(a*a+.22)-.72);}
void orb(vec3 n,vec4 r,out vec3 P,out vec3 C,out float S){
 float t=uPh*.8;
 vec3 t1=normalize(cross(n,vec3(.31,.93,.17))),t2=cross(n,t1),na=normalize(n+t1*.03),nb=normalize(n+t2*.03);
 vec3 rest=n*lump(n,t),sn=normalize(cross(na*lump(na,t)-rest,nb*lump(nb,t)-rest));sn*=sign(dot(sn,n));
 float d=length(n-uHit),fr=d-uRip*2.6,w=exp(-pow(fr*(fr>0.?3.4:2.2),2.))*step(uRip,1.4)*(1.-uRip*.6),wv=sin(d*38.-uRip*62.);
 rest+=n*w*.055*wv;
 vec3 o=fold(n*1.02,uPh);o.xz=R2(uPh*.22)*o.xz;
 o+=(vec3(r.x,r.y,r.z)+vec3(r.y,r.z,r.w)-1.)*.025;o*=.76;
 vec3 q=o*o;float m=pow(dot(q,q),.25),k=m<.72?m:.72+.28*tanh((m-.72)/.28);o*=k/max(m,1e-4);
 float e=clamp(uOpen*1.25-r.w*.12-.12*(n.y*.5+.5),0.,1.);e=e*e*(3.-2.*e);
 vec3 p=mix(rest*uOR.x,o*uOR.y,e);vec2 u=p.xy/mix(uOR.x,uOR.y,e);
 float g=smoothstep(-.75,.75,dot(u,vec2(-.62,.78))+.8*p.z/uOR.y);
 vec3 rc=mix(vec3(.14,.50,.28),vec3(.44,.96,.63),smoothstep(-.62,.5,dot(u,vec2(-.62,.6))+.45*sn.z));
 C=mix(rc,mix(vec3(.15,.56,.31),vec3(.42,.94,.61),g),e);
 vec2 gc=vec2(sin(uClk*1.7)*.12-.18,-.28);float gw=exp(-dot(u-gc,u-gc)*9.)*uGlow;
 C=mix(C,vec3(.56,1.,.72),gw*.8);C=mix(C,vec3(.56,1.,.72),clamp(w*(.6+.4*wv),0.,1.)*(1.-e));
 float b=mix(.34+.34*max(n.z,0.)*smoothstep(-.7,.5,dot(u,vec2(-.6,.6))+.4*n.z),.50,e);
 b*=mix(smoothstep(-.1,.25,sn.z)*(.42+.6*max(sn.z,0.)),1.,e);
 b*=1.+gw*1.3+w*(1.3+1.2*wv)*(1.-e);b*=mix(.85+.3*r.z,.55+.9*r.z,e);
 C*=b;S=uPx*mix(1.55,1.,e);
 P=uOC+vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0])*p.x+vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1])*p.y+vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2])*p.z;
}`;
/* 돌 입자. 앉을 자리(면, 가로 u, 높이 y)는 셰이더가 정한다 */
const STONE = HEAD + LIB + ORB + `
attribute vec4 aR,aS;varying vec3 vC;
void main(){
 vec3 n=position,P,C;float S;vec4 r=aR;vec2 q=aS.xy;float r5=aS.z,r6=aS.w,r7=fract(r.x*7.31+r6*3.17);
 orb(n,r,P,C,S);
 C*=1.-smoothstep(uOrbN,uOrbN+.02,fract(r.y*5.17+r6));   // 구체일 때는 원본과 같은 밀도만 보인다
 float e=0.;
 if(uP>.2){
  bool X=r5<uShare;float vis=1.;
  vec2 c=X?uFocX:uFocZ,sg=uSgn*(1.-2.*step(fract(r5*47.3+r.y*3.1),uBack-1e-6));
  float k=1.-sqrt(1.-q.y*.99996);vec2 g=vec2((q.x*2.-1.)*HALF*(1.-k),k*HH);
  // 가까이 보면 보이는 범위 크기의 칸으로 옮겨 앉는다. 칸은 제자리에 고정돼 있어 카메라가 움직여도 미끄러지지 않는다
  float lv=uLod+r7,s=exp2(floor(lv)),ft=fract(lv);vec2 l=q*s+s*floor(c/s-q+.5);
  float wt=smoothstep(0.,1.,clamp(uLoc*1.3-r.w*.3,0.,1.))*step(.08,r.z);
  vec2 uv=mix(g,l,wt);vis*=mix(1.,smoothstep(0.,.1,ft)*smoothstep(1.,.9,ft),wt);
  float u=uv.x,y=uv.y,yc=max(y,0.);
  float i=floor(yc/CH),fr=fract(yc/CH),si=sideC(yc),st=CH*HALF/HH;
  bool ri=fr<.62;float yy=ri?(i+fr/.62)*CH:(i+1.)*CH,ww=ri?si:mix(si,si-st,(fr-.62)/.38);
  float bw=3.4*(.8+.5*h1(vec2(i,X?3.:5.))),bx=u/bw+h1(vec2(i,9.))*7.,tn=h1(vec2(floor(bx),i+(X?0.:71.))),dj=min(fract(bx),1.-fract(bx))*bw;
  float w=ww-(tn-.5)*.5-step(.93,tn)*1.1,py=yy;
  vec3 O=X?vec3(sg.x,0.,0.):vec3(0.,0.,sg.y),N=ri?O:vec3(0.,1.,0.);
  vec3 W=X?vec3(sg.x*w,py,u):vec3(u,py,sg.y*w);
  float lam=max(dot(N,uSun),0.),fine=clamp(1.6-uPxm*2.2,0.,1.);
  float b=(.07+.80*lam)*(.50+.85*tn)*mix(1.,smoothstep(.05,.22+uPxm*.5,dj),fine)*(ri?.62+1.15*smoothstep(.80,1.,fr/.62):.72);
  b+=.55*exp(-max(w-abs(u),0.)/(uPxm*2.2+.05));   // 모서리 선
  vis*=step(abs(u),w)*step(0.,y)*step(py,uTop+.1);
  // 쌓는 동안의 윗면
  if(uDeck>0.&&r6>.92){float hd=HALF*(1.-uDeck/HH)-2.;W=vec3((q-.5)*2.*hd,uDeck);W=W.xzy;b=.26*(.5+bk(W.xz,3.,3.8,uPxm).y)*smoothstep(1.,26.,hd);vis=1.;y=0.;N=vec3(0.,1.,0.);}
  float dl=.24+.52*pow(clamp(y/HH,0.,1.),.85)+r.y*.05+.018*sin(u*.055+y*.03),t=clamp((uP-dl)/.17,0.,1.);
  e=t*t*t*(t*(t*6.-15.)+10.);k=sin(3.14159*e);
  vec3 Q=mix(P,W,e);Q.xz=R2(k*(.42+.30*sin(n.y*3.+n.x*2.)))*Q.xz;
  Q+=k*vec3(26.,15.,26.)*sin(Q.zxy*.026+vec3(uPh*1.3,2.+uPh,4.-uPh*1.1));Q.y=max(Q.y,mix(-1e3,.4,k));
  b*=(.62+.76*r.z)*uGain;
  vec3 sC=mint(clamp(b*.95+(r.x-.5)*.25,0.,1.))*b*.95;
  float fl=exp(-max(uP-dl-.17,0.)*34.)*step(.999,t)*(1.-uFin);sC+=vec3(.50,1.,.70)*fl*.5*(.4+r.x);
  C=mix(C,sC*vis,e)+vec3(.44,.96,.63)*k*.16;
  S=mix(S,uPx*(1.+.30*step(.8,r.y)),e);P=Q;
  if(vis*e>.0||e<1.){}else{gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;vC=vec3(0.);return;}
 }
 vec4 mv=viewMatrix*vec4(P,1.);mv.xyz*=mix(1.,.9962,e);   // 몸체보다 살짝 앞에 놓아 깊이 검사에 걸리지 않게
 gl_Position=projectionMatrix*mv;gl_PointSize=S;vC=C;
}`;
const DOT = `varying vec3 vC;void main(){vec2 p=gl_PointCoord*2.-1.;gl_FragColor=vec4(vC*smoothstep(1.15,.35,dot(p,p)),1.);}`;

const scene = new T.Scene();
const add = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendEquation: T.AddEquation };
const mat = (vertexShader, fragmentShader, o) => new T.ShaderMaterial({ uniforms: U, vertexShader, fragmentShader, ...o });
let seed = 19871205; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const cloud = (attrs, m, order = 5) => {
  const g = new T.BufferGeometry(); for (const k in attrs) g.setAttribute(k, new T.BufferAttribute(attrs[k][0], attrs[k][1]));
  const p = new T.Points(g, m); p.frustumCulled = false; p.renderOrder = order; scene.add(p); return p;
};

/* 돌 입자 */
const N = small ? 150000 : 260000;
{
  const p = new Float32Array(N * 3), r = new Float32Array(N * 4), s = new Float32Array(N * 4), v = new T.Vector3();
  const order = new Uint32Array(N); for (let i = 0; i < N; i++) order[i] = i;
  for (let i = N - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0, t = order[i]; order[i] = order[j]; order[j] = t; }   // 느린 기기에서 개수를 줄여도 고르게 남도록 섞는다
  for (let k = 0; k < N; k++) {
    const i = order[k], y = 1 - 2 * (i + .5) / N, c = Math.sqrt(1 - y * y), a = (i * .6180339887498949 % 1) * Math.PI * 2;
    v.set(Math.cos(a) * c + (rnd() - .5) * .02, y + (rnd() - .5) * .02, Math.sin(a) * c + (rnd() - .5) * .02).normalize(); p.set([v.x, v.y, v.z], k * 3);
    r.set([rnd(), rnd(), rnd(), rnd()], k * 4); s.set([(k * .7548776662466927 + rnd() * .006) % 1, (k * .5698402909980532 + rnd() * .006) % 1, rnd(), rnd()], k * 4);
  }
  var stones = cloud({ position: [p, 3], aR: [r, 4], aS: [s, 4] }, mat(STONE, DOT, add));
}

/* 땅의 격자, 설계선 */
const NG = small ? 45000 : 90000;
{
  const p = new Float32Array(NG * 3), r = new Float32Array(NG * 4), a = HALF;
  for (let i = 0; i < NG; i++) {
    const d = 900 * Math.pow(rnd(), .95), t = rnd() * 6.2832; let x = Math.cos(t) * d, z = Math.sin(t) * d, y = 0, kind = 0;
    const c = rnd();
    if (c < .86) { const k = Math.round((rnd() < .5 ? x : z) / 12.6) * 12.6; if (rnd() < .5) x = Math.round(x / 12.6) * 12.6; else z = Math.round(z / 12.6) * 12.6; }
    else if (c > .93) { kind = 1; const m = rnd() * 8 | 0, u = rnd(); if (m < 4) { const w = (u * 2 - 1) * a, sg = m % 2 ? 1 : -1; [x, z] = m < 2 ? [w, sg * a] : [sg * a, w]; } else { const h = u * u; [x, y, z] = [(m & 1 ? 1 : -1) * a * (1 - h), h * H, (m & 2 ? 1 : -1) * a * (1 - h)]; } }
    p.set([x, y, z], i * 3); r.set([rnd(), rnd(), kind, c < .86 ? 1 : 0], i * 4);
  }
  var grid = cloud({ position: [p, 3], aR: [r, 4] }, mat(HEAD + `attribute vec4 aR;varying vec3 vC;
void main(){vec3 p=position;float d=length(p.xz),pl=aR.z,b;
 float calm=mix(1.,.0,smoothstep(.2,.5,uP));
 float near=max(abs(p.x),abs(p.z));
 float rg=distance(p.xz,uClick)-uRing*210.,ring=exp(-rg*rg/900.)*exp(-uRing*.55)*step(uRing,8.);
 vec2 md=p.xz-uMouse.xz;float ho=uHover*exp(-dot(md,md)/1500.);
 if(pl<.5){p.y+=calm*(1.8*sin(p.x*.03+uClk*.55)+1.8*sin(p.z*.037-uClk*.43))+ring*13.+ho*10.*calm;
  b=(aR.w>.5?.62:.20)*smoothstep(880.,140.,d)*(.45+.9*aR.x)+ring*1.6+ho*.9;
  b*=mix(1.,.60+.5*exp(-max(near-HALF,0.)/45.),1.-calm);}
 else b=uPlan*.62*(.4+.9*aR.x)*(.75+.25*sin(uClk*1.4-p.y*.05));
 vC=mix(vec3(.13,.52,.30),vec3(.44,.96,.63),clamp(ring+ho+pl*.6+aR.y*.35,0.,1.))*b;
 vec4 mv=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=uPx*(1.+.35*step(.85,aR.y)+ring);if(b<=0.)gl_Position=vec4(2.,2.,2.,1.);}`, DOT, add), 4);
}

/* 떠다니는 티끌 */
{
  const n = small ? 900 : 2200, p = new Float32Array(n * 3), r = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { p.set([(rnd() - .5) * 1500, rnd() * 520 - 20, (rnd() - .5) * 1500], i * 3); r.set([rnd(), rnd(), rnd(), rnd() < .07 ? 1 : 0], i * 4); }
  cloud({ position: [p, 3], aR: [r, 4] }, mat(HEAD + `attribute vec4 aR;varying vec3 vC;
void main(){vec3 p=position+vec3(sin(uClk*.05+aR.x*6.3),sin(uClk*.07+aR.y*6.3)*.6,cos(uClk*.06+aR.z*6.3))*mix(8.,34.,aR.w);
 vec4 mv=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
 vC=mix(vec3(.10,.42,.24),vec3(.40,.92,.60),aR.y)*(.25+.5*aR.x)*(.8+.2*sin(uClk*1.3+aR.z*31.));gl_PointSize=uPx*mix(.8+.5*aR.z,1.7+aR.z,aR.w);}`, DOT, add), 3);
}

/* ── 몸체: 어두운 녹색 면. 뒤의 입자를 가리고 입자 사이를 채운다 ── */
const solidV = HEAD + `varying vec3 vW;void main(){vec3 p=(modelMatrix*vec4(position,1.)).xyz;vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
const solidF = body => HEAD + LIB + 'varying vec3 vW;void main(){vec3 N=normalize(cross(dFdx(vW),dFdy(vW)));float px=max(length(fwidth(vW.xz)),fwidth(vW.y)),b=0.;' + body + 'gl_FragColor=vec4(mint(b*1.4)*b,1.);}';
const steps = new T.Group(); scene.add(steps);
{
  const v = [], ix = [];
  for (let i = 0; i < B.COURSES; i++) {
    const s = Math.max(HALF * (1 - (i + 1) * CH / H) - 1.5, .1), y0 = i * CH, y1 = y0 + CH - .15, o = v.length / 3;
    for (const [x, y, z] of [[-s, y0, -s], [s, y0, -s], [s, y0, s], [-s, y0, s], [-s, y1, -s], [s, y1, -s], [s, y1, s], [-s, y1, s]]) v.push(x, y, z);
    for (const q of [[0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0], [4, 7, 6, 5]]) ix.push(...[q[0], q[1], q[2], q[0], q[2], q[3]].map(k => k + o));
  }
  const g = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setIndex(ix);
  const m = new T.Mesh(g, mat(solidV, solidF(`if(vW.y>min(uTop,uDeck>0.?uDeck:900.)+.05)discard;
if(!gl_FrontFacing)N=-N;float u=abs(N.x)>.5?vW.z:vW.x;vec2 k=bk(vec2(u,vW.y),CH,3.8,px);b=(.02+.17*max(dot(N,uSun),0.))*(.6+.7*k.y)*(1.-.7*k.x);if(N.y>.5)b*=.6;`), { side: T.DoubleSide }));
  m.frustumCulled = false; steps.add(m);
}
const pyramid = (half, h) => { const v = [], C = [[half, half], [half, -half], [-half, -half], [-half, half]]; C.forEach((c, i) => { const d = C[(i + 1) % 4]; v.push(c[0], 0, c[1], d[0], 0, d[1], 0, h, 0); }); return new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(v, 3)); };

/* ── 이웃 피라미드: 표면에 고르게 입자를 뿌린다 ── */
const skinV = vis => HEAD + `attribute vec3 aN;attribute vec4 aK;varying vec3 vC;void main(){float l=max(dot(aN,uSun),0.);float b=(.08+.85*l)*(.45+.9*aK.z)*aK.x*${vis};vC=mix(vec3(.14,.55,.32),vec3(.48,.97,.67),clamp(b,0.,1.))*b;vec4 mv=viewMatrix*vec4(position,1.);mv.xyz*=.997;gl_Position=projectionMatrix*mv;gl_PointSize=uPx;}`;
function skin(m, density, edge, tone, out) {   // 삼각형 넓이에 맞춰 뿌리고, 일부는 모서리에 모은다
  m.updateMatrixWorld(true); const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, a = g.attributes.position, A = new T.Vector3(), C = new T.Vector3(), D = new T.Vector3(), n = new T.Vector3(), e = new T.Vector3();
  for (let i = 0; i < a.count; i += 3) {
    [A, C, D].forEach((v, k) => v.fromBufferAttribute(a, i + k).applyMatrix4(m.matrixWorld)); n.subVectors(C, A).cross(e.subVectors(D, A)); const S = n.length() / 2; n.normalize();
    for (let k = S * density; k > 0; k--) { let u = rnd(), v = rnd(); if (k < 1 && rnd() > k) break; if (u + v > 1) { u = 1 - u; v = 1 - v; } if (rnd() < edge) { if (rnd() < .5) u *= .03; else v *= .03; } out.p.push(A.x + (C.x - A.x) * u + (D.x - A.x) * v, A.y + (C.y - A.y) * u + (D.y - A.y) * v, A.z + (C.z - A.z) * u + (D.z - A.z) * v); out.n.push(n.x, n.y, n.z); out.k.push(tone, 0, rnd(), rnd()); }
  }
}
const skinCloud = (o, vis) => cloud({ position: [new Float32Array(o.p), 3], aN: [new Float32Array(o.n), 3], aK: [new Float32Array(o.k), 4] }, mat(skinV(vis), DOT, add));
const Q = small ? .5 : 1, farM = mat(solidV, solidF('if(!gl_FrontFacing)N=-N;b=(.008+.06*max(dot(N,uSun),0.))*uFar;'), { side: T.DoubleSide });
const far = new T.Group(); scene.add(far);
{
  const o = { p: [], n: [], k: [] };
  for (const n of B.neighbours) { const m = new T.Mesh(pyramid(n.half, n.h), farM); m.position.set(n.x, 0, n.z); far.add(m); skin(m, .34 * Q, .14, .62, o); }
  far.add(skinCloud(o, 'uFar'));
}

/* ── 마무리: 초록 채널로 밝기를 눌러 겹쳐도 하얗게 타지 않게 하고 빛번짐을 더한다 ── */
const buf = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true, stencilBuffer: true, depthBuffer: true });
const Z = { T0: { value: buf.texture }, uS: V2(1, 1), uC: V2(), uHz: F(0), uHalo: F(1), uK: F(1) };
const quad = new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)), new T.ShaderMaterial({ uniforms: Z, depthTest: false, depthWrite: false,
  vertexShader: 'varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `varying vec2 v;uniform sampler2D T0;uniform vec2 uS,uC;uniform float uHz,uHalo;
vec3 L(vec2 p,float l){vec2 e=exp2(l)/uS*.5;return .25*(textureLod(T0,p+e,l).rgb+textureLod(T0,p-e,l).rgb+textureLod(T0,p+vec2(e.x,-e.y),l).rgb+textureLod(T0,p+vec2(-e.x,e.y),l).rgb);}
void main(){vec3 c=textureLod(T0,v,0.).rgb;c+=(L(v,2.)+L(v,4.)+L(v,6.))*.10;
vec2 d=(v*uS-uC)/uS.y;vec3 bg=vec3(.0157,.0314,.0235)+vec3(.006,.040,.022)*exp(-dot(d,d)*3.2)*uHalo+vec3(.005,.030,.017)*exp(-abs(v.y-uHz)*13.)*uHalo;
c=c/max(c.g,1e-4)*(1.-exp(-c.g*1.05))*.80+bg;c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5)-.5)/255.;gl_FragColor=vec4(c,1.);}` }));
quad.frustumCulled = false; const post = new T.Scene(), pc = new T.Camera(); post.add(quad);

return {
  U, Z, steps, far, N,
  resize(w, h) { buf.setSize(w, h); Z.uS.value.set(w, h); },
  thin(k) { stones.geometry.setDrawRange(0, N * k | 0); grid.geometry.setDrawRange(0, NG * k | 0); },
  draw(target = null) { gl.setRenderTarget(buf); gl.setClearColor(0, 1); gl.clear(); gl.render(scene, cam); gl.setRenderTarget(target); gl.render(post, pc); }
};
};
