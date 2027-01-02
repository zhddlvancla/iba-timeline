/* 실제 모습의 지구라트: 벽돌 벽, 계단, 평야, 하늘, 자른 면.
   형태는 ziggurat.js의 사각형 면을 그대로 쓰고, 벽돌과 흙의 결은 시작할 때 GPU에서 한 번 구워 쓴다. 흙과 모래는 tex.js의 스캔 자료(CC0), 벽돌은 Blender에서 한 장씩 쌓은 조각이다.
   카메라가 멈추면 화소를 조금씩 옮겨 가며 여러 장을 겹쳐 가장자리와 그림자를 곱게 만든다.
   Real(T, gl, cam, B, small) → { U, set, resize, draw, … } */
window.Real = function (T, gl, cam, B, small) {
'use strict';
const H = B.H, CUT = B.CUT, HX = B.HALF, HZ = B.HALFZ, mb = B.maskBox;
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
// 북동쪽(-z)의 계단이 밝도록 아침 해로 둔다. 자른 면을 볼 때는 자른 면도 밝힌다
const SUN = [new T.Vector3(.84, .56, -.36).normalize(), new T.Vector3(.66, .58, .30).normalize()];
const dummy = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); dummy.needsUpdate = true;
let shDirty = true, dirty = true;
const U = {
  ...AIR.uni(T),
  uSun: { value: SUN[0].clone() }, uCam: { value: new T.Vector3() }, tS: { value: flatT }, tD: { value: flatT }, tM: { value: flatT }, tC: { value: flatT }, tB: { value: flatB }, tP: { value: flatB }, uSh: { value: dummy }, uShM: { value: new T.Matrix4() }, uShT: F(1 / 4096), uSh2: { value: dummy }, uShM2: { value: new T.Matrix4() }, uHm: { value: dummy }, uHmM: { value: new T.Matrix4() },
  uPass: F(0), uCutOn: F(0), uCased: F(0), uFrame: F(0), uMask: F(null), uOn: { value: new Float32Array(24).fill(1) }, uDim: F(1), uLW: F(.1)
};
const LIB = `
uniform vec3 uSun,uCam;uniform sampler2D tS,tD,tM,tC,tB,tP,uMask;uniform highp sampler2D uSh,uSh2,uHm;uniform mat4 uShM,uShM2,uHmM;uniform float uShT,uPass,uCutOn,uCased,uFrame,uDim,uLW;uniform float uOn[24];
#define CUT ${f(CUT)}
const vec3 SUNC=vec3(3.45,2.95,2.30),SKYC=vec3(.40,.58,.92),SAND=vec3(.46,.355,.235);
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return ns(p)*.5+ns(p*2.1+7.)*.3+ns(p*4.3+3.)*.2;}
vec3 sky(vec3 d){float m=max(d.y,0.),s=max(dot(d,uSun),0.),e=exp(-m*2.0),s2=s*s,s6=s2*s2*s2,t=s6*s6,u=t*t;vec3 c=mix(vec3(.96,1.01,1.05),vec3(.42,.70,1.12),1.-e*e*e*e);c=mix(c,vec3(.09,.28,.74),1.-e);
 return c+vec3(1.,.80,.52)*(.20*s6+.5*u*u*t)*(1.-.4*m);}
${AIR.lib}vec3 light(vec3 A,vec3 P,vec3 N,float ao,float sh){if(!(dot(N,N)<1e3))N=vec3(0.,1.,0.);if(!(abs(ao)<1e3))ao=.5;float l=max(dot(N,uSun),0.);
 vec3 amb=mix(SAND*vec3(.95,.86,.74),SKYC,(N.y*.5+.5)*.86)*(.66+.38*max(dot(N,normalize(vec3(uSun.x,0.,uSun.z))),0.));
 return clamp(A*(SUNC*l*sh*mix(1.,ao,.35)+amb*ao*mix(1.40,.56,smoothstep(0.,.35,l*sh))),vec3(0.),vec3(1e3));}   // 그늘은 땅에서 되비친 빛으로 밝힌다
vec2 mq(vec2 zy){return vec2((zy.x-(${f(mb.z0)}))/${f(mb.z1 - mb.z0)},(zy.y-(${f(mb.y0)}))/${f(mb.y1 - mb.y0)});}
vec4 relief(vec2 u){return texture2D(tS,u);}
// 벽돌: x = 줄눈까지의 거리, y = 벽돌마다 다른 값, zw = 벽돌 안의 자리
vec4 brick(vec2 p,float h,float w){float r=floor(p.y/h),x=p.x/w+.5*mod(r,2.)+.16*h1(vec2(r,9.));vec2 g=vec2(fract(x)*w,fract(p.y/h)*h),d=min(g,vec2(w,h)-g);return vec4(min(d.x,d.y),h1(vec2(floor(x),r)),g);}
vec3 baked(float s){vec3 c=mix(vec3(.42,.222,.120),vec3(.575,.350,.200),fract(s*7.13));c=mix(c,vec3(.32,.160,.092),smoothstep(.72,1.,fract(s*13.7))*.8);return mix(c,vec3(.62,.455,.285),smoothstep(.80,1.,fract(s*3.31))*.7);}   // 가마 안의 자리에 따라 색이 다르다
`;
const SHADE = AIR.glsl({ k: '.000120', low: '.00012', h: '46.', y: '0.', reach: '520.', dust: '.00034', s0: 'vec3(0.8911,0.9650,1.0489)', s1: 'vec3(0.2994,0.5273,0.9459)', sun: 'vec3(1.,.80,.52)', lobe: '0.20' }) + `
// 입체로 쌓아 구운 벽돌 조각: 법선 x·y, 높이, 구석 그늘. 줄마다 벽돌 몇 장씩 밀어 되풀이가 눈에 띄지 않게 한다. id: 벽돌마다 다른 값
vec4 course(sampler2D m,vec2 u,vec2 b,vec2 T,out float id){float r=floor(u.y/b.y);id=h1(vec2(floor(u.x/b.x+.5*mod(r,2.)),r)+17.);vec2 q=u+vec2(floor(h1(vec2(r,3.))*8.)*b.x,floor(h1(vec2(r,5.))*4.)*2.*b.y);return textureGrad(m,q/T,dFdx(u)/T,dFdy(u)/T);}
vec4 wall(vec2 u,out float id){return course(tB,u,vec2(1.24,.3508),vec2(9.92,9.8224),id);}
vec4 pave(vec2 u,out float id){return course(tP,u,vec2(1.24),vec2(9.92),id);}
float ign(float k){return fract(52.9829189*fract(dot(gl_FragCoord.xy+(uFrame+k)*5.588238,vec2(.06711056,.00583715))));}
float sunlit(vec3 P,vec3 N){
 vec4 s=uShM*vec4(P+N*.22,1.);vec3 c=s.xyz*.5+.5;float a=ign(0.)*6.2832,r=0.;
 if(abs(s.x)<.985&&abs(s.y)<.985&&c.z<.997){for(int i=0;i<10;i++){float k=sqrt((float(i)+.5)/10.)*1.9,t=a+float(i)*2.39996;r+=step(c.z-.0003,textureLod(uSh,c.xy+vec2(cos(t),sin(t))*k*uShT,0.).r);}return r*.1;}
 s=uShM2*vec4(P+N*1.2,1.);c=s.xyz*.5+.5;if(abs(s.x)>.985||abs(s.y)>.985||c.z>.997)return 1.;
 for(int i=0;i<6;i++){float k=sqrt((float(i)+.5)/6.)*1.3,t=a+float(i)*2.39996;r+=step(c.z-.0006,textureLod(uSh2,c.xy+vec2(cos(t),sin(t))*k/${small ? '1024.' : '2048.'},0.).r);}return r/6.;}
// 위에서 내려다본 높이 지도로 구석의 그늘을 셈한다
float nook(vec3 P,vec3 N){vec4 q=uHmM*vec4(P,1.);if(abs(q.x)>.97||abs(q.y)>.97)return 1.;
 vec3 t1=normalize(abs(N.y)>.9?vec3(1.,0.,0.):cross(N,vec3(0.,1.,0.))),t2=cross(N,t1);float o=0.,a=ign(3.)*6.2832,b=ign(17.);
 for(int i=0;i<10;i++){float g=(float(i)+b)/10.,t=a+float(i)*2.39996,cz=sqrt(1.-fract(float(i)*.618034+b*.7)*.94),sz=sqrt(1.-cz*cz);vec3 p=P+N*.25+(t1*cos(t)*sz+t2*sin(t)*sz+N*cz)*mix(.7,38.,g*g);
  if(uCutOn>.5&&p.x>CUT)continue;q=uHmM*vec4(p,1.);float h=150.-textureLod(uHm,q.xy*.5+.5,0.).r*170.;o+=step(p.y,h-.12)*(1.-.45*g);}
 return clamp(1.-o*.128,mix(.12,.34,uCutOn),1.);}
`;
const mat = (vertexShader, fragmentShader, o) => new T.ShaderMaterial({ uniforms: U, vertexShader: LIB + vertexShader, fragmentShader: LIB + SHADE + fragmentShader, ...o });
const scene = new T.Scene(), add = (g, m, parent = scene) => { const q = new T.Mesh(g, m); q.frustumCulled = false; parent.add(q); return q; };
const FLATV = 'varying vec3 vW;void main(){vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}';

