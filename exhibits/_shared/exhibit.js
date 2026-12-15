/* ============================================================
 * VESTIGIUM 도판 열람 — 공통 3D 서고 전시 엔진 (2026-12-15)
 * exhibits/athens/index.html(첫 전시)의 화면·카메라 연출을 그림 1~2점용으로 일반화했다.
 * 각 전시 index.html이 window.EXHIBIT를 정의한 뒤 이 파일을 불러온다.
 *
 * window.EXHIBIT = {
 *   title, path,                 // <title>, 상단 바 가운데 작은 글씨
 *   topRight,                    // 상단 바 오른쪽 (예: '다비드 1814')
 *   pics: [{ key:'A', src, W, H, ko, en, by, frame }],   // 1~2점. W·H는 이미지 픽셀
 *   steps: [ { pic, intro|big, html } | { pic, box:[x0,y0,x1,y1] 또는 cam:{p,t}, en, name, who, html } ],
 *   notes: { title, items:[{tag, h, p:[...]}] },        // 선택 — 하단 열람 주해
 *   credit: '그림 정보 문장'
 * }
 * 장면 i의 box는 그림 픽셀 좌표. 첫 그림은 방 A(z=0), 둘째 그림은 아치·통로 너머 방 B(z=-45).
 * ?embed=1 — 사이트 기록 열람 창 안(상단 바 숨김). #s<n> — 시작 장면.
 * ============================================================ */
