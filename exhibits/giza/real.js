/* 실제 모습의 피라미드: 203단의 돌, 사막, 하늘, 단면과 방.
   돌은 하나하나 인스턴스로 놓고, 석회암·화강암·모래의 결은 시작할 때 GPU에서 한 번 구워 쓴다(tex.js의 스캔 자료, CC0).
   가까운 돌은 Blender에서 깎은 모형(stones.js)으로, 안의 방과 통로는 rooms.js의 입체로 그린다.
   카메라가 멈추면 화소를 조금씩 옮겨 가며 여러 장을 겹쳐 가장자리와 그림자를 곱게 만든다.
   Real(T, gl, cam, B, small) → { U, set, resize, draw, … } */
window.Real = function (T, gl, cam, B, small) {
'use strict';
const HALF = B.HALF, H = B.H, NOW = B.NOW, CUT = B.CUT, mb = B.maskBox, half = B.half;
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
const flatT = new T.DataTexture(new Uint8Array([128, 128, 128, 128]), 1, 1); flatT.needsUpdate = true;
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
const tG = bake(1024, `   // 아스완 붉은 화강암: 장석, 석영, 흑운모
void main(){vec2 w=v+(vec2(pf(v,vec2(20.)),pf(v.yx,vec2(22.)))-.5)*.03;vec3 a=wo(w,34.),b=wo(w+.3,70.),c=wo(w+.6,88.);
 vec3 k=mix(vec3(.46,.20,.135),vec3(.56,.31,.22),a.z);k=mix(k,vec3(.42,.36,.31),step(.60,b.z)*smoothstep(.55,.35,b.x));k=mix(k,vec3(.045,.04,.04),step(.70,c.z)*smoothstep(.62,.40,c.x));
 gl_FragColor=vec4(sqrt(k*(.8+.4*pf(v,vec2(9.)))),pf(v,vec2(50.)));}`);

const scan = (size, a, b, gain, k) => {   // 스캔한 표면을 같은 꼴로 옮긴다: 법선 x·y, 높이, 밝기
  const im = i => { const t = new T.Texture(i); t.flipY = false; t.minFilter = t.magFilter = T.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; return t; }, A = im(a), B = im(b);
  const t = bake(size, `uniform sampler2D A,B;void main(){vec2 u=vec2(v.x,1.-v.y);vec3 a=texture2D(A,u).rgb,b=texture2D(B,u).rgb;gl_FragColor=${gain ? `vec4(clamp((a.rg-.502)*${f(gain)}+.5,0.,1.),a.b,clamp(.5+(dot(b,vec3(.2126,.7152,.0722))-.5)*${f(k)},0.,1.))` : 'vec4(b,1.)'};}`, { A: { value: A }, B: { value: B } }); A.dispose(); B.dispose(); return t;
};

/* ───────── 공통 셰이더 ───────── */
const SUN = [new T.Vector3(.85, .50, -.13).normalize(), new T.Vector3(.60, .60, -.53).normalize()];
const dummy = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); dummy.needsUpdate = true;
const U = {
  ...AIR.uni(T),
  uSun: { value: SUN[0].clone() }, uCam: { value: new T.Vector3() }, tS: { value: flatT }, tD: { value: flatT }, tC: { value: flatT }, tG: { value: tG }, uSh: { value: dummy }, uShM: { value: new T.Matrix4() }, uShT: F(1 / 4096), uSh2: { value: dummy }, uShM2: { value: new T.Matrix4() },
  uPass: F(0), uCutOn: F(0), uCased: F(0), uFrame: F(0), uMask: F(null), uOn: { value: new Float32Array(24).fill(1) }, uDim: F(1), uLW: F(.1)
};
const LIB = `
uniform vec3 uSun,uCam;uniform sampler2D tS,tD,tC,tG,uMask;uniform highp sampler2D uSh,uSh2;uniform mat4 uShM,uShM2;uniform float uShT,uPass,uCutOn,uCased,uFrame,uDim,uLW;uniform float uOn[24];
#define HALF ${f(HALF)}
#define HH ${f(H)}
#define CUT ${f(CUT)}
const vec3 SUNC=vec3(3.45,2.95,2.30),SKYC=vec3(.40,.58,.92),SAND=vec3(.50,.375,.240);
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return ns(p)*.5+ns(p*2.1+7.)*.3+ns(p*4.3+3.)*.2;}
vec3 sky(vec3 d){float m=max(d.y,0.),s=max(dot(d,uSun),0.),e=exp(-m*2.0),s2=s*s,s6=s2*s2*s2,t=s6*s6,u=t*t;vec3 c=mix(vec3(.95,1.02,1.08),vec3(.42,.70,1.12),1.-e*e*e*e);c=mix(c,vec3(.09,.28,.74),1.-e);
 return c+vec3(1.,.80,.52)*(.20*s6+.5*u*u*t)*(1.-.4*m);}
${AIR.lib}vec3 light(vec3 A,vec3 P,vec3 N,float ao,float sh){if(!(dot(N,N)<1e3))N=vec3(0.,1.,0.);if(!(abs(ao)<1e3))ao=.5;float l=max(dot(N,uSun),0.);
 vec3 amb=mix(SAND*vec3(.95,.86,.74),SKYC,N.y*.5+.5)*(.62+.38*max(dot(N,normalize(vec3(uSun.x,0.,uSun.z))),0.));
 return clamp(A*(SUNC*l*sh*mix(1.,ao,.35)+amb*ao*mix(1.45,.56,smoothstep(0.,.35,l*sh))),vec3(0.),vec3(1e3));}   // 그늘은 모래에서 되비친 빛으로 밝힌다
float inMask(vec2 zy){vec2 q=vec2((zy.x-(${f(mb.z0)}))/${f(mb.z1 - mb.z0)},(zy.y-(${f(mb.y0)}))/${f(mb.y1 - mb.y0)});return q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.?step(.5,textureLod(uMask,q,0.).r):0.;}
float inBeam(vec2 zy){vec2 q=vec2((zy.x-(${f(mb.z0)}))/${f(mb.z1 - mb.z0)},(zy.y-(${f(mb.y0)}))/${f(mb.y1 - mb.y0)});return q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.?step(.5,textureLod(uMask,q,0.).g):0.;}
float open(vec2 zy,float l){vec2 q=vec2((zy.x-(${f(mb.z0)}))/${f(mb.z1 - mb.z0)},(zy.y-(${f(mb.y0)}))/${f(mb.y1 - mb.y0)});return textureLod(uMask,q,l).r;}
float rockY(float z){return 5.*smoothstep(80.,30.,abs(z+6.))*(.75+.5*ns(vec2(z*.09,4.)))+(ns(vec2(z*.2,1.))-.5)*1.4*smoothstep(108.,80.,abs(z));}
vec3 limestone(float s,vec4 t,vec3 P){float a=fract(s*7.13),b=fract(s*13.7);vec3 c=mix(vec3(.43,.300,.165),vec3(.58,.445,.275),a);
 c=mix(c,vec3(.41,.350,.265),smoothstep(.66,.95,b)*.85);c=mix(c,vec3(.27,.185,.105),smoothstep(.80,1.,fract(s*3.31))*.75);
 return c*(.34+1.32*t.a)*(.66+.62*t.b);}
vec3 granite(vec2 u,float s){vec3 c=texture2D(tG,u*.55+s).rgb;return c*c*(.85+.3*fract(s*9.1));}
vec4 relief(vec2 u){return texture2D(tS,u);}
`;
const SHADE = AIR.glsl({ k: '.000115', low: '.00014', h: '24.', y: '-42.', reach: '620.', dust: '.00026', s0: 'vec3(0.8822,0.9739,1.0755)', s1: 'vec3(0.2989,0.5278,0.9474)', sun: 'vec3(1.,.80,.52)', lobe: '0.20' }) + `
float ign(){return fract(52.9829189*fract(dot(gl_FragCoord.xy+uFrame*5.588238,vec2(.06711056,.00583715))));}
float sunlit(vec3 P,vec3 N){   // 그림자 지도, 바깥은 사각뿔 그림자를 식으로
 vec4 s=uShM*vec4(P+N*.14,1.);vec3 c=s.xyz*.5+.5;
 if(abs(s.x)<.985&&abs(s.y)<.985&&c.z<.997){float a=ign()*6.2832,r=0.;for(int i=0;i<10;i++){float k=sqrt((float(i)+.5)/10.)*1.9,t=a+float(i)*2.39996;r+=step(c.z-.0004,textureLod(uSh,c.xy+vec2(cos(t),sin(t))*k*uShT,0.).r);}return r*.1;}
 s=uShM2*vec4(P+N*1.3,1.);c=s.xyz*.5+.5;
 if(abs(s.x)<.985&&abs(s.y)<.985&&c.z<.997){float a=ign()*6.2832,r=0.;for(int i=0;i<8;i++){float k=sqrt((float(i)+.5)/8.)*1.7,t=a+float(i)*2.39996;r+=step(c.z-.0009,textureLod(uSh2,c.xy+vec2(cos(t),sin(t))*k/float(textureSize(uSh2,0).x),0.).r);}return r*.125;}
 if(uCutOn>.5||P.y<-20.||length(P.xz)>1500.)return 1.;float t0=0.,t1=1e4;for(int i=0;i<4;i++){vec3 n=i<2?vec3(i==0?.786:-.786,.618,0.):vec3(0.,.618,i==2?.786:-.786);float a=dot(n,uSun),b=.786*(HALF-1.)-dot(n,P);if(a>0.)t1=min(t1,b/a);else t0=max(t0,b/a);}
 return smoothstep(-1.,2.5,t0-t1);}
`;
const mat = (vertexShader, fragmentShader, o) => new T.ShaderMaterial({ uniforms: U, vertexShader: LIB + vertexShader, fragmentShader: LIB + SHADE + fragmentShader, ...o });
const scene = new T.Scene(), add = (g, m, parent = scene) => { const q = new T.Mesh(g, m); q.frustumCulled = false; parent.add(q); return q; };

