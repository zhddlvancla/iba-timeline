/* 므네모시네 입자 — 기록줄기 머리 오른쪽 칸(2026-12-23 사용자 지시).
 * 사용자가 준 「MNEMOSYNE 실시간 입자」 코드에서 입자 계산·그리기만 옮기고, 조절판·마이크·내려받기는 뺐다.
 * 입자 수·반응 세기는 칸 크기에 맞춘다. 모래시계 형태·심록 색 비율·흐름 속도 0.5는 원본 기본값 그대로다.
 * 형태는 모래시계(hourglass)·구형(sphere)·흩어짐(scatter) 셋이며, 사이트에서 일어나는 동작에 맞춰 무작위로 바뀐다(respond).
 * 고르는 단추는 두지 않는다(사용자 결정). 바뀔 때 입자가 부드럽게 옮겨 가고 색 비율도 함께 바뀐다.
 * window.MnemosyneParticles.mount(host) → { react, wave, destroy } */
(function () {
  "use strict";
  window.MnemosyneParticles = { mount: mount };
  function mount(host) {
    var canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    host.appendChild(canvas);
    var raf = 0;
    var offs = [];
    function listen(type, fn) { host.addEventListener(type, fn); offs.push([type, fn]); }
    var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    /* ---------- 렌더러 선택 ----------
       촘촘한 나노봇 무리(최대 100,000개)를 위해 WebGL 포인트로 그리고,
       WebGL을 못 쓰는 환경에서는 Canvas 2D로 폴백한다. */
    var MAX_PARTICLES = 12000;   /* 원본 100,000개는 전체 화면용 — 칸 크기에 맞춰 줄였다 */
    var gl = null;
    var ctx = null;
    var glProgram = null;
    var glBuffers = null;
    var glUniforms = null;
    var glAttribs = null;
    var glFadeProgram = null;
    var glFadeBuffer = null;
    var glFadeAttrib = -1;
    var glFadeUniform = null;

    function replaceCanvasFor2D() {
      var fresh = canvas.cloneNode(false);
      canvas.parentNode.replaceChild(fresh, canvas);
      canvas = fresh;
      ctx = canvas.getContext("2d");
    }

    (function initRenderer() {
      var attrs = { alpha: true, antialias: false, depth: false, stencil: false,
        preserveDrawingBuffer: true };
      var test = document.createElement("canvas");
      var testGl = null;
      try {
        testGl = test.getContext("webgl", attrs) ||
          test.getContext("experimental-webgl", attrs);
      } catch (e) { testGl = null; }
      if (!testGl) {
        ctx = canvas.getContext("2d");
        return;
      }
      try {
        gl = canvas.getContext("webgl", attrs) ||
          canvas.getContext("experimental-webgl", attrs);
      } catch (e) { gl = null; }
      if (!gl) replaceCanvasFor2D();
    })();

    if (gl) {
      (function initGL() {
        function compile(type, src) {
          var sh = gl.createShader(type);
          gl.shaderSource(sh, src);
          gl.compileShader(sh);
          return gl.getShaderParameter(sh, gl.COMPILE_STATUS) ? sh : null;
        }
        var vs = compile(gl.VERTEX_SHADER, [
          "attribute vec2 aPos;",
          "attribute vec4 aColor;",
          "attribute float aSize;",
          "uniform vec2 uRes;",
          "uniform float uDpr;",
          "varying vec4 vColor;",
          "void main() {",
          "  vColor = aColor;",
          "  vec2 clip = vec2(aPos.x / uRes.x * 2.0 - 1.0,",
          "                   1.0 - aPos.y / uRes.y * 2.0);",
          "  gl_Position = vec4(clip, 0.0, 1.0);",
          "  gl_PointSize = max(1.0, aSize * uDpr);",
          "}"
        ].join("\n"));
        var fs = compile(gl.FRAGMENT_SHADER, [
          "precision mediump float;",
          "varying vec4 vColor;",
          "void main() {",
          "  float d = length(gl_PointCoord - vec2(0.5));",
          "  float fall = smoothstep(0.5, 0.28, d);",
          "  float a = vColor.a * fall;",
          "  gl_FragColor = vec4(vColor.rgb * a, a);",
          "}"
        ].join("\n"));
        if (!vs || !fs) { gl = null; replaceCanvasFor2D(); return; }
        var prog = gl.createProgram();
        gl.attachShader(prog, vs);
        gl.attachShader(prog, fs);
        gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
          gl = null; replaceCanvasFor2D(); return;
        }
        glProgram = prog;
        gl.useProgram(prog);
        glBuffers = {
          pos: gl.createBuffer(),
          col: gl.createBuffer(),
          size: gl.createBuffer()
        };
        glUniforms = {
          res: gl.getUniformLocation(prog, "uRes"),
          dpr: gl.getUniformLocation(prog, "uDpr")
        };
        var posLoc = gl.getAttribLocation(prog, "aPos");
        var colLoc = gl.getAttribLocation(prog, "aColor");
        var sizeLoc = gl.getAttribLocation(prog, "aSize");
        glAttribs = { pos: posLoc, col: colLoc, size: sizeLoc };
        gl.bindBuffer(gl.ARRAY_BUFFER, glBuffers.pos);
        gl.bufferData(gl.ARRAY_BUFFER, MAX_PARTICLES * 2 * 4, gl.DYNAMIC_DRAW);
        gl.enableVertexAttribArray(posLoc);
        gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, glBuffers.col);
        gl.bufferData(gl.ARRAY_BUFFER, MAX_PARTICLES * 4, gl.DYNAMIC_DRAW);
        gl.enableVertexAttribArray(colLoc);
        gl.vertexAttribPointer(colLoc, 4, gl.UNSIGNED_BYTE, true, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, glBuffers.size);
        gl.bufferData(gl.ARRAY_BUFFER, MAX_PARTICLES * 4, gl.DYNAMIC_DRAW);
        gl.enableVertexAttribArray(sizeLoc);
        gl.vertexAttribPointer(sizeLoc, 1, gl.FLOAT, false, 0, 0);
        gl.disable(gl.DEPTH_TEST);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE);
        gl.clearColor(0, 0, 0, 0);
        /* 짧은 잔상: 매 프레임 이전 화면을 조금씩 지워 흐름 결을 남긴다 */
        var fvs = compile(gl.VERTEX_SHADER, [
          "attribute vec2 aFadePos;",
          "void main() { gl_Position = vec4(aFadePos, 0.0, 1.0); }"
        ].join("\n"));
        var ffs = compile(gl.FRAGMENT_SHADER, [
          "precision mediump float;",
          "uniform float uFade;",
          "void main() { gl_FragColor = vec4(0.0, 0.0, 0.0, uFade); }"
        ].join("\n"));
        if (fvs && ffs) {
          var fprog = gl.createProgram();
          gl.attachShader(fprog, fvs);
          gl.attachShader(fprog, ffs);
          gl.linkProgram(fprog);
          if (gl.getProgramParameter(fprog, gl.LINK_STATUS)) {
            glFadeProgram = fprog;
            glFadeAttrib = gl.getAttribLocation(fprog, "aFadePos");
            glFadeUniform = gl.getUniformLocation(fprog, "uFade");
            glFadeBuffer = gl.createBuffer();
            gl.bindBuffer(gl.ARRAY_BUFFER, glFadeBuffer);
            gl.bufferData(gl.ARRAY_BUFFER,
              new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
          }
        }
        gl.useProgram(prog);
      })();
    }

    /* ---------- 형태 프로파일 ----------
       세로 위치 |y| (0=좁은 지점, 1=위/아래 끝)에 따른 반지름 비율 */
    var PROFILE_X = [0, 0.12, 0.25, 0.4, 0.55, 0.7, 0.85, 1];
    var PROFILES = {
      hourglass: [0.035, 0.24, 0.5, 0.72, 0.82, 0.78, 0.55, 0.16],
      sphere:    [0.96, 0.953, 0.93, 0.88, 0.802, 0.686, 0.506, 0.03],   /* 원본 값은 세로로 길쭉해 세로 0.96에 맞춰 둥글게 고쳤다 */
      scatter:   [0.3, 0.42, 0.55, 0.68, 0.78, 0.82, 0.78, 0.55]
    };
    /* ---------- 형태별 색 비율 (초록 계열만) ----------
       입자마다 고정된 기준값 u(0~1)로 단계를 정하므로, 형태가 바뀌면
       같은 입자가 점진적으로 단계를 바꾼다. 색 자체는 약 0.8초에 걸쳐 섞인다.
       - 모래시계: 짙은 심록 35 · 심록 50 · 밝은 심록 15
       - 구형: 짙은 심록 55 · 심록 35 · 밝은 심록 10, 밝기·채도를 낮춰 차분하게
       - 흩어짐: 짙은 심록 15 · 심록 45 · 밝은 심록 40, 밝은 쪽이 도드라져 불안정하게
       검은 입자는 쓰지 않는다. */
    var GREEN_STAGES = [
      [[18, 84, 54], [30, 122, 82]],      /* 짙은 심록 */
      [[46, 158, 107], [63, 174, 116]],   /* 심록 */
      [[87, 201, 138], [127, 224, 171]]   /* 밝은 심록 */
    ];
    function stageColors(mixTarget, amt, mul) {
      return GREEN_STAGES.map(function (stage) {
        return stage.map(function (c) {
          return [
            Math.round((c[0] + (mixTarget[0] - c[0]) * amt) * mul),
            Math.round((c[1] + (mixTarget[1] - c[1]) * amt) * mul),
            Math.round((c[2] + (mixTarget[2] - c[2]) * amt) * mul)
          ];
        });
      });
    }
    var SHAPE_COLORS = {
      hourglass: {
        dark: 0.35, mid: 0.50, alphaMul: 1,
        stages: stageColors([0, 0, 0], 0, 1),
        ratio: [35, 50, 15]
      },
      sphere: {
        dark: 0.55, mid: 0.35, alphaMul: 0.88,
        stages: stageColors([86, 108, 94], 0.3, 0.88),
        ratio: [55, 35, 10]
      },
      scatter: {
        dark: 0.15, mid: 0.45, alphaMul: 1.08,
        stages: stageColors([176, 244, 202], 0.14, 1),
        ratio: [15, 45, 40]
      }
    };
    var colorTarget = SHAPE_COLORS.hourglass;
    var colorTransStart = -10;
    var curAlphaMul = 1;
    var currentProfile = PROFILES.hourglass.slice();
    var targetProfile = PROFILES.hourglass;
    var scatterAmt = 0;
    var scatterTarget = 0;
    var shape = "hourglass";
    function setShape(name) {
      if (!PROFILES[name] || name === shape) return;
      shape = name;
      host.setAttribute("data-shape", name);
      targetProfile = PROFILES[name];
      scatterTarget = name === "scatter" ? 1 : 0;
      colorTarget = SHAPE_COLORS[name];
      colorTransStart = time;
      colorDirtyAll = true;
    }

    function profileRadius(a) {
      if (a <= 0) return currentProfile[0];
      for (var i = 1; i < PROFILE_X.length; i++) {
        if (a <= PROFILE_X[i]) {
          var t = (a - PROFILE_X[i - 1]) / (PROFILE_X[i] - PROFILE_X[i - 1]);
          t = t * t * (3 - 2 * t);
          return currentProfile[i - 1] + (currentProfile[i] - currentProfile[i - 1]) * t;
        }
      }
      return currentProfile[currentProfile.length - 1];
    }

    /* ---------- 입자 풀 (구조체 배열) ----------
       최대 100,000개를 미리 할당하고, 활성 개수만 물리·그리기에 쓴다.
       입자는 150개 줄기(strand)에 묶여 있어 흐름을 따라 가느다란 결이
       생기고 무리 지어 함께 움직이는 응집감이 있다. */
    var NUM_STRANDS = 150;
    var pY = new Float32Array(MAX_PARTICLES);
    var pTheta = new Float32Array(MAX_PARTICLES);
    var pFrac = new Float32Array(MAX_PARTICLES);
    var pDirSpeed = new Float32Array(MAX_PARTICLES);
    var pSize = new Float32Array(MAX_PARTICLES);
    var pU = new Float32Array(MAX_PARTICLES);
    var pG = new Float32Array(MAX_PARTICLES);
    var pPhase = new Float32Array(MAX_PARTICLES);
    var pScatterX = new Float32Array(MAX_PARTICLES);
    var pScatterY = new Float32Array(MAX_PARTICLES);
    var pOx = new Float32Array(MAX_PARTICLES);
    var pOy = new Float32Array(MAX_PARTICLES);
    var pVx = new Float32Array(MAX_PARTICLES);
    var pVy = new Float32Array(MAX_PARTICLES);
    var pCr = new Float32Array(MAX_PARTICLES);
    var pCg = new Float32Array(MAX_PARTICLES);
    var pCb = new Float32Array(MAX_PARTICLES);
    var pWaveId = new Int32Array(MAX_PARTICLES);
    /* 그리기 버퍼 */
    var drawPos = new Float32Array(MAX_PARTICLES * 2);
    var drawCol = new Uint8Array(MAX_PARTICLES * 4);
    var drawSize = new Float32Array(MAX_PARTICLES);

    function gauss() {
      return (Math.random() + Math.random() + Math.random() - 1.5) * 0.6667;
    }
    (function initParticles() {
      var strandTheta = new Float32Array(NUM_STRANDS);
      var strandFrac = new Float32Array(NUM_STRANDS);
      var strandDir = new Float32Array(NUM_STRANDS);
      var strandSpeed = new Float32Array(NUM_STRANDS);
      var strandPhase = new Float32Array(NUM_STRANDS);
      for (var s = 0; s < NUM_STRANDS; s++) {
        strandTheta[s] = Math.random() * Math.PI * 2;
        strandFrac[s] = Math.random() < 0.58
          ? 0.66 + Math.random() * 0.34
          : Math.sqrt(Math.random()) * 0.82;
        strandDir[s] = Math.random() < 0.55 ? 1 : -1;
        strandSpeed[s] = 0.8 + Math.random() * 0.45;
        strandPhase[s] = Math.random() * Math.PI * 2;
      }
      for (var i = 0; i < MAX_PARTICLES; i++) {
        var st = i % NUM_STRANDS;
        pY[i] = Math.random() * 2 - 1;
        var th = strandTheta[st] + gauss() * 0.024;
        pTheta[i] = th < 0 ? th + Math.PI * 2 : th;
        var fr = strandFrac[st] + gauss() * 0.034;
        pFrac[i] = fr < 0.02 ? 0.02 : (fr > 1.02 ? 1.02 : fr);
        pDirSpeed[i] = strandDir[st] * strandSpeed[st] *
          (0.94 + Math.random() * 0.12);
        /* 지름 기준 가늘게 (CSS 픽셀) */
        pSize[i] = 0.85 + Math.random() * 0.95;
        pU[i] = Math.random();
        pG[i] = Math.random();
        pPhase[i] = strandPhase[st] + gauss() * 0.35;
        pScatterX[i] = Math.random() * 2 - 1;
        pScatterY[i] = Math.random() * 2 - 1;
        pCr[i] = 63; pCg[i] = 174; pCb[i] = 116;
      }
    })();

    /* 빠른 삼각함수·형태 조회표 */
    var SIN_LUT = new Float32Array(8192);
    for (var li = 0; li < 8192; li++) {
      SIN_LUT[li] = Math.sin(li / 8192 * Math.PI * 2);
    }
    var NECK_LUT = new Float32Array(513);
    var ROT_LUT = new Float32Array(513);
    for (var lj = 0; lj <= 512; lj++) {
      var la = lj / 512;
      NECK_LUT[lj] = Math.exp(-Math.pow(la / 0.16, 2));
      ROT_LUT[lj] = Math.tanh(la * 3.5);
    }
    var PROFILE_LUT = new Float32Array(513);

    /* ---------- 상태 ---------- */
    var flow = 0.5;
    var react = 1;
    var densityTarget = MAX_PARTICLES;
    var activeCount = 2000;
    var paused = false;
    var time = 0;
    var colorDirtyAll = true;

    var W = 0, H = 0, CX = 0, CY = 0, R = 100, DPR = 1;

    function resize() {
      var rect = canvas.getBoundingClientRect();
      DPR = Math.min(Math.max(1, window.devicePixelRatio || 1), 2);
      W = Math.max(50, rect.width);
      H = Math.max(50, rect.height);
      canvas.width = Math.round(W * DPR);
      canvas.height = Math.round(H * DPR);
      CX = W / 2;
      CY = H / 2;
      R = Math.min(W, H) * 0.49;
      densityTarget = Math.max(3500, Math.min(MAX_PARTICLES, Math.round(R * R * 0.75)));
      if (gl) {
        gl.viewport(0, 0, canvas.width, canvas.height);
      } else if (ctx) {
        ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
        ctx.clearRect(0, 0, W, H);
      }
    }
    if (reducedMotion) flow = 0.2;
    resize();
    var ro = window.ResizeObserver ? new ResizeObserver(resize) : null;
    if (ro) ro.observe(host); else window.addEventListener("resize", resize);

    /* ---------- 포인터 반응 ---------- */
    var pointer = { x: -9999, y: -9999, vx: 0, vy: 0, active: false, lastT: 0 };
    var downInfo = null;

    function canvasPos(e) {
      var rect = canvas.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    }
    listen("pointermove", function (e) {
      var p = canvasPos(e);
      var now = performance.now();
      var dt = Math.max(8, now - pointer.lastT) / 1000;
      if (pointer.active) {
        pointer.vx = (p.x - pointer.x) / dt;
        pointer.vy = (p.y - pointer.y) / dt;
      }
      pointer.x = p.x; pointer.y = p.y;
      pointer.active = true;
      pointer.lastT = now;
    });
    listen("pointerdown", function (e) {
      var p = canvasPos(e);
      pointer.x = p.x; pointer.y = p.y;
      pointer.vx = 0; pointer.vy = 0;
      pointer.active = true;
      pointer.lastT = performance.now();
      downInfo = { x: p.x, y: p.y, t: performance.now() };
      });
    listen("pointerup", function (e) {
      var p = canvasPos(e);
      if (downInfo) {
        var moved = Math.hypot(p.x - downInfo.x, p.y - downInfo.y);
        var held = performance.now() - downInfo.t;
        if (moved < 9 && held < 450) triggerWave();
      }
      downInfo = null;
      if (e.pointerType !== "mouse") pointer.active = false;
    });
    listen("pointerleave", function () {
      pointer.active = false;
    });
    listen("pointercancel", function () {
      pointer.active = false;
      downInfo = null;
    });

    /* ---------- 파동 ---------- */
    var waves = [];
    var waveSeq = 0;
    var lastWave = -1e9;
    function triggerWave() {
      var t = performance.now();
      if (t - lastWave < 300) return;   /* 한 번 누를 때 겹쳐 들어온 신호는 파동 하나로 친다 */
      lastWave = t;
      waveSeq += 1;
      waves.push({ id: waveSeq, r: 0 });
      if (waves.length > 4) waves.shift();
    }

    /* ---------- 사이트 동작에 대한 반응 ----------
       chance: 형태가 바뀔 확률. 형태는 지금 것을 뺀 둘 가운데서 뽑고, 2.2초 안에는 다시 바꾸지 않는다.
       몸짓은 파동(중심에서 퍼짐)과 휘돌기(무리 전체가 돌며 흐름이 잠깐 빨라짐) 가운데 하나다. */
    var CHANCE = { select: 0.7, open: 0.85, close: 0.85, transition: 1, alert: 1, click: 0.4 };
    var swirlKick = 0;      /* 다음 프레임에 한 번 실어 주는 회전 힘 */
    var flowBoost = 0;      /* 흐름 가속분, 서서히 0으로 */
    var lastShape = -1e9;
    var lastMove = -1e9;
    function respond(kind) {
      if (!host.clientWidth) return;   /* 확대·강의 모드로 칸이 접혀 있으면 쌓아 두지 않는다 */
      var t = performance.now();
      if (t - lastMove >= 300) {
        lastMove = t;
        if (CHANCE[kind] && !reducedMotion && Math.random() < 0.5) {
          swirlKick = Math.random() < 0.5 ? 1 : -1;
          flowBoost = 2.2;
        } else triggerWave();
      }
      if (t - lastShape < 2200 || Math.random() >= (CHANCE[kind] || 0)) return;
      lastShape = t;
      var others = Object.keys(PROFILES).filter(function (n) { return n !== shape; });
      setShape(others[Math.random() < 0.5 ? 0 : 1]);
    }

    /* ---------- 메인 루프 ---------- */
    var lastFrame = performance.now();
    var TWO_PI = Math.PI * 2;
    var SIN_SCALE = 8192 / TWO_PI;

    function frame(now) {
      raf = requestAnimationFrame(frame);
      if (!host.isConnected || !host.clientWidth) { lastFrame = now; return; }
      var rawDt = (now - lastFrame) / 1000;
      lastFrame = now;
      if (paused || rawDt <= 0) return;
      var dt = Math.min(0.05, rawDt);
      time += dt;

      var desired = densityTarget;   /* 이 칸의 입자 수(6천 개 안팎)는 부담이 작아 자동 품질 조절을 두지 않는다 */
      if (activeCount < desired) activeCount = Math.min(desired, activeCount + 2200);
      else if (activeCount > desired) activeCount = Math.max(desired, activeCount - 6000);

      /* 형태 보간 + 조회표 갱신 */
      var blend = 1 - Math.exp(-dt * 2.4);
      for (var pi = 0; pi < currentProfile.length; pi++) {
        currentProfile[pi] += (targetProfile[pi] - currentProfile[pi]) * blend;
      }
      scatterAmt += (scatterTarget - scatterAmt) * blend;
      for (var qi = 0; qi <= 512; qi++) {
        PROFILE_LUT[qi] = profileRadius(qi / 512);
      }

      /* 색 전환: 약 0.8초에 걸쳐 섞임 */
      var colorK = 1 - Math.exp(-dt / 0.27);
      var colorTransitioning = time - colorTransStart < 1.6;
      var colorUpdating = colorTransitioning || colorDirtyAll;
      var colorBlend = colorTransitioning ? colorK : 1;
      curAlphaMul += (colorTarget.alphaMul - curAlphaMul) * colorK;
      var darkT = colorTarget.dark;
      var midT = colorTarget.dark + colorTarget.mid;
      var stageLo = [colorTarget.stages[0][0], colorTarget.stages[1][0], colorTarget.stages[2][0]];
      var stageHi = [colorTarget.stages[0][1], colorTarget.stages[1][1], colorTarget.stages[2][1]];

      /* 파동 진행 */
      var waveSpeed = R * 1.15;
      for (var wi = waves.length - 1; wi >= 0; wi--) {
        waves[wi].r += waveSpeed * dt;
        if (waves[wi].r > R * 1.5) waves.splice(wi, 1);
      }
      var hasWaves = waves.length > 0;
      var waveBand = R * 0.16;

      var decay = Math.exp(-dt * 5);
      pointer.vx *= decay;
      pointer.vy *= decay;
      var pointerRadius = Math.max(30, R * 0.42);
      var kick = Math.min(1, R / 330);   /* 밀어내는 힘도 칸 크기에 맞춘다 */
      var pointerRadiusSq = pointerRadius * pointerRadius;
      var reactScale = react * (reducedMotion ? 0.5 : 1);
      var pointerOn = pointer.active && reactScale > 0;

      var springK = 20;
      var damping = 4.6;
      var scaleR = Math.max(0.6, Math.min(1.08, R / 330));
      var invDepth = 0.5 / (R * 0.85);
      var invPersp = 1 / (R * 3.4);
      var offMax = R * 0.55;
      var offMaxSq = offMax * offMax;
      var scatterOn = scatterAmt > 0.001;
      var fit = 1 / (1 + 0.36 * scatterAmt);   /* 흩어진 입자가 칸 위아래에서 잘리지 않게 줄인다 */
      /* 실제 표시 수가 적을수록 입자당 밝기를 올려 윤곽을 유지하고,
         100,000개에서는 낮춰 겹침이 뭉개지지 않게 한다 */
      var alphaScale = Math.pow(12000 / Math.max(4000, activeCount), 0.85);
      if (alphaScale < 0.16) alphaScale = 0.16;
      else if (alphaScale > 1.1) alphaScale = 1.1;
      var sizeScale = Math.pow(30000 / Math.max(4000, activeCount), 0.18);
      if (sizeScale < 0.85) sizeScale = 0.85;
      else if (sizeScale > 1.45) sizeScale = 1.45;
      var wobbleT = time * 0.9;
      flowBoost *= Math.exp(-dt * 1.6);
      var flowNow = flow * (1 + flowBoost);
      var kickNow = swirlKick * 2.6;
      swirlKick = 0;

      for (var i = 0; i < activeCount; i++) {
        var y = pY[i];
        var a = y < 0 ? -y : y;
        var lutIdx = (a * 512) | 0;
        if (lutIdx > 512) lutIdx = 512;
        var neck = NECK_LUT[lutIdx];

        /* 흐름: 좁은 지점에서 빨라지고, 양 끝에서 되돌아옴 */
        y += pDirSpeed[i] * flowNow * (0.5 + 2.0 * neck) * 0.115 * dt;
        if (y > 1) y -= 2;
        else if (y < -1) y += 2;
        pY[i] = y;

        /* 회전: 위쪽과 아래쪽 소용돌이가 반대로 돌고, 좁은 지점에서 부드럽게 전환 */
        var rot = ROT_LUT[lutIdx];
        if (y < 0) rot = -rot;
        var theta = pTheta[i] + rot * flowNow * (0.55 + 0.5 * neck) * dt;
        if (theta >= TWO_PI) theta -= TWO_PI;
        else if (theta < 0) theta += TWO_PI;
        pTheta[i] = theta;

        /* 줄기 공통 흔들림: 같은 줄기 입자들이 함께 물결친다 */
        var wob = SIN_LUT[(((wobbleT + pPhase[i] + y * 2.0) * SIN_SCALE) | 0) & 8191];
        var radius = R * PROFILE_LUT[lutIdx] * pFrac[i] * (1 + 0.028 * wob);
        var sinIdx = ((theta * SIN_SCALE) | 0) & 8191;
        var x = SIN_LUT[(sinIdx + 2048) & 8191] * radius;
        var z = SIN_LUT[sinIdx] * radius;
        var yy = y * R * 0.96;
        if (scatterOn) {
          x += pScatterX[i] * scatterAmt * R * 0.5;
          yy += pScatterY[i] * scatterAmt * R * 0.34;
          x *= fit; yy *= fit; z *= fit;
        }
        var sx = CX + x;
        var sy = CY + yy + z * 0.16;

        var vx = pVx[i];
        var vy = pVy[i];

        /* 포인터 소용돌이: 접선 방향으로 밀고, 포인터 속도를 실어 줌 */
        if (pointerOn) {
          var dx = sx - pointer.x;
          var dy = sy - pointer.y;
          var distSq = dx * dx + dy * dy;
          if (distSq < pointerRadiusSq && distSq > 1) {
            var dist = Math.sqrt(distSq);
            var fall = 1 - dist / pointerRadius;
            fall *= fall;
            var swirl = 620 * kick * 1.6 * fall * reactScale;
            vx += ((-dy / dist) * swirl + pointer.vx * 1.6 * fall * reactScale) * dt;
            vy += ((dx / dist) * swirl + pointer.vy * 1.6 * fall * reactScale) * dt;
          }
        }

        /* 휘돌기: 중심을 축으로 무리 전체를 한 번 돌려 민다 */
        if (kickNow) {
          vx -= (sy - CY) * kickNow;
          vy += (sx - CX) * kickNow;
        }

        /* 파동: 중심에서 퍼지는 고리가 닿으면 바깥으로 밀어냄 */
        if (hasWaves) {
          for (var wj = 0; wj < waves.length; wj++) {
            var wave = waves[wj];
            if (pWaveId[i] === wave.id) continue;
            var wdx = sx - CX;
            var wdy = sy - CY;
            var wdist = Math.sqrt(wdx * wdx + wdy * wdy);
            var bandDist = wdist - wave.r;
            if (bandDist < 0) bandDist = -bandDist;
            if (bandDist < waveBand && wdist > 2) {
              var strength = (1 - bandDist / waveBand) *
                260 * kick * 1.6 * Math.max(0.35, reactScale);
              vx += (wdx / wdist) * strength;
              vy += (wdy / wdist) * strength;
              pWaveId[i] = wave.id;
            }
          }
        }

        /* 원래 흐름으로 복귀하는 스프링 (흔들린 입자만 계산) */
        var ox = pOx[i];
        var oy = pOy[i];
        if (ox !== 0 || oy !== 0 || vx !== 0 || vy !== 0) {
          vx += (-springK * ox - damping * vx) * dt;
          vy += (-springK * oy - damping * vy) * dt;
          ox += vx * dt;
          oy += vy * dt;
          var offSq = ox * ox + oy * oy;
          if (offSq > offMaxSq) {
            var offScale = offMax / Math.sqrt(offSq);
            ox *= offScale;
            oy *= offScale;
          } else if (offSq < 0.01 && vx * vx + vy * vy < 0.01) {
            ox = 0; oy = 0; vx = 0; vy = 0;
          }
          pOx[i] = ox; pOy[i] = oy;
          pVx[i] = vx; pVy[i] = vy;
        }

        var posIdx = i * 2;
        drawPos[posIdx] = sx + ox;
        drawPos[posIdx + 1] = sy + oy;

        /* 깊이·끝부분·좁은 지점에 따른 투명도와 크기.
           겹침이 뭉개지지 않게 투명도를 낮게 유지한다. */
        var depth = 0.5 + z * invDepth;
        if (depth < 0) depth = 0;
        else if (depth > 1) depth = 1;
        var endFade = a > 0.86 ? Math.max(0.12, 1 - (a - 0.86) / 0.14) : 1;
        var alpha = (0.16 + 0.42 * depth) * endFade *
          (0.85 + 0.6 * neck) * curAlphaMul * alphaScale;
        if (alpha > 0.8) alpha = 0.8;

        drawSize[i] = pSize[i] * (1 + z * invPersp) *
          (0.9 + 0.2 * neck) * scaleR * sizeScale;

        if (colorUpdating) {
          var u = pU[i];
          var stage = u < darkT ? 0 : (u < midT ? 1 : 2);
          var lo = stageLo[stage];
          var hi = stageHi[stage];
          var gg = pG[i];
          pCr[i] += (lo[0] + (hi[0] - lo[0]) * gg - pCr[i]) * colorBlend;
          pCg[i] += (lo[1] + (hi[1] - lo[1]) * gg - pCg[i]) * colorBlend;
          pCb[i] += (lo[2] + (hi[2] - lo[2]) * gg - pCb[i]) * colorBlend;
        }
        var ci = i * 4;
        drawCol[ci] = pCr[i];
        drawCol[ci + 1] = pCg[i];
        drawCol[ci + 2] = pCb[i];
        drawCol[ci + 3] = alpha * 255;
      }
      if (colorUpdating && !colorTransitioning) colorDirtyAll = false;

      if (gl) {
        if (glFadeProgram) {
          gl.useProgram(glFadeProgram);
          gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA);
          gl.bindBuffer(gl.ARRAY_BUFFER, glFadeBuffer);
          gl.enableVertexAttribArray(glFadeAttrib);
          gl.vertexAttribPointer(glFadeAttrib, 2, gl.FLOAT, false, 0, 0);
          gl.uniform1f(glFadeUniform, 1 - Math.exp(-dt * 9));
          gl.drawArrays(gl.TRIANGLES, 0, 3);
        } else {
          gl.clear(gl.COLOR_BUFFER_BIT);
        }
        gl.useProgram(glProgram);
        gl.blendFunc(gl.ONE, gl.ONE);
        gl.bindBuffer(gl.ARRAY_BUFFER, glBuffers.pos);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, drawPos.subarray(0, activeCount * 2));
        gl.enableVertexAttribArray(glAttribs.pos);
        gl.vertexAttribPointer(glAttribs.pos, 2, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, glBuffers.col);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, drawCol.subarray(0, activeCount * 4));
        gl.enableVertexAttribArray(glAttribs.col);
        gl.vertexAttribPointer(glAttribs.col, 4, gl.UNSIGNED_BYTE, true, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, glBuffers.size);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, drawSize.subarray(0, activeCount));
        gl.enableVertexAttribArray(glAttribs.size);
        gl.vertexAttribPointer(glAttribs.size, 1, gl.FLOAT, false, 0, 0);
        gl.uniform2f(glUniforms.res, W, H);
        gl.uniform1f(glUniforms.dpr, DPR);
        gl.drawArrays(gl.POINTS, 0, activeCount);
      } else if (ctx) {
        /* Canvas 2D 폴백: 색·투명도 단계별로 묶어 그린다 */
        ctx.globalCompositeOperation = "destination-out";
        ctx.globalAlpha = 1;
        ctx.fillStyle = "rgba(0,0,0,0.30)";
        ctx.fillRect(0, 0, W, H);
        ctx.globalCompositeOperation = "lighter";
        var buckets = {};
        var bucketKeys = [];
        for (var bi = 0; bi < activeCount; bi++) {
          var bci = bi * 4;
          var key = ((drawCol[bci] >> 3) << 13) |
            ((drawCol[bci + 1] >> 3) << 8) |
            ((drawCol[bci + 2] >> 3) << 3) |
            (drawCol[bci + 3] >> 5);
          var bucket = buckets[key];
          if (!bucket) {
            bucket = buckets[key] = {
              path: new Path2D(),
              fill: "rgb(" + (drawCol[bci] & 248) + "," +
                (drawCol[bci + 1] & 248) + "," + (drawCol[bci + 2] & 248) + ")",
              alpha: Math.min(1, ((drawCol[bci + 3] >> 5) + 0.5) / 8 * 1.15)
            };
            bucketKeys.push(key);
          }
          var d = drawSize[bi] * 0.9;
          bucket.path.rect(drawPos[bi * 2] - d / 2, drawPos[bi * 2 + 1] - d / 2, d, d);
        }
        for (var bk = 0; bk < bucketKeys.length; bk++) {
          var bb = buckets[bucketKeys[bk]];
          ctx.globalAlpha = bb.alpha;
          ctx.fillStyle = bb.fill;
          ctx.fill(bb.path);
        }
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = "source-over";
      }
    }
    host.setAttribute("data-shape", shape);
    raf = requestAnimationFrame(frame);

    return {
      react: respond,
      wave: triggerWave,
      destroy: function () {
        cancelAnimationFrame(raf);
        if (ro) ro.disconnect(); else window.removeEventListener("resize", resize);
        offs.forEach(function (o) { host.removeEventListener(o[0], o[1]); });
        if (gl) { var x = gl.getExtension("WEBGL_lose_context"); if (x) x.loseContext(); }
        if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
      }
    };
  }
})();
