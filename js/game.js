import * as T from 'three';
import { CH, SIZE, LOW } from './chapters.js';
import * as A from './audio.js';
import makeModes from './modes.js';
let MODES = {};
const $ = s => document.querySelector(s), Q = new URLSearchParams(location.search), AUTO = Q.has('auto'), FAST = +(Q.get('fast') || 1);
const show = (id, v = true) => { $(id).hidden = !v; }, wait = ms => new Promise(r => setTimeout(r, ms / FAST));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, k) => a + (b - a) * k, ease = k => 1 - (1 - k) ** 3;
const phone = matchMedia('(pointer:coarse)').matches;
let TEX, VO; const LANES = [-3, 0, 3];
// ───── 畫面 ─────
const R = new T.WebGLRenderer({ canvas: $('#c'), antialias: true, powerPreference: 'high-performance' }); R.setPixelRatio(Math.min(devicePixelRatio, phone ? 1.6 : 2));
R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap;
const S = new T.Scene(), cam = new T.PerspectiveCamera(36, 1, .5, 160); S.background = new T.Color(0xf4f7ee); S.fog = new T.Fog(0xf4f7ee, 46, 95);
const sun = new T.DirectionalLight(0xffffff, 2); sun.castShadow = true; sun.shadow.mapSize.set(phone ? 1024 : 2048, phone ? 1024 : 2048); Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 24, bottom: -14, near: 1, far: 70 }); sun.shadow.bias = -.0015; S.add(sun, sun.target);
let back = 19, portrait = false;
// 一律橫著玩。手機直拿：整個畫面轉 90 度（鎖了螢幕旋轉也行）；電腦視窗太窄：不轉，縮小置中。SC：遊戲自己的寬高和座標
// 只看 UA 不看有沒有觸控：觸控筆電也會回報 pointer:coarse
const HAND = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const SC = { w: innerWidth, h: innerHeight, rot: false, k: 1, top: 0, x: e => SC.rot ? e.clientY : e.clientX / SC.k, y: e => SC.rot ? innerWidth - e.clientX : (e.clientY - SC.top) / SC.k };
function screenFit() {
  const r = document.documentElement, b = document.body, W = innerWidth, H = innerHeight, tall = H > W; SC.rot = HAND && tall; const box = !HAND && H > W * .8; SC.k = 1; SC.top = 0;
  if (box) { SC.w = Math.max(560, W); SC.h = Math.round(SC.w * .643); SC.k = W / SC.w; SC.top = Math.max(0, (H - SC.h * SC.k) / 2); } else [SC.w, SC.h] = SC.rot ? [H, W] : [W, H];
  r.style.setProperty('--vw', SC.w / 100 + 'px'); r.style.setProperty('--vh', SC.h / 100 + 'px'); r.classList.toggle('rot', SC.rot); r.classList.toggle('box', box); r.classList.toggle('narrow', SC.w <= 640); r.classList.toggle('short', SC.h <= 460);
  Object.assign(b.style, SC.rot || box ? { width: SC.w + 'px', height: SC.h + 'px', left: SC.rot ? W + 'px' : 0, top: SC.top + 'px', transform: SC.rot ? '' : `scale(${SC.k})` } : { width: '', height: '', left: '', top: '', transform: '' });
}
function size() { screenFit(); const w = SC.w, h = SC.h; R.setSize(w, h, false); cam.aspect = w / h; portrait = w < h; cam.fov = portrait ? 50 : 36; back = portrait ? 25 : clamp(19 * 1.6 / cam.aspect, 18.6, 24); cam.updateProjectionMatrix(); }
addEventListener('resize', size); size();
// ───── 紙片 ─────
const L = new T.TextureLoader(), texC = new Map(), matC = new Map();
const load = k => { if (!texC.has(k)) texC.set(k, L.loadAsync(`assets/tex/${k}.webp`).then(t => { t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; texC.get(k).t = t; return t; })); return texC.get(k); };
const tex = k => { const t = texC.get(k)?.t; if (!t) throw Error('texture not loaded: ' + k); return t; };
function mats(k) { if (!matC.has(k)) { const map = tex(k), o = { map, alphaTest: .5, alphaToCoverage: true, side: T.DoubleSide }; matC.set(k, [new T.MeshBasicMaterial(o), new T.MeshBasicMaterial({ ...o, color: 0xc9bda6 })]); } return matC.get(k); }
function plane(w, h) { const g = new T.PlaneGeometry(w, h); g.translate(0, h / 2, 0); return g; }
// 立牌：正面是原畫，後面疊幾層當紙的厚度
function cut(k, h = SIZE[k] || 3, o = {}) {
  const m = TEX[k], w = h * m.w / m.h, geo = plane(w, h), g = new T.Group(); let [f, b] = mats(k);
  if (m.n > 1) { const t = tex(k).clone(); t.repeat.set(1 / m.n, 1); f = f.clone(); f.map = t; b = b.clone(); b.map = t; g.frame = i => { t.offset.x = (Math.floor(i) % m.n) / m.n; }; g.own = [f, b, t]; }
  const p = new T.Mesh(geo, f); p.castShadow = o.shadow !== false; g.add(p); for (let i = 1; i < 4; i++) { const q = new T.Mesh(geo, b); q.position.z = -.045 * i; g.add(q); }
  if (o.flip) g.scale.x = -1; g.w = w; g.h = h; g.k = k; return g;
}
// ───── 一章的世界 ─────
let world, G = null, pops = [];
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
function pop(o, x, z, y = 0) { o.position.set(x, y, z); o.rotation.x = -Math.PI / 2; o.visible = false; pops.push({ o, x: x - (o.w || 0) / 2, t: -1 }); world.add(o); return o; }
function needs(c) { const s = new Set(['letter', 'leaf1', 'leaf2', 'leaf3', 'abao', 'girl', 'bull', 'bear', 'd1', 'd2', 'd3']); c.segs.forEach(g => { g.w && s.add(g.w); (g.props || []).forEach(p => s.add(p)); }); c.ground.forEach(g => s.add(g[0])); [...(c.tall || []), ...(c.low || []), c.lead, c.end].forEach(k => k && s.add(k));
  if (c.shadowAt) ['abao', 'girl', 'bull', 'bear'].forEach(k => s.add('shadow_' + k)); if (c.mode === 'rope') ['rabbit10', 'kid10', 'abao_jump', 'girl_jump', 'bull_jump', 'bear_jump'].forEach(k => s.add(k)); (c.need || []).forEach(k => s.add(k)); if (c.mode === 'hills') ['eleph11', 'abao_slide', 'girl_slide', 'bull_slide', 'bear_slide'].forEach(k => s.add(k)); if (c.mode === 'pedal') ['girl_skate', 'cart', 'bear_skate'].forEach(k => s.add(k)); if (c.crash) ['pile16', 'puff16'].forEach(k => s.add(k)); if (c.mode === 'wind') ['mom', 'hug', 'exam_abao', 'exam'].forEach(k => s.add(k)); return s; }
