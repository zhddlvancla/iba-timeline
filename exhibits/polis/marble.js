/* 대리석과 칠, 금, 청동, 나무의 재질. 파르테논에서 쓰던 것을 옮겼다. Q = 자리 × 5 (무늬의 크기를 파르테논과 맞춘다) */
window.MARBLE = { lib: `vec3 mar(float a,float b,float c,float s,float old,float px){   // 새 대리석은 희고, 오래된 것은 누렇게 물들고 검은 때가 낀다
 vec3 n=mix(vec3(.520,.503,.468),vec3(.668,.652,.620),a*.55+c*.45)*(.92+.14*s),o=mix(vec3(.420,.345,.250),vec3(.665,.600,.490),c*.6+a*.4)*(.74+.44*b)*(.86+.22*s);
 o=mix(o,vec3(.660,.635,.575)*(.82+.25*a),step(.80,fract(s*7.77))*.85);return mix(n,o,old);}
`, solid: `
 vec3 m0=mar(t.a,t2.a,t3.a,sd,old,px);float crust=smoothstep(.60,.80,t3.b*.6+t.b*.45)*old;
 if(M<.5){   // 돌을 쌓은 벽과 기단
  vec4 b=brick(u,2.6,6.1);float k=clamp(1.6-px*1.6,0.,1.),bs=mix(.5,b.y,k);A=mar(t.a,t2.a,t3.a,bs,old,px);A*=1.-(.17+.45*old)*smoothstep(.035+px*.6,.01,b.x)*k;d=(t.rg*2.-1.)*(.06+.42*old)+(t2.rg*2.-1.)*(.03+.25*old);
 }else if(M<1.5){   // 기둥: 원통 돌을 쌓은 금
  float dr=vU.y/.9+sd*.3,q=abs(fract(dr)-.5),bs=h1(vec2(floor(dr),sd*91.));A=mar(t.a,t2.a,t4.a*.5+t3.a*.5,mix(sd,bs,.8*clamp(1.5-px*.9,0.,1.)),old,px);if(old<.5)A=mix(A,m0,.55);
  A*=1.-(.22+.4*old)*smoothstep(.492-px*.05,.499,q)*clamp(1.4-px*1.2,0.,1.);d=(t.rg*2.-1.)*(.04+.40*old)+(t2.rg*2.-1.)*(.02+.25*old);A*=1.-.35*crust*smoothstep(.2,.8,t4.a);
 }else if(M<2.5){   // 바닥
  vec4 b=brick(u,6.,7.);A=mar(t.a,t2.a,t3.a,b.y,old,px)*.94;A*=1.-.35*smoothstep(.04+px*.6,.01,b.x)*clamp(1.6-px*1.4,0.,1.);d=(t.rg*2.-1.)*(.05+.4*old);A=mix(A,vec3(.50,.43,.33)*(.7+.5*t.a),old*.35*smoothstep(.4,.6,t3.a));sp=vec3(.03)*(1.-old);ro=60.;
 }else if(M<4.5){   // 붉은 칠과 푸른 칠. 오늘날에는 벗겨져 돌이 드러난다
  vec3 c=M<3.5?vec3(.400,.062,.040):vec3(.040,.115,.330);A=mix(c*(.82+.36*t.a)*(.9+.2*t2.a),m0*.92,old);d=(t.rg*2.-1.)*(.06+.5*old);A*=1.-.4*crust;
 }else if(M<5.5){   // 대리석 기와: 물매를 따라 덮개 기와가 늘어선다
  TILE(3.3,5.2,1.)d=(t.rg*2.-1.)*.05;
 }else if(M<6.5){   // 나무
  float g=ns(vec2(u.y*3.,u.x*.18+sd*40.))*.6+ns(vec2(u.y*11.,u.x*.5))*.4;A=mix(vec3(.150,.082,.040),vec3(.300,.180,.095),g)*(.8+.4*t.a)*(.85+.3*sd);d=vec2(0.,g-.5)*.5;
 }else if(M<7.5){A=vec3(.300,.170,.035)*(.8+.4*t.a);sp=vec3(.82,.56,.20);ro=34.;d=(t2.rg*2.-1.)*.06;if(old>.5){A=m0;sp=vec3(0.);}
 }else if(M<8.5){A=vec3(.660,.590,.470)*(.93+.12*t.a);sp=vec3(.04);ro=50.;
 }else if(M<10.5){   // 메토프와 프리즈의 바탕. 조각은 Blender에서 만든 모형이 그 위에 앉는다
  A=mix((M<9.5?vec3(.360,.060,.042):vec3(.045,.125,.330))*(.82+.36*t.a)*(.9+.2*t2.a),m0*.92,old);d=(t.rg*2.-1.)*(.05+.4*old);A*=1.-.35*crust;
 }else if(M<13.5){   // 환조
  if(M<11.5){float c=fract(sd*7.31);A=c<.45?vec3(.67,.64,.58):c<.62?vec3(.42,.115,.075):c<.80?vec3(.095,.190,.360):vec3(.56,.40,.15);A=mix(A,vec3(.66,.63,.57),.25)*(.9+.2*t.a);}else if(M<12.5)A=vec3(.590,.420,.300)*(.94+.1*t.a);else A=vec3(.140,.075,.040);
  if(old>.5)A=m0*.98;d=(t.rg*2.-1.)*(.02+.4*old);
 }else if(M<14.5){   // 소란 반자: 네모난 칸이 우묵한 대리석 천장
  A=m0*.95;if(up){vec2 q=abs(fract(Q.xz/5.6)-.5);float w=max(q.x,q.y),i=smoothstep(.40,.37,w);A=mix(A,vec3(.050,.120,.330),i*smoothstep(.30,.27,w));ao*=1.-.35*i;vec2 r=fract(Q.xz/5.6)-.5;float st=smoothstep(.13,.09,length(r)*(1.+.35*cos(atan(r.y,r.x)*8.)));A=mix(A,vec3(.62,.42,.10),st);}
 }else if(M<15.5){   // 큰 통돌
  A=m0;float j=abs(fract(u.x/21.45+.5)-.5)*21.45;A*=1.-.35*smoothstep(.05+px*.5,.01,j)*clamp(1.4-px,0.,1.)*(up||vM.x>28.5?0.:1.);d=(t.rg*2.-1.)*(.05+.42*old)+(t2.rg*2.-1.)*(.02+.25*old);A*=1.-.45*crust;
 }else if(M<16.5){A=vec3(.095,.055,.022)*(.8+.4*t.a);sp=vec3(.42,.27,.12);ro=24.;vec2 q=abs(fract(u/vec2(3.4,8.))-.5);float w=max(q.x*3.4,q.y*8.*.36);bn=vec3(0.);ao*=1.-.35*smoothstep(1.22,1.30,w)*smoothstep(1.44,1.36,w);d=(t2.rg*2.-1.)*.05;
 }else if(M>17.5){   // 말
  A=mix(sd<.5?vec3(.62,.59,.54):sd<.8?vec3(.40,.215,.115):vec3(.20,.125,.080),vec3(.6,.57,.52),.15)*(.88+.24*t.a);if(old>.5)A=m0*.98;d=(t.rg*2.-1.)*(.02+.4*old);
 }else{vec4 b=brick(u,2.4,5.6);A=mix(vec3(.42,.36,.26),vec3(.56,.49,.37),b.y)*(.65+.6*t.a);A*=1.-.4*smoothstep(.06,.0,b.x);d=(t.rg*2.-1.)*.6;}
 vec2 wu=u*.10+sd*.37;vec3 w0=wear(u*.027+sd*.7),w1=wear(wu),w2=wear(u.yx*.21+sd*1.7);float near=clamp(1.5-px*3.2,0.,1.),pt0=smoothstep(.30,.62,w0.g*.75+t.a*.25),sc=max(w1.r*pt0,w2.r*.8)*near,dust=w0.g*.65+w1.g*.35,edge=1.-smoothstep(.25,.8,uCutOn>.5?vE.y:vE.x);d*=mix(1.7,1.25,old);vec2 nk=(nick(wu,1.2)*pt0+nick(u.yx*.21+sd*1.7,.9).yx)*near;
 if(M>6.5&&M<7.5&&old<.5){   // 금판: 잔 긁힘과 구석의 때
  ME=1.;A=mix(vec3(.93,.585,.205),vec3(.78,.43,.13),dust*.5)*(.86+.2*t2.a);RG=.27+.20*dust+.16*t2.a;A=mix(A,vec3(.17,.095,.040),.70*edge*smoothstep(.2,.7,dust));RG=mix(RG,.20,sc*.8);A*=1.+.35*sc;d+=nk*1.5;
 }else if(M>7.5&&M<8.5){RG=.34+.2*dust;d*=.5;}
 else if(M>15.5&&M<16.5){   // 청동 문: 푸른 녹이 슬고 손 닿는 곳은 긁혀 반짝인다
  float pt=.12+.62*smoothstep(.25,.75,w1.g*.55+t.a*.30+w1.b*.6+edge*.45);ME=1.-pt*.9;A=mix(vec3(.52,.285,.115)*(.8+.4*t.a),vec3(.105,.255,.205)*(.7+.6*t2.a),pt*.85);RG=mix(.36,.88,pt);A=mix(A,vec3(.80,.50,.24),sc*.75);RG=mix(RG,.25,sc*.75);d+=nk*2.2;
 }else if(M>5.5&&M<6.5){RG=.62;d+=nk*1.6;A*=1.-.35*sc;A=mix(A,vec3(.42,.36,.28),.22*dust*(up?1.:.35));}
 else if(M>2.5&&M<4.5||M>8.5&&M<10.5){   // 칠: 은은한 윤이 나고, 긁힌 자리에는 돌이 드러난다
  RG=mix(.46,.9,old);A=mix(A,m0*.95,(1.-old)*max(sc*.30,smoothstep(.60,.74,w1.g*.6+t2.a*.5)*.45*pt0));A=mix(A,A*.62,.45*dust*(1.-old)*(.4+.6*edge));d+=nk*.7;
 }else{   // 대리석: 새것은 갈아 윤이 나고, 오래된 것은 거칠다
  RG=mix(.40+.22*dust+.10*t2.a,.90,old);A*=1.-(.16+.14*old)*sc;A=mix(A,vec3(.47,.385,.275)*(.8+.4*t.a),mix(up?.42:.16,up?.40:.20,old)*smoothstep(.30,.80,dust));A=mix(A,A*vec3(.70,.63,.54),.55*edge*(.4+.6*dust)*(1.-.4*old));d+=nk*mix(.55,.9,old);
  if(!up){float ru=smoothstep(.10,.55,wear(vec2(u.x*.021,u.y*.0105)+sd*.13).b);A=mix(A,A*vec3(.80,.62,.42),ru*mix(.16,0.,old));A=mix(A,vec3(.330,.150,.060)*(.7+.6*t2.a),ru*old*.72);}   // 돌을 이은 쇠에서 흘러내린 녹물
  if(M>1.5&&M<2.5){RG=mix(.20+.34*dust,.8,old);RF=1.45*(1.-old);}   // 바닥: 많이 밟은 가운데가 닳아 반들거린다
 }
` };