const terr = (x, z) => { const d = Math.max(Math.abs(x), Math.abs(z)), k = smooth(140, 520, d), k2 = smooth(900, 3800, Math.hypot(x, z)) * smooth(1500, 250, x), c = 1 - .86 * Math.max(GizaSite.calm(x, z, smooth), smooth(430, 760, x)), w = 60 * (fbm(x / 420 + 1.7, z / 420 + 5) - .5); return c * k * ((fbm((x + w) / 210 + 9, (z - w) / 210) - .5) * 26 + (fbm(x / 48, z / 48 + 4) - .5) * 5 - 2) + k2 * (fbm((x + 7 * w) / 900 + 3, (z - 5 * w) / 900) - .35) * 130 - GizaSite.drop(x, z, smooth); };
let shDirty = true, dirty = true;
/* ───────── 돌 ───────── */
const blockV = `attribute vec4 iP,iR,iS;attribute float iA;
#ifdef SCULPT
varying vec3 vG;
float fit(float a,float h0,float h1,float k){float d=h0-abs(a);return sign(a)*(h1-(k*d+(h1-k*h0)*(d/h0)*abs(d/h0)));}   // 모서리의 모양은 그대로 두고 가운데만 늘인다
#else
attribute float iN;
#endif
varying vec3 vW,vQ;flat varying vec3 vN,vS;flat varying vec4 vR;flat varying vec3 vK;flat varying vec2 vP;
vec3 rot(vec3 v,vec4 q){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
void main(){vN=normal;vP=vec2(iP.z,iP.y+iS.y*.5);vS=iS.xyz;vR=iR;vK=vec3(iP.w,iS.w,iA);vec3 s=sign(position-vec3(0.,.5,-.5));
 vec3 j=vec3(h1(s.xy+iS.w*31.+s.z*7.),h1(s.yz+iS.w*57.+s.x*5.),h1(s.zx+iS.w*83.+s.y*3.))-.5;
#ifdef SCULPT
 float k0=min(iS.y,min(iS.x,iS.z)*1.1),mx=fract(iS.w*91.7)>.5?-1.:1.;vec3 q=position-vec3(0.,.5,-.8);q.x*=mx;vec3 p=vec3(fit(q.x,.9,iS.x*.5,k0),fit(q.y,.5,iS.y*.5,k0),fit(q.z,.8,iS.z*.5,k0))*(iP.w>.5&&iP.w<1.5?1.05:1.02)+vec3(0.,.5,-.5)*iS.xyz;vG=normal*vec3(mx,1.,1.);
#else
 vec3 p=position*iS.xyz+j*min(iS.x,iS.y)*(iP.w>1.5&&iP.w<2.5?.40:.17);
#endif
 vQ=p-vec3(0.,.5,-.5)*iS.xyz;vW=iP.xyz+rot(p,iR);
 bool off=uCutOn>.5&&iP.w!=1.&&iP.x+iS.x*.3*abs(rot(vec3(1.,0.,0.),iR).x)>CUT-.2;
#ifndef SCULPT
 off=off||iN>.5;
#endif
 gl_Position=off?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(vW,1.);}`;
const blockF = `
#ifdef SCULPT
varying vec3 vG;
#endif
varying vec3 vW,vQ;flat varying vec3 vN,vS;flat varying vec4 vR;flat varying vec3 vK;flat varying vec2 vP;
vec3 rot(vec3 v,vec4 q){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
void main(){bool cutB=vK.x>.5&&vK.x<1.5;
 if(cutB&&(inMask(vW.zy)>.5||inBeam(vW.zy)>.5||vW.y<rockY(vW.z)))discard;if(uPass>.5){gl_FragColor=vec4(1.);return;}
 float px=max(length(dFdx(vW)),length(dFdy(vW))),sd=vK.y;
#ifdef SCULPT
 vec3 n=normalize(vG),an=abs(n);an=step(max(an.yzx,an.zxy),an);vec3 hs=vS*.5,c=vQ,e=max(hs-abs(c),0.)+an*9.;
#else
 vec3 n=vN,an=abs(n),hs=vS*.5,c=vQ,e=max(hs-abs(c),0.)+an*9.;
#endif

 vec2 u=an.x>.5?c.zy:an.y>.5?c.xz:c.xy,o=vec2(fract(sd*71.3),fract(sd*37.7));vec4 t=relief(u*.27+o),t2=relief(u*1.07+o.yx);
 vec3 A=limestone(sd,t,vW)*mix(vec3(1.),texture2D(tC,u*.27+o).rgb*2.,.75);float gr=0.;
 if(cutB){A=mix(A,A*vec3(1.08,1.02,.90)+.02,.6);}
 float big=relief(vec2(vW.x+vW.z,vW.y*1.3)*.011).a;A*=.52+.92*big;
 if(gr<.5&&!cutB)A=mix(A,vec3(.60,.465,.300)*(.75+.5*t2.a),an.y*step(0.,n.y)*(.35+.35*t.b));   // 디딤면에는 모래가 앉는다
 float wear=mix(.05+.30*(1.-t.b)*(1.-t.b)+.10*t2.a*t2.a,.02,gr);vec3 bev=sign(c)*smoothstep(vec3(wear),vec3(0.),e)*(1.-an);
#ifdef SCULPT
 bev*=.12;
#endif

 vec2 d=((t.rg*2.-1.)*1.55+(t2.rg*2.-1.)*.85)*(gr>.5?.25:1.);
 vec3 N=normalize(n+bev*1.05+(an.x>.5?vec3(0.,d.y,d.x):an.y>.5?vec3(d.x,0.,d.y):vec3(d,0.)));N=rot(N,vR);
 float ao=(.62+.38*smoothstep(.25,.55,t.b))*(1.-.30*(1.-t2.b)),yb=c.y+hs.y,fr=hs.z-c.z,k=smoothstep(.22,.95,px/vS.y);
 float jt=min(e.x,cutB?e.y:9.);ao*=mix(mix(.35,1.,smoothstep(0.,.085,jt)),.93,smoothstep(.05,.3,px));
 if(vK.x<.5){float a=an.y>.5?mix(.42,1.,smoothstep(0.,.75,vK.z-fr)):an.z>.5?mix(.50,1.,smoothstep(0.,vS.y*.8,yb)):.72;ao*=mix(a,.78,k);
  vec3 fn=rot(an.x>.5?vec3(sign(c.x)*.786,.618,0.):vec3(0.,.618,.786),vR);N=normalize(mix(N,fn,k*.85));}
 else if(vK.x>1.5&&vK.x<2.5)ao*=mix(.45,1.,smoothstep(0.,vS.y*.5,yb));
 A=mix(A,vec3(.485,.355,.212)*(.52+.92*big)*(.80+.4*fract(sd*5.)),k*.55*(1.-gr));
 vec3 C=light(A,vW,N,ao,sunlit(vW,N));if(cutB)C*=uDim;gl_FragColor=vec4(air(C,vW),1.);}`;