function clear() { if (!world) return; world.traverse(o => { if (o.isMesh || o.isLine) o.geometry.dispose(); o.own?.forEach(m => m.dispose()); }); S.remove(world); pops = []; }
const calm = (m, k, bg) => { m.onBeforeCompile = s => { s.uniforms.uBg = { value: new T.Color(bg) }; s.fragmentShader = 'uniform vec3 uBg;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `outgoingLight = mix(outgoingLight, uBg, ${k.toFixed(2)});\n#include <opaque_fragment>`); }; m.customProgramCacheKey = () => 'calm' + k; return m; };
const groundY = () => 0; const still = c => c.mode === 'rope' || MODES[c.mode]?.still;
function build(c) {
  clear(); world = new T.Group(); S.add(world); S.background.set(c.bg); S.fog.color.set(c.bg); const r = rng(c.id * 7919 + 11); let x = c.mode === 'rope' ? -19 : MODES[c.mode]?.still ? -(c.x0 || 40) : -9;
  const g = G = { c, x: 0, z: 0, y: 0, vy: 0, lane: 1, t: 0, obs: [], leaves: [], total: 0, got: 0, hits: 0, stun: 0, inv: 0, dist: 6, dash: 0, trail: [], friends: [], said: 0, walls: [], over: false, sp: 0, ropeBars: [] };
  c.segs.forEach((s, i) => {
    if (s.gap) { const P = c.bare ? [] : s.props.slice(0, Math.max(1, Math.round(s.gap / 19))), n = P.length; P.forEach((k, j) => { const h = (SIZE[k] || 4) * (.95 + r() * .3); pop(cut(k, h), x + (j + .5) * s.gap / n + (r() - .5) * 2, -7.5 - r() * 5); }); x += s.gap + 1.5; return; }
    const H = s.H || c.H, m = TEX[s.w], w = H * m.w / m.h, a = c.zig && !s.flat ? (i % 2 ? 1 : -1) * .1 : 0, o = new T.Group(), mt = new T.MeshBasicMaterial({ map: tex(s.w) }), me = new T.Mesh(plane(w, H), mt); if (s.flip) me.scale.x = -1;
    const bk = new T.Mesh(new T.BoxGeometry(w + .3, H + .25, .35), new T.MeshBasicMaterial({ color: 0xa9c6c2 })); bk.position.set(0, H / 2, -.22); o.add(me, bk); if (s.w[0] === 'b') { bk.visible = false; } o.own = [mt, bk.material]; o.w = w; const wx = w * Math.cos(a); o.rotation.order = 'YXZ'; o.rotation.y = a; pop(o, x + wx / 2, c.zig && !s.flat ? -8.3 : c.sea || c.mode === 'hills' ? -9.4 : -8.6, c.sea ? -1 : 0); g.walls.push(o); x += wx + (c.zig ? 0 : 1);
  });
  g.len = x - 8;
  for (const [k, a, b] of c.ground) { const x0 = a <= 0 ? -60 : a, x1 = Math.min(b, g.len + 90), t = tex(k).clone(); t.wrapS = t.wrapT = T.MirroredRepeatWrapping; t.repeat.set((x1 - x0) / 34, 5); const m = calm(new T.MeshBasicMaterial({ map: t }), c.sea ? .15 : .5, c.bg), p = new T.Mesh(new T.PlaneGeometry(x1 - x0, 100, c.sea ? 160 : Math.ceil((x1 - x0) / 4), c.sea ? 16 : 1), m); p.rotation.x = -Math.PI / 2; p.position.set((x0 + x1) / 2, -.02, 4); p.own = [m, t]; world.add(p); if (x0 > -50) { const q = p.geometry.attributes.position, col = new Float32Array(q.count * 4).fill(1); for (let i = 0; i < q.count; i++) col[i * 4 + 3] = clamp((q.getX(i) + (x1 - x0) / 2) / 12, 0, 1); p.geometry.setAttribute('color', new T.BufferAttribute(col, 4)); m.vertexColors = m.transparent = true; m.depthWrite = false; p.position.y = -.01; p.renderOrder = -1; } if (c.sea) { m.color.set(0xb9dce6); g.sea = p; g.sea0 = p.geometry.attributes.position.array.slice(); } }
  const sh = new T.Mesh(new T.PlaneGeometry(g.len + 160, 100), new T.ShadowMaterial({ opacity: .2 })); sh.rotation.x = -Math.PI / 2; sh.position.set(g.len / 2, .01, 4); sh.receiveShadow = true; world.add(sh);
  // 障礙和葉子
  if (c.speed && !c.mode) { let q = 20, prev = 0; const stop = g.len - (c.end || c.crash ? 20 : 12); while (q < stop) {
    const v = r(), ln = Math.floor(r() * 3), pick = a => a[Math.floor(r() * a.length)]; let free;
    if (c.ropes && prev % 3 === 2) { bar(q); leafRow(q - 2.4, ln, 5, 0, 1); q += 12; prev++; continue; }
    if (v < .42) { ob(pick(c.tall), q, ln); free = (ln + 1 + Math.floor(r() * 2)) % 3; leafRow(q - 2.5, free, 5); }
    else if (v < .8) { free = ln; for (const l of [0, 1, 2]) if (l !== ln) ob(pick(r() < .75 ? c.tall : c.low), q + (r() - .5) * .8, l); leafRow(q - 2.5, free, 5); }
    else { for (const l of [0, 1, 2]) ob(pick(c.low), q, l, 1); leafRow(q - 2.4, ln, 5, 0, 1); }
    prev++; q += 9.5 + r() * 3 + c.speed * .15; } }
  function ob(k, x, l) { const h = SIZE[k] * (LOW.has(k) ? 1 : [1, .85, .68][l]), /* 前排矮一點，不擋主角 */ o = cut(k, h); pop(o, x, LANES[l], groundY(x)); g.obs.push({ x, l, w: Math.min(o.w * .36, 1.5), h: LOW.has(k) ? h * .72 : 99, o }); }
  function leafRow(x, l, n, up = 0, arc = 0) { for (let i = 0; i < n; i++) { const k = 'leaf' + (1 + (i + l) % 3), o = cut(k, .8, { shadow: false }), px = x + i * 1.2; o.position.set(px, groundY(px) + .8 + up + (arc ? Math.sin((i + .5) / n * Math.PI) * 1.5 : 0), LANES[l]); world.add(o); g.leaves.push({ x: px, z: LANES[l], y: o.position.y, o }); g.total++; } }
  function bar(x) { const cv = new T.CatmullRomCurve3([-8, -4, 0, 4, 8].map((z, i) => new T.Vector3(x + Math.sin(i * 2) * .3, .95 + (i % 2) * .2, z))), m = new T.MeshBasicMaterial({ color: 0xd05a86 }), o = new T.Mesh(new T.TubeGeometry(cv, 30, .11, 6), m); o.castShadow = true; o.own = [m]; world.add(o); pop(cut('birch15', 8), x, -7.6); for (const l of [0, 1, 2]) g.obs.push({ x, l, w: .35, h: 1.05, o, bar: 1 }); }
  if (c.end && c.end !== 'mom') { const o = cut(c.end, SIZE[c.end]); g.endX = c.end === 'dragon9' ? g.len + 7 : g.len + 3; pop(o, g.endX, c.end === 'dragon9' ? 1 : -4.8); }
  // 角色
  const mk = (k, h) => { const o = cut(k, h); world.add(o); return o; };
  g.me = { o: mk(c.lead, c.lead === 'boat' ? 4 : c.lead === 'abao_bike' ? 3 : 2.5) }; if (c.shadowAt) { g.me.s = mk('shadow_abao', 2.5); g.me.s.visible = false; }
  if (c.mode === 'hills') { g.me.sl = mk('abao_slide', 2); g.me.sl.visible = false; }
  g.addFriend = f => { if (f === 'ducks') { const o = new T.Group(); ['d1', 'd2', 'd3'].forEach((k, i) => { const d = cut(k, .95 - i * .1); d.position.set(-i * 1.05, 0, i % 2 * .7); o.add(d); }); world.add(o); g.friends.push({ f, o, gap: 3 }); return; }
    const bike = c.mode === 'pedal', k = bike ? { girl: 'girl_skate', cart: 'cart', bear: 'bear_skate' }[f] : f, h = { girl: 2.6, bull: 2.7, bear: 3.5, cart: 4.2 }[f], o = mk(k, h), e = { f, o, gap: bike ? (f === 'cart' ? 5.4 : 3.4) : f === 'bear' ? 3.2 : 2.7 }; if (c.shadowAt && f !== 'cart') { e.s = mk('shadow_' + f, h * .95); e.s.visible = false; } if (c.mode === 'hills') { e.sl = mk(f + '_slide', h * .72); e.sl.visible = false; } g.friends.push(e); };
  if (c.mode === 'rope') buildRope(g); else c.friends.forEach(g.addFriend);
  (c.join || []).forEach(([p, f]) => { const x = p * g.len, o = f === 'ducks' ? cut('d1', 1.1) : cut(f, { girl: 2.6, bull: 2.7, bear: 3.5 }[f]); o.position.set(x + 3, 0, -4.8); world.add(o); (g.joins ??= []).push({ x, f, o }); });
  g.letter = mk('letter', SIZE.letter); g.tail = new T.Line(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(60 * 3), 3)), new T.LineBasicMaterial({ color: 0x5b3a2c })); g.tail.frustumCulled = false; g.tp = []; world.add(g.tail);
  // 風裡的葉子
  g.air = []; for (let i = 0; i < 4; i++) { const o = cut('leaf' + (1 + i % 3), .35 + r() * .35, { shadow: false }); world.add(o); g.air.push({ o, x: r() * 44 - 16, y: 5 + r() * 5, z: -7 - r() * 3, v: 3 + r() * 5, s: r() * 9 }); }
  MODES.task?.(''); $('#ped').hidden = true; show('#bar', !c.count); show('#leaves', !!c.leafy); /* 上面一次只放一種資訊 */ MODES[c.mode]?.build(g); camSnap = true; return g;
}
// ───── 跳繩 ─────
function buildRope(g) { const w = world; [['rabbit10', -9.2, 4.6], ['kid10', 9.2, 3.7]].forEach(([k, x, h]) => { const o = cut(k, h); o.position.set(x, 0, 0); w.add(o); });
  g.me.o.visible = false; g.jump = [['bear', -5.6, 4.2], ['ducks', -2.8, 0], ['bull', -.4, 3.4], ['girl', 2.3, 3.1], ['abao', 5.2, 2.9]].map(([k, x, h], i) => { let o; if (k === 'ducks') { o = new T.Group(); ['d1', 'd2', 'd3'].forEach((d, j) => { const q = cut(d, 1); q.position.set(j * .8 - .8, 0, j % 2 * .8 - .4); o.add(q); }); } else o = cut(k + '_jump', h); o.position.set(x, 0, 0); w.add(o); return { o, y: 0, vy: 0, d: i === 4 ? 0 : .03 + .03 * i, me: i === 4 }; });
  g.rope = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ color: 0x4f6f66 })); g.rope.castShadow = true; w.add(g.rope); g.th = Math.PI; g.ok = 0; g.len = 10; g.hold = 5.2; g.rs = 2.7; }
