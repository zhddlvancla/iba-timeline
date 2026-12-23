/* 므네모시네 입자 — 기록줄기 머리 오른쪽 칸(2026-12-23 사용자 지시).
 * 이어진 얇은 면(구면·모래시계 면)을 그래픽 카드에서 비틀고 접어 막과 결을 만든다. 입자마다 계산하는 반복문은 없다.
 * 형태는 모래시계(hourglass)·구형(sphere)·흩어짐(scatter) 셋이며, 사이트에서 일어나는 동작에 맞춰 무작위로 바뀐다(respond).
 *   모래시계 — 잔주름이 이는 두 겹 막과 목을 지나는 모래 줄기 / 구형 — 몽글몽글한 덩어리 / 흩어짐 — 크게 펼쳐진 주름 막
 * 형태가 바뀌는 동안에는 가운데로 모이며 고운 가루로 풀렸다가 다음 형태로 뭉친다.
 * 고르는 단추는 두지 않는다(사용자 결정). 색은 심록 계열만 쓴다.
 * window.MnemosyneParticles.mount(host) → { react, wave, destroy } */
(function () {
  "use strict";
  window.MnemosyneParticles = { mount: mount };

  var SHAPES = ["hourglass", "sphere", "scatter"];
  var MAX = 40000;

  var VS = [
    "precision highp float;",
    "attribute vec3 aN;",       /* 구면 위의 점 */
    "attribute vec4 aR;",       /* 고정 난수 */
    "uniform vec2 uRes, uPtr, uPv;",
    "uniform vec3 uW;",         /* 형태 비중: 모래시계·구형·흩어짐 */
    "uniform vec4 uWave;",      /* 파동 네 개의 반지름(R 단위, 음수면 없음) */
    "uniform float uPh, uFall, uR, uDpr, uCloud, uSpin, uPs, uGain;",
    "varying vec4 vC;",
    "float tanh2(float x) { float e = exp(-2.0 * x); return (1.0 - e) / (1.0 + e); }",   /* WebGL1에는 tanh가 없다 */
    "mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }",
    /* 접기: 상수항을 빼서 중심이 떠내려가지 않게 한다 */
    "vec3 bend(vec3 p, float a, float f, vec3 o) { return a * (sin(f * p + o) - 0.75 * sin(o)); }",
    "vec3 fold(vec3 p, float t) {",
    "  p += bend(p.yzx, 0.60, 1.9, vec3(0.0, 1.7, 3.9) + t * vec3(0.9, 0.7, 0.8));",
    "  p += bend(p.zxy, 0.50, 2.6, vec3(2.1, 0.4, 5.2) - t * vec3(0.6, 0.9, 0.5));",
    "  p += bend(p.yzx, 0.26, 3.9, vec3(4.4, 2.6, 0.9) + t * vec3(0.8, 0.5, 1.0));",
    "  p += bend(p.zxy, 0.12, 6.2, vec3(1.3, 3.3, 2.2) - t * vec3(1.1, 0.7, 0.9));",
    "  return p;",
    "}",
    "float lump(vec3 p, float t) {",
    "  float a = sin(4.1 * p.x + t) * sin(3.8 * p.y + 1.3 - t * 0.6)",
    "    + sin(3.9 * p.y + 2.0 + t * 0.5) * sin(4.1 * p.z + t * 0.8)",
    "    + sin(3.7 * p.z + 0.7) * sin(4.0 * p.x + 4.0 - t * 0.7);",
    "  return 0.80 + 0.13 * (sqrt(a * a + 0.22) - 0.45);",
    "}",
    /* 모래시계 반지름: 목은 가늘고 어깨는 둥글다 */
    "float glass(float a) { float c = max(a - 0.5, 0.0) / 0.515; return 0.035 + 0.78 * smoothstep(0.0, 0.52, a) * sqrt(max(0.0, 1.0 - c * c)); }",
    "vec3 stage(float u, float d, float m, float g) {",
    "  vec3 c = mix(vec3(0.071, 0.329, 0.212), vec3(0.118, 0.478, 0.322), g);",
    "  c = mix(c, mix(vec3(0.180, 0.620, 0.420), vec3(0.247, 0.682, 0.455), g), smoothstep(d - 0.05, d + 0.05, u));",
    "  return mix(c, mix(vec3(0.341, 0.788, 0.541), vec3(0.498, 0.878, 0.671), g), smoothstep(d + m - 0.05, d + m + 0.05, u));",
    "}",
    "void main() {",
    "  vec3 n = aN;",
    /* 모래시계 */
    "  float sand = step(0.965, aR.x);",
    "  float s = fract(n.y * 0.5 + 0.5 + uFall * mix(0.035, 0.16, sand) * mix(1.0, 0.7 + 0.6 * aR.z, sand)) * 2.0 - 1.0;",
    "  s = -s;",                /* 모래는 아래로 흐른다 */
    "  float a = abs(s), th = atan(n.z, n.x) + uPh * 0.22 * sign(s) * smoothstep(0.0, 0.3, a);",
    "  float inner = step(0.66, aR.x) * (1.0 - sand);",
    "  float rad = glass(a) * mix(1.0, 0.58, inner);",
    "  rad *= 1.0 + smoothstep(0.08, 0.45, a) * (0.07 * sin(3.0 * th + 4.2 * s + uPh * 0.9 + inner * 2.0) + 0.05 * sin(5.0 * th - 6.0 * s - uPh * 0.7));",
    "  rad = mix(rad, 0.022 * aR.y, sand);",
    "  vec3 hg = vec3(cos(th) * rad, s * 0.94, sin(th) * rad);",
    "  float cloth = smoothstep(0.06, 0.5, a) * (1.0 - sand);",
    "  vec3 hw = hg * 2.1 + bend(hg.zxy, 0.5, 3.1, vec3(1.0, 2.6, 0.3) + uPh * vec3(0.5, 0.8, 0.6));",
    "  hg += cloth * vec3(0.13, 0.05, 0.13) * sin(3.1 * hw.yzx + inner * 1.6 + uPh * vec3(0.7, -0.5, 0.6));",
    "  float hgFade = mix(1.0, 0.5, smoothstep(0.88, 1.0, a)) * mix(1.0, (1.0 - smoothstep(0.55, 0.8, a)) * (1.0 - smoothstep(-0.02, 0.10, s)), sand);",
    /* 구형: 변형된 표면의 법선으로 뒷면을 죽여 속이 찬 덩어리로 보이게 한다 */
    "  float t2 = uPh * 0.8;",
    "  vec3 t = normalize(cross(n, vec3(0.31, 0.93, 0.17))), b = cross(n, t);",
    "  vec3 na = normalize(n + t * 0.04), nb = normalize(n + b * 0.04);",
    "  vec3 sp = n * lump(n, t2);",
    "  vec3 sn = normalize(cross(na * lump(na, t2) - sp, nb * lump(nb, t2) - sp));",
    "  sn *= sign(dot(sn, n));",
    /* 흩어짐: 크게 접힌 막. 칸 밖으로 나가지 않게 가장자리를 부드럽게 누른다 */
    "  vec3 sc = fold(n * 1.02, uPh * 1.3);",
    "  sc.xz = rot(uPh * 0.25) * sc.xz;",
    "  sc *= 0.56;",
    "  vec3 q = sc * sc; float m = pow(dot(q, q), 0.25);",
    "  float mk = (m < 0.55 ? m : 0.55 + 0.36 * tanh2((m - 0.55) / 0.36)) / max(m, 0.0001);",
    "  sc *= mk;",
    /* 섞기 + 전환 중의 가루 */
    "  vec3 p = hg * uW.x + sp * uW.y + sc * uW.z;",
    "  vec3 j = aR.yzw - 0.5;",
    "  p = p * (1.0 - 0.16 * uCloud) + j * uCloud * 0.75;",
    "  p += j * 0.018;",
    /* 파동·휘돌기·포인터 */
    "  float rr = length(p.xy);",
    "  vec4 wd = (vec4(rr) - uWave) * 6.0;",
    "  vec4 we = exp(-wd * wd) * step(vec4(0.0), uWave) * max(vec4(0.0), 1.0 - uWave * 0.6);",
    "  float w = dot(we, vec4(1.0)) * smoothstep(0.04, 0.35, rr);",
    "  p.xy *= 1.0 + 0.15 * w * (1.0 - smoothstep(0.75, 1.0, rr));",
    "  p.xy = rot(uSpin * (1.15 - rr * 0.6)) * p.xy;",
    "  vec2 d = p.xy - uPtr; float dl = length(d) + 0.0001;",
    "  float f = max(0.0, 1.0 - dl / 0.5); f *= f * uPs;",
    "  p.xy += (vec2(-d.y, d.x) * 1.3 + d * 0.55 + uPv) * f;",
    "  float edge = length(p.xy); p.xy *= edge > 0.84 ? (0.84 + 0.15 * tanh2((edge - 0.84) / 0.15)) / edge : 1.0;",
    "  float rim = 1.0 - 0.8 * smoothstep(0.82, 0.97, edge);",   /* 가장자리에 눌려 몰린 입자가 흰 테로 보이지 않게 */
    "  gl_Position = vec4(p.xy * uR / uRes * 2.0, 0.0, 1.0);",
    /* 밝기: 깊이와 형태별 음영 */
    "  float depth = clamp(0.5 + 0.55 * p.z, 0.0, 1.0);",
    "  float bHg = (0.26 + 0.74 * depth) * mix(0.55, 1.0, smoothstep(0.0, 0.3, a)) * hgFade * mix(1.0, 0.75, inner) * mix(1.0, 1.35, sand);",
    "  float bSp = smoothstep(-0.12, 0.25, sn.z) * (0.34 + 1.35 * pow(max(dot(sn, vec3(-0.42, 0.50, 0.76)), 0.0), 1.6));",
    "  float bSc = (0.36 + 0.62 * depth) * mk * mk;",
    "  float br = bHg * uW.x + bSp * uW.y + bSc * uW.z;",
    "  br = mix(br, 0.16 + 0.40 * smoothstep(0.0, 0.6, rr), uCloud * 0.8) * (0.75 + 0.5 * aR.z) * (1.0 + 1.3 * w + 0.9 * f) * rim * uGain;",
    /* 색: 왼쪽 위가 밝고 오른쪽 아래가 짙다. 형태별 심록 비율은 그대로 */
    "  float g = clamp(0.5 + dot(p.xy, vec2(-0.40, 0.50)) + 0.16 * p.z, 0.0, 1.0);",
    "  float u = mix(aR.w, g, 0.55);",
    "  vec3 col = stage(u, 0.35, 0.50, aR.y) * uW.x + stage(u, 0.45, 0.38, aR.y) * uW.y + stage(u, 0.22, 0.40, aR.y) * uW.z;",
    "  col = mix(col, vec3(0.498, 0.878, 0.671), clamp(w * 0.7 + f * 0.5, 0.0, 0.8));",
    "  vC = vec4(col, br);",
    "  gl_PointSize = max(1.0, (0.80 + 0.40 * aR.x + 0.30 * sand) * uDpr);",
    "}"
  ].join("\n");

  var FS = [
    "precision mediump float;",
    "varying vec4 vC;",
    "void main() {",
    "  float k = min(1.0, vC.a * smoothstep(0.55, 0.22, length(gl_PointCoord - 0.5)));",
    "  gl_FragColor = vec4(vC.rgb * k, k);",
    "}"
  ].join("\n");

  function mount(host) {
    var canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    host.appendChild(canvas);
    var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var offs = [];
    function on(el, type, fn) { el.addEventListener(type, fn); offs.push([el, type, fn]); }

    /* ---------- 그리기 준비 ---------- */
    var gl = null, ctx = null, U = null;
    try { gl = canvas.getContext("webgl", { alpha: true, antialias: false, depth: false, powerPreference: "low-power" }); } catch (e) { gl = null; }
    function init() {
      var prog = gl.createProgram();
      [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]].forEach(function (d) {
        var sh = gl.createShader(d[0]);
        gl.shaderSource(sh, d[1]); gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) console.error("므네모시네 입자:", gl.getShaderInfoLog(sh));
        gl.attachShader(prog, sh);
      });
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
      gl.useProgram(prog);
      /* 활성 개수만 그려도 전체 면이 고르게 차도록 낮은 불일치 수열로 놓는다 */
      var data = new Float32Array(MAX * 7);
      for (var i = 0; i < MAX; i++) {
        var y = 1 - 2 * ((0.5 + i * 0.7548776662466927) % 1), th = ((i * 0.5698402909980532) % 1) * Math.PI * 2;
        var s = Math.sqrt(1 - y * y), o = i * 7;
        data[o] = Math.cos(th) * s; data[o + 1] = y; data[o + 2] = Math.sin(th) * s;
        for (var k = 3; k < 7; k++) data[o + k] = Math.random();
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      [["aN", 3, 0], ["aR", 4, 12]].forEach(function (a) {
        var loc = gl.getAttribLocation(prog, a[0]);
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, a[1], gl.FLOAT, false, 28, a[2]);
      });
      U = {};
      ["uRes", "uPtr", "uPv", "uW", "uWave", "uPh", "uFall", "uR", "uDpr", "uCloud", "uSpin", "uPs", "uGain"].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);   /* 겹쳐도 하얗게 타지 않고 가장 밝은 심록에서 멈춘다 */
      gl.clearColor(0, 0, 0, 0);
      return true;
    }
    if (gl && !init()) {
      gl = null;
      var fresh = canvas.cloneNode(false);
      host.replaceChild(fresh, canvas); canvas = fresh;
    }
    if (!gl) ctx = canvas.getContext("2d");
    on(canvas, "webglcontextlost", function (e) { e.preventDefault(); U = null; });
    on(canvas, "webglcontextrestored", function () { if (init()) resize(); });

    /* ---------- 크기 ---------- */
    var W = 0, H = 0, R = 100, DPR = 1, count = 0;
    function resize() {
      W = host.clientWidth; H = host.clientHeight;
      if (!W || !H) return;
      DPR = Math.min(Math.max(1, window.devicePixelRatio || 1), 2);
      canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
      R = Math.min(W, H) * 0.49;
      count = Math.round(Math.max(9000, Math.min(MAX, R * R * 3.6)));   /* 칸 크기에 맞춘 입자 수 */
      if (gl) gl.viewport(0, 0, canvas.width, canvas.height);
    }
    resize();
    var ro = window.ResizeObserver ? new ResizeObserver(resize) : null;
    if (ro) ro.observe(host); else on(window, "resize", resize);

    /* ---------- 형태 ---------- */
    var shape = "hourglass", weight = [1, 0, 0];
    host.setAttribute("data-shape", shape);
    function setShape(name) { shape = name; host.setAttribute("data-shape", name); }

    /* ---------- 포인터 ---------- */
    var ptr = { x: 0, y: 0, tx: 0, ty: 0, vx: 0, vy: 0, s: 0, on: false };
    function track(e) {
      var r = canvas.getBoundingClientRect(), k = W / Math.max(1, r.width);   /* 화면 확대 중에도 자리가 맞게 */
      var x = ((e.clientX - r.left) * k - W / 2) / R, y = -((e.clientY - r.top) * k - H / 2) / R;
      if (ptr.on) { ptr.vx += (x - ptr.tx) * 0.8; ptr.vy += (y - ptr.ty) * 0.8; }
      else if (ptr.s < 0.05) { ptr.x = x; ptr.y = y; }
      ptr.tx = x; ptr.ty = y; ptr.on = true;
    }
    function leave() { ptr.on = false; }
    var down = null;
    on(host, "pointermove", track);
    on(host, "pointerdown", function (e) { track(e); down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
    on(host, "pointerup", function (e) {
      if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 9 && performance.now() - down.t < 450) triggerWave();
      down = null;
      if (e.pointerType !== "mouse") leave();
    });
    on(host, "pointerleave", leave);
    on(host, "pointercancel", function () { leave(); down = null; });

    /* ---------- 파동 ---------- */
    var waves = [], lastWave = -1e9;
    function triggerWave() {
      var t = performance.now();
      if (t - lastWave < 300) return;   /* 한 번 누를 때 겹쳐 들어온 신호는 파동 하나로 친다 */
      lastWave = t;
      waves.push(0);
      if (waves.length > 4) waves.shift();
    }

    /* ---------- 사이트 동작에 대한 반응 ----------
       chance: 형태가 바뀔 확률. 형태는 지금 것을 뺀 둘 가운데서 뽑고, 2.2초 안에는 다시 바꾸지 않는다.
       몸짓은 파동(중심에서 퍼짐)과 휘돌기(무리 전체가 돌며 흐름이 잠깐 빨라짐) 가운데 하나다. */
    var CHANCE = { select: 0.7, open: 0.85, close: 0.85, transition: 1, alert: 1, click: 0.4 };
    var spin = 0, spinV = 0;
    var flowBoost = 0;      /* 흐름 가속분, 서서히 0으로 */
    var lastShape = -1e9, lastMove = -1e9;
    function respond(kind) {
      if (!host.clientWidth) return;   /* 확대·강의 모드로 칸이 접혀 있으면 쌓아 두지 않는다 */
      var t = performance.now();
      if (t - lastMove >= 300) {
        lastMove = t;
        if (CHANCE[kind] && !reduced && Math.random() < 0.5) {
          spinV += Math.random() < 0.5 ? 5 : -5;
          flowBoost = 2.2;
        } else triggerWave();
      }
      if (t - lastShape < 2200 || Math.random() >= (CHANCE[kind] || 0)) return;
      lastShape = t;
      var others = SHAPES.filter(function (n) { return n !== shape; });
      setShape(others[Math.random() < 0.5 ? 0 : 1]);
    }

    /* ---------- 메인 루프 ---------- */
    var raf = 0, last = performance.now(), phase = Math.random() * 20, fall = 0;
    function frame(now) {
      raf = requestAnimationFrame(frame);
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!host.isConnected || !host.clientWidth || dt <= 0) return;

      flowBoost *= Math.exp(-dt * 1.6);
      var flow = (reduced ? 0.2 : 0.5) * (1 + flowBoost);
      phase += dt * flow; fall += dt * flow;
      var k = 1 - Math.exp(-dt / 0.42);
      for (var i = 0; i < 3; i++) weight[i] += ((SHAPES[i] === shape ? 1 : 0) - weight[i]) * k;
      var cloud = Math.min(1, 2 * (1 - weight[0] * weight[0] - weight[1] * weight[1] - weight[2] * weight[2]));
      if (cloud < 0.002) cloud = 0;
      spinV += (-14 * spin - 4.6 * spinV) * dt; spin += spinV * dt;
      for (var j = waves.length - 1; j >= 0; j--) { waves[j] += 1.15 * dt; if (waves[j] > 1.6) waves.splice(j, 1); }
      var follow = 1 - Math.exp(-dt * 12), fade = Math.exp(-dt * 5);
      ptr.x += (ptr.tx - ptr.x) * follow; ptr.y += (ptr.ty - ptr.y) * follow;
      ptr.vx = Math.max(-0.3, Math.min(0.3, ptr.vx * fade)); ptr.vy = Math.max(-0.3, Math.min(0.3, ptr.vy * fade));
      ptr.s += ((ptr.on ? (reduced ? 0.5 : 1) : 0) - ptr.s) * (1 - Math.exp(-dt * 6));

      if (gl) draw(cloud); else draw2d();
    }
    function draw(cloud) {
      if (!U || gl.isContextLost()) return;
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(U.uRes, W, H);
      gl.uniform2f(U.uPtr, ptr.x, ptr.y);
      gl.uniform2f(U.uPv, ptr.vx, ptr.vy);
      gl.uniform3f(U.uW, weight[0], weight[1], weight[2]);
      gl.uniform4f(U.uWave, wv(0), wv(1), wv(2), wv(3));
      gl.uniform1f(U.uPh, phase); gl.uniform1f(U.uFall, fall);
      gl.uniform1f(U.uR, R); gl.uniform1f(U.uDpr, DPR);
      gl.uniform1f(U.uCloud, cloud); gl.uniform1f(U.uSpin, spin);
      gl.uniform1f(U.uPs, ptr.s); gl.uniform1f(U.uGain, DPR > 1.4 ? 1.35 : 1.1);
      gl.drawArrays(gl.POINTS, 0, count);
    }
    function wv(i) { return i < waves.length ? waves[i] : -1; }

    /* WebGL을 못 쓰는 환경: 모래시계 윤곽만 가볍게 그린다. 누르면 대조 창이 열리는 것은 같다 */
    function draw2d() {
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = "rgba(63,174,116,0.75)";
      for (var i = 0; i < 1600; i++) {
        var s = ((i * 0.7548776662 + fall * 0.035) % 1) * 2 - 1, a = Math.abs(s);
        var r = 0.045 + 0.8 * Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(a, 0.8) * 0.93)), 0.85) * Math.min(1, (a + 0.05) / 0.42);
        ctx.fillRect(W / 2 + Math.cos(i * 0.5698402909 * 6.2832 + phase * 0.3) * r * R, H / 2 + s * 0.94 * R, 1.2, 1.2);
      }
    }
    raf = requestAnimationFrame(frame);

    return {
      react: respond,
      wave: triggerWave,
      destroy: function () {
        cancelAnimationFrame(raf);
        if (ro) ro.disconnect();
        offs.forEach(function (o) { o[0].removeEventListener(o[1], o[2]); });
        if (gl) { var x = gl.getExtension("WEBGL_lose_context"); if (x) x.loseContext(); }
        if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
      }
    };
  }
})();