const blockM = mat(blockV, blockF), stoneM = mat(blockV, blockF, { defines: { SCULPT: 1 }, side: T.DoubleSide });
const unit = new T.BoxGeometry(1, 1, 1).translate(0, .5, -.5);
const Q4 = new T.Quaternion(), E3 = new T.Euler();
/* 가까운 돌은 깎은 모형으로 바꿔 그린다 */
const piles = [], NEAR = small ? 0 : 5200, REACH = 80;
const stones = NEAR ? STONES.map(s => { const U8 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0)), g = new T.InstancedBufferGeometry(), cap = NEAR / 5 | 0; g.setIndex(new T.BufferAttribute(new Uint16Array(U8(s.i).buffer), 1)); g.setAttribute('position', new T.BufferAttribute(Float32Array.from(new Int16Array(U8(s.p).buffer), v => v / 16000), 3)); g.setAttribute('normal', new T.InterleavedBufferAttribute(new T.InterleavedBuffer(new Int8Array(U8(s.n).buffer), 4), 3, 0, true)); for (const [k, n] of [['iP', 4], ['iR', 4], ['iS', 4], ['iA', 1]]) { const a = new T.InstancedBufferAttribute(new Float32Array(cap * n), n); a.setUsage(T.DynamicDrawUsage); g.setAttribute(k, a); } g.instanceCount = 0; const m = add(g, stoneM); m.visible = false; return { g, m, cap, n: 0 }; }) : [];
const eye = new T.Vector3(1e9, 0, 0), aim = new T.Vector3(), aim2 = new T.Vector3(); let stale = true, nearN = 0;
function swap(cut) {   // 카메라가 움직인 만큼만 다시 고른다 → 바뀌었으면 true
  if (!NEAR) return false; cam.getWorldDirection(aim2); if (!stale && eye.distanceTo(cam.position) < 1.6 && aim2.dot(aim) > .9962) return false; stale = false; eye.copy(cam.position); aim.copy(aim2);
  const c = Math.cos(Math.min(1.5, Math.atan(Math.tan(cam.fov * Math.PI / 360) * Math.hypot(1, cam.aspect)) + .28)), hit = []; let was = nearN;
  for (const p of piles) { p.N.array.fill(0); p.N.needsUpdate = true; if (!p.group.visible) continue; const { P, S } = p;
    for (let i = 0, n = p.A.length; i < n; i++) { const x = P[i * 4] - eye.x, y = P[i * 4 + 1] - eye.y, z = P[i * 4 + 2] - eye.z, d = x * x + y * y + z * z; if (d > REACH * REACH || cut && P[i * 4 + 3] !== 1 && P[i * 4] > CUT) continue; const l = Math.sqrt(d); if (l > 6 && x * aim.x + y * aim.y + z * aim.z < l * c || S[i * 4 + 1] < l * .006) continue; hit.push([d, p, i]); } }
  if (hit.length > NEAR) { hit.sort((a, b) => a[0] - b[0]); hit.length = NEAR; } nearN = hit.length; for (const s of stones) s.n = 0;
  for (const [, p, i] of hit) { const s = stones[p.S[i * 4 + 3] * 7919 % stones.length | 0]; if (s.n >= s.cap) continue; p.N.array[i] = 1; const j = s.n++, a = s.g.attributes; for (let k = 0; k < 4; k++) { a.iP.array[j * 4 + k] = p.P[i * 4 + k]; a.iR.array[j * 4 + k] = p.R[i * 4 + k]; a.iS.array[j * 4 + k] = p.S[i * 4 + k]; } a.iA.array[j] = p.A[i]; }
  for (const s of stones) { s.g.instanceCount = s.n; s.m.visible = s.n > 0; for (const k of ['iP', 'iR', 'iS', 'iA']) s.g.attributes[k].needsUpdate = true; } return nearN > 0 || was > 0;
}
class Pile {   // 돌을 모아 한 번에 그린다
  constructor() { this.P = []; this.R = []; this.S = []; this.A = []; }
  put(x, y, z, kind, rx, ry, rz, len, h, dep, run) { Q4.setFromEuler(E3.set(rx, ry, rz, 'YXZ')); this.P.push(x, y, z, kind); this.R.push(Q4.x, Q4.y, Q4.z, Q4.w); this.S.push(len, h, dep, rnd()); this.A.push(run || 0); }
  mesh(parent) { const g = new T.InstancedBufferGeometry(); g.index = unit.index; for (const k of ['position', 'normal']) g.setAttribute(k, unit.attributes[k]); for (const [k, a, n] of [['iP', this.P, 4], ['iR', this.R, 4], ['iS', this.S, 4], ['iA', this.A, 1]]) g.setAttribute(k, new T.InstancedBufferAttribute(new Float32Array(a), n)); g.setAttribute('iN', this.N = new T.InstancedBufferAttribute(new Uint8Array(this.A.length), 1)); g.instanceCount = this.A.length; piles.push(this); this.group = parent; return add(g, blockM, parent); }
}
/* 단 높이: 맨 아래 1.49 m에서 위로 갈수록 낮아지고, 중간중간 두꺼운 단이 다시 나온다 */
const rows = (() => {
  const h = []; for (let i = 0; i < 203; i++) { let v = .50 + .62 * Math.exp(-i / 24) + (rnd() - .5) * .06; for (const [k, a] of [[35, .62], [44, .34], [67, .28], [90, .26], [98, .22], [118, .24], [144, .16], [180, .12]]) if (i >= k) v += a * Math.exp(-(i - k) / 4.5); h.push(v); }
  h[0] = 1.49; const k = (NOW - 1.49) / (h.reduce((a, b) => a + b, 0) - 1.49); let y = 0; return h.map((v, i) => { const q = i ? v * k : v, r = { y, h: q, w: half(y + q) - 1.05, run: q * HALF / H }; y += q; return r; });
})();
const doorAt = (x, y) => Math.abs(x - CUT) < 6.6 && y > 15.2 && y < 27;
const tombs = [], today = new T.Group(), section = new T.Group(); scene.add(today, section);
{
  const p = new Pile(), wide = small ? 1.7 : 1;
  rows.forEach((r, i) => {
    const dep = r.run + 1.7;
    for (let s = 0; s < 4; s++) {
      const th = s * Math.PI / 2, end = Math.max(.35, s % 2 ? r.w : r.w - dep), ox = Math.sin(th), oz = Math.cos(th), tx = Math.cos(th), tz = -Math.sin(th);
      for (let u = -end; u < end - .05;) {
        let l = r.h * (1.15 + 1.25 * rnd()) * wide; if (end - u - l < r.h * .7) l = end - u; const m = u + l / 2;
        const edge = Math.abs(m) / r.w, worn = fbm(m / 7 + s * 40, r.y / 5), hole = fbm(m / 3.1 + s * 90, r.y / 2.2 + 50);
        let back = rnd() * .20 + Math.max(0, worn - .56) * 2.6 + (hole > .70 && i > 1 ? r.run * .8 : 0) + (edge > .93 ? rnd() * .75 : 0); if (rnd() < .02) back += r.run * .7;
        const d = r.w - Math.min(back, r.run + .5);
        if (!(s === 2 && doorAt(ox * d + tx * m, r.y + r.h / 2))) p.put(ox * d + tx * m, r.y, oz * d + tz * m, 0, (rnd() - .5) * .015, th + (rnd() - .5) * .03, (rnd() - .5) * .012, l - .025 - rnd() * .04, r.h - .012 - rnd() * .03, dep - back * .5, Math.max(.2, r.run - back));
        u += l;
      }
    }
  });
  var ringMesh = p.mesh(today);
  // 디딤면의 돌 조각과 바닥에 흘러내린 돌무더기
  const q = new Pile();
  for (let i = small ? 2500 : 9000; i--;) { const r = rows[rnd() * 150 | 0], s = rnd() * 4 | 0, th = s * Math.PI / 2, u = (rnd() * 2 - 1) * r.w, d = r.w - .15 - rnd() * r.run * .7, k = .10 + .30 * rnd() * rnd(); if (s === 2 && doorAt(-u, r.y + r.h)) continue; q.put(Math.sin(th) * d + Math.cos(th) * u, r.y + r.h - .03, Math.cos(th) * d - Math.sin(th) * u, 2, rnd() * .5, rnd() * 6.3, rnd() * .5, k * (1 + rnd()), k, k * (1 + rnd()), 0); }
  for (let i = small ? 1300 : 4200; i--;) { const s = rnd() * 4 | 0, th = s * Math.PI / 2, t = rnd(), d = HALF - 2.5 + 26 * t * t, u = (rnd() * 2 - 1) * (d + 3), k = (.16 + 1.0 * Math.pow(rnd(), 5)) * (1.15 - .5 * t); q.put(Math.sin(th) * d + Math.cos(th) * u, -.12 * k, Math.cos(th) * d - Math.sin(th) * u, 2, (rnd() - .5) * .7, rnd() * 6.3, (rnd() - .5) * .7, k * (1 + rnd()), k, k * (1 + rnd()), 0); }
  for (let i = small ? 700 : 2600; i--;) { const a = rnd() * 6.3, d = 150 + 420 * Math.pow(rnd(), 1.4), x = Math.cos(a) * d, z = Math.sin(a) * d, k = .3 + 1.3 * Math.pow(rnd(), 4); q.put(x, terr(x, z) - .2 * k, z, 2, rnd() * .6, rnd() * 6.3, rnd() * .6, k * (1 + rnd()), k, k * (1 + rnd()), 0); }
  // 동쪽의 왕비 피라미드 셋과 동·서 무덤군
  for (const [cx, cz, hf, top] of B.queens) { const y0 = terr(cx, cz) - .4; for (let y = 0, h = .95; y < top; y += h) { const w = hf * (1 - y / (hf * 1.27)); for (let s = 0; s < 4; s++) { const th = s * Math.PI / 2, ox = Math.sin(th), oz = Math.cos(th); for (let u = -w; u < w - .3;) { const l = Math.min(w - u, 1.2 + rnd() * 1.4), m = u + l / 2, d = w - rnd() * .35 - Math.max(0, fbm(m / 4 + cz, y / 4 + s * 9) - .5) * 5; q.put(cx + ox * d + oz * m, y0 + y, cz + oz * d - ox * m, 0, (rnd() - .5) * .04, th + (rnd() - .5) * .05, (rnd() - .5) * .04, l - .04, h - .03, 5, .75); u += l; } } } { const w = hf * (1 - top / (hf * 1.27)) - .4; q.put(cx, y0 + top - 1.1, cz + w, 2, 0, 0, 0, w * 2, 1, w * 2, 0); } }
  const tomb = (cx, cz, w, d, h) => { tombs.push([cx, cz, w, d, h]); const y0 = Math.min(terr(cx - w / 2, cz), terr(cx + w / 2, cz), terr(cx, cz)) - .3; for (let y = 0, k = 0; y < h; y += .95, k++) for (let s = 0; s < 4; s++) { const th = s * Math.PI / 2, a = (s % 2 ? d : w) / 2 - k * .1, b = (s % 2 ? w : d) / 2 - k * .1; if (rnd() < .16 * k) continue; for (let u = -a; u < a - .3;) { const l = Math.min(a - u, 1.4 + rnd() * 1.8), m = u + l / 2; if (fbm(m / 5 + cx, cz + s) + k * .06 < .66) q.put(cx + Math.sin(th) * b + Math.cos(th) * m, y0 + y, cz + Math.cos(th) * b - Math.sin(th) * m, 0, 0, th + (rnd() - .5) * .04, 0, l - .05, .92, 1.8, .5); u += l; } } q.put(cx, y0 - .2, cz + d / 2 - 1.2, 2, 0, 0, 0, w - 2, h - .35, d - 2.4, 0); };
  for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) if (rnd() < .86) tomb(-168 - j * 34 + rnd() * 5, -96 + i * 27 + rnd() * 4, 23 + rnd() * 5, 10 + rnd() * 3, 2.6 + rnd() * 2);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) if (rnd() < .9) tomb(272 + j * 46 + rnd() * 6, -34 + i * 38 + rnd() * 5, 34 + rnd() * 6, 15 + rnd() * 3, 3 + rnd() * 1.6);
  q.mesh(today);
  // 본래 입구: ㅅ자로 맞댄 큰 돌
  const e = new Pile(), slab = (x, y, z, w, h, d, r) => { const c = Math.cos(r), s = Math.sin(r); e.put(CUT + x + s * h / 2, y - c * h / 2, z - d / 2, 3, 0, Math.PI, -r, w, h, d, 0); };
  for (let y = 14.4; y < 27; y += 1.25) for (let x = -7.2; x < 7.2;) { const l = 1.3 + rnd() * 1.3; e.put(CUT + x + l / 2, y, -91.6 - rnd() * .25 + (y - 14) * .16, 3, 0, Math.PI, 0, l - .04, 1.21, 2.4, 0); x += l; }
  for (let x = -7.2; x < 7.2; x += 1.8) e.put(CUT + x + .9, 13.7, -100.6, 3, 0, Math.PI, 0, 1.76, .95, 10, 0);
  for (const r of rows) if (r.y > 13.6 && r.y < 27.4) for (const g of [-1, 1]) for (let z = -r.w - .1; z < -89; z += 1.7) e.put(CUT + g * (7.0 + rnd() * .3), r.y, z, 3, 0, Math.PI, 0, 1.5, r.h - .02, 1.66, 0);
  for (const [k, z, l] of [[0, -94.3, 5.6], [2.1, -93.6, 6]]) for (const g of [-1, 1]) slab(g * 2.02, 20.9 + k, z, l, 1.75, 3.4, -g * .72);
  for (const g of [-1, 1]) { slab(g * 1.75, 16.8, -94.4, 2.3, 3.6, 3.6, 0); slab(g * 4.4, 16, -94, 2.9, 2, 3, 0); }
  slab(0, 19.2, -94.5, 5, 1.3, 3.8, 0);
  var doorMesh = e.mesh(today);
  const dark = add(new T.BoxGeometry(1.3, 3.2, .3).translate(CUT, 16.7, -94.6), mat('varying vec3 vW;void main(){vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', 'varying vec3 vW;void main(){gl_FragColor=vec4(vec3(.018,.013,.009)*(1.+.6*(18.3-vW.y)),1.);}'), doorMesh);
  // 자른 면의 돌
  const c = new Pile();
  for (const r of rows) for (let z = -r.w; z < r.w - .05;) { let l = r.h * (1.1 + 1.5 * rnd()) * (small ? 1.5 : 1); if (r.w - z - l < r.h * .6) l = r.w - z; c.put(CUT - .02 - rnd() * .15, r.y, z + l / 2, 1, (rnd() - .5) * .02, Math.PI / 2 + (rnd() - .5) * .02, (rnd() - .5) * .012, l - .03 - rnd() * .05, r.h - .02 - rnd() * .04, 1.4, 0); z += l; }
  c.mesh(section);
}
/* 돌 틈 뒤를 막는 안쪽 몸체 */
{
  const v = [], ix = []; rows.forEach(r => { const s = Math.max(.1, r.w - 1.35), y1 = r.y + r.h - .05, o = v.length / 3; for (const [x, y, z] of [[-s, r.y, -s], [s, r.y, -s], [s, r.y, s], [-s, r.y, s], [-s, y1, -s], [s, y1, -s], [s, y1, s], [-s, y1, s]]) v.push(x, y, z); for (const q of [[0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0], [4, 7, 6, 5]]) ix.push(...[q[0], q[1], q[2], q[0], q[2], q[3]].map(k => k + o)); });
  const g = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setIndex(ix);
  var core = add(g, mat('varying vec3 vW;void main(){vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', `varying vec3 vW;void main(){if(uCutOn>.5&&vW.x>CUT-.3)discard;if(vW.z<-88.&&abs(vW.x-CUT)<7.&&vW.y>13.&&vW.y<27.5)discard;vec3 N=normalize(cross(dFdx(vW),dFdy(vW)));if(dot(N,uCam-vW)<0.)N=-N;gl_FragColor=vec4(air(light(vec3(.40,.29,.17),vW,N,.38,sunlit(vW,N)),vW),1.);}`, { side: T.DoubleSide }));
}
/* 외장석: 투라의 흰 석회암 */
const pyr = (hf, h) => { const v = [], C = [[hf, hf], [hf, -hf], [-hf, -hf], [-hf, hf]]; C.forEach((c, i) => { const d = C[(i + 1) % 4]; v.push(c[0], 0, c[1], d[0], 0, d[1], 0, h, 0); }); return new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(v, 3)); };
const BK = `vec4 bk(vec2 p,float h,float w){float r=floor(p.y/h),ww=w*(.75+.6*h1(vec2(r,3.))),x=p.x/ww+h1(vec2(r,9.))*7.;vec2 g=vec2(fract(x)*ww,fract(p.y/h)*h),d=min(g,vec2(ww,h)-g);return vec4(min(d.x,d.y),h1(vec2(floor(x),r)),g);}`;
const casing = add(pyr(HALF, H), mat('varying vec3 vW;void main(){vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', BK + `varying vec3 vW;void main(){if(uCutOn>.5&&vW.x>CUT)discard;if(uPass>.5){gl_FragColor=vec4(1.);return;}
 vec3 n=abs(vW.x)>abs(vW.z)?vec3(sign(vW.x)*.786,.618,0.):vec3(0.,.618,sign(vW.z)*.786);if(!gl_FrontFacing)n=-n;bool X=abs(n.x)>.5;float px=max(length(dFdx(vW)),length(dFdy(vW)));
 vec2 u=vec2(X?vW.z:vW.x,vW.y/.786);vec4 b=bk(u,1.25,2.4),t=relief(u*.13+b.y),t2=relief(u*.021),t3=relief(vec2(u.x*.05,u.y*.006));
 float fb_=clamp(1.7-px*2.2,.28,1.);vec3 A=mix(vec3(.72,.655,.545),vec3(.80,.750,.650),mix(.5,b.y,fb_))*(.93+.14*t.a)*(.86+.30*t2.a)*(.90+.20*t3.a);float j=smoothstep(.035+px*.5,.0,b.x)*clamp(1.3-px*1.6,0.,1.);A*=1.-.55*j;
 vec2 d=(t.rg*2.-1.)*.13*fb_+(relief(u*.03).rg*2.-1.)*.05+(vec2(b.y,fract(b.y*7.))-.5)*.020*fb_;vec3 N=normalize(n+(X?vec3(0.,d.y,d.x):vec3(d.x,d.y,0.)));
 vec3 C=light(A,vW,N,1.,uCutOn>.5?1.:step(0.,dot(n,uSun)));vec3 V=normalize(uCam-vW),R=reflect(-V,N);C+=sky(vec3(R.x,abs(R.y),R.z))*.30*pow(1.-max(dot(N,V),0.),4.)+SUNC*.09*pow(max(dot(R,uSun),0.),14.)*step(0.,dot(n,uSun));gl_FragColor=vec4(air(C,vW),1.);}`, { side: T.DoubleSide }));