function ropeStep(g, dt) {
  const me = g.jump.at(-1); g.jump.forEach(j => { if (j.go > 0 && (j.go -= dt) <= 0) j.vy = 10; j.y = Math.max(0, j.y + j.vy * dt); j.vy = j.y > 0 ? j.vy - 30 * dt : Math.max(0, j.vy); j.o.position.y = j.y; j.o.scale.y = j.y > 0 ? 1.03 : 1 + Math.sin(g.t * 5 + j.o.position.x) * .015; });
  if (g.hold > 0) { g.hold -= dt; tip(g.hold > 2.4 || g.ok ? '' : g.hold > .1 ? '準備⋯⋯' : ''); if (g.hold <= 0) g.th = Math.PI; } else { const p = g.th; g.th += g.rs * dt; const two = 2 * Math.PI, k = g.th % two, next = two - k; if (g.ok < 4) tip(next < g.rs * .34 ? '跳！' : ''); if (AUTO && next < g.rs * .3) act('jump');
    if (Math.floor(g.th / two) > Math.floor(p / two)) { if (me.y > .22) { g.ok++; g.got += 3; A.sfx('leaf'); g.rs = Math.min(4.7, g.rs + .2); if (g.ok >= 10) finish(); } else { g.hits++; g.hold = 1.3; g.rs = Math.max(2.7, g.rs - .5); A.sfx('hit'); tip('絆到了，再來'); setTimeout(() => tip(''), 900); g.th = two * Math.ceil(g.th / two); } } }
  const c = Math.cos(g.th), s = Math.sin(g.th), pts = []; for (let i = 0; i <= 14; i++) { const u = i / 14, b = Math.sin(u * Math.PI) ** .7, r = 2.25 + (1 - c) * 1.7; pts.push(new T.Vector3(-8.3 + u * 16.6, Math.max(.06, lerp(2.3, 2.2, u) - c * r * b), s * r * b * .9)); } g.rope.geometry.dispose(); g.rope.geometry = new T.TubeGeometry(new T.CatmullRomCurve3(pts), 40, .07, 5); g.x = g.ok; }
