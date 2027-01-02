/* 세 유적이 함께 쓰는 공기와 하늘: 공기층과 빛줄기, 부피를 따라가며 셈한 구름, 물에 비친 모습, 규칙으로 가지를 뻗는 나무 */
window.AIR = {
/* 그림자 지도를 시선을 따라 읽어 먼지 낀 공기가 햇빛을 받는 몫을 셈한다. 푸른빛이 먼저 흩어져 먼 곳일수록 흐리고 푸르다 */
glsl: o => `
#define AK ${o.k}
#define LK ${o.low}
#define LH ${o.h}
#define LY ${o.y}
#define DR ${o.reach}
#define DK ${o.dust}
float lobe(float u){float v=u*u;return .20*v+.95*v*v*u;}   // 해 쪽을 볼수록 빛줄기가 뚜렷하다
float jit(float k){return fract(52.9829189*fract(dot(gl_FragCoord.xy+(uFrame+k)*5.588238,vec2(.06711056,.00583715))));}
float beams(vec3 d,float m){vec4 h=uShM*vec4(uCam+d*m*jit(5.),1.);vec3 c=h.xyz*.5+.5;return abs(h.x)<.985&&abs(h.y)<.985&&c.z<.997?step(c.z-.0006,textureLod(uSh,c.xy,0.).r):1.;}   // 한 장에 한 점씩, 자리를 옮겨 가며 서른두 장을 겹친다
vec3 air(vec3 c,vec3 P){vec3 d=P-uCam;float l=length(d);if(l<.01)return c;d/=l;
 float a=exp(-max(uCam.y-(LY),0.)/LH),b=exp(-max(P.y-(LY),0.)/LH),q=P.y-uCam.y,hf=abs(q)>1.?clamp(LH*(a-b)/q,0.,1.):a;   // 낮은 곳에 깔린 엷은 안개
 float mu=max(dot(d,uSun),0.),u=mu*mu;vec3 ex=exp(-l*(AK+LK*hf)*vec3(.94,1.,1.06));c=c*ex+(mix(${o.s0},${o.s1},max(d.y,0.))+${o.sun}*${o.lobe}*u*u*u)*vec3(.60,.79,1.04)*(1.-ex);
 if(uCutOn<.5){float m=min(l,DR),k=1.-exp(-m*(DK${o.near||''}));c=c*(1.-.6*k)+SUNC*k*beams(d,m)*(.085+lobe(u));}return c;}
`,
lib: `uniform sampler2D uCl,uRe;uniform mat4 uReM;uniform float uReOn;
vec4 cloud(vec3 d){vec2 q=vec2(atan(d.z,d.x)/6.2831853+.5,(asin(clamp(d.y,-1.,1.))+.03)/1.1);return q.y<0.||q.y>1.?vec4(0.):textureLod(uCl,q,0.);}
`,
uni: T => { const z = new T.DataTexture(new Uint8Array(4), 1, 1); z.needsUpdate = true; return { uCl: { value: z }, uRe: { value: z }, uReM: { value: new T.Matrix4() }, uReOn: { value: 0 } }; },
dome: `varying vec3 vD;void main(){vec3 d=normalize(vD),c=sky(d);if(d.y>.0){vec2 p=d.xz/(d.y+.12);float a=relief(p*vec2(.055,.16)+.2).a,b=relief(p*vec2(.021,.05)+.6).a;c=mix(c,vec3(1.03,1.0,.96),smoothstep(.50,.92,a*.45+b*.75)*smoothstep(.02,.16,d.y)*.26);}
 vec3 e=normalize(d+(vec3(jit(1.),jit(9.),jit(17.))-.5)*.0022);vec4 k=cloud(e);c=c*(1.-k.a)+k.rgb;if(uCutOn<.5&&d.y>.0){float mu=max(dot(d,uSun),0.);c*=1.-(1.-beams(d,DR))*min(.55,DR*DK*9.*lobe(mu*mu));}gl_FragColor=vec4(c,1.);}`,
/* 구름: 둥근 지구 위 1.4–3.2 km의 층을 시선을 따라 걸으며 짙기를 더하고, 걸음마다 해 쪽으로 다시 걸어 그늘을 셈한다. 해가 바뀔 때 한 번만 굽는다 */
clouds({ T, gl, U, LIB, seed, cover, small }) {
  const W = small ? 1536 : 4096, H = small ? 384 : 1024, N = 16, rt = new T.WebGLRenderTarget(W, H, { type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false, depthBuffer: false }); rt.texture.wrapS = T.RepeatWrapping; rt.scissorTest = true;
  const m = new T.ShaderMaterial({ uniforms: Object.assign({}, U, { uCl: { value: null } }), depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: LIB + `varying vec2 v;
float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 e=vec2(0.,1.);return mix(mix(mix(h3(i),h3(i+e.yxx),f.x),mix(h3(i+e.xyx),h3(i+e.yyx),f.x),f.y),mix(mix(h3(i+e.xxy),h3(i+e.yxy),f.x),mix(h3(i+e.xyy),h3(i+e.yyy),f.x),f.y),f.z);}
const float RE=6.371e6,H0=1400.,H1=2700.;
float hit(float s,float h){float a=2.*RE*h+h*h;return a/(RE*s+sqrt(RE*s*RE*s+a));}
float dens(vec3 p,int oct){float h=(p.y-H0)/(H1-H0);if(h<0.||h>1.)return 0.;vec2 q=p.xz/3100.+${seed.toFixed(1)};float cv=ns(q)*.62+ns(q*2.3+4.)*.38;cv=smoothstep(${cover.toFixed(3)},${(cover + .30).toFixed(3)},cv);if(cv<=0.)return 0.;
 float top=.25+.75*cv,pr=smoothstep(0.,.07,h)*(1.-smoothstep(top*.35,top,h));float a=.5,s=0.;vec3 k=p/560.+${seed.toFixed(1)};for(int i=0;i<oct;i++){float n=n3(k);s+=a*(i==0?n:1.-abs(n*2.-1.));k=k*2.13+vec3(3.7,1.9,5.3);a*=.5;}return max(pr*(.55+.75*cv)+s*.95-1.12,0.)*2.4;}
void main(){float az=(v.x-.5)*6.2831853,el=v.y*1.1-.03;if(el<.004){gl_FragColor=vec4(0.);return;}vec3 d=vec3(cos(el)*cos(az),sin(el),cos(el)*sin(az));
 float t0=hit(d.y,H0),t1=min(hit(d.y,H1),t0+15000.),dt=(t1-t0)/54.,t=t0+dt*h1(gl_FragCoord.xy*.37),Tr=1.;vec3 C=vec3(0.);float mu=dot(d,uSun),ph=.55+.55*pow(max(mu,0.),4.)+1.6*pow(max(mu,0.),40.),dd=0.,dw=0.;
 for(int i=0;i<54;i++){vec3 p=d*t;p.y+=t*t*(1.-d.y*d.y)/(2.*RE);p.xz+=420.*(vec2(ns(p.xz/1500.),ns(p.xz/1500.+17.))-.5);float q=dens(p,5);if(q>.002){float o=0.,s=70.;vec3 r=p;for(int j=0;j<5;j++){r+=uSun*s;o+=dens(r,3)*s;s*=1.7;}
   float h=(p.y-H0)/(H1-H0),sg=q*.011,A=1.-exp(-sg*dt),lt=max(exp(-o*.0085),.45*exp(-o*.0021))*(1.-.45*exp(-q*7.));vec3 L=SUNC*lt*ph*1.12+mix(vec3(.50,.55,.62),vec3(.72,.82,.98),h)*.86;C+=Tr*A*L;dd+=Tr*A*t;dw+=Tr*A;Tr*=1.-A;if(Tr<.01)break;}t+=dt;}
 float a=1.-Tr;if(dw>0.){float f=exp(-(dd/dw)/42000.);vec3 z=sky(normalize(vec3(d.x,max(d.y,0.)*.4+.02,d.z)));C=mix(z*a*vec3(.90,.95,1.),C,f);float g=mix(.35,1.,f)*smoothstep(.004,.05,el);C*=g;a*=g;}gl_FragColor=vec4(C,a);}` });
  const s = new T.Scene(), q = new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)), m), c = new T.Camera(), was = new T.Vector3(); q.frustumCulled = false; s.add(q); let k = 0;
  return () => { if (was.distanceTo(U.uSun.value) > 1e-4) { was.copy(U.uSun.value); k = 0; } if (k >= N) return false; const ac = gl.autoClear, o = gl.getRenderTarget(); gl.autoClear = false; rt.scissor.set(k * W / N, 0, W / N, H); gl.setRenderTarget(rt); gl.render(s, c); gl.setRenderTarget(o); gl.autoClear = ac; if (++k === N) U.uCl.value = rt.texture; return true; };
},
/* 물에 비친 모습: 수면에 대고 뒤집은 자리에서 반 크기로 한 번 더 그린다 */
mirror({ T, gl, scene, U, y, hide = () => [] }) {
  const rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true, stencilBuffer: true }), vc = new T.PerspectiveCamera(), none = U.uRe.value, pl = new T.Plane(), cp = new T.Vector4(), q = new T.Vector4(), nm = new T.Matrix3(), B = new T.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1), S = new T.Matrix4().set(1, 0, 0, 0, 0, -1, 0, 2 * y, 0, 0, 1, 0, 0, 0, 0, 1), X = new T.Matrix4().makeScale(1, -1, 1);
  return { size(w, h) { rt.setSize(Math.max(4, w >> 1), Math.max(4, h >> 1)); }, off() { U.uReOn.value = 0; }, draw(cam) {
    cam.updateMatrixWorld(); vc.matrixAutoUpdate = false; vc.matrixWorld.multiplyMatrices(S, cam.matrixWorld).multiply(X); vc.matrixWorldInverse.copy(vc.matrixWorld).invert(); vc.updateMatrixWorld = () => {}; vc.projectionMatrix.copy(cam.projectionMatrix); const e = vc.projectionMatrix.elements; e[9] *= -1;   // 위아래로 뒤집은 화면
    U.uReM.value.copy(B).multiply(vc.projectionMatrix).multiply(vc.matrixWorldInverse);
    pl.setComponents(0, 1, 0, -(y + .02)); pl.applyMatrix4(vc.matrixWorldInverse, nm.getNormalMatrix(vc.matrixWorldInverse)); cp.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant); q.set((Math.sign(cp.x) + e[8]) / e[0], (Math.sign(cp.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); cp.multiplyScalar(2 / cp.dot(q)); e[2] = cp.x; e[6] = cp.y; e[10] = cp.z + 1; e[14] = cp.w; vc.projectionMatrixInverse.copy(vc.projectionMatrix).invert();
    const hd = hide(), vis = hd.map(o => o.visible); hd.forEach(o => o.visible = false); U.uRe.value = none; U.uReOn.value = 0; U.uCam.value.setFromMatrixPosition(vc.matrixWorld); gl.setRenderTarget(rt); gl.setClearColor(0, 1); gl.clear(); gl.render(scene, vc); hd.forEach((o, i) => o.visible = vis[i]); U.uRe.value = rt.texture; U.uReOn.value = 1; U.uCam.value.setFromMatrixPosition(cam.matrixWorld);
  } };
},
/* 등잔: 토기 접시에 기름을 담고 심지를 세웠다. 불꽃은 빛을 내는 재질이고, 둘레의 공기가 은은하게 밝아진다. list: [x, y, z, 부분 번호] */
lamps({ T, add, mat, parent, list }) {
  const prof = [[0, 0], [.10, 0], [.115, .02], [.05, .05], [.032, .12], [.030, .46], [.045, .52], [.15, .585], [.165, .62], [.150, .612], [.10, .575], [0, .565]].map(p => new T.Vector2(...p));
  for (const [x, y, z, i] of list) {
    add(new T.LatheGeometry(prof, 40).translate(x, y, z), mat('varying vec3 vW,vG;void main(){vW=position;vG=normal;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}', `varying vec3 vW,vG;void main(){if(uPass>.5){gl_FragColor=vec4(1.);return;}vec3 N=normalize(vG)*(gl_FrontFacing?1.:-1.),L=vec3(${x.toFixed(3)},${(y + .74).toFixed(3)},${z.toFixed(3)}+.12)-vW;float l=length(L);vec4 t=relief(vW.xy*2.3+vW.z);vec3 A=mix(vec3(.30,.140,.070),vec3(.46,.245,.130),t.a);if(length(vW.xz-vec2(${x.toFixed(3)},${z.toFixed(3)}))<.10&&N.y>.7)A=vec3(.10,.065,.02);gl_FragColor=vec4(air(A*(vec3(2.3,1.45,.74)*max(dot(N,L)/l,0.)*.16/(.02+l*l)+vec3(.42,.27,.15)*(.6+.4*N.x))*mix(uDim,1.,smoothstep(1.,1.5,uOn[${i}])),vW),1.);}`, { side: T.DoubleSide }), parent);
    const q = add(new T.PlaneGeometry(1, 1), mat(`varying vec2 v;void main(){v=uv*2.-1.;vec4 c=viewMatrix*vec4(${x.toFixed(3)},${(y + .78).toFixed(3)},${z.toFixed(3)}+.12,1.);c.xy+=v*1.5;c.z+=.10;gl_Position=uPass>.5?vec4(2.,2.,2.,1.):projectionMatrix*c;}`, `varying vec2 v;void main(){vec2 p=v*1.5;float h=(p.y+.09)/.26,w=.036*sqrt(max(h,0.))*(1.-h)*2.4,e=abs(p.x+.008*sin(h*5.))-w,on=mix(uDim,1.,smoothstep(1.,1.5,uOn[${i}]));vec3 c=vec3(0.);if(h>0.&&h<1.){float k=smoothstep(.006,-.016,e);c=mix(vec3(9.,2.6,.35),vec3(16.,11.,4.6),smoothstep(-.002,-.018,e)*smoothstep(1.,.35,h))*k*mix(.45,1.,smoothstep(0.,.25,h));}
     float r=length(p);c+=vec3(1.,.52,.18)*(.30*exp(-r*r*34.)+.085*exp(-r*r*4.2))*smoothstep(1.5,1.0,r);gl_FragColor=vec4(c*on,1.);}`, { transparent: true, depthWrite: false, blending: T.AdditiveBlending }), parent); q.renderOrder = 6;
  }
},
/* 나무: 글자를 바꾸어 쓰는 규칙(L-system)으로 가지를 뻗는다. F = 가지 한 마디, [ ] = 갈래, & = 숙이기, / = 돌리기, L = 잎 뭉치 */
tree({ T, geo, seed = 1, depth = 5, leaf = 2 }) {
  let r = seed * 7919 % 2147483647; const rnd = () => (r = r * 48271 % 2147483647) / 2147483647; let w = 'FA';
  for (let i = 0; i < depth; i++) w = w.replace(/A/g, () => { const u = rnd(); return i > depth - 2 ? 'FL' : u < .34 ? '[&FA]//[&FA]' : u < .82 ? '[&FA]///[&FA]////[&FA]' : 'F[&FA]////[&FA]'; });
  const p = [], n = [], l = [], V = (...a) => new T.Vector3(...a), st = []; let c = { o: V(0, -.12, 0), q: new T.Quaternion(), s: .46, w: .085, g: 0 }; const tips = [];
  for (const ch of w) {
    if (ch === '[') st.push({ o: c.o.clone(), q: c.q.clone(), s: c.s, w: c.w, g: c.g }), c = { o: c.o.clone(), q: c.q.clone(), s: c.s * (.74 + .14 * rnd()), w: c.w * .70, g: c.g + 1 };
    else if (ch === ']') c = st.pop();
    else if (ch === '&') c.q.multiply(new T.Quaternion().setFromAxisAngle(V(0, 0, 1), .42 + .34 * rnd()));
    else if (ch === '/') c.q.multiply(new T.Quaternion().setFromAxisAngle(V(0, 1, 0), 1.05 + .5 * rnd()));
    else if (ch === 'L') tips.push(c.o.clone());
    else if (ch === 'F') { const up = V(0, 1, 0).applyQuaternion(c.q), e = c.o.clone().addScaledVector(up, c.s); const bend = V(rnd() - .5, .35 * (c.g > 1 ? -.4 : 1) * rnd(), rnd() - .5).multiplyScalar(c.s * .22); e.add(bend); const d = e.clone().sub(c.o).normalize(), t1 = V(d.y, -d.x, .3).cross(d).normalize(), t2 = d.clone().cross(t1), M = c.g < 2 ? 7 : c.g < 4 ? 5 : 3, w1 = c.w * .80;
      for (let j = 0; j < M; j++) { const P = (k, e_) => { const a = k / M * 6.28319, N = t1.clone().multiplyScalar(Math.cos(a)).addScaledVector(t2, Math.sin(a)); return [(e_ ? e : c.o).clone().addScaledVector(N, e_ ? w1 : c.w), N]; }; for (const [k, e_] of [[j, 0], [j + 1, 0], [j + 1, 1], [j, 0], [j + 1, 1], [j, 1]]) { const [A, N] = P(k, e_); p.push(A.x, A.y, A.z); n.push(N.x, N.y, N.z); l.push(0, e_, 0, 1); } }
      c.o = e; c.w = w1; if (c.g > 2 && rnd() < .5) tips.push(e.clone()); }
  }
  const mid = V(0, 1.15, 0); for (const o of tips) for (let i = 0; i < leaf; i++) { const d = o.clone().sub(mid).normalize(), f = d.clone().add(V(rnd() - .5, rnd() * .9, rnd() - .5).multiplyScalar(1.2)).normalize(), t1 = V(rnd() - .5, rnd() - .5, rnd() - .5).cross(f).normalize(), t2 = f.clone().cross(t1), s = .17 + .10 * rnd(), q0 = o.clone().add(V(rnd() - .5, rnd() * .6 - .1, rnd() - .5).multiplyScalar(.22)), h = rnd();
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { const q = q0.clone().addScaledVector(t1, u * s).addScaledVector(t2, v * s), m = q.clone().sub(mid).multiplyScalar(.7).add(d).normalize(); p.push(q.x, q.y, q.z); n.push(m.x, m.y, m.z); l.push(u, v, h, 0); } }
  return geo({ position: [p, 3], normal: [n, 3], aL: [l, 4] });
}
};
