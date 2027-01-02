/* 실제 모습의 건물과 땅, 하늘, 자른 면을 그리는 공통 부분.
   형태는 site.js의 사각형 면을 그대로 쓰고, 재질과 둘레 풍경은 look.js가 맡는다. 돌과 흙의 결은 시작할 때 GPU에서 한 번 구워 쓴다. 흙과 모래는 tex.js의 스캔 자료(CC0), 벽돌은 Blender에서 한 장씩 쌓은 조각이다.
   카메라가 멈추면 화소를 조금씩 옮겨 가며 여러 장을 겹쳐 가장자리와 그림자를 곱게 만든다.
   Real(T, gl, cam, B, small) → { U, set, resize, draw, … } */
window.Real = function (T, gl, cam, B, small) {
'use strict';
const H = B.H, CUT = B.CUT, HX = B.HALF, HZ = B.HALFZ, mb = B.maskBox, L = window.LOOK(T, B, small);
const f = v => { const s = String(+v.toFixed(5)); return /[.e]/.test(s) ? s : s + '.'; };
const F = v => ({ value: v }), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
let seed = 20260117; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let a = x - i, b = y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); return (h2(i, j) * (1 - a) + h2(i + 1, j) * a) * (1 - b) + (h2(i, j + 1) * (1 - a) + h2(i + 1, j + 1) * a) * b; };
const fbm = (x, y) => vn(x, y) * .5 + vn(x * 2.1 + 7, y * 2.1) * .3 + vn(x * 4.3, y * 4.3 + 3) * .2;
const quadG = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)), flatCam = new T.Camera();
const quadV = 'varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
const pass = (m, target) => { const s = new T.Scene(), q = new T.Mesh(quadG, m); q.frustumCulled = false; s.add(q); return t => { const c = gl.autoClear; gl.autoClear = false; gl.setRenderTarget(t === undefined ? target : t); gl.render(s, flatCam); gl.autoClear = c; }; };