// ───── 操作 ─────
// 按住／搖桿狀態（跑步關以外用）
const I = { k: {}, a: false, dx: 0, dy: 0, px: null, sx: 0, sy: 0, fake: null, vec() { if (this.fake) return this.fake; const k = this.k; return { x: (k.r ? 1 : 0) - (k.l ? 1 : 0) + this.dx, y: (k.d ? 1 : 0) - (k.u ? 1 : 0) + this.dy }; }, release() { this.a = false; this.dx = this.dy = 0; this.px = null; }, reset() { this.k = {}; this.fake = null; this.release(); },
  key(e, v) { const n = { ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' }[e.code]; if (n) this.k[n] = v; if (e.code === 'Space') this.a = v; },
  point(e) { const v = new T.Vector3(SC.x(e) / SC.w * 2 - 1, -(SC.y(e) / SC.h) * 2 + 1, .5).unproject(cam).sub(cam.position); this.px = cam.position.x - v.x * cam.position.z / v.z; } };
let state = 'title', camSnap = true, camY = 0, tipT = ''; const tip = s => { if (s === tipT) return; tipT = s; $('#tip').textContent = s; show('#tip', !!s); };
function act(a) { if (state !== 'run' || !G || G.over) return; const g = G; if (MODES[g.c.mode]) { MODES[g.c.mode].act?.(g, a); return; } if (a === 'jump') { if (g.c.mode === 'rope') { if (g.jump.at(-1).y <= 0.01 && g.jump.at(-1).vy <= 0) { g.jump.forEach(j => { if (j.d) j.go = j.d; else j.vy = 10; }); A.sfx('jump'); } } else if (g.y <= .02) { g.vy = g.c.sea ? 9.5 : 11; g.y = .03; A.sfx('jump'); } else g.buf = .14; } else { const n = clamp(g.lane + (a === 'up' ? -1 : 1), 0, 2); if (n !== g.lane && g.c.mode !== 'rope') { g.lane = n; A.sfx('lane'); } } }
addEventListener('keydown', e => { const k = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', Space: 'jump', ArrowRight: 'jump', ArrowLeft: 'left', KeyA: 'left', KeyD: 'right' }[e.code]; if (e.code === 'Escape' || e.code === 'KeyP') { if (state === 'run') pause(true); else if (state === 'pause') pause(false); return; } I.key(e, true); if (k && state === 'run') { e.preventDefault(); if (!e.repeat) act(MODES[G.c.mode] ? { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' }[e.code] || k : k); } });
addEventListener('keyup', e => I.key(e, false)); addEventListener('blur', () => I.reset());
let pt = null, touched = false; addEventListener('pointerdown', e => { touched = e.pointerType === 'touch'; }, true); const cv = $('#c'); cv.addEventListener('pointerdown', e => { A.unlock(); pt = { x: SC.x(e), y: SC.y(e), used: false }; try { cv.setPointerCapture(e.pointerId); } catch {} if (G && MODES[G.c.mode]) { I.a = true; I.sx = SC.x(e); I.sy = SC.y(e); I.point(e); act(G.c.mode === 'pedal' ? (SC.x(e) < SC.w / 2 ? 'l' : 'r') : 'jump'); } });
cv.addEventListener('pointermove', e => { if (!pt) return; if (G && MODES[G.c.mode]) { I.point(e); I.dx = clamp((SC.x(e) - I.sx) / 55, -1, 1); I.dy = clamp((SC.y(e) - I.sy) / 55, -1, 1); return; } const d = SC.y(e) - pt.y; if (Math.abs(d) > 34) { act(d < 0 ? 'up' : 'down'); pt.y = SC.y(e); pt.used = true; } }); cv.addEventListener('pointerup', () => { if (pt && !pt.used && !MODES[G?.c.mode]) act('jump'); pt = null; I.release(); }); cv.addEventListener('contextmenu', e => e.preventDefault()); cv.addEventListener('pointercancel', () => { pt = null; I.release(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'run') pause(true); });
// ───── 台詞 ─────
let vq = [], vn = null; const say = (...ids) => vq.push(...ids);
function voices(dt) { if (!vn && vq.length) { const id = vq.shift(), v = VO[id]; vn = { v, t: 0, id }; A.voice(id); const s = $('#sub'); s.replaceChildren(...[...v.text].map(c => { const e = document.createElement('span'); e.textContent = c; return e; })); } if (vn) { vn.t += dt; const e = $('#sub').children; for (let i = 0; i < e.length; i++) if (vn.t >= vn.v.t[i] - .03) e[i].className = 'on'; if (vn.t > vn.v.dur + .22) { vn = null; if (!vq.length) setTimeout(() => { if (!vn) $('#sub').replaceChildren(); }, 500); } } }
const hush = () => { vq = []; vn = null; A.stopVoice(); $('#sub').replaceChildren(); }, spoken = () => new Promise(r => { const f = () => !vq.length && !vn ? r() : setTimeout(f, 60); f(); });
// ───── 每一格 ─────
function sample(g, x) { const t = g.trail; for (let i = t.length - 1; i > 0; i--) if (t[i - 1].x <= x) { const a = t[i - 1], b = t[i], k = (x - a.x) / (b.x - a.x || 1); return { x, y: lerp(a.y, b.y, clamp(k, 0, 1)), z: lerp(a.z, b.z, clamp(k, 0, 1)), rot: b.rot }; } return { x, y: groundY(x), z: t[0]?.z || 0 }; }
function pilot(g) { const n = g.c.speed * .95, ah = g.obs.filter(o => o.x > g.x - .6 && o.x < g.x + n), bad = l => ah.some(o => o.l === l && o.h > 2); if (bad(g.lane)) { const c = [0, 1, 2].filter(l => !bad(l)).sort((a, b) => Math.abs(a - g.lane) - Math.abs(b - g.lane)); if (c.length) act(c[0] < g.lane ? 'up' : 'down'); } if (ah.some(o => o.l === g.lane && o.h < 2 && o.x - g.x < g.c.speed * .3 && o.x > g.x)) act('jump'); }
function pose(e, x, y, z, g, i, dt) { place(e, x, y, z, g, i, g.sp > .5, 1); if (i === 0 && g.inv > 0 && Math.floor(g.t * 14) % 2) (e.s?.visible ? e.s : e.o).visible = false; }
// 擺一個角色：mv 有沒有在動、dir 面向、rot 傾斜
function place(e, x, y, z, g, i, mv = true, dir = 1, rot) { const sl = !!(e.sl && g.sl && rot !== undefined), sh = !!(e.s && g.c.shadowAt && x > g.c.shadowAt); e.o.visible = !sl && !sh; if (e.s) e.s.visible = sh; if (e.sl) e.sl.visible = sl; const o = sl ? e.sl : sh ? e.s : e.o, f = g.t * 14 + i * 3; o.position.set(x, y, z); o.scale.x = dir < 0 ? -1 : 1; o.rotation.z = rot || 0;
  if (e.f === 'ducks') o.children.forEach((d, j) => { d.position.y = mv ? Math.abs(Math.sin(g.t * 11 + j * 1.2)) * .3 : 0; d.rotation.z = mv ? Math.sin(g.t * 11 + j) * .09 : 0; }); else if (o.frame) { if (mv) o.frame(f + i * 2); if (!rot) o.rotation.z = clamp(-g.vy * .012, -.12, .12); } else if (!sl && mv) { o.position.y += Math.abs(Math.sin(f * .5)) * .07; o.rotation.z += Math.sin(f * .5) * .022; } }