SCAN.job.then(ok => { const c = gl.getRenderTarget(); if (ok) { const Z = small ? 1024 : 2048; U.tS.value = scan(TS, SCAN.soilA, SCAN.soilB, 1.7, .8); U.tC.value = scan(small ? 512 : 1024, SCAN.soilA, SCAN.soilB); U.tM.value = scan(1024, SCAN.mudA, SCAN.mudB, 2.4, 1.0); U.tD.value = scan(1024, SCAN.sandA, SCAN.sandB, 2.0, .8); U.tB.value = scan(Z, SCAN.wallA, SCAN.wallB, -1); U.tP.value = scan(Z, SCAN.paveA, SCAN.paveB, -1); } else { U.tS.value = oldS(); U.tD.value = oldD(); } gl.setRenderTarget(c); dirty = true; });
/* ───────── 지구라트 ───────── */
const solidM = mat('attribute vec3 aM;attribute vec4 aE;varying vec3 vW,vN;varying vec4 vE;flat varying vec3 vK;void main(){vW=position;vN=normal;vK=aM;vE=aE;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', `varying vec3 vW,vN;varying vec4 vE;flat varying vec3 vK;
void main(){if(uCutOn>.5&&vW.x>CUT)discard;if(uPass>.5){gl_FragColor=vec4(1.);return;}
 vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 an=abs(n);bool up=an.y>.6,X=an.x>an.z;vec2 u=up?vW.xz:X?vW.zy:vW.xy;float px=max(length(dFdx(vW)),length(dFdy(vW))),old=1.-uCased,M=vK.x,be=mix(vE.x,vE.y,uCutOn),bs=mix(vE.z,vE.w,uCutOn);bool B_=be>=0.;
 vec4 t=relief(u*.21),t2=relief(u*.73),t3=relief(u*.027+.3),t4=relief(vec2(u.x*.05,u.y*.009));vec3 A;vec2 d;float ao=1.,st=1.;
 if(M>3.5&&M<4.5){gl_FragColor=vec4(air(vec3(.020,.014,.010),vW),1.);return;}
 if(M>4.5){   // 부속 건물: 흙을 바른 벽과 지붕
  vec4 m1=texture2D(tM,u*.085),m2=texture2D(tM,u*.31);A=mix(vec3(.50,.375,.240),vec3(.60,.465,.305),vK.z)*(.42+1.1*m1.a)*(.72+.52*t3.a);if(M>5.5)A*=.92;else A*=1.-.30*smoothstep(.45,.75,t4.a)*(1.-smoothstep(0.,13.,vW.y)*.5);d=(m1.rg*2.-1.)*1.0+(m2.rg*2.-1.)*.7;
 }else if(M>2.5){   // 비바람에 깎인 진흙 벽돌
  float id;vec4 b=wall(vec2(an.x>an.z?vW.z:vW.x,vW.y)*vec2(1.127,1.096),id);float k=clamp(1.6-px*2.2,0.,1.)*smoothstep(.40,.58,t3.a)*(1.-smoothstep(.70,.94,n.y));
  A=mix(vec3(.38,.265,.160),vec3(.53,.400,.258),t3.a)*(.55+.80*t.a)*(.75+.4*t2.a);{float ly=ns(vec2(floor(vW.y/1.4),7.));A*=mix(1.,.80+.36*ly,1.-smoothstep(.72,.95,n.y));}A*=mix(vec3(1.),texture2D(tC,u*.12).rgb*2.,.6);A*=mix(1.,(.42+.72*smoothstep(.2,.75,b.b))*(.82+.36*id)*b.a,k);A=mix(A,vec3(.47,.30,.18)*(.6+.8*t2.a),smoothstep(.66,.80,t.b)*.5);
  d=((t.rg*2.-1.)*1.5+(t2.rg*2.-1.)*.8+(t3.rg*2.-1.)*.8)*.8;if(!up)d+=(b.rg*2.-1.)*1.4*k;ao=.66+.4*t.b;
 }else{
  bool pv=M>1.5,one=vK.y>2.5;float id,fine=clamp(1.5-px*(pv?1.0:2.6),0.,1.);vec4 b=pv?pave(u,id):wall(u,id);if(one){id=vK.z;b=vec4(.5+(t2.rg-.5)*.8,.66,.88);}
  vec3 c=baked(id),avg=vec3(.470,.272,.152);A=mix(avg,c,.25+.75*fine);A*=mix(vec3(1.),texture2D(tC,u*.17+id*.6).rgb*2.,.45);
  float lay=ns(vec2(u.x*.035,floor(u.y/1.4)*1.7+M*9.)),pat=ns(floor(u/vec2(3.7,1.4))+M*31.);A*=.84+.20*lay+(pv?.08:.12)*pat;A*=(.66+.60*t3.a)*(.84+.28*t4.a)*(.74+.52*t2.a);
  float j=1.-mix(.80,one?1.:smoothstep(pv?.30:.34,pv?.52:.56,b.b),fine);vec3 bit=mix(vec3(.060,.047,.037),vec3(.27,.205,.140),old*.6);A=mix(A,bit*(.6+.8*t2.a),j*(pv?.70:.86));   // 줄눈의 역청
  A*=.80+.28*smoothstep(.45,.95,b.b);if(one)A*=.90;ao*=mix(1.,b.a,.80);d=(b.rg*2.-1.)*(pv?1.35:1.55)+(t2.rg*2.-1.)*.35+(t3.rg*2.-1.)*.15+(vec2(fract(id*5.3),fract(id*9.7))-.5)*.10*fine;
  if(pv){float dust=smoothstep(.40,.62,t3.a*.55+t.a*.45+(1.-b.b)*.18)*(.34+.42*old);A=mix(A,vec3(.55,.43,.285)*(.55+.8*t2.a),dust);d*=1.-.5*dust;}
  else A=mix(A,vec3(.55,.415,.270)*(.5+.9*t.a),(1.-smoothstep(0.,7.+6.*t3.a,vW.y))*(.25+.18*old));   // 벽 밑에 튄 흙
  if(vK.y>.5&&vK.y<1.5)A*=.45;   // 구멍 안쪽
  if(M<.5){   // 물 빠지는 구멍: 줄 사이 1.2 m
   vec2 q=vec2(u.x+3.45,u.y),g=vec2(mod(q.x,6.9)-3.45,mod(q.y+2.4,4.8)-2.4);float ho=smoothstep(.10+px*.5,-.02-px*.3,max(abs(g.x)-.25,abs(g.y)-.36))*step(3.,vW.y)*step(vW.y,42.);
   float dk=mix(1.,.10,clamp(ho*(1.-smoothstep(.7,2.2,px)*.45),0.,1.));if(!B_){A*=dk;ao*=dk;}float run=smoothstep(.45,.0,abs(g.x))*smoothstep(-3.8,-.4,g.y)*step(g.y,-.4)*step(3.,vW.y)*step(vW.y,42.);A*=1.-.16*run*t4.a;
  }
  A=mix(A,vec3(dot(A,vec3(.33)))*vec3(1.22,1.0,.76)*1.10,old*.16);A*=1.-.14*old;   // 오늘날: 빛이 바래고 먼지가 앉았다
 }
 vec3 N=normalize(n+(up?vec3(d.x,0.,d.y):X?vec3(0.,d.y,d.x):vec3(d.x,d.y,0.))*.62);if(B_)ao*=.05+be*1.19;else ao*=nook(vW,n);   // Blender에서 구운 하늘빛과 되비친 햇빛
 vec3 C=light(A,vW,N,ao,sunlit(vW,n));if(B_)C+=A*SUNC*vec3(1.04,1.,.90)*bs*bs*.6;if(uCutOn>.5)C*=uDim;gl_FragColor=vec4(air(C,vW),1.);}`, { side: T.DoubleSide });