/* ───────── 결 굽기: 이음매 없이 반복되는 무늬 ───────── */
const NOISE = `
float h(vec2 p){uvec2 q=uvec2(ivec2(p)+4096)*uvec2(1597334677u,3812015801u);uint n=(q.x^q.y)*1597334677u;n^=n>>15;n*=2246822519u;n^=n>>13;return float(n)*(1./4294967295.);}
float pn(vec2 u,vec2 per){vec2 p=u*per,i=floor(p),f=p-i;f=f*f*f*(f*(f*6.-15.)+10.);vec2 a=mod(i,per),b=mod(i+1.,per);vec2 o=per*17.;
 return mix(mix(h(a+o),h(vec2(b.x,a.y)+o),f.x),mix(h(vec2(a.x,b.y)+o),h(b+o),f.x),f.y);}
float pf(vec2 u,vec2 per){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*pn(u,per);per*=2.;a*=.5;}return s;}
vec3 wo(vec2 u,float per){vec2 p=u*per,i=floor(p),f=p-i;float d=9.,e=9.,id=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),c=mod(i+g,per);vec2 r=g+vec2(h(c+per),h(c+per*3.))-f;float k=dot(r,r);if(k<d){e=d;d=k;id=h(c+per*7.);}else e=min(e,k);}return vec3(sqrt(d),sqrt(e),id);}
`;
const bake = (size, body, uniforms) => {
  const t = new T.WebGLRenderTarget(size, size, { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, depthBuffer: false, anisotropy: Math.min(8, gl.capabilities.getMaxAnisotropy()) });
  pass(new T.ShaderMaterial({ vertexShader: quadV, fragmentShader: 'varying vec2 v;' + NOISE + body, depthTest: false, ...(uniforms && { uniforms }) }), t)(); return t.texture;
};
const TS = small ? 1024 : 2048;
const relief = (fn, k) => fn + `void main(){float e=1./${f(TS)},a=H(v),x=H(v+vec2(e,0.)),y=H(v+vec2(0.,e));vec2 n=vec2(a-x,a-y)*${f(k * TS / 1024)};n/=sqrt(1.+dot(n,n));gl_FragColor=vec4(n*.5+.5,clamp(a,0.,1.),tone(v));}`;
const scan = (size, a, b, gain, k) => {   // 스캔한 표면을 같은 꼴로 옮긴다: 법선 x·y, 높이, 밝기. gain이 없으면 색, 음수면 벽돌 조각(넷째 값은 구석 그늘)
  const im = i => { const t = new T.Texture(i); t.flipY = false; t.minFilter = t.magFilter = T.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; return t; }, A = im(a), B = im(b);
  const t = bake(size, `uniform sampler2D A,B;void main(){vec2 u=vec2(v.x,1.-v.y);vec3 a=texture2D(A,u).rgb,b=texture2D(B,u).rgb;gl_FragColor=${!gain ? 'vec4(b,1.)' : gain < 0 ? 'vec4(a,b.r)' : `vec4(clamp((a.rg-.502)*${f(gain)}+.5,0.,1.),a.b,clamp(.5+(dot(b,vec3(.2126,.7152,.0722))-.5)*${f(k)},0.,1.))`};}`, { A: { value: A }, B: { value: B } }); A.dispose(); B.dispose(); return t;
};
const flatT = new T.DataTexture(new Uint8Array([128, 128, 128, 128]), 1, 1), flatB = new T.DataTexture(new Uint8Array([128, 128, 190, 235]), 1, 1); flatT.needsUpdate = flatB.needsUpdate = true;
const oldS = () => bake(TS, relief(`   // 석회암: 층리, 깨진 자국, 파인 구멍, 금
float H(vec2 u){vec2 w=u+(vec2(pf(u,vec2(5.)),pf(u.yx,vec2(6.)))-.5)*.05;float a=pf(w,vec2(4.,5.))*.62+pf(w,vec2(3.,22.))*.30;
 vec3 c=wo(w,22.),d=wo(w+.37,54.);a-=.20*smoothstep(.34,.05,c.x)*step(.62,c.z)+.12*smoothstep(.36,.05,d.x)*step(.55,d.z);
 float r=abs(pf(w+.21,vec2(3.,4.))-.5);a-=.22*smoothstep(.018,.0,r)*smoothstep(.45,.62,pn(u,vec2(5.)));return a+.16*(pf(u,vec2(40.))-.5)+.12;}
float tone(vec2 u){return clamp(.5+.75*(pf(u+.13,vec2(5.,9.))-.5)+.35*(pf(u,vec2(60.))-.5)-.22*smoothstep(.35,.1,wo(u,38.).x)*step(.7,wo(u,38.).z),0.,1.);}`, 15));
const oldD = () => bake(TS, relief(`   // 모래와 자갈
float H(vec2 u){vec2 w=u+(vec2(pf(u,vec2(3.)),pf(u.yx,vec2(4.)))-.5)*.10;float r=sin(6.28318*(w.y*26.+w.x*5.)+4.*pf(u,vec2(4.)));
 float a=.35+.06*r*smoothstep(.42,.62,pn(u,vec2(4.)))+.35*pf(u,vec2(6.))+.10*(pf(u,vec2(70.))-.5);
 vec3 c=wo(u,46.),d=wo(u+.41,110.);a+=.26*smoothstep(.30,.05,c.x)*step(.86,c.z)+.12*smoothstep(.34,.05,d.x)*step(.74,d.z);return a;}
float tone(vec2 u){vec3 c=wo(u,46.);return clamp(.5+.6*(pf(u+.3,vec2(4.))-.5)+.4*(pf(u,vec2(90.))-.5)-.18*smoothstep(.30,.12,c.x)*step(.86,c.z),0.,1.);}`, 11));
/* ───────── 공통 셰이더 ───────── */
const SUN = L.SUN.map(v => new T.Vector3(...v).normalize());
const dummy = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); dummy.needsUpdate = true;
let shDirty = true, dirty = true;
const U = {
  ...AIR.uni(T),
  uSun: { value: SUN[0].clone() }, uCam: { value: new T.Vector3() }, tS: { value: flatT }, tD: { value: flatT }, tM: { value: flatT }, tC: { value: flatT }, tB: { value: flatB }, tP: { value: flatB }, tE: { value: flatB }, uSh: { value: dummy }, uShM: { value: new T.Matrix4() }, uShT: F(1 / 4096), uSh2: { value: dummy }, uShM2: { value: new T.Matrix4() }, uHm: { value: dummy }, uHmM: { value: new T.Matrix4() }, uSh3: { value: dummy }, uShM3: { value: new T.Matrix4() },
  uPass: F(0), uCutOn: F(0), uCased: F(0), uFrame: F(0), uMask: F(null), uOn: { value: new Float32Array(24).fill(1) }, uDim: F(1), uLW: F(.1)
};
const LIB = `
uniform vec3 uSun,uCam;uniform sampler2D tS,tD,tM,tC,tB,tP,tE,uMask;uniform highp sampler2D uSh,uSh2,uSh3,uHm;uniform mat4 uShM,uShM2,uShM3,uHmM;uniform float uShT,uPass,uCutOn,uCased,uFrame,uDim,uLW;uniform float uOn[24];
#define CUT ${f(CUT)}
${L.pal}
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return ns(p)*.5+ns(p*2.1+7.)*.3+ns(p*4.3+3.)*.2;}
vec3 sky(vec3 d){float m=max(d.y,0.),s=max(dot(d,uSun),0.),e=exp(-m*2.4),s2=s*s,s6=s2*s2*s2,t=s6*s6,u=t*t;vec3 c=mix(${L.sky[0]},${L.sky[1]},1.-e*e*e*e*e);c=mix(c,${L.sky[2]},1.-e);
 return c+vec3(1.,.84,.60)*(.14*s6+.5*u*u*t)*(1.-.4*m);}
${AIR.lib}vec3 light(vec3 A,vec3 P,vec3 N,float ao,float sh){if(!(dot(N,N)<1e3))N=vec3(0.,1.,0.);if(!(abs(ao)<1e3))ao=.5;float l=max(dot(N,uSun),0.),w=N.y*.5+.5,q=dot(N,normalize(vec3(uSun.x,0.,uSun.z)));
 vec3 amb=SKYC*(.30+.62*w)*(.86+.22*q)+SAND*SUNC*.30*(1.-w)*(.80+.40*max(q,-.4));   // 하늘빛은 위에서, 햇볕 받은 땅에서 되비친 따뜻한 빛은 아래에서 든다
 amb=mix(dot(amb,vec3(.333))*vec3(1.05,1.,.92),amb,.30+.70*ao);   // 깊은 구석일수록 되비친 빛이 섞여 푸른빛이 옅다
 return clamp(A*(SUNC*l*sh*mix(1.,ao,.35)+amb*mix(ao,ao*ao,.35)*mix(1.12,.80,smoothstep(0.,.35,l*sh))),vec3(0.),vec3(1e3));}
vec2 mq(vec2 zy){return vec2((zy.x-(${f(mb.z0)}))/${f(mb.z1 - mb.z0)},(zy.y-(${f(mb.y0)}))/${f(mb.y1 - mb.y0)});}
vec4 relief(vec2 u){return texture2D(tS,u);}
// 벽돌: x = 줄눈까지의 거리, y = 벽돌마다 다른 값, zw = 벽돌 안의 자리
vec4 brick(vec2 p,float h,float w){float r=floor(p.y/h),x=p.x/w+.5*mod(r,2.)+.16*h1(vec2(r,9.));vec2 g=vec2(fract(x)*w,fract(p.y/h)*h),d=min(g,vec2(w,h)-g);return vec4(min(d.x,d.y),h1(vec2(floor(x),r)),g);}
${L.lib}
`;
const SHADE = AIR.glsl({ k: '.000088', low: '.00013', h: '46.', y: '6.', reach: '420.', dust: '.00042', s0: 'vec3(0.7698,0.8727,1.0040)', s1: 'vec3(0.2092,0.4011,0.8069)', sun: 'vec3(1.,.84,.60)', lobe: '0.14', near: '+.0036*(1.-smoothstep(22.,34.,uCam.y))*(1.-smoothstep(50.,95.,length(uCam.xz)))' }) + `
// 입체로 쌓아 구운 벽돌 조각: 법선 x·y, 높이, 구석 그늘. 줄마다 몇 장씩 밀어 되풀이가 눈에 띄지 않게 한다. id: 벽돌마다 다른 값
vec4 course(sampler2D m,vec2 u,vec2 b,vec2 T,out float id){float r=floor(u.y/b.y);id=h1(vec2(floor(u.x/b.x+.5*mod(r,2.)),r)+17.);vec2 q=u+vec2(floor(h1(vec2(r,3.))*8.)*b.x,floor(h1(vec2(r,5.))*4.)*2.*b.y);return textureGrad(m,q/T,dFdx(u)/T,dFdy(u)/T);}
vec4 wall(vec2 u,out float id){float r=floor(u.y/.32),o=mod(r,2.);id=h1(vec2(o<.5?floor(u.x/1.16):floor((u.x+.29)/.58),r)+17.);vec2 q=u+vec2(floor(h1(vec2(r,3.))*8.)*1.16,floor(h1(vec2(r,5.))*4.)*.64),T=vec2(9.28,8.96);return textureGrad(tB,q/T,dFdx(u)/T,dFdy(u)/T);}   // 길이로 놓은 줄과 마구리로 놓은 줄이 번갈아 온다
vec4 pave(vec2 u,out float id){return course(tP,u,vec2(1.16,.58),vec2(9.28),id);}
vec4 edge(vec2 u,out float id){return course(tE,u,vec2(1.12,.30),vec2(8.96,8.4),id);}
float ign(float k){return fract(52.9829189*fract(dot(gl_FragCoord.xy+(uFrame+k)*5.588238,vec2(.06711056,.00583715))));}
float sunlit(vec3 P,vec3 N){   // 가리는 것이 가까우면 또렷하고 멀면 번진다
 vec4 s=uShM*vec4(P+N*.22,1.);vec3 c=s.xyz*.5+.5;float a=ign(0.)*6.2832,r=0.;const float UV=${f(.5 / L.sun.half)};
 if(abs(s.x)<.985&&abs(s.y)<.985&&c.z<.997){float z=0.,m=0.;for(int i=0;i<7;i++){float k=sqrt((float(i)+.5)/7.)*.95*UV,t=a+float(i)*2.39996,q=textureLod(uSh,c.xy+vec2(cos(t),sin(t))*k,0.).r;if(q<c.z-.0004){z+=q;m+=1.;}}
  if(m<.5)return 1.;float w=clamp((c.z-z/m)*1050.*.013,${f(L.sun.half * 2 * (small ? 1.3 / 2048 : 1.3 / 4096))},1.25);s=uShM*vec4(P+N*(.12+w*.7),1.);c=s.xyz*.5+.5;a+=1.7;
  for(int i=0;i<12;i++){float k=sqrt((float(i)+.5)/12.)*w*UV,t=a+float(i)*2.39996;r+=step(c.z-.0003,textureLod(uSh,c.xy+vec2(cos(t),sin(t))*k,0.).r);}return r/12.;}
 s=uShM2*vec4(P+N*1.2,1.);c=s.xyz*.5+.5;if(abs(s.x)>.985||abs(s.y)>.985||c.z>.997)return 1.;
 for(int i=0;i<6;i++){float k=sqrt((float(i)+.5)/6.)*1.3,t=a+float(i)*2.39996;r+=step(c.z-.0006,textureLod(uSh2,c.xy+vec2(cos(t),sin(t))*k/${small ? '1024.' : '2048.'},0.).r);}return r/6.;}
// 위에서 내려다본 높이 지도로 구석의 그늘을 셈한다
float nook(vec3 P,vec3 N){vec4 q=uHmM*vec4(P,1.);if(abs(q.x)>.97||abs(q.y)>.97)return 1.;
 vec3 t1=normalize(abs(N.y)>.9?vec3(1.,0.,0.):cross(N,vec3(0.,1.,0.))),t2=cross(N,t1);float o=0.,a=ign(3.)*6.2832,b=ign(17.);
 for(int i=0;i<10;i++){float g=(float(i)+b)/10.,t=a+float(i)*2.39996,cz=sqrt(1.-fract(float(i)*.618034+b*.7)*.94),sz=sqrt(1.-cz*cz);vec3 p=P+N*.25+(t1*cos(t)*sz+t2*sin(t)*sz+N*cz)*mix(.7,38.,g*g);
  if(uCutOn>.5&&p.x>CUT)continue;q=uHmM*vec4(p,1.);float h=${f(L.top.y - 10)}-textureLod(uHm,q.xy*.5+.5,0.).r*${f(L.top.range)};o+=step(p.y,h-.12)*(1.-.45*g);}
 return clamp(1.-o*.128,mix(.12,.34,uCutOn),1.)*indoor(P,N);}
`;
const mat = (vertexShader, fragmentShader, o) => new T.ShaderMaterial({ uniforms: U, vertexShader: LIB + vertexShader, fragmentShader: LIB + SHADE + fragmentShader, ...o });
const scene = new T.Scene(), add = (g, m, parent = scene) => { const q = new T.Mesh(g, m); q.frustumCulled = false; parent.add(q); return q; };
const FLATV = 'varying vec3 vW;void main(){vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}';