(function(){
const X=window.EXHIBIT;
if(/[?&]embed=1/.test(location.search))document.documentElement.classList.add('embed');
if(X.pics.length<2)document.documentElement.classList.add('single');
document.title='VESTIGIUM · '+X.title;
const S=X.steps;

/* ---------- 마크업 ---------- */
const emblem=window.IBA_EMBLEM?IBA_EMBLEM.internal({color:'#2fae5e',bg:'#040806'}):'';
const imgs=X.pics.map(p=>`<img id="pic${p.key}" src="${p.src}" alt="${p.ko} — ${p.by}" hidden>`).join('');
const chaps=X.pics.map((p,i)=>`<button class="chap${i?'':' on'}" data-pic="${p.key}"><canvas data-pic="${p.key}" width="64" height="${Math.round(64*p.H/p.W)}"></canvas><span><b>${String(i+1).padStart(2,'0')}</b> ${p.en}<i>도판 ${p.key} · ${p.by}</i></span></button>`).join('');
const notes=X.notes?`<section class="after" id="talk"><div class="wrap"><p class="sec">§ 02 · 열람 주해</p><h2>${X.notes.title}</h2><div class="cols">${X.notes.items.map((q,i)=>`<div class="q"><p class="tag">주해 ${i+1} · ${q.tag}</p><h3>${q.h}</h3>${q.p.map(t=>`<p>${t}</p>`).join('')}</div>`).join('')}</div></div></section>`:'';
document.body.innerHTML=`
<section id="story" aria-label="${X.title} 순서대로 보기">
  <div class="stage" id="stage">
    <canvas id="gl" aria-hidden="true"></canvas>
    <div class="top"><span class="org"><svg viewBox="0 0 400 400" aria-hidden="true">${emblem}</svg><span>국제기록보존기구 관리국<i>IBA · Management Bureau</i></span></span><b>VESTIGIUM<small>흔적 열람 체계 · 항목 열람</small></b><span class="stat"><em class="blink">■</em> 열람 중 · ${X.topRight}</span></div>
    ${imgs}<img id="flat" src="${X.pics[0].src}" alt="" hidden style="position:absolute;inset:0;width:100%;height:100%;object-fit:contain">
    <figure class="inset" id="inset" style="margin:0"><canvas id="det" width="400" height="312"></canvas><figcaption id="detcap"></figcaption></figure>
    <div class="chaps">${chaps}</div>
    <div class="bar"><i id="barfill"></i></div>
  </div>
  <div class="steps" id="steps"></div>
</section>
<div class="ctrl off" id="ctrl" aria-label="장면 이동">
  <button id="prev" aria-label="이전 장면">↑</button><span id="count">0 / 0</span><button id="next" aria-label="다음 장면">↓</button>
</div>
<section class="index" id="index"><div class="wrap"><p class="sec">§ 01 · 색인</p><h2>항목으로 바로 가기</h2><div class="chips" id="chips"></div></div></section>
${notes}
<footer><div class="wrap">${X.credit}<p class="sys">↑ ↓ 키 또는 오른쪽 아래 버튼으로 항목을 넘긴다 · VESTIGIUM v2.4 · 최종 갱신 1987 · 반입승인 대기 중</p></div></footer>`;

/* ---------- 그림 배치 ---------- */
const PIC={};
X.pics.forEach((p,i)=>{
  const roomH=i?7:7.4, w=Math.min(8,roomH*p.W/p.H), h=w*p.H/p.W;
  PIC[p.key]={...p,img:document.getElementById('pic'+p.key),w,h,cx:0,cy:i?Math.max(3.55,.75+h/2):Math.max(4.2,.9+h/2),z0:i?-45:0,idx:i};
});
const KEYS=X.pics.map(p=>p.key);
/* 도입·표제 장면의 기본 카메라 — 첫 전시(athens)의 값을 그림 크기에 맞춰 늘린다 */
S.forEach(s=>{if((s.intro||s.big)&&!s.cam){const p=PIC[s.pic],k=Math.max(p.h/(p.idx?5.3:6.25),p.w/8);
  s.cam=p.idx?{p:[0,p.cy-1.05,p.z0+11.8*k],t:[0,p.cy-.05,p.z0]}:{p:[0,p.cy-1.6,12.5*k],t:[0,p.cy-.1,0]}}});

const steps=document.getElementById('steps'),stage=document.getElementById('stage'),cv=document.getElementById('gl'),barfill=document.getElementById('barfill');
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
steps.innerHTML=S.map((s,i)=>`<div class="step" data-i="${i}" id="s${i}"><div class="card${s.intro||s.big?' intro':''}">${s.intro||s.big?`<p class="path">VESTIGIUM ▸ 항목 열람 ▸ 도판 ${s.pic} · ${PIC[s.pic].ko}</p>`+s.html:`<p class="no"><span>항목 ${String(i).padStart(2,'0')} / ${S.length-1}</span><span>도판 ${s.pic}</span></p><p class="en">${s.en}</p><h2>${s.name}</h2><p class="who">${s.who}</p>${s.html}`}</div></div>`).join('');
document.getElementById('chips').innerHTML=S.map((s,i)=>s.intro?'':`<button data-go="${i}"><b>${String(i).padStart(2,'0')}</b>${s.name||PIC[s.pic].ko}</button>`).join('');
function ready(el){return el.complete&&el.naturalWidth?Promise.resolve():new Promise(r=>{el.onload=r;el.onerror=r})}
function world(p,px,py){const u=px/p.W,v=py/p.H;return[p.cx+(u-.5)*p.w,p.cy+(.5-v)*p.h,p.z0]}
const FOV=40,TAN=Math.tan(FOV*Math.PI/360);
function area(i){const w=stage.clientWidth,h=stage.clientHeight,mob=w<=800;
  if(!S[i].box)return mob?{x:0,y:40,w,h:h*.5}:{x:0,y:0,w,h};if(mob)return{x:0,y:56,w,h:h*.36};const ax=Math.min(470,w*.4);return{x:ax,y:50,w:w-ax,h:h-50}}
let K=[];
function keys(){const h=stage.clientHeight;K=S.map((s,i)=>{const a=area(i),p=PIC[s.pic];let pos,tg,box=[0,0,0,0],spot=0;
  if(s.cam){tg=s.cam.t;const k=Math.max(1,1.1/(stage.clientWidth/h));pos=s.cam.p.map((v,j)=>tg[j]+(v-tg[j])*k)}else{const b=s.box,c=world(p,(b[0]+b[2])/2,(b[1]+b[3])/2);tg=c;
    const bw=(b[2]-b[0])/p.W*p.w,bh=(b[3]-b[1])/p.H*p.h;
    const d=Math.max(bh*h/(2*TAN*.8*a.h),bw*h/(2*TAN*.8*a.w),1.1);
    pos=[c[0],c[1]+.05*d,c[2]+d];box=[b[0]/p.W,1-b[3]/p.H,b[2]/p.W,1-b[1]/p.H];spot=1}
  return{pos,tg,ax:a.x+a.w/2,ay:a.y+a.h/2,box,spot,pic:s.pic}})}
/* 방 A → 방 B: 그림 A를 지나 통로로 들어가는 경유점 */
const VIA={};
if(KEYS[1]){const last=S.reduce((n,s,i)=>s.pic===KEYS[0]?i:n,0),cy=PIC[KEYS[0]].cy;
  VIA[last]={p:[[0.05,cy+.25,1.2],[0.05,cy+.2,-4.2],[0,cy-.1,-14],[0,3,-25]],t:[[0.05,cy+.25,-6],[0.05,cy+.2,-12],[0,cy-.4,-24],[0,3.4,-40]]}}
const sm=t=>{t=Math.min(1,Math.max(0,(t-.15)/.7));return t*t*(3-2*t)};
let three=null;
function crPath(pts,t){const n=pts.length-1,f=Math.min(n-1e-6,t*n),i=Math.floor(f),u=f-i;
  const p0=pts[Math.max(0,i-1)],p1=pts[i],p2=pts[i+1],p3=pts[Math.min(n,i+2)];
  return p1.map((_,k)=>{const a=p0[k],b=p1[k],c=p2[k],d=p3[k];return .5*((2*b)+(-a+c)*u+(2*a-5*b+4*c-d)*u*u+(-a+3*b-3*c+d)*u*u*u)})}
function camAt(P){const i=Math.min(K.length-2,Math.floor(P)),raw=P-i,t=reduce?Math.round(raw):sm(raw),a=K[i],b=K[i+1];
  const L=(x,y)=>x+(y-x)*t;let pos,tg;
  if(VIA[i]){pos=crPath([a.pos,...VIA[i].p,b.pos],t);tg=crPath([a.tg,...VIA[i].t,b.tg],t)}
  else{const lift=Math.sin(Math.PI*t)*.04*Math.hypot(b.pos[0]-a.pos[0],b.pos[1]-a.pos[1],b.pos[2]-a.pos[2]);
    pos=a.pos.map((v,k)=>L(v,b.pos[k])+(k===2?lift:0));tg=a.tg.map((v,k)=>L(v,b.tg[k]))}
  let spotA=a.spot*(1-Math.min(1,t*3)),spotB=b.spot*Math.max(0,t*3-2);
  return{pos,tg,ax:L(a.ax,b.ax),ay:L(a.ay,b.ay),i,t,a,b,spotA,spotB,cur:Math.round(P)}}
function progress(){const els=steps.children,mid=innerHeight/2;let P=0;
  for(let i=0;i<els.length;i++){const r=els[i].getBoundingClientRect(),c=r.top+r.height/2;if(c<=mid)P=i;
    if(i<els.length-1){const r2=els[i+1].getBoundingClientRect(),c2=r2.top+r2.height/2;if(c<=mid&&c2>mid){P=i+(mid-c)/(c2-c);break}}}
  return Math.min(els.length-1,Math.max(0,P))}
function initThree(){
  const T=THREE,R=new T.WebGLRenderer({canvas:cv,antialias:true});R.setPixelRatio(Math.min(devicePixelRatio||1,2));
  const scene=new T.Scene();scene.background=new T.Color(0x040806);scene.fog=new T.Fog(0x040806,26,80);
  const cam=new T.PerspectiveCamera(FOV,1,.05,200);
  const tex=el=>{const t=new T.Texture(el);t.minFilter=T.LinearFilter;t.generateMipmaps=false;t.needsUpdate=true;return t};
  const mats={};
  const box=(w,h,d,x,y,z,mat)=>{const b=new T.Mesh(new T.BoxGeometry(w,h,d),mat);b.position.set(x,y,z);scene.add(b);return b};
  for(const k of KEYS){const p=PIC[k];
    const m=new T.ShaderMaterial({uniforms:{img:{value:tex(p.img)},box:{value:new T.Vector4()},spot:{value:0},bright:{value:p.idx?1.12:1}},
      vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`uniform sampler2D img;uniform vec4 box;uniform float spot,bright;varying vec2 vUv;void main(){vec3 c=texture2D(img,vUv).rgb*bright;
        float e=max(max(box.x-vUv.x,vUv.x-box.z),max(box.y-vUv.y,vUv.y-box.w));
        c=mix(c,c*vec3(.22,.3,.25),spot*smoothstep(-.005,.03,e));c=mix(c,vec3(.34,.81,.52),.9*spot*(1.-smoothstep(0.,.0024,abs(e))));gl_FragColor=vec4(c,1.);}`});
    mats[k]=m;const mesh=new T.Mesh(new T.PlaneGeometry(p.w,p.h),m);mesh.position.set(p.cx,p.cy,p.z0);scene.add(mesh);
    const fm=new T.MeshStandardMaterial({color:p.idx?0x2c3830:0x3f4d44,metalness:.6,roughness:.4}),fw=.22;
    [[p.w+fw*2,fw,0,p.h/2+fw/2],[p.w+fw*2,fw,0,-p.h/2-fw/2],[fw,p.h,-p.w/2-fw/2,0],[fw,p.h,p.w/2+fw/2,0]].forEach(([w,h,x,y])=>box(w,h,.18,p.cx+x,p.cy+y,p.z0+.06,fm))}
  // 방 A — 제1보존서고
  const wallA=new T.MeshStandardMaterial({color:0x2a3a30,roughness:.95}),floorA=new T.MeshStandardMaterial({color:0x17231c,roughness:.35,metalness:.15});
  const pA=PIC[KEYS[0]],top=pA.cy+pA.h/2,bot=pA.cy-pA.h/2;
  box(30,.2,32,0,-.1,15,floorA);box(30,.2,32,0,11.1,15,wallA);
  box(15-pA.w/2,11.2,.4,-pA.w/2-(15-pA.w/2)/2,5.5,-.2,wallA);box(15-pA.w/2,11.2,.4,pA.w/2+(15-pA.w/2)/2,5.5,-.2,wallA);
  box(pA.w,bot,.4,0,bot/2,-.2,wallA);box(pA.w,11.2-top,.4,0,top+(11.2-top)/2,-.2,wallA);
  box(.4,11.2,32,-15,5.5,15,wallA);box(.4,11.2,32,15,5.5,15,wallA);
  const brass=new T.MeshStandardMaterial({color:0x7d8c82,metalness:.8,roughness:.3}),rope=new T.MeshStandardMaterial({color:0x1f5234,roughness:.8});
  const xs=[-6,-3,0,3,6];xs.forEach(x=>{box(.08,1,.08,x,.5,3.2,brass);const s=new T.Mesh(new T.SphereGeometry(.09,16,12),brass);s.position.set(x,1.02,3.2);scene.add(s)});
  for(let j=0;j<xs.length-1;j++){const a=xs[j],b=xs[j+1];const c=new T.CatmullRomCurve3([new T.Vector3(a,.98,3.2),new T.Vector3((a+b)/2,.7,3.2),new T.Vector3(b,.98,3.2)]);scene.add(new T.Mesh(new T.TubeGeometry(c,24,.03,8),rope))}
  if(KEYS[1]){
    // 통로와 방 B — 어두운 석실
    const stone=new T.MeshStandardMaterial({color:0x223029,roughness:.95,side:T.BackSide}),stoneF=new T.MeshStandardMaterial({color:0x18221c,roughness:.9});
    const stoneD=new T.MeshStandardMaterial({color:0x223029,roughness:.95,side:T.DoubleSide});
    const pl=(w,h,x,y,z,rx,ry)=>{const q=new T.Mesh(new T.PlaneGeometry(w,h),stoneD);q.position.set(x,y,z);q.rotation.set(rx,ry,0);scene.add(q)};
    pl(24,8,-2.5,4,-19.2,0,Math.PI/2);pl(24,8,2.5,4,-19.2,0,Math.PI/2);pl(5,24,0,0,-19.2,-Math.PI/2,0);pl(5,24,0,8,-19.2,Math.PI/2,0);
    const roomB=new T.Mesh(new T.BoxGeometry(20,10,22),stone);roomB.position.set(0,5,-42);scene.add(roomB);
    const pB=PIC[KEYS[1]],tB=pB.cy+pB.h/2,bB=pB.cy-pB.h/2,side=10-pB.w/2;
    box(side,10,.3,-pB.w/2-side/2,5,-45.1,stoneF);box(side,10,.3,pB.w/2+side/2,5,-45.1,stoneF);box(pB.w,bB,.3,0,bB/2,-45.1,stoneF);box(pB.w,10-tB,.3,0,tB+(10-tB)/2,-45.1,stoneF);
    box(20,.05,14,0,.03,-38,stoneF);
    for(let z=-10;z>-30;z-=6){const l=new T.PointLight(0xc8ffdc,.9,9,2);l.position.set(0,6.5,z);scene.add(l);const s=new T.Mesh(new T.BoxGeometry(.14,.05,1.6),new T.MeshBasicMaterial({color:0xd8ffe6}));s.position.copy(l.position);scene.add(s)}
    const sp=new T.SpotLight(0xeefff4,2.2,30,.5,.5,1.2);sp.position.set(0,9,-36);sp.target.position.set(0,pB.cy,-45);scene.add(sp,sp.target);
    [-4,-1.3,1.3,4].forEach(x=>box(.08,1,.08,x,.5,-41.6,brass));
  }
  scene.add(new T.HemisphereLight(0xe6fff0,0x34483c,.85));const dl=new T.DirectionalLight(0xffffff,.55);dl.position.set(4,10,12);scene.add(dl);
  // 후처리: 이동 흐림·비네트·통로 어둠
  const rt=new T.WebGLRenderTarget(2,2);const pq=new T.Scene(),oc=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const pm=new T.ShaderMaterial({uniforms:{t:{value:rt.texture},vel:{value:new T.Vector2()},zoom:{value:0},dark:{value:0}},
    vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`uniform sampler2D t;uniform vec2 vel;uniform float zoom,dark;varying vec2 v;void main(){vec3 c=vec3(0.);
      for(int i=0;i<14;i++){float k=float(i)/13.-.5;vec2 q=v+vel*k+(v-.5)*zoom*k;c+=texture2D(t,clamp(q,0.,1.)).rgb;}c/=14.;
      float vg=smoothstep(1.15,.35,length(v-.5));c*=mix(1.,vg,.55);c*=1.-dark;gl_FragColor=vec4(c,1.);}`});
  pq.add(new T.Mesh(new T.PlaneGeometry(2,2),pm));
  three={T,R,scene,cam,mats,rt,pq,oc,pm,prev:null,prevT:null};
}
let shown=0;
function size(){if(!three)return;const w=stage.clientWidth,h=stage.clientHeight;three.R.setSize(w,h,false);const pr=three.R.getPixelRatio();three.rt.setSize(w*pr,h*pr);three.cam.aspect=w/h;three.cam.updateProjectionMatrix();keys()}
let visible=true,lastCur=-1;
const inset=document.getElementById('det'),insetCap=document.getElementById('detcap'),ix=inset.getContext('2d');
function drawInset(s){const p=PIC[s.pic],w=inset.width,h=Math.round(w*p.H/p.W);inset.height=h;ix.drawImage(p.img,0,0,w,h);
  if(s.box){const k=w/p.W;ix.strokeStyle='#56cf85';ix.lineWidth=3;ix.strokeRect(s.box[0]*k,s.box[1]*k,(s.box[2]-s.box[0])*k,(s.box[3]-s.box[1])*k)}
  insetCap.textContent=p.ko+(s.box?' · '+s.name:'');
  document.querySelectorAll('.chap').forEach(el=>el.classList.toggle('on',el.dataset.pic===s.pic))}
let mx=0,my=0,smx=0,smy=0;
function frame(time){requestAnimationFrame(frame);if(!visible||!three)return;
  const target=progress();shown+=(target-shown)*(reduce?1:.09);if(Math.abs(target-shown)<1e-4)shown=target;
  smx+=(mx-smx)*.04;smy+=(my-smy)*.04;
  const c=camAt(shown),{cam,R,scene,mats,pm}=three,w=stage.clientWidth,h=stage.clientHeight;
  const sway=reduce?0:1,sx=sway*(.025*Math.sin(time*.0004)+.05*smx),sy=sway*(.015*Math.sin(time*.0003+1)-.03*smy);
  cam.position.set(c.pos[0]+sx,c.pos[1]+sy,c.pos[2]);cam.lookAt(c.tg[0]+sx*.3,c.tg[1]+sy*.3,c.tg[2]);
  cam.setViewOffset(w,h,w/2-c.ax,h/2-c.ay,w,h);
  for(const k in mats){const m=mats[k].uniforms;let s=0,bx=null;
    if(c.a.pic===k&&c.spotA>0){s=c.spotA;bx=c.a.box}if(c.b.pic===k&&c.spotB>0){s=c.spotB;bx=c.b.box}
    m.spot.value=s;if(bx)m.box.value.set(bx[0],bx[1],bx[2],bx[3])}
  const v=new three.T.Vector3(...c.tg).project(cam);let vel=[0,0],zoom=0;
  if(three.prev&&!reduce){const dz=Math.hypot(c.pos[0]-three.prev[0],c.pos[1]-three.prev[1],c.pos[2]-three.prev[2]);
    vel=[(v.x-three.prevT[0])*.25,(v.y-three.prevT[1])*.25];zoom=Math.min(.05,dz*.025);
    const L=Math.hypot(vel[0],vel[1]);if(L>.025){vel=[vel[0]/L*.025,vel[1]/L*.025]}}
  three.prev=c.pos.slice();three.prevT=[v.x,v.y];
  pm.uniforms.vel.value.set(-vel[0],-vel[1]);pm.uniforms.zoom.value=zoom;
  const z=c.pos[2];pm.uniforms.dark.value=KEYS[1]?Math.max(0,Math.min(1,(1.4-z)/1.2))*Math.max(0,Math.min(1,(z+10)/3)):0;
  R.setRenderTarget(three.rt);R.render(scene,cam);R.setRenderTarget(null);R.render(three.pq,three.oc);
  barfill.style.width=(shown/(S.length-1)*100)+'%';
  if(c.cur!==lastCur){lastCur=c.cur;document.getElementById('count').textContent=c.cur+' / '+(S.length-1);drawInset(S[c.cur]);
    const intro=S[c.cur].intro||S[c.cur].big;document.getElementById('inset').classList.toggle('off',!!intro);stage.dataset.mode=intro?'intro':'step'}
}
function fallback(){cv.hidden=true;document.getElementById('flat').hidden=false}
function jumpTo(i,smooth){i=Math.max(0,Math.min(S.length-1,i));const r=document.getElementById('s'+i).getBoundingClientRect();scrollTo({top:scrollY+r.top+r.height/2-innerHeight/2,behavior:smooth&&!reduce?'smooth':'auto'})}
Promise.all(KEYS.map(k=>ready(PIC[k].img))).then(()=>{
  document.querySelectorAll('.chap canvas').forEach(c=>{c.getContext('2d').drawImage(PIC[c.dataset.pic].img,0,0,c.width,c.height)});
  try{if(!window.THREE)throw 0;initThree();size();
    const h=/^#s(\d+)$/.exec(location.hash);if(h)jumpTo(+h[1],false);
    shown=progress();requestAnimationFrame(frame)}catch(e){fallback();keys()}
});
new ResizeObserver(size).observe(stage);
addEventListener('pointermove',e=>{mx=e.clientX/innerWidth*2-1;my=e.clientY/innerHeight*2-1});
const story=document.getElementById('story'),ctrl=document.getElementById('ctrl');
new IntersectionObserver(es=>{for(const e of es){visible=e.isIntersecting;ctrl.classList.toggle('off',!e.isIntersecting)}},{threshold:0}).observe(story);
const go=i=>jumpTo(i,true);
document.getElementById('prev').addEventListener('click',()=>go(lastCur-1));
document.getElementById('next').addEventListener('click',()=>go(lastCur+1));
document.getElementById('chips').addEventListener('click',e=>{const b=e.target.closest('button');if(b)go(+b.dataset.go)});
document.querySelectorAll('.chap').forEach(el=>el.addEventListener('click',()=>go(S.findIndex(s=>s.pic===el.dataset.pic))));
addEventListener('keydown',e=>{if(e.target.closest('input,textarea'))return;const r=story.getBoundingClientRect();if(r.bottom<innerHeight*.5)return;
  if(['ArrowDown','PageDown','j',' '].includes(e.key)){e.preventDefault();go(lastCur+1)}
  if(['ArrowUp','PageUp','k'].includes(e.key)){e.preventDefault();go(lastCur-1)}});
})();