const SB = GizaSite.S.box, groundF = kind => mat('varying vec3 vW,vG;void main(){vW=position;vG=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', kind + BK + `varying vec3 vW,vG;void main(){if(uCutOn>.5&&vW.x>CUT-.1)discard;if(uPass>.5){gl_FragColor=vec4(1.);return;}
#ifndef PATCH
 if(vW.x>${f(SB[0] + 7)}&&vW.x<${f(SB[1] - 7)}&&vW.z>${f(SB[2] + 7)}&&vW.z<${f(SB[3] - 7)})discard;
#endif

 vec3 G=normalize(vG);G*=sign(G.y);vec2 p=vW.xz;float d=max(abs(p.x),abs(p.y)),px=max(length(dFdx(vW)),length(dFdy(vW)));
 vec4 a=texture2D(tD,p*.085),b=texture2D(tD,mat2(.8,.6,-.6,.8)*p*.0135+.3),r=relief(p*.045),r2=relief(p*.0062+.4),a2=texture2D(tD,mat2(.96,.28,-.28,.96)*p*.31);float nr=clamp(1.5-px*3.,0.,1.);
 vec2 wq=p+38.*vec2(ns(p*.011),ns(p*.011+7.));vec4 c=vec4(.5+.8*(ns(wq*.012+vec2(.1,0.))-ns(wq*.012-vec2(.1,0.))),.5+.8*(ns(wq*.012+vec2(0.,.1))-ns(wq*.012-vec2(0.,.1))),fb(wq*.021),fb(wq*vec2(.0042,.0065)));\n float rock=smoothstep(.50,.66,r2.a*.35+c.a*.4+c.b*.25+.10*(r.b-.5)),near=smoothstep(60.,0.,d-HALF)*(1.-uCased);rock=max(rock,near*smoothstep(.42,.6,r.b+.25*near));
 vec3 S=mix(vec3(.47,.325,.180),vec3(.60,.445,.268),smoothstep(.3,.7,c.a))*(.55+.90*a.a)*(.60+.80*b.a)*mix(1.,.55+.9*a2.a,nr*.8),K=mix(vec3(.33,.245,.155),vec3(.50,.395,.270),r.a)*(.60+.7*r.b);
 vec3 A=mix(S,K,rock*.8);vec2 n=(a.rg*2.-1.)*.75+(b.rg*2.-1.)*.70+(c.rg*2.-1.)*.5+(a2.rg*2.-1.)*.8*nr;n=mix(n,(r.rg*2.-1.)*1.7+(r2.rg*2.-1.)*1.0,rock);float ao=1.;
 if(d>HALF-3.&&d<HALF+11.){vec2 q=abs(p.x)>abs(p.y)?p.yx:p;vec4 k=bk(vec2(q.x,d-HALF),2.6,3.4);float w=smoothstep(.40,.52,r.a+.25*uCased)*smoothstep(11.,8.,d-HALF);A=mix(A,vec3(.60,.505,.375)*(.72+.35*k.y)*(.7+.5*r.a),w*.85);A*=1.-.5*w*smoothstep(.09,.0,k.x);}
 ao*=mix(mix(.55,.92,uCased),1.,smoothstep(-1.,7.,d-HALF));A=mix(A,vec3(.60,.50,.36)*(.7+.5*r.a),uCased*smoothstep(16.,6.,d-HALF)*.55);A*=.80+.40*smoothstep(.35,.65,texture2D(tS,p*.0017+.2).a);
 float st=smoothstep(.90,.66,G.y);
#ifdef PATCH
 {vec2 u=abs(G.x)>abs(G.z)?vW.zy:vW.xy;vec4 w=relief(u*.10),w2=relief(u*.33+.4);float l=ns(vec2(vW.y*1.3+2.*(r2.a-.5),2.));vec3 W=mix(vec3(.40,.295,.18),vec3(.62,.49,.325),l)*(.5+.95*w.a)*(.75+.5*w2.a);A=mix(A,W,st);n=mix(n,vec2(0.),st);ao*=mix(1.,.55+.45*smoothstep(-42.6,-37.,vW.y),st);G=normalize(G+st*(abs(G.x)>abs(G.z)?vec3(0.,w.g-.5,w.r-.5):vec3(w.r-.5,w.g-.5,0.))*1.7);
 float fl=smoothstep(-40.4,-40.9,vW.y)*(1.-st);A=mix(A,mix(vec3(.52,.40,.255),vec3(.62,.50,.335),a.a)*(.55+.6*a.a)*(.75+.4*b.a),fl*.8);}
#endif
 {float gv=smoothstep(560.,700.,p.x+90.*(ns(p*.004)-.5))*smoothstep(-39.,-42.,vW.y);if(gv>0.){vec2 c2=floor(p/vec2(62.,38.)+.35*ns(p*.01)),fr=fract(p/vec2(62.,38.)+.35*ns(p*.01));float id=h1(c2),pl=smoothstep(.0,.05,min(min(fr.x,1.-fr.x),min(fr.y,1.-fr.y)));vec3 F=mix(vec3(.105,.150,.050),vec3(.27,.255,.095),id)*(.6+.8*a.a)*(.8+.4*b.a);F=mix(vec3(.095,.105,.055),F,pl);A=mix(A,F,gv*mix(.55,.95,uCased));n*=1.-.5*gv;}}   // 나일강이 적시는 들
 vec3 N=normalize(G+vec3(n.x,0.,n.y)*.70);gl_FragColor=vec4(air(light(A,vW,N,ao*(.75+.35*a.b),max(sunlit(vW,G),.42*uCutOn)),vW),1.);}`, { side: T.DoubleSide });