// 主角在前，同伴沿著走過的路跟著
function follow(g, x, y, z, dt, rot = 0, mv = true) { const t = g.trail; if (!t.length || x - t.at(-1).x > .12) { t.push({ x, y, z, rot }); if (t.length > 300) t.shift(); } else if (x < t.at(-1).x) while (t.length > 1 && t.at(-1).x > x) t.pop(); place(g.me, x, y, z, g, 0, mv, 1, g.sl !== undefined ? rot : undefined); let off = 0; g.friends.forEach((f, i) => { off += f.gap * .84; f.lag = lerp(f.lag ?? off + 5, off, 1 - Math.exp(-dt * 2)); const s = sample(g, x - f.lag); place(f, s.x, s.y, s.z + (i % 2 ? -.5 : .35), g, i + 1, mv, 1, g.sl !== undefined ? s.rot || 0 : undefined); }); }
function step(dt) {
  const g = G, c = g.c; g.t += dt;
  if (g.sea) { const p = g.sea.geometry.attributes.position, a = g.sea0; for (let i = 0; i < p.count; i++) p.array[i * 3 + 2] = Math.sin(a[i * 3] * .35 + g.t * 1.5) * .2 + Math.cos(a[i * 3 + 1] * .6 + a[i * 3] * .2 + g.t) * .16 - .15; p.needsUpdate = true; }
  for (const p of pops) { if (p.t < 0 && p.x < (still(c) ? 99 : g.x + (portrait ? 12 : 19))) { p.t = 0; p.o.visible = true; } if (p.t >= 0 && p.t < 1) { p.t = Math.min(1, p.t + dt * 2.1); const k = p.t, b = 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; p.o.rotation.x = -Math.PI / 2 * (1 - b); } }
  if (c.mode === 'rope' && state === 'run' && !g.over) { ropeStep(g, dt); progress(g.ok / 10); } else if (MODES[c.mode] && state !== 'title') { const M = MODES[c.mode]; if (state === 'run' && !g.over) { if (AUTO) M.auto(g); M.step(g, dt); progress(g.prog || 0); while (g.said < c.say.length && g.prog >= c.say[g.said][0]) say(...c.say[g.said++].slice(1)); } M.draw(g, dt); } else if (state === 'run' || state === 'title') {
    if (state === 'run' && !g.over) { if (AUTO) pilot(g);
      g.stun = Math.max(0, g.stun - dt); g.inv = Math.max(0, g.inv - dt); g.dash = Math.max(0, g.dash - dt); const want = c.speed * (g.stun > 0 ? .3 : g.dash > 0 ? 1.35 : 1); g.sp = lerp(g.sp, want, 1 - Math.exp(-dt * 5)); g.x += g.sp * dt; g.dist = clamp(g.dist - dt * .12, 1.2, 9);
      for (const o of g.obs) if (g.inv <= 0 && g.dash <= 0 && Math.abs(o.x - g.x) < o.w + .3 && Math.abs(LANES[o.l] - g.z) < 1.25 && g.y < o.h) { g.hits++; g.stun = .75; g.inv = 1.9; g.dist = Math.min(9, g.dist + 2.2); A.sfx('hit'); shake = .35; if (!o.bar) o.kick = 1; break; }
      for (const o of g.obs) if (o.kick) { o.kick = Math.max(0, o.kick - dt * 2); o.o.rotation.z = Math.sin(o.kick * 18) * .16 * o.kick; }
      for (const l of g.leaves) if (!l.hit && Math.abs(l.x - g.x) < .85 && Math.abs(l.z - g.z) < 1.3 && Math.abs(l.y - (groundY(g.x) + g.y + 1)) < 1.35) { l.hit = 1; g.got++; g.dist = Math.max(1.2, g.dist - .07); A.sfx('leaf'); if (g.got % 15 === 0) { g.dash = 1.9; A.sfx('wind'); tip('乘風！'); setTimeout(() => tip(''), 1100); } }
      const p = g.x / g.len; progress(p); while (g.said < c.say.length && p >= c.say[g.said][0]) say(...c.say[g.said++].slice(1)); for (const j of g.joins || []) if (!j.done && g.x > j.x + 2) { j.done = 1; world.remove(j.o); g.addFriend(j.f); A.sfx('join'); }
      if (g.x >= g.len) finish();
    } else if (state === 'title') { g.sp = 6; g.x += g.sp * dt; if (g.x > 105) { build(CH[0]); return; } } else g.sp = lerp(g.sp, 0, 1 - Math.exp(-dt * 4));
    if (g.over && g.run) { g.sp = lerp(g.sp, c.speed, .2); g.x += g.sp * dt; }
    const tz = LANES[g.lane]; g.z = lerp(g.z, tz, 1 - Math.exp(-dt * 13)); g.buf = Math.max(0, (g.buf || 0) - dt); if (g.y > 0 || g.vy > 0) { g.vy -= (c.sea ? 24 : 30) * dt; g.y += g.vy * dt; if (g.y <= 0) { g.y = 0; g.vy = 0; if (g.buf > 0) { g.buf = 0; act('jump'); } } }
    const gy = groundY(g.x) + g.y; if (!g.trail.length || g.x - g.trail.at(-1).x > .12) { g.trail.push({ x: g.x, y: gy, z: g.z }); if (g.trail.length > 260) g.trail.shift(); }
    pose(g.me, g.x, gy, g.z, g, 0, dt); let off = 0; g.friends.forEach((f, i) => { off += f.gap * .84; f.lag = lerp(f.lag ?? off + 5, off, 1 - Math.exp(-dt * 2)); const s = sample(g, g.x - f.lag); pose(f, s.x, s.y, s.z + (i % 2 ? -.5 : .35), g, i + 1, dt); });
  }
  for (const l of g.leaves) { if (l.hit) { l.hit += dt * 4; l.o.position.y += dt * 7; l.o.scale.setScalar(Math.max(.001, 1.6 - l.hit * .5)); if (l.hit > 4) l.o.visible = false; } else { l.o.rotation.y = Math.sin(g.t * 3 + l.x) * .7; l.o.rotation.z = Math.sin(g.t * 2 + l.x) * .3; } }
  // 信
  if (g.lp && !g.held) { const p = g.lp, q = g.letter; q.position.lerp(new T.Vector3(p.x + (still(c) ? 0 : (g.away || 0)), p.y + (still(c) ? 0 : (g.away || 0) * .3), p.z), c.mode === 'market' ? 1 - Math.exp(-dt * 5) : 1); q.rotation.set(0, Math.sin(g.t * 3) * .5, Math.sin(g.t * 2.4) * .3); if (!g.dragon) q.visible = !(g.blink && Math.floor(g.t * 14) % 2); } else if (!g.held) { const T0 = g.t, rope = c.mode === 'rope', lx = rope ? 7 + Math.sin(T0 * .8) * 3 : g.x + 4.6 + g.dist * (portrait ? .32 : .72) + Math.sin(T0 * 1.1) * .6 + (g.away || 0), ly = (rope ? 7.4 : groundY(g.x + 5) + 3.5) + Math.sin(T0 * 2.1) * .7 + (g.away || 0) * .3, lz = Math.sin(T0 * .9) * 2.4; g.letter.position.set(lx, ly, lz); g.letter.rotation.set(0, Math.sin(T0 * 3) * .5, Math.sin(T0 * 2.4) * .35); }
  g.tp.push(g.letter.position.x, g.letter.position.y + .5, g.letter.position.z); if (g.tp.length > 66) g.tp.splice(0, 3); const tl = g.tail.geometry.attributes.position; tl.array.set(g.tp); tl.needsUpdate = true; g.tail.geometry.setDrawRange(0, g.tp.length / 3);
  for (const a of g.air) { a.x += (a.v + g.sp * .15) * dt; let rx = a.x - (still(c) ? 0 : g.x); if (rx > 26) a.x -= 46; if (rx < -22) a.x += 46; a.o.position.set(a.x, a.y + groundY(g.x) * .7 + Math.sin(g.t * 1.6 + a.s) * .8, a.z); a.o.rotation.set(g.t + a.s, g.t * 1.3, g.t * .8 + a.s); }
}
let shake = 0;
function camera(dt) { const g = G; if (!g) return; const rope = still(g.c), cx = rope ? 0 : g.cam ? g.cam.x - (portrait ? 2.2 : 0) : g.x + (portrait ? 2.6 : 4 - Math.min(2.1, g.friends.length * .6)), gy = rope ? 0 : g.cam?.y || 0; if (camSnap) { cam.px = cx; camY = gy; camSnap = false; } cam.px = lerp(cam.px, cx, 1 - Math.exp(-dt * 9)); camY = lerp(camY, gy, 1 - Math.exp(-dt * 4)); shake = Math.max(0, shake - dt); const b = back * (rope ? (portrait ? 1.85 : 1.2) : 1) * (g.zoom || 1) * (g.cam?.b || 1), s = shake * Math.sin(shake * 60) * .5;
  cam.position.set(cam.px - 1.6, camY + 6.4 * (g.zoom || 1) + s, b); cam.lookAt(cam.px + .9, camY + (portrait ? 3.4 : 4.2) + s * .5, -2); sun.target.position.set(cam.px + 2, camY, 0); sun.position.set(cam.px - 7, camY + 26, 17); S.fog.near = b + 1.5; S.fog.far = b + 17; /* 背景退後：景深越遠越淡，主角那一排（z≈0）保持原色 */ }
