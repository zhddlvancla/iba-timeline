/* 효과음. 음원 파일 없이 Web Audio로 만든다. 소리는 사용자가 누른 뒤에만 난다.
   구체를 누를 때, 쌓을 때, 다 쌓였을 때의 소리는 국제기록보존기구 웹사이트의 소리 엔진(audio-engine.js)에서
   구체·점검판·기록줄기 소리를 옮겨 와 저음과 몸통을 더 두껍게 한 것이다.
   버튼을 누르는 소리는 웹사이트의 click을 음높이, 길이, 크기, 나는 때까지 그대로 옮겼다. */
window.Sound = (() => {
  let ac = null, out, low, ui, room, noise, M, DG, V, bedGain, bedTone, locks = 0, bedAt = 0, on = true, lastStone = -1;
  const BUS = 1.5, LOW = .8, SITE = .7;

  function build(ctx) {   // ctx를 따로 받아 OfflineAudioContext로도 확인할 수 있다
    ac = ctx; bedAt = 0; lastStone = -1; locks = 0;
    const lim = ac.createDynamicsCompressor(); lim.threshold.value = -12; lim.ratio.value = 16; lim.attack.value = .001;
    out = ac.createGain(); out.gain.value = on ? 1.1 : 0; out.connect(lim).connect(ac.destination);
    const sr = ac.sampleRate, n = sr * 2; noise = ac.createBuffer(1, n, sr);
    const d = noise.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const ir = ac.createBuffer(2, sr * 1.8, sr);   // 돌로 된 방의 울림
    for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); let lp = 0; for (let i = 0; i < q.length; i++) { lp += (Math.random() * 2 - 1 - lp) * .35; q[i] = lp * Math.pow(1 - i / q.length, 3.2); } }
    const rv = ac.createConvolver(); rv.buffer = ir; room = ac.createGain(); room.gain.value = .5; room.connect(rv).connect(out);
    // 웹사이트와 같은 세 갈래 길. M은 110Hz 아래를 걷어 낸 맑은 소리, DG는 저음, V는 큰 서고의 긴 울림
    const G = (v, to) => { const g = ac.createGain(); g.gain.value = v; g.connect(to); return g; };
    const F = (type, f, to) => { const q = ac.createBiquadFilter(); q.type = type; q.frequency.value = f; q.connect(to); return q; };
    const soft = ac.createDynamicsCompressor(); soft.threshold.value = -14; soft.knee.value = 12; soft.ratio.value = 5; soft.attack.value = .012; soft.release.value = .16;   // 첫 충격을 살려 두고 뒤만 고르게 누른다
    low = G(on ? LOW : 0, soft); soft.connect(ac.destination);
    // 저음을 살짝 눌러 배음을 낸다. 저음이 잘 나지 않는 작은 스피커에서도 묵직한 몸통이 들린다
    const warm = ac.createWaveShaper(), cv = new Float32Array(1025); for (let i = 0; i < 1025; i++) cv[i] = Math.tanh((i / 512 - 1) * 2.4) / 2.4 * 1.6; warm.curve = cv; warm.oversample = '2x';
    warm.connect(F('lowpass', 900, low)); M = G(BUS, F('highpass', 110, low)); DG = G(BUS, warm);
    ui = G(on ? SITE : 0, F('highpass', 110, ac.destination));   // 웹사이트의 주 출력과 같은 길: 음량 .7, 110Hz 고역 통과
    const hall = ac.createBuffer(2, sr * 3.4, sr);
    for (let c = 0; c < 2; c++) { const q = hall.getChannelData(c); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / q.length, 2.6); }
    const hv = ac.createConvolver(); hv.buffer = hall; hv.connect(G(.5, M)); V = G(1, hv);
    const s = ac.createBufferSource(); s.buffer = noise; s.loop = true;   // 쌓는 동안 낮게 깔리는 서고의 웅웅거림
    bedTone = ac.createBiquadFilter(); bedTone.type = 'lowpass'; bedTone.frequency.value = 170; bedTone.Q.value = .7;
    bedGain = ac.createGain(); bedGain.gain.value = 0; s.connect(bedTone).connect(bedGain).connect(low); s.start();
  }
  // 음량 곡선을 가진 출력. wet은 울림의 양
  function env(t, peak, attack, len, wet = 0) {
    const g = ac.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(peak, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + len); g.connect(out);
    if (wet) { const w = ac.createGain(); w.gain.value = wet; g.connect(w).connect(room); }
    return g;
  }
  function tone(t, f, to, peak, attack, len, wet, type = 'sine') {
    const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (to !== f) o.frequency.exponentialRampToValueAtTime(to, t + len);
    o.connect(env(t, peak, attack, len, wet)); o.start(t); o.stop(t + len + .05);
  }
  function hiss(t, type, f, to, q, peak, attack, len, wet) {
    const s = ac.createBufferSource(), b = ac.createBiquadFilter(); s.buffer = noise; s.loop = true; b.type = type; b.Q.value = q;
    b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + len); s.connect(b).connect(env(t, peak, attack, len, wet)); s.start(t, Math.random() * 1.5); s.stop(t + len + .05);
  }
  /* 웹사이트에서 옮긴 부품. N: 짧은 잡음, SW: 미끄러지는 저음, RB: 낮은 웅웅거림 */
  function swell(t, du, pk, att, to) { const g = ac.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(pk, t + att); g.gain.exponentialRampToValueAtTime(.0001, t + du); g.connect(to); return g; }
  function grain(t, du, type, f0, f1, q, g) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(); s.buffer = noise; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + du); s.connect(f).connect(g); s.start(t, Math.random() * 1.5); s.stop(t + du + .05); }
  const N = (t, du, pk, lo, hi, to = M, q = .8) => grain(t, du, 'bandpass', lo, hi, q, swell(t, du, pk, .004, to));
  const RB = (t, du, pk, lp = 160, att = du * .5) => grain(t, du, 'lowpass', lp, 0, .7, swell(t, du, pk, att, DG));
  function SW(f0, f1, t, du, pk, to = DG, lp = 400, att = .02, type = 'sine') {
    const o = ac.createOscillator(), f = ac.createBiquadFilter(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + du);
    f.type = 'lowpass'; f.frequency.value = lp; o.connect(f).connect(swell(t, du, pk, att, to)); o.start(t); o.stop(t + du + .05);
  }
  const cues = {
    /* 구체를 누른다(orbTouch): 두꺼운 것을 누른 쿵 소리와 낮게 되울리는 물결. 이어서 입자가 퍼진다(orbSpread) */
    touch(t) {
      SW(120, 42, t, 1.15, .28, DG, 360, .006); SW(210, 96, t, .5, .17, DG, 520, .005); N(t, .08, .16, 320, 130, M, 1); SW(150, 88, t, .9, .12, V, 420, .01);
      for (let i = 1; i < 4; i++) SW(148 - i * 14, 104 - i * 10, t + i * .2, .46, .15 / i, DG, 380, .09);
      RB(t, 1.5, .14, 190, .12);
      const u = t + .3; SW(70, 150, u, 1.1, .13, DG, 420, .35); N(u, 1.4, .12, 240, 1700, M, .7); N(u + .1, 1.6, .05, 400, 2200, V, .8);
      for (let i = 0; i < 16; i++) { const p = Math.pow(Math.random(), .7) * 1.2; N(u + .08 + p, .03, .08 * (1.3 - p * .6), 1300 + Math.random() * 1700, 0, M, 4); }
    },
    /* 한 단이 놓인다(checkRow): 계전기가 붙는 짧은 소리와 낮은 쿵. 여섯 번째마다 잠금장치가 물린다(archiveLoad) */
    stone(t, k = 0) {
      const v = (.94 + .22 * k) * (.97 + Math.random() * .06), a = .9 + Math.random() * .2;
      if (locks++ % 6 === 0) { SW(112 * v, 50, t, .5, .27, DG, 340, .007); SW(196 * v, 122, t, .26, .14, DG, 520, .005); N(t, .09, .16, 280, 120, M, 1.1); SW(140 * v, 84, t, .4, .09, V, 420, .01); N(t, .025, .13, 1200, 700, M, 1.6); N(t + .06, .025, .10, 1500, 0, M, 2); return; }
      SW(116 * v, 55, t, .23, .19 * a, DG, 380, .005); SW(176 * v, 112, t, .15, .12 * a, DG, 520, .004); N(t, .024, .11 * a, 1100, 650, M, 1.6);
    },
    /* 다 쌓였다: 잠금장치가 풀리고(checkClear) 서고가 열리는 깊은 붐이 퍼진다(archiveSpread). 음정이 있는 소리는 넣지 않는다 */
    done(t) {
      SW(105, 48, t, .95, .44, DG, 340, .007); SW(190, 116, t, .4, .30, DG, 520, .005); N(t, .09, .18, 420, 160, M, 1.1);
      SW(64, 30, t, 2.4, .34, DG, 280, .015); SW(132, 74, t, 1.8, .22, DG, 420, .02); SW(96, 58, t, 1.6, .16, V, 300, .015); RB(t, 2.2, .16, 190, .25); N(t + .1, 1.8, .035, 180, 1200, M, .6);
    },
    sweep(t) { hiss(t, 'bandpass', 320, 1100, .9, .42, .22, .6, .35); },   // 장면이 겹쳐 바뀐다
    /* 버튼과 항목을 누른다(click): 320Hz 사각파 0.06초와 200Hz 세모파 0.09초 */
    tap(t) { SW(320, 320, t, .06, .075, ui, 1400, .012, 'square'); SW(200, 200, t, .09, .055, ui, 900, .012, 'triangle'); }
  };
  function cue(name, x) {
    if (!on || document.hidden) return;
    try {
      if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; build(new A()); }
      else if (ac.state !== 'running') { ac.resume?.(); return; }   // 멈춘 동안의 소리가 쌓였다가 한꺼번에 나지 않게 한다
      if (ac.state !== 'running') ac.resume?.();
      cues[name](ac.currentTime + .01, x);
    } catch (e) { console.warn('효과음을 낼 수 없습니다.', e); on = false; }
  }
  const wake = () => { if (ac && on && !document.hidden && ac.state !== 'running') ac.resume?.(); };
  for (const e of ['pointerup', 'click', 'keydown']) addEventListener(e, wake, true);
  // 웹사이트처럼 버튼, 링크, 막대를 왼쪽 단추로 누르는 순간에 낸다. 시작 버튼은 구체의 소리가 따로 난다
  document.addEventListener('pointerdown', e => { if (e.button === 0 && e.target.closest?.('button, a[href], summary, input[type="range"]') && !e.target.closest('#start, #again')) cue('tap'); }, true);
  document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend?.() : wake(); });
  return {
    touch: () => cue('touch'), done: () => cue('done'), sweep: () => cue('sweep'), tap: () => cue('tap'),
    stone(k) { if (!ac || ac.currentTime - lastStone < .12) return; lastStone = ac.currentTime; cue('stone', k); },
    bed(v) { if (!ac || v === bedAt) return; bedAt = v; bedGain.gain.setTargetAtTime(v ? .5 + .3 * (1 - v) : 0, ac.currentTime, v ? .5 : .12); bedTone.frequency.setTargetAtTime(v > .5 ? 170 : 230, ac.currentTime, 2); },
    get on() { return on; }, set on(v) { on = v; if (!ac) return; out.gain.setTargetAtTime(v ? 1.1 : 0, ac.currentTime, .02); low.gain.setTargetAtTime(v ? LOW : 0, ac.currentTime, .02); ui.gain.setTargetAtTime(v ? SITE : 0, ac.currentTime, .02); },
    get state() { return ac && ac.state; }, _test: { build, cues }
  };
})();