/* ───────── 땅과 이웃 피라미드, 하늘 ───────── */
{
  const A = small ? 160 : 256, R = small ? 130 : 220, v = [], ix = [];
  for (let i = 0; i <= R; i++) { const r = 6 * Math.pow(9000 / 6, i / R) - 6; for (let j = 0; j < A; j++) { const a = j / A * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r; v.push(x, terr(x, z), z); } }
  for (let i = 0; i < R; i++) for (let j = 0; j < A; j++) { const a = i * A + j, b = i * A + (j + 1) % A; ix.push(a, b, a + A, b, b + A, a + A); }
  const g = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals();
  var ground = add(g, groundF(''));
}
const far = new T.Group(); scene.add(far);
for (const n of B.neighbours) {
  const m = add(pyr(n.half, n.h).translate(n.x, terr(n.x, n.z) - 3, n.z), mat('varying vec3 vW;void main(){vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', BK + `varying vec3 vW;void main(){if(uCased<.5&&vW.y<${f(n.half > 100 ? n.h * .78 : 999)}+6.*(ns(vec2(vW.x+vW.z,vW.y)*.07)-.5)+3.*(ns(vec2(vW.x+vW.z,vW.y)*.4)-.5))discard;vec3 n=normalize(cross(dFdx(vW),dFdy(vW)));n*=sign(n.y);bool X=abs(n.x)>abs(n.z);vec2 u=vec2(X?vW.z:vW.x,vW.y);float px=max(length(dFdx(vW)),length(dFdy(vW))),top=max(uCased,${n.half > 100 ? `smoothstep(-2.,2.,vW.y-${f(n.h * .78)}+9.*(ns(u*.07)-.5)+5.*(ns(u*.3)-.5))` : '0.'});
 vec4 b=bk(u,1.5,2.6),t=relief(u*.07),t2=relief(u*.012);float k=clamp(1.4-px*1.2,0.,1.);vec3 A=mix(vec3(.47,.335,.195)*(.80+.40*mix(.5,b.y,k)),vec3(.60,.510,.385),top)*(.45+1.1*t2.a)*(.7+.6*t.a);
 vec2 d=((t.rg*2.-1.)*.5+(t2.rg*2.-1.)*.9)*(1.-.75*top);vec3 N=normalize(n+(X?vec3(0.,d.y,d.x):vec3(d.x,d.y,0.)));float st=(1.-top)*k*smoothstep(.55,.0,b.w/1.5);gl_FragColor=vec4(air(light(A,vW,N,(.86-.35*st),sunlit(vW+n*2.5,n)),vW),1.);}`, { side: T.DoubleSide }), far);
}
for (const n of B.neighbours) {   // 겉돌이 벗겨진 몸체의 단
  const v = [], y0 = terr(n.x, n.z) - 3, big = n.half > 100, W = y => n.half * (1 - y / n.h) - (big ? 1.6 : 1.2), quad = (a, b, c, d) => v.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (let y = 0, r = 0; y < n.h * .985; r++) { const h = (big ? 1.05 : .85) + .5 * h2(r, n.half), w = W(y + h), run = h * n.half / n.h + .1; if (w < .4) break; for (let s = 0; s < 4; s++) { const th = s * Math.PI / 2, c = Math.cos(th), q = Math.sin(th), P = (u, Y, d) => [n.x + q * d + c * u, y0 + Y, n.z + c * d - q * u];
      for (let u = -w, i = 0; u < w - .05; i++) { const l = Math.min(w - u, (small ? 6 : 2.1) + 1.6 * h2(i + s * 97, r)), m = u + l / 2, d = w - Math.max(0, fbm(m / 9 + s * 31 + n.half, y / 6) - .52) * 5 - .35 * h2(i, r + s * 53), e = .12 * h2(i + 5, r); quad(P(u + .04, y, d), P(u + l - .04, y, d), P(u + l - .04, y + h - e, d), P(u + .04, y + h - e, d)); quad(P(u, y + h - e, d), P(u + l, y + h - e, d), P(u + l, y + h, w - run * 2.2), P(u, y + h, w - run * 2.2)); u += l; } } y += h; }
  add(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(v, 3)), mat('varying vec3 vW;void main(){vW=position;gl_Position=uCased>.5?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(position,1.);}', `varying vec3 vW;void main(){vec3 n=normalize(cross(dFdx(vW),dFdy(vW)));if(dot(n,uCam-vW)<0.)n=-n;bool X=abs(n.x)>abs(n.z),up=n.y>.7;vec2 u=up?vW.xz:vec2(X?vW.z:vW.x,vW.y);float px=max(length(dFdx(vW)),length(dFdy(vW)));vec4 t=relief(u*.16),t2=relief(u*.03),t3=relief(vec2(vW.x+vW.z,vW.y)*.007);
 vec3 A=mix(vec3(.47,.335,.195),vec3(.56,.43,.27),t2.b)*(.42+1.16*t.a)*(.55+.9*t3.a);if(up)A=mix(A,vec3(.58,.45,.29),.45);vec2 d=(t.rg*2.-1.)*.9+(t2.rg*2.-1.)*.5;vec3 fn=normalize(vec3(sign(vW.x-(${f(n.x)}))*step(abs(vW.z-(${f(n.z)})),abs(vW.x-(${f(n.x)}))),.8,sign(vW.z-(${f(n.z)}))*step(abs(vW.x-(${f(n.x)})),abs(vW.z-(${f(n.z)})))));
 vec3 N=normalize(n+(up?vec3(d.x,0.,d.y):X?vec3(0.,d.y,d.x):vec3(d,0.)));N=normalize(mix(N,fn,.75*smoothstep(.35,1.6,px)));gl_FragColor=vec4(air(light(A,vW,N,up?.8:.92,step(0.,dot(fn,uSun))*sunlit(vW+fn*4.,fn)),vW),1.);}`, { side: T.DoubleSide }), far);
}
/* 처음 지었을 때의 왕비 피라미드와 줄지어 선 무덤 */
const then = new T.Group(); scene.add(then);
{
  const v = [], quad = (a, b, c, d) => v.push(...a, ...b, ...c, ...a, ...c, ...d), slab = (x0, x1, y0, y1, z0, z1, k) => { const a = [x0, y0, z0], b = [x1, y0, z0], c = [x1, y0, z1], d = [x0, y0, z1], e = [x0 + k, y1, z0 + k], f = [x1 - k, y1, z0 + k], g = [x1 - k, y1, z1 - k], h = [x0 + k, y1, z1 - k]; quad(a, e, f, b); quad(b, f, g, c); quad(c, g, h, d); quad(d, h, e, a); quad(e, h, g, f); };
  for (const [cx, cz, hf] of B.queens) { const y = terr(cx, cz) - .5, g = pyr(hf, hf * 1.27).attributes.position.array; for (let i = 0; i < g.length; i += 3) v.push(g[i] + cx, g[i + 1] + y, g[i + 2] + cz); }
  for (const [cx, cz, w, d, h] of tombs) { const y = Math.min(terr(cx - w / 2, cz), terr(cx + w / 2, cz), terr(cx, cz)) - .5; slab(cx - w / 2, cx + w / 2, y, y + h + .7, cz - d / 2, cz + d / 2, h * .11); }
  const g = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals();
  var thenM = mat('varying vec3 vW;void main(){vW=position;gl_Position=uCutOn>.5&&position.x>CUT-.2?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(position,1.);}', BK + `varying vec3 vW;void main(){if(uPass>.5){gl_FragColor=vec4(1.);return;}vec3 n=normalize(cross(dFdx(vW),dFdy(vW)));n*=sign(dot(n,uCam-vW));bool X=abs(n.x)>abs(n.z),up=n.y>.9;vec2 u=up?vW.xz:vec2(X?vW.z:vW.x,vW.y);float px=max(length(dFdx(vW)),length(dFdy(vW)));vec4 b=bk(u,.75,1.7),t=relief(u*.13+b.y),t2=relief(u*.021);
 vec3 A=mix(vec3(.66,.585,.465),vec3(.76,.695,.580),b.y)*(.80+.40*t.a)*(.84+.32*t2.a);if(up)A=vec3(.56,.44,.29)*(.7+.6*t.a);A*=1.-.45*smoothstep(.04+px*.5,.0,b.x)*clamp(1.3-px*2.,0.,1.);vec2 d=(t.rg*2.-1.)*.2;vec3 N=normalize(n+(up?vec3(d.x,0.,d.y):X?vec3(0.,d.y,d.x):vec3(d,0.)));gl_FragColor=vec4(air(light(A,vW,N,1.,sunlit(vW,n)),vW),1.);}`, { side: T.DoubleSide });
  add(g, thenM, then);
}
/* 하늘: 높이 뜬 새털구름 위에, 부피를 따라가며 셈한 뭉게구름을 얹는다 */
const dome = add(new T.SphereGeometry(8800, 48, 32), mat('varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+uCam,1.);}', AIR.dome, { side: T.BackSide, depthWrite: false })); dome.renderOrder = 1;   // 다른 것을 다 그린 뒤 남은 자리만 칠한다
const clouds = AIR.clouds({ T, gl, U, LIB, small, seed: 11.3, cover: 0.66 });

