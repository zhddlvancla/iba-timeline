/* Blender에서 만든 모형을 읽어 온다. 파일마다 점의 자리와 방향, 재질, 구운 하늘빛이 눌려 담겨 있다.
   MODEL.get('was' | 'now') → Promise<면의 묶음>. 읽지 못하면 null이고, 그때는 site.js의 간단한 면으로 그린다. 만드는 코드는 work/blender에 있다 */
window.MODEL = (() => {
  const small = Math.min(screen.width, screen.height) < 600, jobs = {}, done = {};
  const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.async = true; s.onload = ok; s.onerror = no; document.head.append(s); });
  async function read(name) {
    await script(`model-${name}${small ? '' : ''}.js`); const { head, data } = MODELS[name]; delete MODELS[name];
    const bin = Uint8Array.from(atob(data), c => c.charCodeAt(0)), raw = new Uint8Array(await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
    const V = head.verts, N = head.tris * 3; let o = 0; const take = n => raw.subarray(o, o += n);
    const a = take(N * 4), index = new Uint32Array(N); for (let i = 0, p = 0; i < N; i++) index[i] = p = p + (a[i] | a[i + N] << 8 | a[i + N * 2] << 16 | a[i + N * 3] << 24) | 0;
    const b = take(V * 6), pos = new Float32Array(V * 3), q = [0, 0, 0], k = head.hi.map((h, j) => (h - head.lo[j]) / 65535 * BUILDING.K);   // 점의 자리는 앞 점과의 차이로 적혀 있다
    for (let i = 0; i < V; i++) for (let j = 0; j < 3; j++) pos[i * 3 + j] = head.lo[j] * BUILDING.K + (q[j] = q[j] + (b[i + V * 2 * j] | b[i + V * (2 * j + 1)] << 8) & 65535) * k[j];
    const c = take(V * 3), nor = new Int8Array(V * 3); for (let i = 0; i < V; i++) for (let j = 0; j < 3; j++) nor[i * 3 + j] = c[i + V * j];
    const m = take(V), f = take(V), v = take(V), id = take(V), e0 = take(V), e1 = take(V), b0 = take(V), b1 = take(V), u = take(V * 2), mat = new Float32Array(V * 3), uv = new Float32Array(V * 2), sky = new Uint8Array(V * 4);
    for (let i = 0; i < V; i++) { mat[i * 3] = m[i]; mat[i * 3 + 1] = f[i]; mat[i * 3 + 2] = v[i] / 255; uv[i * 2 + 1] = (u[i] | u[i + V] << 8) / 100; sky.set([e0[i], e1[i], b0[i], b1[i]], i * 4); }
    return { index, pos, nor, mat, uv, sky, id: id.slice(), f: f.slice(), ids: head.ids };
  }
  const PARTS = Object.fromEntries(['was', 'now'].map(s => [s, [...'pabcd'].map(k => s + '-' + k)]));   // 나누어 담아 점의 자리를 곱게 적는다
  return { get: name => jobs[name] ??= Promise.all(PARTS[name].map(read)).then(l => (done[name] = 1, l)).catch(e => { console.warn('모형을 읽지 못했습니다', name, e); return null; }), done, ready: name => name in done, failed: {} };
})();
MODEL.get('was').then(r => { if (!r) MODEL.failed.was = 1; return MODEL.get('now'); }).then(r => { if (!r) MODEL.failed.now = 1; });