const solid = now => {
  const q = B.model(now), p = new Float32Array(q.length * 18), n = new Float32Array(q.length * 18), m = new Float32Array(q.length * 6), k3 = new Float32Array(q.length * 18), ids = [];
  q.forEach((s, i) => { [0, 1, 2, 0, 2, 3].forEach((k, j) => { p.set(s.p[k], i * 18 + j * 3); n.set(s.n, i * 18 + j * 3); m[i * 6 + j] = k3[i * 18 + j * 3] = s.m; }); ids.push(s.id); });
  if (now) { const g = new Map(), key = i => [p[i], p[i + 1], p[i + 2]].map(v => v.toFixed(2)).join();   // 흙더미는 이웃한 면의 방향을 이어 부드럽게
    for (let i = 0; i < p.length; i += 3) if (m[i / 3] === 3) { const k = key(i), a = g.get(k) || [0, 0, 0]; for (let j = 0; j < 3; j++) a[j] += n[i + j]; g.set(k, a); }
    for (let i = 0; i < p.length; i += 3) if (m[i / 3] === 3) { const a = g.get(key(i)), l = Math.hypot(...a); for (let j = 0; j < 3; j++) n[i + j] = a[j] / l; } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(n, 3)); g.setAttribute('aM', new T.BufferAttribute(k3, 3)); g.setAttribute('aE', new T.BufferAttribute(new Float32Array(q.length * 24).fill(-1), 4)); const o = add(g, solidM); Object.assign(o.userData, { id: f => ids[Math.floor(f / 2)], whole: () => false }); return o;
};
const was = solid(false), is = solid(true);
/* Blender에서 만든 모형이 도착하면 간단한 면을 걷어 내고 바꾸어 넣는다 */
for (const [name, o] of [['was', was], ['now', is]]) MODEL.get(name).then(d => {
  if (!d) return; const g = new T.BufferGeometry(); g.setIndex(new T.BufferAttribute(d.index, 1));
  for (const [k, a, c, u] of [['position', d.pos, 3], ['normal', d.nor, 3, true], ['aM', d.mat, 3], ['aE', d.sky, 4, true]]) g.setAttribute(k, new T.BufferAttribute(a, c, u));
  o.geometry.dispose(); o.geometry = g; Object.assign(o.userData, { id: f => d.ids[d.id[d.index[f * 3]]] }); shDirty = dirty = true;
});

/* ───────── 둘레: 담장, 집, 나무, 사람 / 오늘날의 부스러기와 옛 벽 ───────── */
const far1 = (x, z) => Math.hypot(x, z + 60);
const terr = (x, z) => { const d = far1(x, z); return smooth(330, 900, d) * (fbm(x / 230 + 9, z / 230) - .5) * 7 + smooth(330, 520, d) * (fbm(x / 60, z / 60 + 4) - .5) * 1.6 + smooth(2200, 6000, d) * (fbm(x / 1500 + 3, z / 1500) - .4) * 60; };
const unit = new T.BoxGeometry(1, 1, 1).translate(0, .5, 0);
const inst = (g0, m, rows, parent) => { const g = new T.InstancedBufferGeometry(); g.index = g0.index; for (const k in g0.attributes) if (k !== 'uv') g.setAttribute(k, g0.attributes[k]); const n = rows.length, a = new Float32Array(n * 4), b = new Float32Array(n * 4); rows.forEach((r, i) => { a.set(r.slice(0, 4), i * 4); b.set(r.slice(4, 8), i * 4); }); g.setAttribute('iP', new T.InstancedBufferAttribute(a, 4)); g.setAttribute('iS', new T.InstancedBufferAttribute(b, 4)); g.instanceCount = n; return add(g, m, parent); };
const YAW = 'vec3 yaw(vec3 v,float a){float c=cos(a),s=sin(a);return vec3(v.x*c+v.z*s,v.y,-v.x*s+v.z*c);}';
/* iP: 자리와 도는 각, iS: 폭·높이·깊이와 종류(0 벽돌 조각, 1 집, 2 담장, 3 옛 벽) */
const boxM = mat(`attribute vec4 iP,iS;varying vec3 vW,vQ;flat varying vec3 vN,vS;flat varying vec2 vK;${YAW}
void main(){vec3 p=position*iS.xyz;float s=h1(iP.xz*.13);if(iS.w<.5||iS.w>2.5){vec3 g=sign(position-vec3(0.,.5,0.));p+=(vec3(h1(g.xy+s*31.+g.z*7.),h1(g.yz+s*57.+g.x*5.),h1(g.zx+s*83.+g.y*3.))-.5)*min(iS.x,iS.y)*(iS.w<.5?.35:.6);}
 vQ=position*iS.xyz;vS=iS.xyz;vK=vec2(iS.w,s);vN=yaw(normal,iP.w);if(iS.w<.5){float a=(s-.5)*1.1;p.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xy;}vW=iP.xyz+yaw(p,iP.w);bool off=uCutOn>.5&&iP.x-(iS.w<.5?0.:max(iS.x,iS.z)*.7)>CUT-1.5;gl_Position=off?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(vW,1.);}`,
`varying vec3 vW,vQ;flat varying vec3 vN,vS;flat varying vec2 vK;void main(){if(uCutOn>.5&&vW.x>CUT)discard;if(uPass>.5){gl_FragColor=vec4(1.);return;}
 vec3 n=vN;float k=vK.x,s=vK.y;bool up=n.y>.5;vec2 u=up?vW.xz:vec2(abs(n.x)>abs(n.z)?vW.z:vW.x,vW.y);vec4 t=relief(u*.10+s),t2=relief(u*.5);float px=max(length(dFdx(vW)),length(dFdy(vW)));vec3 A;float ao=1.;
 if(k<.5)A=mix(baked(s),vec3(.52,.40,.265),.45)*(.6+.7*t2.a);
 else if(k<1.5){A=mix(vec3(.40,.295,.180),vec3(.55,.43,.285),s)*(.66+.5*t.a)*(.85+.25*t2.a);vec3 q=vQ;vec2 e=vS.xz*.5-abs(q.xz);
  if(up){float rim=min(e.x,e.y);A*=rim<1.1?1.06:.84;ao*=mix(.62,1.,smoothstep(1.1,5.,rim)+step(rim,1.1));}
  else{bool X=vS.x*.5-abs(q.x)<.01;float a=X?q.z:q.x,w=X?vS.z:vS.x;float dr=step(abs(a-(s-.5)*w*.4),1.7)*step(q.y,7.6)*step(.45,fract(s*17.+(X?.3:0.)+sign(X?q.x:q.z)*.21));float c=floor(a/9.),wn=step(abs(fract(a/9.)-.5),.055)*step(abs(q.y-vS.y*.72),.8)*step(.55,h1(vec2(c,s*91.)));A*=1.-.88*max(dr,wn);ao*=mix(.55,1.,smoothstep(0.,8.,q.y));}}
 else if(k<2.5){A=vec3(.55,.42,.275)*(.72+.5*t.a)*(.85+.25*t2.a);if(!up){float b=fract(u.x/17.);A*=.90+.10*smoothstep(.0,.03,b)*smoothstep(.45,.42,b);A*=1.-.35*smoothstep(.035,.0,abs(b-.45));ao*=mix(.6,1.,smoothstep(0.,6.,vQ.y));}}
 else{A=mix(vec3(.42,.31,.20),vec3(.55,.42,.28),s)*(.6+.7*t.a);float id;vec4 b=wall(u,id);A*=mix(1.,(.45+.7*smoothstep(.2,.7,b.b))*(.8+.4*id)*b.a,clamp(1.6-px*2.2,0.,1.));}
 vec2 d=(t.rg*2.-1.)*.35+(t2.rg*2.-1.)*.3;vec3 N=normalize(n+(up?vec3(d.x,0.,d.y):abs(n.x)>abs(n.z)?vec3(0.,d.y,d.x):vec3(d,0.)));
 vec3 C=light(A,vW,N,ao*nook(vW,n),sunlit(vW,n));gl_FragColor=vec4(air(C*(uCutOn>.5?uDim:1.),vW),1.);}`);