GizaSite.BK = BK; GizaSite({ T, U, add, mat, scene, Pile, terr, fbm, h2, rnd, smooth, today, then, thenM, groundF, f, small, touch: () => { shDirty = farDirty = dirty = true; } });
/* ───────── 단면: 암반과 방 ───────── */
const mw = small ? 2048 : 4096, mh = Math.round(mw * (mb.y1 - mb.y0) / (mb.z1 - mb.z0)), mc = document.createElement('canvas'); mc.width = mw; mc.height = mh;
{
  const c = mc.getContext('2d'); c.fillRect(0, 0, mw, mh); const poly = pts => { c.beginPath(); pts.forEach(([z, y], i) => c[i ? 'lineTo' : 'moveTo']((z - mb.z0) / (mb.z1 - mb.z0) * mw, (mb.y1 - y) / (mb.y1 - mb.y0) * mh)); c.fill(); }; c.fillStyle = '#0f0'; if (!small) ROOMS.head.cuts.forEach(poly); c.fillStyle = '#fff';
  for (const p of B.parts) for (const s of p.shapes || []) if (s.kind === 'cut') poly(s.pts);
  U.uMask.value = new T.CanvasTexture(mc); U.uMask.value.minFilter = T.LinearMipmapLinearFilter;
}
{
  const nz = small ? 260 : 520, ny = small ? 50 : 100, v = [], ix = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nz; i++) { const s = i / nz * 2 - 1, z = 900 * Math.sign(s) * Math.pow(Math.abs(s), 1.7), t = j / ny, top = Math.abs(z) < 112 ? 9 : terr(CUT, z) + .05, y = top - (top + 260) * Math.pow(t, 1.6); v.push(CUT - .22 + (Math.abs(z) < 112 && y > 0 ? 0 : (fbm(z / 5, y / 2.2) - .5) * .5), y, z); }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nz; i++) { const a = j * (nz + 1) + i; ix.push(a, a + 1, a + nz + 1, a + 1, a + nz + 2, a + nz + 1); }
  const g = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setIndex(ix);
  add(g, mat('varying vec3 vW;void main(){vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', `varying vec3 vW;void main(){if(inMask(vW.zy)>.5||(vW.y>.02&&abs(vW.z)<112.&&vW.y>rockY(vW.z)+.4))discard;if(uPass>.5){gl_FragColor=vec4(1.);return;}
 vec2 p=vW.zy;float w=p.y+2.6*ns(vec2(p.x*.018,2.))+.7*ns(vec2(p.x*.1,5.)),l=ns(vec2(w*.42,3.)),l2=ns(vec2(w*1.9,8.));vec4 t=relief(vec2(p.x*.05,w*.11)),t2=relief(p*.31),t3=relief(vec2(p.x*.011,w*.03)+.4);
 vec3 A=mix(vec3(.40,.300,.190),vec3(.62,.505,.350),smoothstep(.25,.75,l*.65+l2*.35))*(.70+.60*t.a)*(.76+.44*t2.b)*(.80+.40*t3.a);vec2 d=(t.rg*2.-1.)*1.1+(t2.rg*2.-1.)*.6+(t3.rg*2.-1.)*.6;d.y-=.5*(smoothstep(.4,.5,l)-.5)*.6;
 vec3 N=normalize(vec3(1.,d.y,d.x));float ao=(.6+.4*t.b)*(.55+.45*t2.b);vec3 C=light(A,vW,N,ao,sunlit(vW,vec3(1.,0.,0.)))*uDim*(.30+.70*smoothstep(-95.,-28.,p.y));gl_FragColor=vec4(air(C,vW),1.);}`, { side: T.DoubleSide }), section);
  // 돌 틈의 모르타르와 외장석이 잘린 띠
  const q = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute([CUT - .24, 0, HALF, CUT - .24, 0, -HALF, CUT - .24, H, 0], 3));
  add(q, mat('varying vec3 vW;void main(){vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', BK + `varying vec3 vW;void main(){float hs=HALF*(1.-vW.y/HH),e=hs-abs(vW.z);if(inMask(vW.zy)>.5||(uCased<.5&&(e<2.6||vW.y>${f(NOW - .5)})))discard;if(uPass>.5){gl_FragColor=vec4(1.);return;}
 vec4 b=bk(vW.zy,1.25,2.6),t=relief(vW.zy*.2+b.y);vec3 N=normalize(vec3(1.,(t.rg*2.-1.).yx*.4)),A=vec3(.40,.32,.23)*.55;float ao=.5;if(e<2.7){A=mix(vec3(.62,.545,.42),vec3(.72,.66,.545),b.y)*(.75+.5*t.a)*(1.-.6*smoothstep(.05,0.,b.x));ao=1.;}
 else if(vW.y>${f(NOW - .7)}){A=limestone(b.y,t,vW)*(1.-.6*smoothstep(.06,0.,b.x));ao=1.;}
 gl_FragColor=vec4(air(light(A,vW,N,ao,sunlit(vW,vec3(1.,0.,0.)))*uDim,vW),1.);}`, { side: T.DoubleSide }), section);
}
const crew = [], partIx = {}, X = CUT, MAT = { king: 1, relieving: 1, subterranean: 2, queen: 3, gallery: 4 };
const tri2 = pts => T.ShapeUtils.triangulateShape(pts.map(p => new T.Vector2(p[0], p[1])), []);
const wallM = (i, m, c) => mat('varying vec3 vW;void main(){vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', BK + `varying vec3 vW;void main(){if(uPass>.5){gl_FragColor=vec4(1.);return;}
 vec3 N=normalize(cross(dFdx(vW),dFdy(vW)));if(dot(N,uCam-vW)<0.)N=-N;vec3 a=abs(N),G=N;vec2 u=a.x>.6?vW.zy:a.y>a.z?vec2(vW.z,vW.x):vW.xy;float M=${f(m)},px=max(length(dFdx(vW)),length(dFdy(vW)));if(M<.5&&vW.y<rockY(vW.z))M=2.;
 vec4 b=bk(u+vec2(0.,.3),M>.5&&M<1.5?1.19:.95,M>.5&&M<1.5?2.2:1.7),t=relief(u*.23+b.y*.7),t2=relief(u*.9);vec3 A;float st=.10,j=smoothstep(.022+px*.4,.0,b.x)*clamp(1.4-px*14.,0.,1.);
 if(M>.5&&M<1.5){A=granite(u,b.y)*1.05;st=.10;}else if(M>1.5&&M<2.5){A=vec3(.47,.365,.240)*(.6+.8*t.a);st=.95;j=0.;}else{A=mix(vec3(.58,.475,.335),vec3(.66,.565,.425),b.y)*(.72+.56*t.a)*(.85+.3*t2.a);st=.28;}
 vec2 d=(t.rg*2.-1.)*st+(t2.rg*2.-1.)*st*.5;N=normalize(N+(a.x>.6?vec3(0.,d.y,d.x):a.y>a.z?vec3(d.y,0.,d.x):vec3(d,0.)));A*=1.-.6*j;
 if(M>3.5&&a.x>.6){float q=(vW.y-21.66-(vW.z+41.32)*.5007-1.9)/.92;if(q>-1.&&q<7.)A*=mix(1.,.38,smoothstep(.62,.98,fract(q)))*(1.-.045*max(q,0.));}   // 내쌓은 턱 밑의 그늘
 float dp=clamp(CUT-vW.x,0.,12.),o=uOn[${i}];float ed=a.x>.6?mix(.45,1.,smoothstep(.45,1.,open(vW.zy,4.5))):.85;float ao=ed*mix(1.,.50,smoothstep(0.,8.,dp))*(.8+.2*t.b);
 vec3 C=light(A,vW,N,ao*.85,sunlit(vW,G));vec3 L=${c ? `vec3(${c.map(f).join(',')})` : 'vec3(vW.x+.9,vW.y+.6,vW.z+.7)'}-vW;float ll=length(L);C+=A*vec3(1.9,1.12,.50)*(max(dot(N,L/ll),0.)*.8+.2)*ed*(.75+1.5*max(o-1.,0.))*${c ? '40./(7.+ll*ll)' : '.40'}*mix(.30,1.,smoothstep(.2,1.,o));
 C*=mix(uDim,1.,smoothstep(1.,1.5,o));gl_FragColor=vec4(air(C,vW),1.);}`, { side: T.DoubleSide });