const progress = p => { p = clamp(p, 0, 1) * 100; $('#fill').style.width = p + '%'; $('#me').style.left = p + '%'; $('#ln').textContent = G.got; };
let last = 0; function tick(t) { requestAnimationFrame(tick); let dt = Math.min(.05, (t - last) / 1000) * FAST; last = t; if (state === 'pause' || state === 'film' || !G) return; while (dt > 0) { const d = Math.min(dt, .025); if (state !== 'busy') step(d); voices(d); camera(d); dt -= d; } R.render(S, cam); }
// ───── 流程 ─────
let save = {}; try { save = JSON.parse(localStorage.getItem('zyz-3d') || '{}'); } catch {} const HIDE = ['#title', '#list', '#intro', '#pause', '#done', '#letter', '#cinema']; const only = id => { HIDE.forEach(h => show(h, h === id)); show('#hud', state === 'run' || state === 'pause'); };
let run = 0; async function flip(fn) { const f = $('#flip'); f.className = ''; void f.offsetWidth; f.className = 'in'; A.sfx('flip'); await wait(400); await fn(); f.className = 'out'; await wait(460); f.className = ''; }
async function prep(c) { const keep = needs(c), slow = setTimeout(() => $('#load').classList.remove('off'), 500); await Promise.all([...keep].map(load)); clearTimeout(slow); build(c); for (const [k, p] of texC) if (!keep.has(k) && p.t) { p.t.dispose(); matC.get(k)?.forEach(m => m.dispose()); matC.delete(k); texC.delete(k); } for (const k of keep) R.initTexture(tex(k)); /* 先送進顯示卡，免得彈起來那一刻頓住 */ const hid = []; world.traverse(o => { if (!o.visible) { hid.push(o); o.visible = true; } }); R.compile(S, cam); R.render(S, cam); hid.forEach(o => { o.visible = false; }); $('#load').classList.add('off'); }
async function play(i) { const my = ++run, c = CH[i]; A.unlock(); hush(); tip(''); $('#ip').textContent = c.page; $('#in').textContent = c.name; $('#ig').textContent = c.goal; A.preVoice(c.say.flatMap(s => s.slice(1)));
  await flip(async () => { state = 'busy'; $('#ih').textContent = c.how[touched ? 1 : 0]; only('#intro'); await prep(c); }); if (my !== run) return; A.music(c.mus); state = 'intro'; if (c.mode === 'rope') say(...c.say[0].slice(1)); await wait(3000); if (my !== run) return; I.reset(); G.t = 0; state = 'run'; only(null); progress(0); if (c.mode === 'rope') G.said = 1; }