SCAN.job.then(ok => { const c = gl.getRenderTarget(); if (ok) { const Z = small ? 1024 : 2048; U.tS.value = scan(TS, SCAN.soilA, SCAN.soilB, 1.7, .8); U.tC.value = scan(small ? 512 : 1024, SCAN.soilA, SCAN.soilB); U.tM.value = scan(1024, SCAN.mudA, SCAN.mudB, 2.4, 1.0); U.tD.value = scan(1024, SCAN.sandA, SCAN.sandB, 2.0, .8); U.tB.value = scan(Z, SCAN.wallA, SCAN.wallB, -1); U.tP.value = scan(1024, SCAN.paveA, SCAN.paveB, -1); U.tE.value = scan(1024, SCAN.edgeA, SCAN.edgeB, -1); } else { U.tS.value = oldS(); U.tD.value = oldD(); } gl.setRenderTarget(c); dirty = true; });
/* ───────── 건물 ─────────
   aM: 재질, 성질(1 지붕이라 위에서 본 높이 지도에서 뺌, 2 단면에서도 자르지 않음), 덩어리마다 다른 값 / aU: 조각과 기둥의 면 안 좌표 */
const solidM = mat('attribute vec3 aM;attribute vec2 aU;attribute vec4 aE;varying vec3 vW,vN;varying vec2 vU;varying vec4 vE;flat varying vec3 vM;void main(){vW=position;vN=normal;vM=aM;vU=aU;vE=aE;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', `varying vec3 vW,vN;varying vec2 vU;varying vec4 vE;flat varying vec3 vM;
void main(){if(uCutOn>.5&&vW.x>CUT&&(vM.y<1.5||vM.y>2.5))discard;if(uPass>.5){if(uPass>1.5&&vM.y>.5&&vM.y<1.5)discard;gl_FragColor=vec4(1.);return;}
 vec3 n=normalize(vN),fn=normalize(cross(dFdx(vW),dFdy(vW)));vec3 V=normalize(uCam-vW);if(dot(fn,V)<0.)fn=-fn;if(dot(n,fn)<0.)n=-n;
 vec3 an=abs(n);bool up=an.y>.6,X=an.x>an.z;vec2 u=up?vW.xz:X?vW.zy:vW.xy;float px=max(length(dFdx(vW)),length(dFdy(vW))),old=1.-uCased,M=vM.x,sd=vM.z;
 vec4 t=relief(u*.21),t2=relief(u*.73),t3=relief(u*.027+.3),t4=relief(vec2(u.x*.05,u.y*.009));vec3 A=vec3(.5),sp=vec3(0.),em=vec3(0.),bn=vec3(0.);vec2 d=vec2(0.);float ao=1.,ro=30.;
${L.solid}
 vec3 N=normalize(n+bn+(up?vec3(d.x,0.,d.y):X?vec3(0.,d.y,d.x):vec3(d.x,d.y,0.))*.62);float be=mix(vE.x,vE.y,uCutOn),bs=mix(vE.z,vE.w,uCutOn);ao*=be>=0.?.05+be*1.19:nook(vW,n);bs=be>=0.?bs*bs*.6:0.;float sh=sunlit(vW,n);
 vec3 C=light(A,vW,N,ao,sh)+A*SUNC*vec3(1.04,1.,.92)*bs+em;if(sp.r>0.){vec3 R=reflect(-V,N),h=normalize(V+uSun);float fr=pow(1.-max(dot(N,V),0.),5.)*clamp((ro-18.)/32.,0.,1.);C+=(sp+(1.-sp)*fr*.5)*(sky(normalize(vec3(R.x,abs(R.y)+.05,R.z)))*ao*.8+SUNC*sh*pow(max(dot(N,h),0.),ro)*ro*.06);}
 if(uCutOn>.5)C*=uDim;gl_FragColor=vec4(air(C,vW),1.);}`, { side: T.DoubleSide });
const solid = now => {
  const q = B.model(now), N = q.length, p = new Float32Array(N * 18), n = new Float32Array(N * 18), m = new Float32Array(N * 18), uv = new Float32Array(N * 12), ids = [], whole = [];
  q.forEach((s, i) => { [0, 1, 2, 0, 2, 3].forEach((k, j) => { p.set(s.p[k], i * 18 + j * 3); n.set(s.vn ? s.vn[k] : s.n, i * 18 + j * 3); m.set([s.m, s.f || 0, s.v || 0], i * 18 + j * 3); if (s.uv) uv.set(s.uv[k], i * 12 + j * 2); }); ids.push(s.id); whole.push(s.f === 2); });
  const g = new T.BufferGeometry(); for (const [k, a, c] of [['position', p, 3], ['normal', n, 3], ['aM', m, 3], ['aU', uv, 2], ['aE', new Float32Array(N * 24).fill(-1), 4]]) g.setAttribute(k, new T.BufferAttribute(a, c)); const o = add(g, solidM); Object.assign(o.userData, { ids, whole }); return o;
};
const was = solid(false), is = solid(true);
/* Blender에서 만든 모형이 도착하면 간단한 면을 걷어 내고 바꾸어 넣는다 */
for (const [name, o] of [['was', was], ['now', is]]) MODEL.get(name).then(d => {
  if (!d) return; const g = new T.BufferGeometry(); g.setIndex(new T.BufferAttribute(d.index, 1));
  for (const [k, a, c, u] of [['position', d.pos, 3], ['normal', d.nor, 3, true], ['aM', d.mat, 3], ['aU', d.uv, 2], ['aE', d.sky, 4, true]]) g.setAttribute(k, new T.BufferAttribute(a, c, u));
  o.geometry.dispose(); o.geometry = g; Object.assign(o.userData, { id: f => d.ids[d.id[d.index[f * 3]]], whole: f => d.f[d.index[f * 3]] === 2 }); shDirty = dirty = true;
});