/* Blender에서 만든 집. aH: 재질(0 벽, 1 지붕과 뜰, 2 문 안쪽, 3 나무, 4 거적), 구운 하늘빛 */
const houseM = mat(`attribute vec4 iP,iS;attribute vec2 aH;varying vec3 vW,vN;varying float vA;flat varying vec2 vK;${YAW}void main(){vK=vec2(aH.x,h1(iP.xz*.13));vA=aH.y;vN=yaw(normal/iS.xyz,iP.w);vW=iP.xyz+yaw(position*iS.xyz,iP.w);bool off=uCutOn>.5&&iP.x+max(iS.x,iS.z)*.7>CUT-1.5&&abs(iP.z)<1500.;gl_Position=off?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(vW,1.);}`,
`varying vec3 vW,vN;varying float vA;flat varying vec2 vK;void main(){if(uPass>.5){gl_FragColor=vec4(1.);return;}
 vec3 n=normalize(vN),an=abs(n);bool up=an.y>.6,X=an.x>an.z;vec2 u=up?vW.xz:X?vW.zy:vW.xy;float s=vK.y,M=vK.x;if(M>1.5&&M<2.5){gl_FragColor=vec4(air(vec3(.030,.021,.015),vW),1.);return;}
 vec4 t=texture2D(tM,u*.085+s),t2=texture2D(tM,u*.31+s*3.),t3=relief(u*.021+s);vec3 A=mix(vec3(.405,.295,.185),vec3(.575,.455,.310),fract(s*3.3))*(.50+1.0*t.a)*(.74+.52*t3.a);vec2 d=(t.rg*2.-1.)*.9+(t2.rg*2.-1.)*.6;
 if(M<.5){float w=vW.y;float bare=smoothstep(.60,.72,t3.a*.55+t.a*.45);if(!up){float id;vec4 b=wall(u,id);float px=max(length(dFdx(vW)),length(dFdy(vW))),k=bare*clamp(1.3-px*2.5,0.,1.);A=mix(A,mix(vec3(.30,.215,.135),vec3(.44,.33,.215),id)*(.45+.75*b.b)*b.a,k*.85);d+=(b.rg*2.-1.)*1.2*k;A*=1.-.20*smoothstep(.45,.75,ns(vec2(u.x*.55,u.y*.05)+s*9.));}}
 else if(M<1.5)A*=mix(vec3(.90,.88,.84),vec3(1.06,1.03,.98),t3.a);
 else if(M<3.5)A=vec3(.17,.110,.062)*(.6+.8*t.a);
 else{float g=abs(fract(u.x/.30)-.5)*2.;A=mix(vec3(.26,.185,.090),vec3(.47,.36,.20),g*.6+t.a*.4);}
 vec3 N=normalize(n+(up?vec3(d.x,0.,d.y):X?vec3(0.,d.y,d.x):vec3(d.x,d.y,0.))*.5);gl_FragColor=vec4(air(light(A,vW,N,vA*mix(1.,nook(vW,n),.35),sunlit(vW,n))*(uCutOn>.5?uDim:1.),vW),1.);}`);
/* 가까운 대추야자. aH: 줄기 0, 잎 1, 열매 2 */
const datePalmM = mat(`attribute vec4 iP,iS;attribute vec2 aH;varying vec3 vW,vN;varying vec2 vA;flat varying float vS;${YAW}void main(){vA=aH;vS=iS.w;vN=yaw(normal,iP.w);vW=iP.xyz+yaw(position*iS.xyz,iP.w);gl_Position=uCutOn>.5&&iP.x>CUT-16.&&abs(iP.z)<1500.?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(vW,1.);}`,
`varying vec3 vW,vN;varying vec2 vA;flat varying float vS;void main(){if(uPass>.5){gl_FragColor=vec4(1.);return;}vec3 N=normalize(vN);bool lf=vA.x>.5&&vA.x<1.5;if(lf&&!gl_FrontFacing)N=-N;vec4 t=relief(vec2(vW.x+vW.z,vW.y)*.3);vec3 A=vA.x<.5?mix(vec3(.17,.125,.085),vec3(.34,.265,.185),t.a):lf?mix(vec3(.085,.125,.040),vec3(.205,.245,.090),clamp(vS*.6+t.a*.4,0.,1.)):vec3(.30,.13,.035);
 float sh=sunlit(vW,N);vec3 C=light(A,vW,N,vA.y*.9+.05,sh);if(lf)C+=A*vec3(1.15,1.2,.45)*SUNC*sh*.38*max(-dot(N,uSun),0.);gl_FragColor=vec4(air(C,vW),1.);}`, { side: T.DoubleSide });