async function hint(a, b) { for (const s of touched ? b : a) { const my = run; tip(s); await wait(2600); if (my !== run) return; tip(''); await wait(500); } }
async function finish() { const g = G, c = g.c, my = run; if (g.over) return; g.over = true; tip(''); g.run = 1; A.sfx('wind'); const fly = setInterval(() => { g.away = (g.away || 0) + .35; }, 16); g.sp = Math.max(g.sp, 0); MODES[c.mode]?.end?.(g); MODES.task(''); if (still(c)) g.run = 0; if (MODES[c.mode]) tip('');
  if (c.crash) { await wait(300); g.run = 0; g.sp = 0; A.sfx('crash'); shake = .8; g.me.o.visible = false; g.friends.forEach(f => { f.o.visible = false; f.gone = 1; }); g.me = { o: new T.Group() }; g.friends = []; const p = cut('pile16'), q = cut('puff16'); p.position.set(g.x + 3, 0, 0); q.position.set(g.x + 3, 6.2, .5); world.add(p, q); hush(); say('p16_00', 'p16_01', 'p16_02'); await spoken(); }
  else if (c.mode === 'wind') { clearInterval(fly); g.away = 0; return ending(g, my); }
  else if (MODES[c.mode]?.outro) { await wait(500); await MODES[c.mode].outro(g); await spoken(); }
  else { await wait(c.end === 'dragon9' ? 750 : 900); g.run = 0; if (c.after) say(...c.after); await spoken(); }
  clearInterval(fly); if (my !== run) return; const n = g.total || 30, MM = MODES[c.mode], stars = MM ? MM.stars(g) : 1 + (g.got >= n * .5 ? 1 : 0) + (g.hits <= 2 ? 1 : 0); save[c.id] = { s: Math.max(stars, save[c.id]?.s || 0), l: Math.max(g.got, save[c.id]?.l || 0) }; localStorage.setItem('zyz-3d', JSON.stringify(save));
  state = 'done'; $('#dp').textContent = c.page; $('#dn').textContent = c.name; $('#stars').innerHTML = [1, 2, 3].map(i => i <= stars ? `<b style="animation-delay:${i * .18}s">★</b>` : '★').join(''); $('#ds').textContent = MM ? MM.result(g) : (c.mode === 'rope' ? `絆到 ${g.hits} 次` : `葉子 ${g.got}／${g.total}，撞到 ${g.hits} 次`) + (stars < 3 ? (g.hits > 2 ? '。少撞一點就有第三顆星' : '。多撿一點葉子就有第三顆星') : ''); only('#done'); A.sfx('star'); $('#next').focus({ preventScroll: true }); }