/* ───────── 둘레 풍경 ───────── */
const terr = L.terr;
const unit = new T.BoxGeometry(1, 1, 1).translate(0, .5, 0);
const inst = (g0, m, rows, parent) => { const g = new T.InstancedBufferGeometry(); g.index = g0.index; for (const k in g0.attributes) if (k !== 'uv') g.setAttribute(k, g0.attributes[k]); const n = rows.length, a = new Float32Array(n * 4), b = new Float32Array(n * 4); rows.forEach((r, i) => { a.set(r.slice(0, 4), i * 4); b.set(r.slice(4, 8), i * 4); }); g.setAttribute('iP', new T.InstancedBufferAttribute(a, 4)); g.setAttribute('iS', new T.InstancedBufferAttribute(b, 4)); g.instanceCount = n; return add(g, m, parent); };
const YAW = 'vec3 yaw(vec3 v,float a){float c=cos(a),s=sin(a);return vec3(v.x*c+v.z*s,v.y,-v.x*s+v.z*c);}';
/* iP: 자리와 도는 각, iS: 폭·높이·깊이와 종류. 종류마다 색은 look.js의 box가 정한다. 종류가 음수면 모서리가 깨진 돌 */
const boxM = mat(`attribute vec4 iP,iS;varying vec3 vW,vQ;flat varying vec3 vN,vS;flat varying vec2 vK;${YAW}
void main(){vec3 p=position*iS.xyz;float s=h1(iP.xz*.13);if(iS.w<0.){vec3 g=sign(position-vec3(0.,.5,0.));p+=(vec3(h1(g.xy+s*31.+g.z*7.),h1(g.yz+s*57.+g.x*5.),h1(g.zx+s*83.+g.y*3.))-.5)*min(iS.x,iS.y)*.4;}
 vQ=position*iS.xyz;vS=iS.xyz;vK=vec2(abs(iS.w),s);vN=yaw(normal,iP.w);if(iS.w<-10.){float a=(s-.5)*1.1;p.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xy;}vW=iP.xyz+yaw(p,iP.w);bool off=uCutOn>.5&&iP.x-max(iS.x,iS.z)*.7>CUT-1.5&&abs(iP.z)<1500.;gl_Position=off?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(vW,1.);}`,
`varying vec3 vW,vQ;flat varying vec3 vN,vS;flat varying vec2 vK;void main(){if(uCutOn>.5&&vW.x>CUT)discard;if(uPass>.5){gl_FragColor=vec4(1.);return;}
 vec3 n=vN;float k=vK.x,s=vK.y;bool up=n.y>.5;vec2 u=up?vW.xz:vec2(abs(n.x)>abs(n.z)?vW.z:vW.x,vW.y);vec4 t=relief(u*.10+s),t2=relief(u*.5);float px=max(length(dFdx(vW)),length(dFdy(vW)));vec3 A=vec3(.5);float ao=1.;
${L.box}
 vec2 d=(t.rg*2.-1.)*.35+(t2.rg*2.-1.)*.3;vec3 N=normalize(n+(up?vec3(d.x,0.,d.y):abs(n.x)>abs(n.z)?vec3(0.,d.y,d.x):vec3(d,0.)));
 vec3 C=light(A,vW,N,ao*nook(vW,n),sunlit(vW,n));gl_FragColor=vec4(air(C*(uCutOn>.5?uDim:1.),vW),1.);}`);
/* 나무와 풀, 돌. iP: 자리와 도는 각, iS: 폭·높이·깊이와 색조(0~1). 나무는 잎 뭉치를 그린 작은 면을 공처럼 둘러 세운 것이다 */
const geo = o => { const g = new T.BufferGeometry(); for (const k in o) g.setAttribute(k, new T.Float32BufferAttribute(o[k][0], o[k][1])); return g; };
const treeG = (cards, trunk = .55, lobes = 0) => {   // lobes: 가지마다 뭉친 잎 덩어리의 수
  const p = [], n = [], l = [], V = (...a) => new T.Vector3(...a);
  for (let i = 0; i < cards; i++) {
    const y = 1 - 2 * (i + .5) / cards, r = Math.sqrt(1 - y * y), a = i * 2.39996, d = V(Math.cos(a) * r, y, Math.sin(a) * r), lump = .52 + .42 * vn(d.x * 1.9 + 5, d.z * 1.9 + d.y * 2.3 + 9) + .10 * h2(i, 3), c = d.clone().multiplyScalar(lump * (y < -.3 ? .85 : 1)); let sz = 1;
    if (lobes) { const q = i % lobes, w = q * 2.39996 + .6, o = q ? .50 + .22 * h2(q, 41) : 0, e = q ? .36 + .16 * h2(q, 43) : .46; c.copy(d).multiplyScalar(e * (.8 + .3 * h2(i, 3))).add(V(Math.cos(w) * o, q ? -.15 + .50 * h2(q, 47) : .28, Math.sin(w) * o)); sz = .72; }
    const f = d.clone().add(V(h2(i, 5) - .5, h2(i, 7) - .3, h2(i, 9) - .5).multiplyScalar(1.1)).normalize(), t1 = V(h2(i, 11) - .5, h2(i, 13) - .5, h2(i, 17) - .5).cross(f).normalize(), t2 = f.clone().cross(t1), s = (.34 + .16 * h2(i, 19)) * sz;
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { const q = c.clone().addScaledVector(t1, u * s).addScaledVector(t2, v * s), m = q.clone().multiplyScalar(.75).add(d).normalize(); p.push(q.x, q.y + 1.0, q.z); n.push(m.x, m.y, m.z); l.push(u, v, h2(i, 23), 0); }
  }
  for (let j = 0; j < 6; j++) { const a = j / 6 * 6.2832, b = (j + 1) / 6 * 6.2832, R = [.11, .06], P = (t, k) => [Math.cos(t) * R[k] + k * .05, k ? trunk + .35 : -.15, Math.sin(t) * R[k]]; for (const [t, k] of [[a, 0], [b, 0], [b, 1], [a, 0], [b, 1], [a, 1]]) { p.push(...P(t, k)); n.push(Math.cos(t), 0, Math.sin(t)); l.push(0, k, 0, 1); } }
  return geo({ position: [p, 3], normal: [n, 3], aL: [l, 4] });
};
const AWAY = `uCutOn>.5&&iP.x>CUT-max(6.,iS.x)&&abs(iP.z)<900.`;
const plantV = `attribute vec4 iP,iS,aL;varying vec3 vW,vN;varying vec4 vL;flat varying float vS;${YAW}void main(){vS=iS.w;vL=aL;vN=normalize(yaw(normal/iS.xyz,iP.w));vW=iP.xyz+yaw(position*iS.xyz,iP.w);gl_Position=${AWAY}?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(vW,1.);}`;
const treeM = mat(plantV, `varying vec3 vW,vN;varying vec4 vL;flat varying float vS;void main(){float tone=.5;
 if(vL.w<.5){float px=max(length(dFdx(vL.xy)),length(dFdy(vL.xy))),r=length(vL.xy);vec2 g=vL.xy*4.6+vL.z*17.,c=floor(g),q=fract(g)-.5;float a=h1(c+3.)*6.28;q+=(vec2(h1(c),h1(c+7.))-.5)*.35;q=mat2(cos(a),sin(a),-sin(a),cos(a))*q;
  float lf=max(abs(q.x)*2.1+abs(q.y)*.95-.50,r-1.),far=r-.80+.5*(ns(vL.xy*2.6+vL.z*31.)-.5);if(mix(lf,far,uPass>.5?.6:clamp(px*5.-.4,0.,1.))>0.)discard;tone=mix(h1(c+11.),.15+.7*ns(vL.xy*2.+vL.z*23.),clamp(px*4.,0.,1.));}
 if(uPass>.5){gl_FragColor=vec4(1.);return;}vec3 N=normalize(vN),V=normalize(uCam-vW);float sh=sunlit(vW,N);if(vL.w>.5){vec3 A=vec3(.20,.155,.11)*(.6+.8*relief(vW.xy*.2+vW.z*.1).a);gl_FragColor=vec4(air(light(A,vW,N,.55,sh),vW),1.);return;}
 vec3 A=mix(${L.leaf[0]},${L.leaf[1]},clamp(vS*.65+tone*.5-.05,0.,1.))*(.72+.5*tone);float ao=(.22+.78*smoothstep(-.7,.8,N.y))*(.70+.30*tone);
 vec3 C=light(A,vW,N,ao,sh)+A*vec3(1.25,1.15,.5)*SUNC*sh*.30*pow(max(dot(-V,uSun),0.),2.);gl_FragColor=vec4(air(C,vW),1.);}`, { side: T.DoubleSide });