const ancient = new T.Group(), modern = new T.Group(); scene.add(ancient, modern);
{
  const hs = Array.from({ length: 4 }, () => []), w = [], W = (x0, x1, z0, z1, h) => w.push([(x0 + x1) / 2, -.3, (z0 + z1) / 2, 0, x1 - x0, h, z1 - z0, 2]);   // 성역을 두른 담장
  const X = 214, Z0 = -322, Z1 = 168, t = 11, h = 15; W(-X, X, Z1, Z1 + t, h); W(-X - t, -X, Z0, Z1 + t, h); W(X, X + t, Z0, Z1 + t, h); W(-X, -20, Z0 - t, Z0, h); W(20, X, Z0 - t, Z0, h); for (const g of [-1, 1]) W(g * 29 - 11, g * 29 + 11, Z0 - t - 5, Z0 + 5, 25);
  const inside = (x, z) => x > -X - 34 && x < X + 34 && z > Z0 - 40 && z < Z1 + 34, river = (x, z) => (z - x) * .7071 > 1180, trees = [];
  const ST = small ? 58 : 47;
  for (let i = -24; i <= 24; i++) for (let j = -24; j <= 24; j++) {   // 길을 사이에 둔 집들. 멀어질수록 드물다
    const a = .30, gx = i * ST + (rnd() - .5) * 15, gz = j * ST + (rnd() - .5) * 15, x = gx * Math.cos(a) - gz * Math.sin(a), z = gx * Math.sin(a) + gz * Math.cos(a) - 60, d = far1(x, z);
    if (inside(x, z) || river(x + 30, z - 30) || d > 1120) continue; const p = 1 - smooth(480, 1120, d); if (i % 6 === 0 || j % 7 === 0) { if (rnd() < .10) trees.push([x, z]); continue; }
    if (rnd() < p * .95) { const y = terr(x, z) - .6, q = 26 + rnd() * 18, r = 26 + rnd() * 18, hh = 13 + rnd() * 7, th = -a + (rnd() - .5) * .10; const near = !small && d < 760, up = rnd() < .45; if (near) hs[(up ? 2 : 0) + (rnd() < .6 ? 1 : 0)].push([x, y + .5, z, th + (rnd() < .5 ? 0 : Math.PI), q, hh, r, 1]); else w.push([x, y, z, th, q, hh, r, 1]); if (up && !near) w.push([x + (rnd() - .5) * 9, y, z + (rnd() - .5) * 9, th, q * .52, hh + 10 + rnd() * 5, r * .55, 1]); if (rnd() < .13) trees.push([x + 24, z + 5]); } else if (rnd() < .30) trees.push([x, z]);
  }
  for (let i = 0; i < (small ? 160 : 420); i++) { const a = rnd() * 6.283, d = 760 + 1300 * rnd(), x = Math.cos(a) * d, z = Math.sin(a) * d; if (!river(x + 40, z - 40)) for (let k = 1 + rnd() * 4 | 0; k--;) trees.push([x + rnd() * 40, z + rnd() * 40]); }
  for (const g of [-1, 1]) for (let k = 0; k < 5; k++) trees.push([g * (140 + rnd() * 5), 60 + k * 21]);
  inst(unit, boxM, w, ancient); hs.forEach((h, k) => h.length && inst(VILLAGE.house(T, k), houseM, h, ancient));
  // 대추야자: 줄기와 휘어진 잎
  const v = [], nr = [], c = [], tri = (a, b, e, ca, cb, ce) => { const A = new T.Vector3(...a), n = new T.Vector3(...b).sub(A).cross(new T.Vector3(...e).sub(A)).normalize(); for (const q of [a, b, e]) v.push(...q); for (let i = 0; i < 3; i++) nr.push(n.x, n.y, n.z); c.push(...ca, ...cb, ...ce); };
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283, b = (i + 1) / 6 * 6.283, P = (t, r, y) => [Math.cos(t) * r + .03 * Math.sin(y * 2.4), y, Math.sin(t) * r], T0 = [0, 0, 0], q = [P(a, .026, 0), P(b, .026, 0), P(b, .017, .84), P(a, .017, .84)]; tri(q[0], q[2], q[1], T0, T0, T0); tri(q[0], q[3], q[2], T0, T0, T0); }
  for (let i = 0; i < (small ? 14 : 22); i++) { const a = i * 2.39996, up = .30 - .62 * (i / 22), L = .30 + .05 * h2(i, 4), sx = Math.cos(a), sz = Math.sin(a); let p0 = null; for (let k = 0; k <= 5; k++) { const s = k / 5, r = L * s * (1 - .16 * s), y = .845 + L * (up * 1.5 * s + .42 * s - 1.05 * s * s), wd = .046 * Math.sin(Math.PI * Math.min(1, s * .9 + .1)) + .003, p = [[sx * r - sz * wd + .02, y - wd * .5, sz * r + sx * wd], [sx * r + .02, y, sz * r], [sx * r + sz * wd + .02, y - wd * .5, sz * r - sx * wd]]; if (p0) for (const e of [0, 1]) { const C = (g, j) => [1, k - 1 + g, Math.abs(j - 1)]; tri(p0[e], p[e], p[e + 1], C(0, e), C(1, e), C(1, e + 1)); tri(p0[e], p[e + 1], p0[e + 1], C(0, e), C(1, e + 1), C(0, e + 1)); } p0 = p; } }
  const g = new T.BufferGeometry(); for (const [k, a] of [['position', v], ['normal', nr], ['aC', c]]) g.setAttribute(k, new T.Float32BufferAttribute(a, 3));
  const palmM = mat(`attribute vec3 aC;attribute vec4 iP,iS;varying vec3 vW,vC;varying vec3 vN;flat varying float vS;${YAW}void main(){vC=aC;vS=iS.w;vec3 p=position*iS.xyz;vN=yaw(normal,iP.w);vW=iP.xyz+yaw(p,iP.w);gl_Position=uCutOn>.5&&iP.x>CUT-16.?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(vW,1.);}`,
  `varying vec3 vW,vC,vN;flat varying float vS;void main(){if(vC.x>.5&&vC.z>.12&&fract(vC.y*4.-vC.z*1.3)>.72)discard;if(uPass>.5){gl_FragColor=vec4(1.);return;}vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;vec3 A=vC.x<.5?vec3(.27,.20,.13)*(.7+.5*step(.5,fract(vW.y*.7))):mix(vec3(.105,.150,.045),vec3(.215,.250,.085),vS)*(.75+.5*vC.y/5.);
   float l=dot(N,uSun);vec3 C=light(A,vW,N,vC.x>.5?.62:.8,sunlit(vW,N));if(vC.x>.5)C+=A*SUNC*vec3(.9,1.1,.4)*max(-l,0.)*.35;gl_FragColor=vec4(air(C,vW),1.);}`, { side: T.DoubleSide });
  if (!small) for (const k of [0, 1]) inst(VILLAGE.palm(T, k), datePalmM, trees.filter(([x, z], i) => far1(x, z) < 520 && i % 2 === k).map(([x, z]) => { const v = 4.6 + rnd() * 2.6; return [x, terr(x, z) - .3, z, rnd() * 6.3, v, v, v, rnd()]; }), ancient);
  inst(g, palmM, trees.filter(([x, z]) => small || far1(x, z) >= 520).map(([x, z]) => { const s = 38 + rnd() * 24; return [x, terr(x, z) - .3, z, rnd() * 6.3, s, s, s, rnd()]; }), ancient);
  // 계단을 오르는 사람들과 뜰의 사람들: 크기를 가늠하게 한다
  const crowd = n => { const d = PEOPLE[n], U8 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0)), p = new Uint16Array(U8(d.p).buffer), a = new Float32Array(p.length), c = new Float32Array(p.length), m = U8(d.m); for (let i = 0; i < p.length; i++) a[i] = p[i] / 40000 - (i % 3 === 1 ? 0 : .5); m.forEach((v, i) => c[i * 3] = v); const g = new T.BufferGeometry(); g.setIndex(new T.BufferAttribute(new Uint16Array(U8(d.i).buffer), 1)); g.setAttribute('position', new T.BufferAttribute(a, 3)); g.setAttribute('normal', new T.BufferAttribute(new Int8Array(U8(d.v).buffer), 3, true)); g.setAttribute('aC', new T.BufferAttribute(c, 3)); return g; };
  const men = [], man = (x, y, z, r) => men.push([x, y, z, r, 6.7, 6.7 * (.95 + .1 * rnd()), 6.7, rnd()]);
  for (let i = 0; i < 19; i++) { const k = 6 + i * 4 + (rnd() * 2 | 0), g = i % 2 ? 1 : -1; man(g * 3 + rnd() - .5, (k + 1) * .48, B.FRONT + (k + .5) * 1.12, 0); }
  for (const g of [-1, 1]) for (let i = 0; i < 7; i++) { const k = 8 + i * 7; man(g * (4 * 31.6 - (k + .5) * 1.12), (k + 1) * .48, -90 + rnd() * 4, 1.57); }
  for (let i = 0; i < 46; i++) { const x = (rnd() - .5) * 260, z = -300 + rnd() * 78; if (Math.abs(x) < 128) man(x * (i % 3 ? .35 : 1), 0, z, rnd() * 6); } for (const [x, z] of [[-60, -66], [-52, -64], [70, -68], [96, 20], [-98, 30]]) man(x, 44, z, rnd() * 6); for (const [x, z] of [[-30, -44], [36, -46], [55, 10]]) man(x, 66.8, z, 1);
  const menM = mat(`attribute vec3 aC;attribute vec4 iP,iS;varying vec3 vW,vN;varying float vC;flat varying float vS;${YAW}void main(){vC=aC.x;vS=iS.w;vN=yaw(normal,iP.w);vW=iP.xyz+yaw(position*iS.xyz,iP.w);gl_Position=uCutOn>.5?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(vW,1.);}`,
  'varying vec3 vW,vN;varying float vC;flat varying float vS;void main(){if(uPass>.5){gl_FragColor=vec4(1.);return;}vec3 N=normalize(vN),A=vC>1.5?vec3(.035,.026,.020):vC>.5?mix(vec3(.25,.135,.080),vec3(.34,.20,.125),vS):vS<.6?vec3(.62,.555,.44):vS<.8?vec3(.46,.32,.19):vec3(.42,.17,.10);gl_FragColor=vec4(air(light(A,vW,N,.7+.3*smoothstep(0.,1.,vW.y),sunlit(vW,N)),vW),1.);}', { side: T.DoubleSide });
  ['kilt', 'robe', 'kilt', 'maid'].forEach((n, i) => inst(crowd(n), menM, men.filter((_, j) => j % 4 === i), ancient));
}
{
  const w = [], brk = (x, y, z, k) => w.push([x, y - .12 * k, z, rnd() * 6.3, k * (.9 + .5 * rnd()), k * (.3 + .3 * rnd()), k * (.7 + .6 * rnd()), 0]);
  for (let i = small ? 700 : 2600; i--;) { const s = rnd(), t = Math.pow(rnd(), 1.7), k = .5 + 1.1 * Math.pow(rnd(), 3); let x, z; if (s < .35) { x = (rnd() - .5) * 2 * (HX + 20); z = HZ + 1 + t * 34; } else if (s < .8) { x = (s < .57 ? 1 : -1) * (HX + 1 + t * 34); z = (rnd() - .5) * 2 * HZ; } else { x = (rnd() - .5) * 230; z = -138 - t * 90; if (Math.abs(x) < 14) continue; } brk(x, 0, z, k); }
  const inside = (x, z) => Math.abs(x) < 165 && z > -262 && z < 118;
  for (let i = 0; i < 46; i++) {   // 발굴로 드러난 옛 건물의 벽 밑동
    const a = rnd() * 6.283, d = 250 + 420 * rnd(), cx = Math.cos(a) * d, cz = Math.sin(a) * d - 60, q = 26 + rnd() * 40, r = 26 + rnd() * 40, th = .3; if (inside(cx - q, cz) || inside(cx + q, cz) || inside(cx, cz + r) || inside(cx, cz - r)) continue;
    for (const [ux, uz, l, s] of [[0, r / 2, q, 0], [0, -r / 2, q, 0], [q / 2, 0, r, 1], [-q / 2, 0, r, 1], [rnd() * q * .3, 0, r, 1]]) for (let k = 0; k < 4; k++) { const u = (k + .5) / 4 * l - l / 2, x0 = s ? ux : u, z0 = s ? u : uz, x = cx + x0 * Math.cos(th) + z0 * Math.sin(th), z = cz - x0 * Math.sin(th) + z0 * Math.cos(th); if (rnd() < .86) w.push([x, terr(x, z) - .8, z, th, s ? 4.4 : l / 4 + .6, 1.6 + 4.6 * rnd() * rnd(), s ? l / 4 + .6 : 4.4, 3]); }
  }
  inst(unit, boxM, w, modern);
}