async function ending(g, my) { // 內頁 14–17：信飛到媽媽手上 → 擁抱 → 信的內容 → 考卷
  g.run = 0; show('#hud', false); const m = cut('mom'); m.position.set(g.x + 8.5, 0, -1); world.add(m); g.held = 1; const p0 = g.letter.position.clone(), p1 = new T.Vector3(g.x + 6.3, 2.3, -.8); say('p17_00', 'p17_01', 'p17_02'); for (let k = 0; k < 1; k += .02) { const e = ease(k); g.letter.position.lerpVectors(p0, p1, e); g.letter.position.y += Math.sin(k * Math.PI * 3) * (1 - k) * 1.5; await wait(28); if (my !== run) return; } await spoken(); if (my !== run) return; say('p17_03', 'p17_04'); await spoken(); if (my !== run) return;
  await flip(async () => { m.visible = false; g.letter.visible = g.tail.visible = false; g.me.o.visible = false; g.me = { o: new T.Group() }; const h = cut('hug', 5.6); h.position.set(g.x + 5, 0, 0); world.add(h); g.zoom = .8; }); await wait(1600); if (my !== run) return; show('#letter'); say('p18_00', 'p18_01', 'p18_02', 'p18_03', 'p18_04', 'p18_05'); await spoken(); await wait(900); if (my !== run) return; show('#letter', false); say('p18_06'); await spoken(); await wait(1200); if (my !== run) return;
  const e = cut('exam', 1.5), a = cut('exam_abao', 3); a.position.set(g.x + 11.5, 0, 1.5); e.position.set(g.x + 7.5, 3, 2); world.add(a, e); g.exam = [a, e]; const x0 = g.x; let k = 0; const iv = setInterval(() => { k += .016; a.frame(k * 12); a.position.x = x0 + 10.5 - k * 3; e.position.set(x0 + 7 - k * 3, 3.6 + Math.sin(k * 4) * .5, 2); e.rotation.z = Math.sin(k * 5) * .3; }, 16); say('p19_00'); await spoken(); await wait(2600); clearInterval(iv); if (my !== run) return;
  save[9] = { s: Math.max(MODES.wind.stars(g), save[9]?.s || 0), l: g.got }; localStorage.setItem('zyz-3d', JSON.stringify(save)); const s = CH.reduce((n, c) => n + (save[c.id]?.s || 0), 0); state = 'done'; $('#dp').textContent = '全書完'; $('#dn').textContent = '追呀追'; $('#stars').innerHTML = ''; $('#ds').textContent = `文、圖／哈啾　大賣工作室　星星 ${s}／27`; $('#next').dataset.end = 1; only('#done'); A.sfx('star'); }
function pause(v) { I.reset(); state = v ? 'pause' : 'run'; A.pause(v); only(v ? '#pause' : null); }
async function title() { ++run; A.pause(false); hush(); tip(''); await flip(async () => { state = 'busy'; await prep(CH[0]); state = 'title'; only('#title'); }); A.music('title'); }
function list() { $('#chs').replaceChildren(...CH.map((c, i) => { const b = document.createElement('button'), open = i === 0 || save[CH[i - 1].id] || save[c.id] || Q.has('all'), s = save[c.id]?.s || 0; b.disabled = !open; b.innerHTML = `<small>${c.page}</small>${c.name}<span class="st"><b>${'★'.repeat(s)}</b>${'★'.repeat(3 - s)}</span>`; b.onclick = () => play(i); return b; })); only('#list'); }
const idx = () => CH.indexOf(G.c), sound = () => document.querySelectorAll('.mute').forEach(b => { b.textContent = A.isMuted() ? '開聲音' : '關聲音'; });
$('#go').onclick = () => { const n = CH.findIndex(c => !save[c.id]); play(n < 0 ? 0 : n); }; $('#pick').onclick = () => { A.unlock(); list(); }; $('#back').onclick = () => only('#title');
// 全本動畫（網址加 ?film 直接開）
const film = () => { state = 'film'; hush(); A.pause(true); only('#cinema'); $('#vid').play().catch(() => {}); };
$('#film').onclick = film; $('#fback').onclick = () => { $('#vid').pause(); A.unlock(); A.pause(false); state = 'title'; only('#title'); if (G?.c !== CH[0]) title(); };
 $('#bp').onclick = () => { if (state === 'run') pause(true); }; $('#res').onclick = () => pause(false); $('#re').onclick = $('#again').onclick = () => { A.pause(false); delete $('#next').dataset.end; play(idx()); }; $('#home').onclick = $('#home2').onclick = () => { delete $('#next').dataset.end; title(); };
$('#next').onclick = e => { const b = e.currentTarget; if (b.dataset.end) { delete b.dataset.end; title(); } else play(Math.min(CH.length - 1, idx() + 1)); }; document.querySelectorAll('.mute').forEach(b => b.onclick = () => { A.unlock(); A.mute(!A.isMuted()); sound(); }); sound();
document.querySelectorAll('button').forEach(b => b.addEventListener('keydown', e => { if (e.code === 'Space' && state === 'run') e.preventDefault(); }));
MODES = makeModes({ T, cut, pop, clamp, lerp, tip, A, I, say, place, follow, tex, wait, flip, finish, world: () => world, portrait: () => portrait, get TEX() { return TEX; } });
(async () => { try { [TEX, VO] = await Promise.all(['tex', 'vo'].map(f => fetch(`assets/${f}.json`).then(r => r.json()))); await prep(CH[0]); if (Object.keys(save).length) $('#go').textContent = '繼續追'; state = 'title'; only('#title'); requestAnimationFrame(tick); if (Q.has('film')) { state = 'film'; only('#cinema'); } } catch (e) { console.error(e); $('#load').firstChild.textContent = '繪本打不開，請重新整理一次'; } })();
if (Q.has('auto') || Q.has('dev')) window.__z = { I, MODES, play, title, get G() { return G; }, get state() { return state; }, act, R, cam, S };