const tuftG = (() => { const p = [], n = [], l = []; for (let i = 0; i < 13; i++) { const a = i * 2.39996, r = .10 + .34 * h2(i, 1), x = Math.cos(a) * r, z = Math.sin(a) * r, h = .55 + .45 * h2(i, 2), le = .22 + .4 * h2(i, 3), w = .045, c = Math.cos(a + 1.2), s = Math.sin(a + 1.2); p.push(x - c * w, 0, z - s * w, x + c * w, 0, z + s * w, x + Math.cos(a) * le, h, z + Math.sin(a) * le); for (let k = 0; k < 3; k++) { n.push(Math.cos(a) * .5, .85, Math.sin(a) * .5); l.push(0, k === 2 ? 1 : 0, h2(i, 4), 0); } } return geo({ position: [p, 3], normal: [n, 3], aL: [l, 4] }); })();
const tuftM = mat(plantV, `varying vec3 vW,vN;varying vec4 vL;flat varying float vS;void main(){if(uPass>.5){gl_FragColor=vec4(1.);return;}vec3 N=normalize(vN),A=mix(vec3(.40,.33,.17),vec3(.17,.20,.075),clamp(vS*1.3-.3+vL.z*.3,0.,1.))*(.55+.6*vL.y);gl_FragColor=vec4(air(light(A,vW,N,.40+.55*vL.y,sunlit(vW,vec3(0.,1.,0.))),vW),1.);}`, { side: T.DoubleSide });
const rockG = (() => { const g = new T.IcosahedronGeometry(1, 2), a = g.attributes.position, p = [], v = new T.Vector3(); for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); const k = .70 + .55 * vn(v.x * 1.7 + 4, v.z * 1.7 + v.y * 2.1 + 7) + .14 * vn(v.x * 5 + 9, v.z * 5 + v.y * 5); v.multiplyScalar(k); for (const c of ['x', 'y', 'z']) v[c] = Math.round(v[c] * 3.2) / 3.2 * .45 + v[c] * .55; p.push(v.x, v.y, v.z); } const o = geo({ position: [p, 3] }); o.computeVertexNormals(); return o; })();
const rockM = mat(`attribute vec4 iP,iS;varying vec3 vW,vN;flat varying float vS;${YAW}void main(){vS=iS.w;vN=normalize(yaw(normal/iS.xyz,iP.w));vW=iP.xyz+yaw(position*iS.xyz,iP.w);gl_Position=${AWAY}?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(vW,1.);}`, `varying vec3 vW,vN;flat varying float vS;void main(){if(uPass>.5){gl_FragColor=vec4(1.);return;}vec3 N=normalize(vN);vec4 t=relief(vW.xz*.13+vW.y*.09),t2=relief(vW.zy*.31+vW.x*.2);vec3 A=${L.rock || 'mix(vec3(.30,.29,.27),vec3(.55,.53,.49),vS)'}*(.55+.8*t.a);
 gl_FragColor=vec4(air(light(A,vW,normalize(N+vec3(t.r-.5,t2.g-.5,t2.r-.5)*1.1),.55+.45*smoothstep(-.3,.7,N.y),sunlit(vW,N)),vW),1.);}`);
/* Blender에서 만든 집. aH: 재질(0 벽, 1 지붕과 뜰, 2 문 안쪽, 3 나무, 4 거적), 구운 하늘빛 */
const houseM = mat(`attribute vec4 iP,iS;attribute vec2 aH;varying vec3 vW,vN;varying float vA;flat varying vec2 vK;${YAW}void main(){vK=vec2(aH.x,h1(iP.xz*.13));vA=aH.y;vN=yaw(normal/iS.xyz,iP.w);vW=iP.xyz+yaw(position*iS.xyz,iP.w);bool off=uCutOn>.5&&iP.x+max(iS.x,iS.z)*.7>CUT-1.5&&abs(iP.z)<1500.;gl_Position=off?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(vW,1.);}`,
`varying vec3 vW,vN;varying float vA;flat varying vec2 vK;void main(){if(uPass>.5){gl_FragColor=vec4(1.);return;}
 vec3 n=normalize(vN),an=abs(n);bool up=an.y>.6,X=an.x>an.z;vec2 u=up?vW.xz:X?vW.zy:vW.xy;float s=vK.y,M=vK.x;if(M>1.5&&M<2.5){gl_FragColor=vec4(air(vec3(.030,.021,.015),vW),1.);return;}
 vec4 t=texture2D(tM,u*.085+s),t2=texture2D(tM,u*.31+s*3.),t3=relief(u*.021+s);vec3 A=mix(vec3(.405,.295,.185),vec3(.575,.455,.310),fract(s*3.3))*(.50+1.0*t.a)*(.74+.52*t3.a);vec2 d=(t.rg*2.-1.)*.9+(t2.rg*2.-1.)*.6;
 if(M<.5){float w=vW.y;float bare=smoothstep(.60,.72,t3.a*.55+t.a*.45);if(!up){float id;vec4 b=wall(u,id);float px=max(length(dFdx(vW)),length(dFdy(vW))),fn=clamp(1.6-px*2.8,0.,1.),lv=fract(s*5.7)<.68?.36:.54,k=smoothstep(lv,lv+.05,t3.a*.45+t.a*.18+ns(u*.085+s*31.)*.37);A=mix(A,bak(mix(.5,id,fn),t2.a,t3.a,0.)*mix(1.,(.46+.62*smoothstep(.30,.60,b.b))*b.a,fn),k*.94);k*=fn;d+=(b.rg*2.-1.)*1.2*k;A*=1.-.20*smoothstep(.45,.75,ns(vec2(u.x*.55,u.y*.05)+s*9.));}}
 else if(M<1.5)A*=mix(vec3(.90,.88,.84),vec3(1.06,1.03,.98),t3.a);
 else if(M<3.5)A=vec3(.17,.110,.062)*(.6+.8*t.a);
 else{float g=abs(fract(u.x/.30)-.5)*2.;A=mix(vec3(.26,.185,.090),vec3(.47,.36,.20),g*.6+t.a*.4);}
 vec3 N=normalize(n+(up?vec3(d.x,0.,d.y):X?vec3(0.,d.y,d.x):vec3(d.x,d.y,0.))*.5);gl_FragColor=vec4(air(light(A,vW,N,vA*mix(1.,nook(vW,n),.35),sunlit(vW,n))*(uCutOn>.5?uDim:1.),vW),1.);}`);
/* 가까운 대추야자. aH: 줄기 0, 잎 1, 열매 2 */
const datePalmM = mat(`attribute vec4 iP,iS;attribute vec2 aH;varying vec3 vW,vN;varying vec2 vA;flat varying float vS;${YAW}void main(){vA=aH;vS=iS.w;vN=yaw(normal,iP.w);vW=iP.xyz+yaw(position*iS.xyz,iP.w);gl_Position=uCutOn>.5&&iP.x>CUT-16.&&abs(iP.z)<1500.?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(vW,1.);}`,
`varying vec3 vW,vN;varying vec2 vA;flat varying float vS;void main(){if(uPass>.5){gl_FragColor=vec4(1.);return;}vec3 N=normalize(vN);bool lf=vA.x>.5&&vA.x<1.5;if(lf&&!gl_FrontFacing)N=-N;vec4 t=relief(vec2(vW.x+vW.z,vW.y)*.3);vec3 A=vA.x<.5?mix(vec3(.17,.125,.085),vec3(.34,.265,.185),t.a):lf?mix(vec3(.085,.125,.040),vec3(.205,.245,.090),clamp(vS*.6+t.a*.4,0.,1.)):vec3(.30,.13,.035);
 float sh=sunlit(vW,N);vec3 C=light(A,vW,N,vA.y*.9+.05,sh);if(lf)C+=A*vec3(1.15,1.2,.45)*SUNC*sh*.38*max(-dot(N,uSun),0.);gl_FragColor=vec4(air(C,vW),1.);}`, { side: T.DoubleSide });