/* ───────── 땅과 하늘 ───────── */
{
  const A = small ? 160 : 256, R = small ? 130 : 220, v = [], ix = [];
  for (let i = 0; i <= R; i++) { const r = 6 * Math.pow(9000 / 6, i / R) - 6; for (let j = 0; j < A; j++) { const a = j / A * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r; v.push(x, terr(x, z), z); } }
  for (let i = 0; i < R; i++) for (let j = 0; j < A; j++) { const a = i * A + j, b = i * A + (j + 1) % A; ix.push(a, b, a + A, b, b + A, a + A); }
  const g = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals();
  var ground = add(g, mat('varying vec3 vW,vG;void main(){vW=position;vG=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', `varying vec3 vW,vG;void main(){if(uCutOn>.5&&vW.x>CUT-.05)discard;
 vec3 G=normalize(vG);G*=sign(G.y);vec2 p=vW.xz;float px=max(length(dFdx(vW)),length(dFdy(vW))),dc=length(p+vec2(0.,60.));
 vec4 a=texture2D(tD,p*.071),b=texture2D(tD,mat2(.8,.6,-.6,.8)*p*.0135+.3),c=texture2D(tD,mat2(.6,-.8,.8,.6)*p*.0021+.7),r=relief(p*.045);
 vec3 S=mix(vec3(.40,.300,.188),vec3(.545,.430,.285),smoothstep(.3,.7,c.a))*(.62+.76*a.a)*(.60+.80*b.a);vec2 n=(a.rg*2.-1.)*.55+(b.rg*2.-1.)*.55+(c.rg*2.-1.)*.35;float ao=1.,wet=0.;
 if(uCased>.5){
  bool in_=abs(p.x)<214.&&p.y>-322.&&p.y<168.;S=mix(S,vec3(.53,.41,.27)*(.75+.5*b.a)*(.8+.3*a.a),.55);n*=.6;
  if(in_){float id;vec4 k=pave(p,id);float f1=clamp(1.3-px*1.1,0.,1.),w=smoothstep(.36,.46,r.a+.12);S=mix(S,mix(vec3(.515,.335,.205),baked(id),f1*.8)*(.74+.40*b.a)*(.78+.36*a.a)*mix(1.,(.5+.6*smoothstep(.25,.6,k.b))*k.a,f1),w*.72);n=mix(n,(k.rg*2.-1.)*1.3,w*.7*f1);}
  float g2=smoothstep(620.,1000.,dc+120.*(ns(p*.006)-.5));   // 도시 밖의 밭과 물길
  if(g2>0.){vec2 q=mat2(.955,.296,-.296,.955)*p,ce=floor(q/vec2(150.,64.)),e=abs(fract(q/vec2(150.,64.))-.5);float s=h1(ce),row=.5+.5*sin(q.y*1.1)*clamp(1.-px*.6,0.,1.);
   vec3 K=s<.62?mix(vec3(.135,.190,.052),vec3(.285,.300,.100),fract(s*7.))*(.65+.5*b.a+.25*row):vec3(.38,.29,.18)*(.6+.6*b.a);float bank=smoothstep(.455,.485,max(e.x-.02,e.y-.02));K=mix(K,vec3(.30,.27,.14),bank);S=mix(S,K,g2*(1.-smoothstep(3600.,6500.,dc)));}
  float rv=dot(p,vec2(-.7071,.7071))-1500.-90.*sin(dot(p,vec2(.7071,.7071))*.0021);wet=smoothstep(170.,158.,abs(rv));S=mix(S,S*vec3(.55,.62,.40),smoothstep(250.,160.,abs(rv))*(1.-wet));
 }else{float cr=smoothstep(.55,.72,c.b+.2*b.a);S=mix(S,vec3(.60,.50,.37)*(.7+.5*a.a),cr*.5);}
 S*=.82+.36*smoothstep(.35,.65,texture2D(tS,p*.0017+.2).a);ao*=nook(vW,G)*(.75+.35*a.b);vec3 N=normalize(G+vec3(n.x,0.,n.y)*.55);vec3 C=light(S,vW,N,ao,sunlit(vW,G));
 if(wet>0.){vec3 V=normalize(uCam-vW);vec2 fw=vec2(dot(p,vec2(-.7071,.7071))-90.*sin(dot(p,vec2(.7071,.7071))*.0021)-1500.,dot(p,vec2(.7071,.7071)));fw.y+=80.*(1.-fw.x*fw.x/28900.);float ca=clamp(1.6-px*.12,.12,1.);vec3 W=normalize(vec3((ns(fw*vec2(.30,.13))-.5)*.055*ca+(ns(fw*vec2(.09,.035))-.5)*.04,1.,(ns(fw*vec2(.30,.13)+7.)-.5)*.055*ca)),Rf=reflect(-V,W);Rf.y=abs(Rf.y);vec4 kc=cloud(Rf);C=mix(C,mix(vec3(.10,.115,.075),(sky(Rf)*(1.-kc.a)+kc.rgb)*.85,.05+.90*pow(1.-max(dot(W,V),0.),5.)),wet);}
 gl_FragColor=vec4(air(C,vW),1.);}`, { side: T.DoubleSide }));
}
/* 하늘: 높이 뜬 새털구름 위에, 부피를 따라가며 셈한 뭉게구름을 얹는다 */
const dome = add(new T.SphereGeometry(8800, 48, 32), mat('varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+uCam,1.);}', AIR.dome, { side: T.BackSide, depthWrite: false })); dome.renderOrder = 1;   // 다른 것을 다 그린 뒤 남은 자리만 칠한다
const clouds = AIR.clouds({ T, gl, U, LIB, small, seed: 4.7, cover: 0.62 });