const rooms = new T.Group(), marks = new T.Group(); section.add(rooms, marks);
const markV = 'attribute vec3 off;attribute float side;varying float vS;varying vec3 vW;void main(){vS=side;vW=position+off*uLW;vec4 m=viewMatrix*vec4(vW,1.);m.xyz*=.996;gl_Position=projectionMatrix*m;}';
const lineM = (i, always, hide) => mat(markV, `varying float vS;varying vec3 vW;void main(){if(uPass>.5)discard;${hide ? 'if(inMask(vW.zy)>.5)discard;' : ''}float o=uOn[${i}],s=smoothstep(1.,1.5,o),d=abs(vS)*mix(1.5,1.,s);float a=max(${f(always)}*smoothstep(.1,.5,o),s);gl_FragColor=vec4(mix(vec3(.02,.03,.02),mix(vec3(1.5,1.35,1.0),vec3(.42,2.1,.95),s),smoothstep(.62,.40,d)),a*smoothstep(1.,.75,d)*mix(.85,1.,s));}`, { side: T.DoubleSide, transparent: true, depthWrite: false });
function ribbon(pts, w, closed, x, dash) {   // 화면에서 두께가 일정한 선. w > 0이면 실제 폭(m)만큼 더 넓다
  const v = [], off = [], sd = [], n = pts.length;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p = pts[i], q = pts[(i + 1) % n], len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, ux = (q[0] - p[0]) / len, uy = (q[1] - p[1]) / len, h = w / 2;
    const seg = (a0, a1) => { const P = (t, s) => [x, p[1] + uy * t + ux * s * h, p[0] + ux * t - uy * s * h]; for (const [t, s] of [[a0, -1], [a1, -1], [a1, 1], [a0, -1], [a1, 1], [a0, 1]]) { v.push(...P(t, s)); off.push(0, ux * s, -uy * s); sd.push(s); } };
    if (dash) { const k = Math.max(1, Math.round(len / dash)), st = len / k; for (let j = 0; j < k; j++) seg(j * st + st * .2, j * st + st * .8); } else seg(0, len);
  }
  const g = new T.BufferGeometry(); for (const [k, a, s] of [['position', v, 3], ['off', off, 3], ['side', sd, 1]]) g.setAttribute(k, new T.Float32BufferAttribute(a, s)); return g;
}
const man = mat('varying vec3 vW;void main(){vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', 'varying vec3 vW;void main(){gl_FragColor=vec4(.030,.024,.020,1.);}', { side: T.DoubleSide });
B.parts.filter(p => p.shapes).forEach((p, i) => {
  partIx[p.id] = i;
  for (const s of p.shapes) {
    const n = s.pts.length, mk = (g, m) => { const q = add(g, m, marks); q.renderOrder = 7; };
    if (s.kind === 'cut') {
      const v = [], big = ['king', 'queen', 'subterranean'].includes(p.id) && X - s.west > 3, c = big ? [X - .8, Math.min(...s.pts.map(q => q[1])) + 2.6, (Math.min(...s.pts.map(q => q[0])) + Math.max(...s.pts.map(q => q[0]))) / 2 - 1] : null;
      const tiers = p.id === 'gallery' ? 7 : 0, west = tiers ? 6.1 : s.west;
      for (const t of tri2(s.pts)) for (const j of t) v.push(west, s.pts[j][1], s.pts[j][0]);
      s.pts.forEach((a, j) => { const b = s.pts[(j + 1) % n], A = [X, a[1], a[0]], C = [X, b[1], b[0]], D = [west, b[1], b[0]], E = [west, a[1], a[0]]; v.push(...A, ...C, ...D, ...A, ...D, ...E); });
      if (tiers) for (let k = 1; k <= tiers; k++) {   // 대회랑: 일곱 단으로 내쌓은 벽
        const y0 = 1.9 + (k - 1) * .92, x = 6.1 + k * .085, z0 = -41.3, z1 = 1.5, sl = (42.35 - 21.66) / 41.32, Y = (z, d) => 21.66 + (z + 41.32) * sl + d, box = [[z0, y0], [z1, y0], [z1, y0 + 9], [z0, y0 + 9]].map(([z, d]) => [Math.min(Y(z, d), 30.2 + (z + 41.32) * (51.4 - 30.26) / 42.89), z]);
        for (const j of [0, 1, 2, 0, 2, 3]) v.push(x, ...box[j]); const lip = [[x - .1, box[0]], [x - .1, box[1]], [x, box[1]], [x - .1, box[0]], [x, box[1]], [x, box[0]]]; for (const [lx, q] of lip) v.push(lx, ...q);
      }
      if (small) add(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(v, 3)), wallM(i, MAT[p.id] || 0, c), rooms); mk(ribbon(s.pts, 0, true, X + .03), lineM(i, 0));
    } else if (s.kind === 'line') mk(ribbon(s.pts, s.w * .6, false, X + .05, 2.4), lineM(i, .55, true));
    else if (s.kind === 'plug') { const v = []; for (const t of tri2(s.pts)) for (const j of t) v.push(X - .03, s.pts[j][1], s.pts[j][0]); add(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(v, 3)), wallM(i, 1, null), rooms); mk(ribbon(s.pts, 0, true, X + .03), lineM(i, 0)); }
    else {   // 탐지로만 알려진 공간: 반투명한 빛과 점선
      const v = []; for (const t of tri2(s.pts)) for (const j of t) v.push(X + .04, s.pts[j][1], s.pts[j][0]);
      const m = add(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(v, 3)), mat('varying vec3 vW;void main(){vW=position;vec4 m=viewMatrix*vec4(position,1.);m.xyz*=.997;gl_Position=projectionMatrix*m;}', `varying vec3 vW;void main(){if(uPass>.5)discard;float o=uOn[${i}],n=fb(vW.zy*.35)*.6+fb(vW.zy*1.7)*.4,g=step(.80,h1(floor(vW.zy*5.)))*h1(floor(vW.zy*5.)+7.);gl_FragColor=vec4(mix(vec3(.05,.20,.15),vec3(.5,1.7,1.0),n*.45+g*.6),(.40+.35*smoothstep(1.,1.6,o))*smoothstep(.05,.6,o)*(.55+.6*n));}`, { transparent: true, depthWrite: false, side: T.DoubleSide }), marks); m.renderOrder = 6;
      mk(ribbon(s.pts, 0, true, X + .06, s.pts[1][0] - s.pts[0][0] > 15 ? 2.6 : 1.1), lineM(i, .9));
    }
  }
  for (const [z, y] of p.people || []) {
    if (!small) { crew.push([X - 1.3, y, z, i]); continue; }   // 키 1.7 m 사람: 크기 비교
    const sh = new T.Shape(); sh.moveTo(-.16, 0); sh.lineTo(-.2, .8); sh.lineTo(-.27, 1.32); sh.quadraticCurveTo(-.2, 1.45, 0, 1.45); sh.quadraticCurveTo(.2, 1.45, .27, 1.32); sh.lineTo(.2, .8); sh.lineTo(.16, 0);
    for (const [g, dy] of [[new T.ShapeGeometry(sh), 0], [new T.CircleGeometry(.14, 18), 1.58]]) add(g.rotateY(Math.PI / 2).translate(X - .35, y + dy, z), man, rooms);
  }
  if (p.coffer && small) { const [cx, cy, cz] = p.coffer; add(new T.BoxGeometry(.98, 1.05, 2.28).toNonIndexed().translate(cx, cy + .525, cz), wallM(i, 1, [X - .8, 45.6, 10]), rooms); add(new T.BoxGeometry(.68, .02, 1.98).translate(cx, cy + 1.06, cz), man, rooms); }
});