const ancient = new T.Group(), modern = new T.Group(); scene.add(ancient, modern);
L.scenery({ houseM, datePalmM, add, inst, mat, unit, boxM, YAW, AWAY, geo, treeG, treeM, tuftG, tuftM, rockG, rockM, ancient, modern, rnd, fbm, vn, h2, smooth, terr, is, small });

/* ───────── 땅과 하늘 ───────── */
{
  const A = small ? 360 : 400, R = small ? 290 : 330, v = [], ix = [];
  for (let i = 0; i <= R; i++) { const r = 14 * Math.pow(9000 / 14, i / R) - 14; for (let j = 0; j < A; j++) { const a = j / A * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r; v.push(x, terr(x, z), z); } }
  for (let i = 0; i < R; i++) for (let j = 0; j < A; j++) { const a = i * A + j, b = i * A + (j + 1) % A; ix.push(a, b, a + A, b, b + A, a + A); }
  const g = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals();
  var ground = add(g, mat('varying vec3 vW,vG;void main(){vW=position;vG=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', `varying vec3 vW,vG;void main(){if(uCutOn>.5&&vW.x>CUT-.05)discard;if(${L.hole || 'false'})discard;
 vec3 G=normalize(vG);G*=sign(G.y);vec2 p=vW.xz;float px=max(length(dFdx(vW)),length(dFdy(vW))),dc=length(p);
 vec3 bump=vec3(0.);vec4 a=texture2D(tD,p*.071),b=texture2D(tD,mat2(.8,.6,-.6,.8)*p*.0135+.3),c=texture2D(tD,mat2(.6,-.8,.8,.6)*p*.0021+.7),r=relief(p*.045);
${L.ground}
 S*=.82+.36*smoothstep(.35,.65,texture2D(tS,p*.0017+.2).a);ao*=nook(vW,G)*(.75+.35*a.b);vec3 N=normalize(G+vec3(n.x,0.,n.y)*.62*G.y+bump);float sh=sunlit(vW,G);vec3 C=light(S,vW,N,ao,sh);
 if(wet>0.){vec3 V=normalize(uCam-vW);float ca=clamp(1.6-px*.12,.15,1.),fc=2150.+260.*sin(p.y*.00125+.6)+90.*sin(p.y*.0031),fn=(p.x-fc)/235.;vec2 fw=vec2(p.x-fc,p.y)+vec2(0.,95.*(1.-fn*fn))+14.*(vec2(ns(p*.012),ns(p*.012+9.))-.5)*smoothstep(.55,1.,abs(fn));float fl=ns(fw*vec2(.020,.0045)),fl2=ns(fw*vec2(.061,.013)+5.);vec2 rp=(vec2(ns(fw*vec2(.31,.15)),ns(fw*vec2(.31,.15)+7.))-.5)*.10*ca+(vec2(ns(fw*vec2(.095,.040)),ns(fw*vec2(.095,.040)+3.))-.5)*.05;vec3 W=normalize(vec3(rp.x,1.,rp.y)),Rf=reflect(-V,W);Rf.y=abs(Rf.y);
  vec3 mud=mix(vec3(.140,.140,.070),vec3(.310,.255,.140),smoothstep(.25,.8,fl*.6+fl2*.4));float fr=.03+.97*pow(1.-max(dot(W,V),0.),5.);C=mix(C,mix(mud*(SUNC*max(uSun.y,0.)*sh*.66+SKYC*vec3(.45,.40,.28)),mix(sky(Rf),cloud(Rf).rgb+sky(Rf)*(1.-cloud(Rf).a),.9)*.80,fr*.85)+SUNC*sh*pow(max(dot(Rf,uSun),0.),180.)*.9,wet);}
 gl_FragColor=vec4(air(C,vW),1.);}`, { side: T.DoubleSide }));
}
/* 하늘: 높이 뜬 새털구름 위에, 부피를 따라가며 셈한 뭉게구름을 얹는다 */
const dome = add(new T.SphereGeometry(8800, 48, 32), mat('varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+uCam,1.);}', AIR.dome, { side: T.BackSide, depthWrite: false })); dome.renderOrder = 1;   // 다른 것을 다 그린 뒤 남은 자리만 칠한다
const bath = small ? null : AIR.mirror({ T, gl, scene, U, y: (B.dims.YB + 1.55) * B.dims.K, hide: () => ancient.children.filter(o => !o.material?.fragmentShader?.includes('sk=vec3(.27')).concat(ground) });
const clouds = AIR.clouds({ T, gl, U, LIB, small, seed: 7.9, cover: 0.58 });