/* ───────── 자른 면 ───────── */
const section = new T.Group(); scene.add(section);
const mw = small ? 2048 : 4096, mh = Math.round(mw * (mb.y1 - mb.y0) / (mb.z1 - mb.z0));
const masks = [false, true].map(now => {   // 빨강: 몸체, 초록: 구운 벽돌
  const cv = document.createElement('canvas'), S = B.section(now), K = B.K; cv.width = mw; cv.height = mh; const c = cv.getContext('2d'); c.fillRect(0, 0, mw, mh);
  for (const [k, col] of [['solid', '#f00'], ['brick', '#ff0'], ['mud', '#f00'], ['hole', '#000']]) for (const p of S[k]) { c.fillStyle = col; c.beginPath(); p.forEach(([z, y], i) => c[i ? 'lineTo' : 'moveTo']((z * K - mb.z0) / (mb.z1 - mb.z0) * mw, (mb.y1 - y * K) / (mb.y1 - mb.y0) * mh)); c.fill(); }
  const t = new T.CanvasTexture(cv); t.minFilter = t.magFilter = T.LinearFilter; t.generateMipmaps = false; return t;
});
U.uMask.value = masks[0];
{
  const x = CUT - .03, g = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute([x, 0, mb.z0, x, 0, mb.z1, x, mb.y1, mb.z1, x, 0, mb.z0, x, mb.y1, mb.z1, x, mb.y1, mb.z0], 3));
  add(g, mat(FLATV, `varying vec3 vW;void main(){vec4 m=textureLod(uMask,mq(vW.zy),0.);if(m.r<.5)discard;if(uPass>.5){gl_FragColor=vec4(1.);return;}
 vec2 u=vW.zy;float px=max(length(dFdx(vW)),length(dFdy(vW))),bk=step(.5,m.g);vec4 t=relief(u*.19),t2=relief(u*.7),t3=relief(u*.025+.4);vec3 A;vec2 d=(t.rg*2.-1.)*.55+(t2.rg*2.-1.)*.5;float ao=.75+.3*t.b;
 if(bk>.5){float id;vec4 b=wall(u,id);float k=clamp(1.5-px*2.4,0.,1.);d+=(b.rg*2.-1.)*1.6*k;ao*=mix(1.,b.a,k*.8);A=mix(vec3(.55,.335,.195),baked(id)*vec3(1.08,1.,.95),k)*(.70+.5*t.a)*(.80+.34*t3.a);A=mix(A,vec3(.045,.036,.030),(1.-smoothstep(.32,.54,b.b))*k*.88);A=mix(A*.90,A,k);}
 else{float id;vec4 b=wall(u*vec2(1.24,1.2097),id);float k=clamp(1.5-px*2.6,0.,1.),y=ns(vec2(u.x*.02,floor(u.y/2.4)));A=mix(vec3(.40,.315,.205),vec3(.50,.40,.265),mix(.5,id,k))*(.62+.62*t.a)*(.78+.40*t3.a)*(.86+.24*y);A=mix(A,vec3(.55,.46,.33)*(.7+.5*t2.a),(1.-smoothstep(.32,.54,b.b))*k*.55);d+=(b.rg*2.-1.)*1.2*k;ao*=mix(1.,b.a,k*.7);}
 vec3 N=normalize(vec3(1.,d.y*.6,d.x*.6));vec3 C=light(A,vW,N,ao,sunlit(vW,vec3(1.,0.,0.)))*uDim;gl_FragColor=vec4(air(C,vW),1.);}`, { side: T.DoubleSide }), section);
  // 땅속: 강이 쌓은 흙 층
  const nz = small ? 240 : 420, ny = 60, v = [], ix = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nz; i++) { const s = i / nz * 2 - 1, z = 1400 * Math.sign(s) * Math.pow(Math.abs(s), 1.7) - 30, top = terr(CUT, z) + .04, y = top - 300 * Math.pow(j / ny, 1.7); v.push(x - .04, y, z); }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nz; i++) { const a = j * (nz + 1) + i; ix.push(a, a + 1, a + nz + 1, a + 1, a + nz + 2, a + nz + 1); }
  const e = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(v, 3)); e.setIndex(ix);
  add(e, mat(FLATV, `varying vec3 vW;void main(){if(uPass>.5){gl_FragColor=vec4(1.);return;}vec2 p=vW.zy;float w=p.y+2.2*ns(vec2(p.x*.012,2.))+.6*ns(vec2(p.x*.07,5.)),l=ns(vec2(w*.34,3.)),l2=ns(vec2(w*1.5,8.));vec4 t=relief(vec2(p.x*.05,w*.11)),t2=relief(p*.31),t3=relief(vec2(p.x*.011,w*.03)+.4);
 vec3 A=mix(vec3(.27,.200,.130),vec3(.46,.360,.235),smoothstep(.25,.75,l*.6+l2*.4))*(.66+.66*t.a)*(.78+.4*t2.b)*(.78+.44*t3.a);vec2 d=(t.rg*2.-1.)*.8+(t2.rg*2.-1.)*.5;vec3 N=normalize(vec3(1.,d.y,d.x));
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

/* ───────── 그림자 지도와 높이 지도: 빛과 형태가 바뀔 때만 다시 그린다 ───────── */
const depthRT = s => { const r = new T.WebGLRenderTarget(s, s, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false }); r.depthTexture = new T.DepthTexture(s, s, T.UnsignedIntType); return r; };
const SM = small ? 2048 : 4096, sunCam = new T.OrthographicCamera(-215, 215, 215, -215, 50, 900), sunFar = new T.OrthographicCamera(-1150, 1150, 1150, -1150, 100, 4200), topCam = new T.OrthographicCamera(-262, 262, 262, -262, 10, 180);
const shRT = depthRT(SM), shRT2 = depthRT(small ? 1024 : 2048), hmRT = depthRT(small ? 768 : 1536); U.uShT.value = 1 / SM;
topCam.position.set(0, 160, -78); topCam.up.set(0, 0, -1); topCam.lookAt(0, 0, -78);

function shadows() {
  const at = new T.Vector3(0, 34, -56); sunCam.position.copy(U.uSun.value).multiplyScalar(480).add(at); sunCam.lookAt(at); sunFar.position.copy(U.uSun.value).multiplyScalar(2200); sunFar.lookAt(0, 0, 0);
  const see = [ground, dome, marks].map(o => [o, o.visible]); see.forEach(([o]) => o.visible = false); U.uSh.value = U.uSh2.value = U.uHm.value = dummy; U.uPass.value = 1; gl.setClearColor(0xffffff, 1);
  for (const [rt, c, m] of [[shRT, sunCam, U.uShM], [shRT2, sunFar, U.uShM2], [hmRT, topCam, U.uHmM]]) { c.updateMatrixWorld(); c.updateProjectionMatrix(); m.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); gl.setRenderTarget(rt); gl.clear(); gl.render(scene, c); }
  U.uPass.value = 0; U.uSh.value = shRT.depthTexture; U.uSh2.value = shRT2.depthTexture; U.uHm.value = hmRT.depthTexture; see.forEach(([o, v]) => o.visible = v); shDirty = false;
}

/* ───────── 화면: HDR → 누적 → 빛번짐, 필름 색조 ─────────
   깨진 화소(NaN·Inf)는 누적 혼합을 타고 번져 화면을 검게 굳힌다. 누적에 넣기 전에 둘레 화소로 메우고, 새로 겹치기 시작할 때마다 누적을 비운다 */
const hdr = new T.WebGLMultisampleRenderTarget(4, 4, { type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.NearestFilter, magFilter: T.NearestFilter, stencilBuffer: true }); hdr.samples = 4;   // 스텐실을 켜야 깊이가 24비트가 된다
const acc = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true, depthBuffer: false });
const mixU = { t: { value: hdr.texture }, k: F(1) }, toAcc = pass(new T.ShaderMaterial({ uniforms: mixU, vertexShader: quadV, fragmentShader: 'varying vec2 v;uniform sampler2D t;uniform float k;bool bad(vec3 c){return !(c.r+c.g+c.b>=-1.&&c.r+c.g+c.b<1e5)||any(isnan(c))||any(isinf(c));}void main(){vec3 c=texture2D(t,v).rgb;if(bad(c)){c=vec3(0.);float n=0.;for(int i=0;i<8;i++){float a=float(i)*.7854;vec3 q=texelFetch(t,ivec2(gl_FragCoord.xy)+ivec2(round(vec2(cos(a),sin(a))*2.)),0).rgb;if(!bad(q)){c+=q;n++;}}c/=max(n,1.);}gl_FragColor=vec4(min(c,vec3(12.)),k);}', transparent: true, depthTest: false, depthWrite: false }), acc);
const outU = { t: { value: acc.texture }, uS: { value: new T.Vector2(1, 1) }, uE: F(.62) };
const out = pass(new T.ShaderMaterial({ uniforms: outU, vertexShader: quadV, depthTest: false, depthWrite: false, fragmentShader: `varying vec2 v;uniform sampler2D t;uniform vec2 uS;uniform float uE;
vec3 L(vec2 p,float l){vec2 e=exp2(l)/uS*.5;return .25*(textureLod(t,p+e,l).rgb+textureLod(t,p-e,l).rgb+textureLod(t,p+vec2(e.x,-e.y),l).rgb+textureLod(t,p+vec2(-e.x,e.y),l).rgb);}
vec3 film(vec3 x){x=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*x;vec3 a=x*(x+.0245786)-.000090537,b=x*(.983729*x+.4329510)+.238081;x=a/b;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*x,0.,1.);}
void main(){vec3 c=textureLod(t,v,0.).rgb,b=(L(v,2.)+L(v,4.)+L(v,6.))/3.;vec3 s=textureLod(t,v+vec2(1.,0.)/uS,0.).rgb+textureLod(t,v-vec2(1.,0.)/uS,0.).rgb+textureLod(t,v+vec2(0.,1.)/uS,0.).rgb+textureLod(t,v-vec2(0.,1.)/uS,0.).rgb;
c=max(c+(c-s*.25)*.22,0.);c=mix(c,b,.07);c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,1.06);c=film(c*uE*1.42);c=mix(12.92*c,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));c=mix(c,c*c*(3.-2.*c),.24);{float l=dot(c,vec3(.2126,.7152,.0722));c+=mix(vec3(-.012,.003,.014),vec3(.014,.004,-.014),smoothstep(.12,.72,l))*smoothstep(0.,.08,l);}vec2 q=v-.5;c*=1.-.28*dot(q,q);
c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5)-.5)/255.;gl_FragColor=vec4(c,1.);}` }));

let n = 0, key = ''; const halton = (i, b) => { let r = 0, k = 1; while (i > 0) { k /= b; r += k * (i % b); i = i / b | 0; } return r; };
const api = {
  U, scene, partIx, get body() { return was.visible ? was : is; }, MAX: 32,
  set(cut, cased) { U.uCutOn.value = cut ? 1 : 0; U.uCased.value = cased ? 1 : 0; U.uSun.value.copy(SUN[cut ? 1 : 0]); U.uMask.value = masks[cased ? 0 : 1]; section.visible = cut; was.visible = ancient.visible = cased; is.visible = modern.visible = !cased; shDirty = dirty = true; },
  touch() { dirty = true; },
  resize(w, h) { hdr.setSize(w, h); acc.setSize(w, h); outU.uS.value.set(w, h); dirty = true; },
  jitter() { return n ? [halton(n, 2) - .5, halton(n, 3) - .5] : [0, 0]; },   // 다음 장을 그릴 때 옮길 화소
  /* 카메라와 상태가 그대로면 겹치고, 바뀌면 새로 시작한다. 더 겹칠 것이 없으면 false */
  probe(k) { if (clouds()) dirty = true; if (k !== key || dirty) { key = k; dirty = false; n = 0; } return n < api.MAX; },
  draw(target = null) {
    if (n < api.MAX) {
      if (shDirty) shadows(); U.uCam.value.copy(cam.position); U.uFrame.value = n % 32; gl.setRenderTarget(hdr); gl.setClearColor(0, 1); gl.clear(); gl.render(scene, cam); if (!n) { gl.setRenderTarget(acc); gl.clear(); } mixU.k.value = 1 / ++n; toAcc();
    }
    out(target);
  },
  get n() { return n; }
};
api.set(false, true);
return api;
};