if (!small) AIR.lamps({ T, add, mat, parent: rooms, list: [[4.6, 43, 12.75, partIx.king], [4.8, 21.2, 1.75, partIx.queen], [4.7, -30.95, 4.2, partIx.subterranean]] });
/* Blender에서 만든 방과 통로, 크기를 가늠하게 하는 사람 */
if (!small) (async () => {
  const { head, data } = ROOMS, bin = Uint8Array.from(atob(data), c => c.charCodeAt(0)); ROOMS.data = null; const raw = new Uint8Array(await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
  const V = head.verts, N = head.tris * 3; let o = 0; const take = n => raw.subarray(o, o += n), a = take(N * 4), index = new Uint32Array(N); for (let i = 0, p = 0; i < N; i++) index[i] = p = p + (a[i] | a[i + N] << 8 | a[i + N * 2] << 16 | a[i + N * 3] << 24) | 0;
  const b = take(V * 6), pos = new Float32Array(V * 3), q = [0, 0, 0]; for (let i = 0; i < V; i++) for (let j = 0; j < 3; j++) pos[i * 3 + j] = head.lo[j] + (q[j] = q[j] + (b[i + V * 2 * j] | b[i + V * (2 * j + 1)] << 8) & 65535) / 65535 * (head.hi[j] - head.lo[j]);
  const c = take(V * 3), nor = new Int8Array(V * 4); for (let i = 0; i < V; i++) for (let j = 0; j < 3; j++) nor[i * 4 + j] = c[i + V * j];
  const [m, kd, v, id, e0, e1] = [0, 0, 0, 0, 0, 0].map(() => take(V)), aM = new Float32Array(V * 4), aL = new Uint8Array(V * 4); for (let i = 0; i < V; i++) { aM.set([m[i], kd[i], v[i] / 255, partIx[head.ids[id[i]]]], i * 4); aL[i * 4] = e0[i]; aL[i * 4 + 1] = e1[i]; }
  const g = new T.BufferGeometry(); g.setIndex(new T.BufferAttribute(index, 1)); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.InterleavedBufferAttribute(new T.InterleavedBuffer(nor, 4), 3, 0, true)); g.setAttribute('aM', new T.BufferAttribute(aM, 4)); g.setAttribute('aL', new T.BufferAttribute(aL, 4, true));
  add(g, mat('attribute vec4 aM,aL;varying vec3 vW,vG;varying vec2 vL;flat varying vec4 vM;void main(){vW=position;vG=normal;vM=aM;vL=aL.xy;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', `varying vec3 vW,vG;varying vec2 vL;flat varying vec4 vM;void main(){if(uPass>.5){gl_FragColor=vec4(1.);return;}if(vM.y>1.5&&vM.y<2.5){gl_FragColor=vec4(.006,.005,.004,1.);return;}
 vec3 G=normalize(vG),a=abs(G);vec2 u=a.x>.6?vW.zy:a.y>a.z?vW.zx:vW.xy;float s=vM.z,M=vM.x;vec2 o=vec2(fract(s*71.3),fract(s*37.7));vec4 t=relief(u*.31+o),t2=relief(u*1.1+o.yx);vec3 A;float st;
 if(M>2.5){A=granite(u*.9,s)*vec3(.40,.44,.46)*(.7+.6*t.a);st=.2;}
 else if(M>1.5){vec4 t3=relief(u*.11);A=vec3(.50,.385,.255)*(.45+1.1*t.a)*(.72+.56*t3.a)*mix(vec3(1.),texture2D(tC,u*.31+o).rgb*2.,.6);st=1.25;}
 else if(M>.5){A=granite(u*.8+o,s)*(1.10+.35*s)*(.85+.3*t.a);st=.16;}
 else{A=mix(vec3(.56,.455,.320),vec3(.66,.560,.415),s)*(.60+.80*t.a)*(.86+.28*t2.a)*mix(vec3(1.),texture2D(tC,u*.31+o).rgb*2.,.45);st=vM.y>.5&&vM.y<1.5?.8:.42;}
 if(vM.y>2.5)A*=.25;vec2 d=(t.rg*2.-1.)*st+(t2.rg*2.-1.)*st*.5;vec3 N=normalize(G+(a.x>.6?vec3(0.,d.y,d.x):a.y>a.z?vec3(d.y,0.,d.x):vec3(d,0.)));float on=uOn[int(vM.w+.5)],hi=smoothstep(1.,1.5,on);vec3 C;
 if(vM.y>.5&&vM.y<1.5){C=light(A,vW,N,.92,sunlit(vW,G))*mix(uDim,1.,hi*.6);}   // 잘린 면
 else{float sk=vL.x*vL.x,lp=vL.y*vL.y*4.;float rel=.72+.56*clamp(dot(N-G,vec3(.75,.55,-.35))+.5,0.,1.);
  C=A*(vec3(.80,.72,.62)*sk*1.05+vec3(2.30,1.45,.74)*lp*(.85+.55*hi)*mix(.30,1.,smoothstep(.2,1.,on)))*rel+A*SUNC*max(dot(N,uSun),0.)*sunlit(vW,G)*.55*step(.02,sk);C*=mix(uDim,1.,hi);}
 if(int(vM.w+.5)==${partIx.gallery}&&a.x>.6){float q=vW.y-21.66-(vW.z+41.32)*.5007,k=(q-1.9)/.92;if(vW.z<1.6){if(k>-1.&&k<7.)C*=mix(1.10,.40,smoothstep(.50,.99,fract(k)));if(q>.62&&vW.x<6.4)C*=mix(.5,1.,smoothstep(.62,1.0,q));C*=1.-.035*max(k,0.);}}   // 내쌓은 턱 밑의 그늘
 gl_FragColor=vec4(air(C,vW),1.);}`, { side: T.DoubleSide }), rooms);
  { const d = PEOPLE.kilt, U8 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0)), p = new Uint16Array(U8(d.p).buffer), P = new Float32Array(p.length), m = Float32Array.from(U8(d.m)), g = new T.InstancedBufferGeometry(); for (let i = 0; i < p.length; i++) P[i] = p[i] / 40000 - (i % 3 === 1 ? 0 : .5); g.setIndex(new T.BufferAttribute(new Uint16Array(U8(d.i).buffer), 1)); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(new Int8Array(U8(d.v).buffer), 3, true)); g.setAttribute('aC', new T.BufferAttribute(m, 1)); g.setAttribute('iP', new T.InstancedBufferAttribute(new Float32Array(crew.flat()), 4)); g.instanceCount = crew.length;
    add(g, mat('attribute float aC;attribute vec4 iP;varying vec3 vW,vG;varying float vC;flat varying float vI;void main(){vC=aC;vI=iP.w;float a=1.1+iP.z;mat2 r=mat2(cos(a),-sin(a),sin(a),cos(a));vec3 p=position*1.7;p.xz=r*p.xz;vG=normal;vG.xz=r*vG.xz;vW=iP.xyz+p;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}', `varying vec3 vW,vG;varying float vC;flat varying float vI;void main(){if(uPass>.5){gl_FragColor=vec4(1.);return;}vec3 N=normalize(vG),A=vC>1.5?vec3(.03,.024,.02):vC>.5?vec3(.27,.150,.085):vec3(.66,.60,.49);float on=uOn[int(vI+.5)];vec3 C=A*(vec3(.55,.48,.40)*(.6+.4*N.x)+vec3(1.6,1.05,.58)*(.45+.55*max(dot(N,normalize(vec3(.55,.6,.5))),0.)));gl_FragColor=vec4(air(C*mix(uDim,1.,smoothstep(1.,1.5,on)),vW),1.);}`, { side: T.DoubleSide }), rooms); }
  shDirty = dirty = true;
})();
/* 표면의 결이 풀리면 바꿔 끼운다 */
SCAN.job.then(ok => { const c = gl.getRenderTarget(); if (ok) { U.tS.value = scan(TS, SCAN.limeA, SCAN.limeB, 2.1, .95); U.tC.value = scan(small ? 512 : 1024, SCAN.limeA, SCAN.limeB); U.tD.value = scan(TS, SCAN.sandA, SCAN.sandB, 1.9, .8); } else { U.tS.value = oldS(); U.tD.value = oldD(); } gl.setRenderTarget(c); dirty = true; });

/* ───────── 그림자 지도: 빛과 형태가 바뀔 때만 다시 그린다 ───────── */
const SM = small ? 2048 : 4096, sunCam = new T.OrthographicCamera(-168, 168, 168, -168, 50, 900), sunFar = new T.OrthographicCamera(-760, 760, 760, -760, 300, 2700);
const depthRT = s => { const r = new T.WebGLRenderTarget(s, s, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false }); r.depthTexture = new T.DepthTexture(s, s, T.UnsignedIntType); return r; }, shRT = depthRT(SM), shRT2 = depthRT(SM); U.uShT.value = 1 / SM;
let farDirty = true, focus = false; const SPX = new T.Vector3(GizaSite.S.x, GizaSite.S.y + 8, GizaSite.S.z);
function shadows() {   // 가까운 지도는 대피라미드나 스핑크스 둘레를, 먼 지도는 고원 전체를 담는다
  const c = focus ? SPX : new T.Vector3(0, 52, 0), h = focus ? 62 : 168; Object.assign(sunCam, { left: -h, right: h, top: h, bottom: -h }); sunCam.position.copy(U.uSun.value).multiplyScalar(480).add(c); sunCam.lookAt(c); const m = new T.Vector3(-110, 0, 330); sunFar.position.copy(U.uSun.value).multiplyScalar(1500).add(m); sunFar.lookAt(m);
  const see = [ground, dome, core].map(o => [o, o.visible]); see.forEach(([o]) => o.visible = false); U.uSh.value = U.uSh2.value = dummy; U.uPass.value = 1; gl.setClearColor(0xffffff, 1);
  for (const [rt, q, M] of farDirty ? [[shRT, sunCam, U.uShM], [shRT2, sunFar, U.uShM2]] : [[shRT, sunCam, U.uShM]]) { far.visible = q === sunFar; q.updateMatrixWorld(); q.updateProjectionMatrix(); M.value.multiplyMatrices(q.projectionMatrix, q.matrixWorldInverse); gl.setRenderTarget(rt); gl.clear(); gl.render(scene, q); }
  far.visible = true; U.uPass.value = 0; U.uSh.value = shRT.depthTexture; U.uSh2.value = shRT2.depthTexture; see.forEach(([o, v]) => o.visible = v); core.visible = !U.uCased.value && !U.uCutOn.value; shDirty = farDirty = false;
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
  U, scene, partIx, casing, blocks: ringMesh.geometry.instanceCount, MAX: 32,
  set(cut, cased) { U.uCutOn.value = cut ? 1 : 0; U.uCased.value = cased ? 1 : 0; U.uSun.value.copy(SUN[cut ? 1 : 0]); section.visible = cut; today.visible = !cased; then.visible = cased; casing.visible = cased; core.visible = !cased && !cut; stale = shDirty = farDirty = dirty = true; },
  touch() { dirty = true; },
  resize(w, h) { hdr.setSize(w, h); acc.setSize(w, h); outU.uS.value.set(w, h); dirty = true; },
  jitter() { return n ? [halton(n, 2) - .5, halton(n, 3) - .5] : [0, 0]; },   // 다음 장을 그릴 때 옮길 화소
  /* 카메라와 상태가 그대로면 겹치고, 바뀌면 새로 시작한다. 더 겹칠 것이 없으면 false */
  probe(k) { if (clouds()) dirty = true; if (k !== key || dirty) { key = k; dirty = false; n = 0; } return n < api.MAX; },
  draw(target = null) {
    if (n < api.MAX) {
      if (swap(U.uCutOn.value > .5)) shDirty = true; const fc = !U.uCutOn.value && cam.position.distanceTo(SPX) < 520 && cam.position.length() > 330; if (fc !== focus) { focus = fc; shDirty = true; } if (shDirty) shadows(); U.uCam.value.copy(cam.position); U.uFrame.value = n % 32; gl.setRenderTarget(hdr); gl.setClearColor(0, 1); gl.clear(); gl.render(scene, cam); if (!n) { gl.setRenderTarget(acc); gl.clear(); } mixU.k.value = 1 / ++n; toAcc();
    }
    out(target);
  },
  get n() { return n; }, get near() { return nearN; }
};
api.set(false, false);
return api;
};