/* ───────── 자른 면 ───────── */
const section = new T.Group(); scene.add(section);
const mw = small ? 2048 : 4096, mh = Math.round(mw * (mb.y1 - mb.y0) / (mb.z1 - mb.z0));
const masks = [false, true].map(now => {   // 색마다 재료가 다르다(look.js의 mask)
  const cv = document.createElement('canvas'), S = B.section(now), K = B.K; cv.width = mw; cv.height = mh; const c = cv.getContext('2d'); c.fillRect(0, 0, mw, mh);
  for (const [k, col] of L.mask) for (const p of S[k] || []) { c.fillStyle = col; c.beginPath(); p.forEach(([z, y], i) => c[i ? 'lineTo' : 'moveTo']((z * K - mb.z0) / (mb.z1 - mb.z0) * mw, (mb.y1 - y * K) / (mb.y1 - mb.y0) * mh)); c.fill(); }
  const t = new T.CanvasTexture(cv); t.minFilter = t.magFilter = T.LinearFilter; t.generateMipmaps = false; return t;
});
U.uMask.value = masks[0];
{
  const x = CUT - .03, g = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute([x, mb.y0, mb.z0, x, mb.y0, mb.z1, x, mb.y1, mb.z1, x, mb.y0, mb.z0, x, mb.y1, mb.z1, x, mb.y1, mb.z0], 3));
  add(g, mat(FLATV, `varying vec3 vW;void main(){vec4 m=textureLod(uMask,mq(vW.zy),0.);if(m.r<.5)discard;if(uPass>.5){gl_FragColor=vec4(1.);return;}
 vec2 u=vW.zy;float px=max(length(dFdx(vW)),length(dFdy(vW))),bk=step(.5,m.g),bl=step(.5,m.b);vec4 t=relief(u*.19),t2=relief(u*.7),t3=relief(u*.025+.4);vec3 A;vec2 d=(t.rg*2.-1.)*.55+(t2.rg*2.-1.)*.5;float ao=.75+.3*t.b;
${L.sect}
 vec3 N=normalize(vec3(1.,d.y*.6,d.x*.6));vec3 C=light(A,vW,N,ao,sunlit(vW,vec3(1.,0.,0.)))*uDim;gl_FragColor=vec4(air(C,vW),1.);}`, { side: T.DoubleSide }), section);
  // 땅속
  const nz = small ? 240 : 420, ny = 60, v = [], ix = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nz; i++) { const s = i / nz * 2 - 1, z = 1400 * Math.sign(s) * Math.pow(Math.abs(s), 1.7) - 30, top = terr(CUT, z) + .04, y = top - 300 * Math.pow(j / ny, 1.7); v.push(x - .04, y, z); }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nz; i++) { const a = j * (nz + 1) + i; ix.push(a, a + 1, a + nz + 1, a + 1, a + nz + 2, a + nz + 1); }
  const e = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(v, 3)); e.setIndex(ix);
  add(e, mat(FLATV, `varying vec3 vW;void main(){if(uPass>.5){gl_FragColor=vec4(1.);return;}vec2 p=vW.zy;float w=p.y+7.*ns(vec2(p.x*.011,2.))+3.2*fb(vec2(p.x*.045,p.y*.09+5.))+.9*ns(vec2(p.x*.21,p.y*.3)),l=ns(vec2(w*.17,3.)),l2=mix(ns(vec2(w*.8,8.)),fb(p*vec2(.10,.16)),.62);vec2 sp=p*vec2(.26,.33)+.35*(relief(p*.31).rg-.5),sc=floor(sp),sf=fract(sp)-.5;float sz=.07+.20*h1(sc+5.)*h1(sc+7.),peb=smoothstep(sz,sz-.05,length((sf-(vec2(h1(sc),h1(sc+3.))-.5)*.45)*vec2(1.,1.35)))*step(.72,h1(sc+9.));vec4 t=relief(vec2(p.x*.05,w*.11)),t2=relief(p*.31),t3=relief(vec2(p.x*.011,w*.03)+.4);
 vec3 A=${L.earth}*(.66+.66*t.a)*(.78+.4*t2.b)*(.78+.44*t3.a);A=mix(A,mix(A*1.35,vec3(.30,.265,.215),.5)*(.6+.8*t2.a)*(.65+.5*h1(sc+2.)),peb*.70);vec2 d=(t.rg*2.-1.)*.8+(t2.rg*2.-1.)*.5;vec3 N=normalize(vec3(1.,d.y,d.x));
 vec3 C=light(A,vW,N,.65+.35*t.b,1.)*uDim*(.22+.78*smoothstep(-95.,-12.,p.y));gl_FragColor=vec4(air(C,vW),1.);}`, { side: T.DoubleSide }), section);
}
const partIx = {}, X = CUT, marks = new T.Group(); section.add(marks);
const tri2 = pts => T.ShapeUtils.triangulateShape(pts.map(p => new T.Vector2(p[0], p[1])), []);
const markV = 'attribute vec3 off;attribute float side;varying float vS;varying vec3 vW;void main(){vS=side;vW=position+off*uLW;vec4 m=viewMatrix*vec4(vW,1.);m.xyz*=.996;gl_Position=projectionMatrix*m;}';
const lineM = (i, always) => mat(markV, `varying float vS;varying vec3 vW;void main(){if(uPass>.5)discard;float o=uOn[${i}],s=smoothstep(1.,1.5,o),d=abs(vS)*mix(1.5,1.,s);float a=max(${f(always)}*smoothstep(.1,.5,o),s);gl_FragColor=vec4(mix(vec3(.02,.03,.02),mix(vec3(1.5,1.35,1.0),vec3(.42,2.1,.95),s),smoothstep(.62,.40,d)),a*smoothstep(1.,.75,d)*mix(.85,1.,s));}`, { side: T.DoubleSide, transparent: true, depthWrite: false });
function ribbon(pts, w, closed, x, dash) {   // 화면에서 두께가 일정한 선. w > 0이면 실제 폭만큼 더 넓다
  const v = [], off = [], sd = [], n = pts.length;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p = pts[i], q = pts[(i + 1) % n], len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, ux = (q[0] - p[0]) / len, uy = (q[1] - p[1]) / len, h = w / 2;
    const seg = (a0, a1) => { const P = (t, s) => [x, p[1] + uy * t + ux * s * h, p[0] + ux * t - uy * s * h]; for (const [t, s] of [[a0, -1], [a1, -1], [a1, 1], [a0, -1], [a1, 1], [a0, 1]]) { v.push(...P(t, s)); off.push(0, ux * s, -uy * s); sd.push(s); } };
    if (dash) { const k = Math.max(1, Math.round(len / dash)), st = len / k; for (let j = 0; j < k; j++) seg(j * st + st * .2, j * st + st * .8); } else seg(0, len);
  }
  const g = new T.BufferGeometry(); for (const [k, a, s] of [['position', v, 3], ['off', off, 3], ['side', sd, 1]]) g.setAttribute(k, new T.Float32BufferAttribute(a, s)); return g;
}
const fillG = (pts, x) => { const v = []; for (const t of tri2(pts)) for (const j of t) v.push(x, pts[j][1], pts[j][0]); return new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(v, 3)); };
const NEARV_L = markV;
const NEARV = 'varying vec3 vW;void main(){vW=position;vec4 m=viewMatrix*vec4(position,1.);m.xyz*=.997;gl_Position=projectionMatrix*m;}';
B.parts.filter(p => p.shapes).forEach((p, i) => {
  partIx[p.id] = i; const mk = (g, m, o = 7) => { const q = add(g, m, marks); q.renderOrder = o; };
  for (const s of p.shapes) {
    if (s.kind === 'line') mk(ribbon(s.pts, .42, false, X + .04), mat(NEARV_L, `varying vec3 vW;void main(){if(uPass>.5)discard;float o=smoothstep(1.,1.6,uOn[${i}]);gl_FragColor=vec4(mix(vec3(.018,.014,.010),vec3(.10,.95,.38),o),.94*mix(.55,1.,smoothstep(.1,.9,uOn[${i}])));}`, { side: T.DoubleSide, transparent: true, depthWrite: false }));
    else if (s.kind === 'area') { mk(fillG(s.pts, X + .03), mat(NEARV, `varying vec3 vW;void main(){if(uPass>.5)discard;gl_FragColor=vec4(.30,1.5,.70,.045*smoothstep(1.,1.6,uOn[${i}]));}`, { side: T.DoubleSide, transparent: true, depthWrite: false }), 6); mk(ribbon(s.pts, 0, true, X + .05), lineM(i, 0)); }
    else {   // 있으리라고 짐작만 하는 것: 반투명한 빛과 점선
      mk(fillG(s.pts, X + .04), mat(NEARV, `varying vec3 vW;void main(){if(uPass>.5)discard;float o=uOn[${i}],n=fb(vW.zy*.35)*.6+fb(vW.zy*1.7)*.4,g=step(.80,h1(floor(vW.zy*3.)))*h1(floor(vW.zy*3.)+7.);gl_FragColor=vec4(mix(vec3(.05,.20,.15),vec3(.5,1.7,1.0),n*.45+g*.6),(.13+.42*smoothstep(1.,1.6,o))*smoothstep(.05,.6,o)*(.55+.6*n));}`, { transparent: true, depthWrite: false, side: T.DoubleSide }), 6); mk(ribbon(s.pts, 0, true, X + .06, 2.4), lineM(i, .9));
    }
  }
});

const relicG = new T.Group(); ancient.add(relicG); const relics = small ? null : Relics({ T, U, add, mat, group: relicG, at: [204, 1.12, 116], f, touch: () => { shDirty = dirty = true; } });
/* ───────── 그림자 지도와 높이 지도: 빛과 형태가 바뀔 때만 다시 그린다 ───────── */
const depthRT = s => { const r = new T.WebGLRenderTarget(s, s, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false }); r.depthTexture = new T.DepthTexture(s, s, T.UnsignedIntType); return r; };
const SM = small ? 2048 : 4096, sunCam = new T.OrthographicCamera(-L.sun.half, L.sun.half, L.sun.half, -L.sun.half, 50, 1100), sunFar = new T.OrthographicCamera(-1150, 1150, 1150, -1150, 100, 4200), topCam = new T.OrthographicCamera(-L.top.half, L.top.half, L.top.half, -L.top.half, 10, 10 + L.top.range);
const shRT = depthRT(SM), shRT2 = depthRT(small ? 1024 : 2048), hmRT = depthRT(small ? 768 : 1536), shRT3 = depthRT(small ? 256 : 2048); U.uShT.value = 1 / SM;
topCam.position.set(L.top.x, L.top.y, L.top.z); topCam.up.set(0, 0, -1); topCam.lookAt(L.top.x, 0, L.top.z);
function shadows() {
  const at = new T.Vector3(...L.sun.at); sunCam.position.copy(U.uSun.value).multiplyScalar(560).add(at); sunCam.lookAt(at); sunFar.position.copy(U.uSun.value).multiplyScalar(2200); sunFar.lookAt(0, 0, 0);
  const see = [ground, dome, marks].map(o => [o, o.visible]); see.forEach(([o]) => o.visible = false); U.uSh.value = U.uSh2.value = U.uHm.value = dummy; U.uPass.value = 1; gl.setClearColor(0xffffff, 1);
  for (const [rt, c, m] of [[shRT, sunCam, U.uShM], [shRT2, sunFar, U.uShM2], [hmRT, topCam, U.uHmM]]) { U.uPass.value = c === topCam ? 2 : 1; c.updateMatrixWorld(); c.updateProjectionMatrix(); m.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); gl.setRenderTarget(rt); gl.clear(); gl.render(scene, c); }
  if (relics && ancient.visible) { const c = relics.cam, o = relics.center, was = scene.children.map(q => [q, q.visible]), kids = ancient.children.map(q => [q, q.visible]); was.forEach(([q]) => q.visible = q === ancient); kids.forEach(([q]) => q.visible = q === relicG); U.uPass.value = 1; c.position.copy(U.uSun.value).multiplyScalar(4.5).add(o); c.lookAt(o); c.updateMatrixWorld(); c.updateProjectionMatrix(); U.uShM3.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); gl.setRenderTarget(shRT3); gl.clear(); gl.render(scene, c); was.forEach(([q, v]) => q.visible = v); kids.forEach(([q, v]) => q.visible = v); U.uSh3.value = shRT3.depthTexture; }
  U.uPass.value = 0; U.uSh.value = shRT.depthTexture; U.uSh2.value = shRT2.depthTexture; U.uHm.value = hmRT.depthTexture; see.forEach(([o, v]) => o.visible = v); shDirty = false;
}

/* ───────── 화면: HDR → 누적 → 빛번짐, 필름 색조 ─────────
   깨진 화소(NaN·Inf)는 누적 혼합을 타고 번져 화면을 검게 굳힌다. 누적에 넣기 전에 둘레 화소로 메우고, 새로 겹치기 시작할 때마다 누적을 비운다 */
const hdr = new T.WebGLMultisampleRenderTarget(4, 4, { type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.NearestFilter, magFilter: T.NearestFilter, stencilBuffer: true }); hdr.samples = 4;   // 스텐실을 켜야 깊이가 24비트가 된다
const acc = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true, depthBuffer: false });
const mixU = { t: { value: hdr.texture }, k: F(1) }, toAcc = pass(new T.ShaderMaterial({ uniforms: mixU, vertexShader: quadV, fragmentShader: 'varying vec2 v;uniform sampler2D t;uniform float k;bool bad(vec3 c){return !(c.r+c.g+c.b>=-1.&&c.r+c.g+c.b<1e5)||any(isnan(c))||any(isinf(c));}void main(){vec3 c=texture2D(t,v).rgb;if(bad(c)){c=vec3(0.);float n=0.;for(int i=0;i<8;i++){float a=float(i)*.7854;vec3 q=texelFetch(t,ivec2(gl_FragCoord.xy)+ivec2(round(vec2(cos(a),sin(a))*2.)),0).rgb;if(!bad(q)){c+=q;n++;}}c/=max(n,1.);}gl_FragColor=vec4(min(c,vec3(12.)),k);}', transparent: true, depthTest: false, depthWrite: false }), acc);
const outU = { t: { value: acc.texture }, uS: { value: new T.Vector2(1, 1) }, uE: F(L.exp || .62) };
const out = pass(new T.ShaderMaterial({ uniforms: outU, vertexShader: quadV, depthTest: false, depthWrite: false, fragmentShader: `varying vec2 v;uniform sampler2D t;uniform vec2 uS;uniform float uE;
vec3 L(vec2 p,float l){vec2 e=exp2(l)/uS*.5;return .25*(textureLod(t,p+e,l).rgb+textureLod(t,p-e,l).rgb+textureLod(t,p+vec2(e.x,-e.y),l).rgb+textureLod(t,p+vec2(-e.x,e.y),l).rgb);}
vec3 film(vec3 x){x=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*x;vec3 a=x*(x+.0245786)-.000090537,b=x*(.983729*x+.4329510)+.238081;x=a/b;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*x,0.,1.);}
void main(){vec3 c=textureLod(t,v,0.).rgb,b=(L(v,2.)+L(v,4.)+L(v,6.))/3.;vec3 s=textureLod(t,v+vec2(1.,0.)/uS,0.).rgb+textureLod(t,v-vec2(1.,0.)/uS,0.).rgb+textureLod(t,v+vec2(0.,1.)/uS,0.).rgb+textureLod(t,v-vec2(0.,1.)/uS,0.).rgb;
c=max(c+(c-s*.25)*.22,0.);c=mix(c,b,.07);c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,${f(L.sat || 1.06)});c=film(c*uE*1.42);c=mix(12.92*c,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));c=mix(c,c*c*(3.-2.*c),.24);{float l=dot(c,vec3(.2126,.7152,.0722));c+=mix(vec3(-.012,.003,.014),vec3(.014,.004,-.014),smoothstep(.12,.72,l))*smoothstep(0.,.08,l);}vec2 q=v-.5;c*=1.-.28*dot(q,q);
c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5)-.5)/255.;gl_FragColor=vec4(c,1.);}` }));

let n = 0, key = ''; const halton = (i, b) => { let r = 0, k = 1; while (i > 0) { k /= b; r += k * (i % b); i = i / b | 0; } return r; };
const api = {
  U, SUN, scene, partIx, get body() { return was.visible ? was : is; }, MAX: 32,
  set(cut, cased, sun) { U.uCutOn.value = cut ? 1 : 0; U.uCased.value = cased ? 1 : 0; U.uSun.value.copy(SUN[sun ?? (cut ? 1 : 0)]); U.uMask.value = masks[cased ? 0 : 1]; section.visible = cut; was.visible = ancient.visible = cased; is.visible = modern.visible = !cased; shDirty = dirty = true; },
  touch() { dirty = true; },
  resize(w, h) { bath?.size(w, h); hdr.setSize(w, h); acc.setSize(w, h); outU.uS.value.set(w, h); dirty = true; },
  jitter() { return n ? [halton(n, 2) - .5, halton(n, 3) - .5] : [0, 0]; },   // 다음 장을 그릴 때 옮길 화소
  /* 카메라와 상태가 그대로면 겹치고, 바뀌면 새로 시작한다. 더 겹칠 것이 없으면 false */
  probe(k) { if (clouds()) dirty = true; if (k !== key || dirty) { key = k; dirty = false; n = 0; } return n < api.MAX; },
  draw(target = null) {
    if (n < api.MAX) {
      if (shDirty) shadows(); U.uCam.value.copy(cam.position); U.uFrame.value = n % 32; if (bath) { const p = cam.position; if (!U.uCutOn.value && U.uCased.value && p.y > 12 && Math.hypot(p.x, p.z) < 170) bath.draw(cam); else bath.off(); } gl.setRenderTarget(hdr); gl.setClearColor(0, 1); gl.clear(); gl.render(scene, cam); if (!n) { gl.setRenderTarget(acc); gl.clear(); } mixU.k.value = 1 / ++n; toAcc();
    }
    out(target);
  },
  get n() { return n; }
};
api.set(false, true);
return api;
};
