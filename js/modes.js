// 每一關自己的玩法。第 1 章（跑步）和第 4 章（跳繩）在 game.js，其他都在這裡。
// 每個玩法：build 佈置、step 每一格的規則、draw 擺角色、act 按鍵、auto 自動測試用、stars／result 結算
export default function makeModes(E) {
  const { T, cut, pop, clamp, lerp, tip, A, I, say, place, follow } = E, add = o => (E.world().add(o), o), put = (k, h, x, y, z, o) => { const c = cut(k, h, o); c.position.set(x, y, z); return add(c); };
  const task = s => { const e = document.querySelector('#task'); if (e.textContent !== s) e.textContent = s; e.hidden = !s; };
  const leaf = (g, x, y, z, h = .95) => { const k = 'leaf' + (1 + g.leaves.length % 3), o = put(k, h, x, y, z, { shadow: false }), l = { x, y, z, o }; g.leaves.push(l); g.total++; return l; };
  const grab = (g, l) => { l.hit = 1; g.got++; A.sfx('leaf'); };
  const flash = (s, ms = 1100) => { tip(s); clearTimeout(flash.t); flash.t = setTimeout(() => tip(''), ms); };
  const M = {};

  // ───── 2 老市場：自由走動找人 ─────
  M.market = {
    build(g) {
      g.px = -4; g.pz = 1; g.path = []; g.stage = 0; g.dir = 1; g.gates = [46, 88, g.len]; g.vx = 0;
      g.stall = [['cactus7', 8, -3.4], ['veg7', 20, -3.4], ['tree5', 34, -3.8], ['stall7', 55, -3.8], ['veg7', 68, -3.4], ['stall7', 85, -3.8], ['cage7', 100, -3.4], ['veg7', 112, -3.4]].map(([k, x, z]) => { const h = { veg7: 4, stall7: 5.4, tree5: 6 }[k], o = cut(k, h); pop(o, x, z); return { x, z, w: Math.min(2.6, o.w * .42) }; });
      g.spots = [[14, -1], [25, -.5], [33, 2]]; g.spot = 0; g.lpos = new T.Vector3(14, .4, -1); g.girl = put('girl', 2.6, 41, 0, -2.6); g.bull = put('bull', 2.7, 50, 0, -.6); g.bull.scale.x = -1;
      const m = new T.MeshBasicMaterial({ map: E.tex('g_gold') }), e = new T.MeshBasicMaterial({ color: 0x8a5a1c }), ge = new T.CylinderGeometry(.55, .55, .14, 20); ge.rotateX(Math.PI / 2);
      g.coins = [[55, 1], [61, -2.5], [62, 4.4], [71, 0], [77, -3], [82, 1.5]].map(([x, z]) => { const o = new T.Mesh(ge, [e, m, m]); o.castShadow = true; o.own = [m, e]; o.position.set(x, .9, z); add(o); return { x, z, o }; });
      g.ducks = [[98, 2], [107, -1], [115, 1]].map(([x, z], i) => ({ x, z, vx: 0, vz: 0, t: i, o: put('d' + (i + 1), 1.15, x, 0, z) }));
      const tri = new T.Shape([new T.Vector2(-.6, .8), new T.Vector2(.6, .8), new T.Vector2(0, 0)]); g.mark = new T.Mesh(new T.ShapeGeometry(tri), new T.MeshBasicMaterial({ color: 0xe2492f, side: T.DoubleSide })); g.mark.own = [g.mark.material]; add(g.mark);
    },
    step(g, dt) {
      const v = I.vec(), n = Math.hypot(v.x, v.y), sp = 8.6; g.mv = n > .15; if (g.mv) { const k = sp * Math.min(1, n) / n; g.px += v.x * k * dt; g.pz += v.y * k * dt * .8; if (Math.abs(v.x) > .15) g.dir = Math.sign(v.x); }
      for (const s of g.stall) { const dx = (g.px - s.x) / s.w, dz = (g.pz - s.z) / .95, d = Math.hypot(dx, dz); if (d < 1 && d > .001) { g.px = s.x + dx / d * s.w; g.pz = s.z + dz / d * .95; } }
      const gate = g.gates[Math.min(2, g.stage)]; if (g.px > gate - .5 && g.stage < 2) { g.px = gate - .5; if (g.mv) flash(['還沒找到小女孩', '零錢還沒撿完'][g.stage]); } if (g.stage === 2 && g.px > 126 && g.ducks.some(d => !d.got)) { g.px = 126; if (g.mv) flash('還有小鴨沒抓到'); }
      g.px = Math.max(-8, g.px); g.pz = clamp(g.pz, -5, 5); g.x = g.px; const near = (x, z, r) => Math.hypot(g.px - x, (g.pz - z) * 1.1) < r;
      if (g.spot < 3) { const s = g.spots[g.spot]; g.lpos.set(s[0], .5, s[1]); if (near(s[0], s[1], 2.4)) { g.spot++; A.sfx('wind'); flash(['哎呀，飛走了！', '又飛走了！', '先找人幫忙！'][g.spot - 1]); if (g.spot === 3) say('p05_10'); } }
      let tx = 0, tz = 0;
      if (g.stage === 0) { task(g.spot < 3 ? '靠近那封信' : '找小女孩幫忙'); [tx, tz] = g.spot < 3 ? g.spots[g.spot] : [41, -2.6]; if (near(41, -2.6, 2.2)) { g.stage = 1; g.spot = 3; g.girl.visible = false; g.addFriend('girl'); A.sfx('join'); say('p05_12', 'p06_07', 'p06_08'); } }
      else if (g.stage === 1) { const left = g.coins.filter(c => !c.got); task(`幫牛老闆撿零錢 ${6 - left.length}／6`); for (const c of left) if (near(c.x, c.z, 1.5)) { c.got = 1; c.o.visible = false; g.got += 2; A.sfx('leaf'); } const c = left.sort((a, b) => Math.abs(a.x - g.px) - Math.abs(b.x - g.px))[0]; if (c) [tx, tz] = [c.x, c.z]; if (g.coins.every(c => c.got)) { g.stage = 2; g.bull.visible = false; g.addFriend('bull'); A.sfx('join'); say('p07_06', 'p07_08'); } }
      else { const left = g.ducks.filter(d => !d.got); task(left.length ? `抓小鴨 ${3 - left.length}／3` : '全部到齊，往右走'); g.duckT = (g.duckT || 0) + (g.px > 90 ? dt : 0); const ds = Math.max(3.5, 7 - g.duckT * .12);
        for (const d of left) { const dx = d.x - g.px, dz = d.z - g.pz, r = Math.hypot(dx, dz); if (r < 1.5) { d.got = 1; g.got += 4; A.sfx('join'); say('p07_08'); continue; } d.t += dt; if (r < 6) { d.vx = lerp(d.vx, dx / r * ds, dt * 6); d.vz = lerp(d.vz, dz / r * ds, dt * 6); } else { d.vx = lerp(d.vx, Math.sin(d.t * .9) * 2, dt * 2); d.vz = lerp(d.vz, Math.cos(d.t * 1.3) * 1.5, dt * 2); } d.x = clamp(d.x + d.vx * dt, 92, 124); d.z = clamp(d.z + d.vz * dt, -1.8, 4.4); for (const s of g.stall) { const ex = (d.x - s.x) / (s.w + .5), ez = (d.z - s.z) / 1.4, q = Math.hypot(ex, ez); if (q < 1 && q > .001) { d.x = s.x + ex / q * (s.w + .5); d.z = clamp(s.z + ez / q * 1.4, -1.8, 4.4); } } }
        const d = left.sort((a, b) => Math.abs(a.x - g.px) - Math.abs(b.x - g.px))[0]; [tx, tz] = d ? [d.x, d.z] : [g.len + 2, 0]; if (!left.length && g.px >= g.len) E.finish(); }
      g.tx = tx; g.tz = tz; g.prog = (g.spot + (g.stage > 0) + g.coins.filter(c => c.got).length + g.ducks.filter(d => d.got).length * 2) / 17 + (g.stage === 2 ? .05 : 0);
    },
    draw(g, dt) {
      const p = g.path; if (!p.length || Math.hypot(p.at(-1).x - g.px, p.at(-1).z - g.pz) > .15) { p.push({ x: g.px, z: g.pz, d: g.dir }); if (p.length > 160) p.shift(); }
      if (g.over && g.run) { g.px += 7 * dt; g.x = g.px; g.mv = true; } place(g.me, g.px, 0, g.pz, g, 0, g.mv, g.dir); g.friends.forEach((f, i) => { const s = p[Math.max(0, p.length - 1 - 14 * (i + 1))] || p[0]; place(f, s.x, 0, s.z - .1, g, i + 1, g.mv, s.d); });
      g.ducks.forEach((d, i) => { if (d.got) { const s = p[Math.max(0, p.length - 1 - 14 * (g.friends.length + 1) - i * 7)] || p[0]; d.x = lerp(d.x, s.x, dt * 8); d.z = lerp(d.z, s.z, dt * 8); d.vx = s.d; } d.o.position.set(d.x, Math.abs(Math.sin(g.t * 9 + i)) * .25, d.z); d.o.scale.x = d.vx < -.1 ? -1 : 1; });
      g.coins.forEach(c => { c.o.rotation.y = g.t * 2.5 + c.x; }); if (g.girl.visible) g.girl.position.y = Math.abs(Math.sin(g.t * 5)) * .25; if (g.bull.visible) g.bull.position.y = Math.abs(Math.sin(g.t * 5 + 1)) * .25;
      const hw = E.portrait() ? 4 : 10; g.mark.visible = !g.over; g.mark.position.set(clamp(g.tx || 0, g.px - hw + 2, g.px + hw + 3), 3.4 + Math.sin(g.t * 6) * .25, g.tz || 0);
      if (g.spot < 3) g.lp = { x: g.lpos.x, y: g.lpos.y + Math.abs(Math.sin(g.t * 4)) * .5, z: g.lpos.z }; else g.lp = null;
    },
    auto(g) { let dx = g.tx - g.px, dz = g.tz - g.pz, n = Math.hypot(dx, dz) || 1; dx /= n; dz /= n; for (const s of g.stall) { const ax = s.x - g.px; if (Math.abs(ax) < s.w + 1.6 && Math.abs(g.pz - s.z) < 1.5 && Math.hypot(g.tx - s.x, g.tz - s.z) > 1) dz += (g.pz >= s.z ? 1 : -1) * 1.4; } if (g.t > (g.ck || 0) + 1.2) { g.jam = Math.hypot(g.px - (g.ox ?? 99), g.pz - (g.oz ?? 99)) < .8 ? g.t + 1 : 0; g.ck = g.t; g.ox = g.px; g.oz = g.pz; } if (g.jam > g.t) { dx = -dx; dz = g.pz > 0 ? -1 : 1; } I.fake = { x: dx, y: dz }; },
    stars: g => g.t < 75 ? 3 : g.t < 120 ? 2 : 1, result: g => `花了 ${Math.round(g.t)} 秒` + (g.t < 75 ? '' : '，75 秒內有三顆星')
  };

  // ───── 3 蓮池潭：釣信 ─────
  M.fish = {
    still: 1,
    build(g) {
      g.me.o.visible = false; const h = 4.7; g.rod = put('abao_rod', h, 0, 0, 0); g.rod.position.x = -2 - g.rod.w * .485; g.tip = new T.Vector3(-2, h * .965, 0); [['rock9b', -11.8, 1.6, 2.4]].forEach(([k, x, z, h]) => put(k, h, x, 0, z));
      [['girl', -10.6, 2.6], ['bull', -5.6, 2.7], ['bear', -3.2, 3.5]].forEach(([k, x, h], i) => { const o = put(k, h, x, 0, -1.4 - i * .3); (g.crowd ??= []).push(o); });
      g.a = .8; g.st = 'swing'; g.l = 1.6; g.n = 0; g.need = 4; g.fa = 0; g.lt = 0; g.lps = new T.Vector3(6, 5, 0);
      const line = new T.LineBasicMaterial({ color: 0x2f3d33 }); g.line = new T.Line(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(6), 3)), line); g.line.frustumCulled = false; g.line.own = [line]; add(g.line); g.hook = put('fish', 1.5, 0, 0, 0); g.hook.children.forEach(c => c.position.y -= .75);
      const gm = new T.LineDashedMaterial({ color: 0xe2492f, dashSize: .35, gapSize: .3 }); g.guide = new T.Line(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(6), 3)), gm); g.guide.frustumCulled = false; g.guide.own = [gm]; add(g.guide);
      g.duck = [1, 2, 3].map(i => ({ o: put('d' + i, 1.5, 0, 0, 0), x: i * 3.6, v: i % 2 ? 1.1 : -1.4 }));
      
    },
    act(g, a) { if (g.st === 'swing') { g.st = 'shoot'; A.sfx('lane'); g.casts = (g.casts || 0) + 1; } },
    step(g, dt) {
      task(`釣到信 ${g.n}／${g.need}`); g.lt += dt * (.75 + g.n * .22); if (g.st !== 'tug') { const t = g.lt; g.lps.lerp(new T.Vector3(6.4 + Math.sin(t * .9) * 4.2, 4.2 + Math.sin(t * 1.43 + 1) * 3, 0), 1 - Math.exp(-dt * 3.5)); }
      const d = () => new T.Vector3(Math.sin(g.a), -Math.cos(g.a), 0), end = () => g.tip.clone().addScaledVector(d(), g.l);
      if (g.st === 'swing') { g.fa += dt * 1.35; g.a = 1.12 + Math.sin(g.fa) * .82; g.l = lerp(g.l, 1.6, dt * 8); }
      else if (g.st === 'shoot') { g.l += 19 * dt; const p = end(); if (p.distanceTo(g.lps.clone().setY(g.lps.y + .5)) < 1.15) { g.st = 'tug'; A.sfx('join'); flash('釣到了！'); g.cat = 'letter'; } else { const k = g.duck.find(k => Math.abs(k.x - p.x) < 1 && p.y < 1.5); if (k) { g.st = 'back'; g.cat = k; g.hits++; say('p08_06'); flash('釣到小鴨了⋯⋯'); } for (const l of g.leaves) if (!l.hit && Math.hypot(l.x - p.x, l.y + .4 - p.y) < 1) { grab(g, l); } if (g.l > 17 || p.y < .1) { if (g.st === 'shoot') { g.st = 'back'; g.cat = null; } } } }
      else { g.l -= (g.st === 'tug' ? 6.5 : 15) * dt; const p = end(); if (g.st === 'tug') { g.lps.set(p.x, p.y - .5, 0); if (g.l < 4.6) { g.n++; g.st = 'back'; g.cat = null; A.sfx('wind'); g.lt += 1.6; if (g.n < g.need) flash(['線被扯開了，再來！', '好可惜！', '最後一次！'][g.n - 1]); if (g.n === 1) say('p08_03'); if (g.n === 2) say('p08_08'); if (g.n === 3) say('p08_10', 'p08_11'); if (g.n >= g.need) E.finish(); } } if (g.cat?.o) { g.cat.x = p.x; } if (g.l <= 1.7) { g.st = 'swing'; g.cat = null; } }
      g.prog = g.n / g.need;
    },
    draw(g, dt) {
      if (g.dragon) { g.dr += dt; g.runners.forEach((r, i) => { r.x = Math.min(4.4, r.x + 7.5 * dt); r.o.visible = r.x < 4.2; r.o.position.set(r.x, 0, 0); r.o.frame?.(g.t * 14 + i * 2); }); g.lp = { x: lerp(-2, 5, clamp(g.dr / 1.4, 0, 1)), y: 3 - clamp(g.dr / 1.4, 0, 1) * 1.2 + Math.sin(g.t * 5) * .3, z: 0 }; if (g.dr > 1.4) g.letter.visible = false; return; }
      const dx = Math.sin(g.a), dy = -Math.cos(g.a), p = g.line.geometry.attributes.position, q = g.guide.geometry.attributes.position, ex = g.tip.x + dx * g.l, ey = g.tip.y + dy * g.l; p.array.set([g.tip.x, g.tip.y, 0, ex, ey, 0]); p.needsUpdate = true; g.hook.position.set(ex, ey, .1); g.hook.rotation.z = g.a * .5 - .4;
      g.guide.visible = g.st === 'swing' && !g.over; q.array.set([ex, ey, 0, g.tip.x + dx * 12, Math.max(.2, g.tip.y + dy * 12), 0]); q.needsUpdate = true; g.guide.computeLineDistances(); g.rod.frame?.(g.st === 'tug' ? g.t * 14 : g.t * 3); g.crowd.forEach((o, i) => { o.position.y = Math.abs(Math.sin(g.t * (g.st === 'tug' ? 9 : 3) + i)) * (g.st === 'tug' ? .5 : .12); });
      g.duck.forEach((k, i) => { const c = g.cat === k; if (!c) { k.x += k.v * dt; if (k.x > 11 || k.x < 1.5) k.v = -Math.sign(k.x - 6) * Math.abs(k.v); } k.o.position.set(k.x, c ? ey - .8 : Math.sin(g.t * 2 + i) * .12 - .2, 0); k.o.scale.x = k.v < 0 ? -1 : 1; }); g.lp = { x: g.lps.x, y: g.lps.y, z: 0 };
    },
    auto(g) { if (g.st !== 'swing') return; const dx = g.lps.x - g.tip.x, dy = g.lps.y + .5 - g.tip.y, a = Math.atan2(dx, -dy); if (Math.abs(a - g.a) < .09) this.act(g); },
    async outro(g) { task(''); await E.flip(async () => { E.world().children.forEach(o => { if (o !== g.letter && !g.air.some(a => a.o === o)) o.visible = false; }); const mt = E.tex('g_gold').clone(); mt.wrapS = mt.wrapT = T.MirroredRepeatWrapping; mt.repeat.set(5, 5); const m = new T.MeshBasicMaterial({ map: mt }), p = new T.Mesh(new T.PlaneGeometry(140, 100), m); p.own = [m, mt]; p.rotation.x = -Math.PI / 2; add(p); const sh = new T.Mesh(new T.PlaneGeometry(140, 100), new T.ShadowMaterial({ opacity: .22 })); sh.rotation.x = -Math.PI / 2; sh.position.y = .02; sh.receiveShadow = true; add(sh);
      const w = new T.Mesh(new T.PlaneGeometry(11.5 * 2.79, 11.5), new T.MeshBasicMaterial({ map: E.tex('w9') })); w.position.set(-4, 5.75, -8.6); w.own = [w.material]; add(w); put('dragon9', 9.5, 9.5, 0, 1); g.runners = ['shadow_abao', 'shadow_girl', 'shadow_bull', 'shadow_bear'].map((k, i) => ({ o: put(k, i === 3 ? 3.3 : 2.5, -9 - i * 3, 0, 0), x: -9 - i * 3 })); g.dragon = 1; g.dr = -1.2; }); say('p09_05', 'p09_06'); await E.wait(3600); },
    stars: g => g.hits <= 1 && g.casts <= 9 ? 3 : g.casts <= 16 ? 2 : 1, result: g => `甩了 ${g.casts} 竿，誤釣小鴨 ${g.hits} 次`
  };

  // ───── 5 大象：一鍵飛坡 ─────
  const EL = { len: 46, step: 60, x0: 6, n: 6 }; EL.k = EL.len / 3640; EL.pts = [[560, 880], [820, 940], [1350, 952], [1700, 872], [2400, 682], [3300, 402], [3790, 208]].map(([x, y]) => [(x - 240) * EL.k, y * EL.k]); const U0 = EL.pts[0][0], U1 = EL.pts.at(-1)[0];
  const elY = u => { const p = EL.pts; if (u <= U0) return p[0][1]; for (let i = 1; i < p.length; i++) if (u <= p[i][0]) { const a = p[i - 1], b = p[i]; return lerp(a[1], b[1], (u - a[0]) / (b[0] - a[0])); } return p.at(-1)[1]; };
  const top = x => { const n = clamp(Math.floor((x - EL.x0) / EL.step), 0, EL.n - 1), u = x - EL.x0 - n * EL.step; return u >= U0 - .6 && u <= U1 + .5 ? { n, u, y: elY(u), s: (elY(u + .5) - elY(u - .5)) } : { n, u, y: 0, s: 0, gap: 1 }; };
  M.hills = {
    build(g) {
      const h = EL.len * E.TEX.eleph11.h / E.TEX.eleph11.w; for (let i = 0; i < EL.n; i++) { const x0 = EL.x0 + i * EL.step; for (const z of [-3, 3]) put('eleph11', h, x0 + EL.len / 2 - .1, 0, z); const v = [], idx = [], uv = [], N = 48; for (let j = 0; j <= N; j++) { const u = lerp(U0 - .4, U1 + .6, j / N), y = elY(u) - .06, tu = .34 + .15 * Math.abs((u / 5.5) % 2 - 1); v.push(x0 + u, y, -2.9, x0 + u, y, 2.9); uv.push(tu, .5, tu, .64); if (j < N) { const q = j * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }
        const ge = new T.BufferGeometry(); ge.setAttribute('position', new T.Float32BufferAttribute(v, 3)); ge.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); ge.setIndex(idx); ge.computeVertexNormals(); const m = new T.MeshBasicMaterial({ map: E.tex('eleph11'), color: 0xe9e2d2, side: T.DoubleSide }), me = new T.Mesh(ge, m); me.own = [m]; add(me); const s = new T.Mesh(ge.clone(), new T.ShadowMaterial({ opacity: .22, side: T.DoubleSide })); s.position.y = .03; s.receiveShadow = true; add(s);
        if (i) for (let j = 0; j < 6; j++) leaf(g, x0 - 13 + j * 4.4, 9.5 + Math.sin((j + .5) / 6 * Math.PI) * 6, 0); }
      g.len = EL.x0 + EL.n * EL.step - 4; g.x = EL.x0 + U0 + 1; g.h = elY(U0 + 1); g.v = 7; g.vy2 = 0; g.air2 = 0; g.perf = 0; g.last = 0;
    },
    step(g, dt) {
      const hold = I.a; const t = top(g.x);
      if (g.lift) { g.lift.t += dt / 1.3; const L = g.lift, k = Math.min(1, L.t); g.x = lerp(L.x0, L.x1, k); g.h = lerp(L.y0, L.y1, k) + Math.sin(k * Math.PI) * 4; if (k >= 1) { g.lift = null; g.air2 = 0; g.v = 8; } }
      else if (!g.air2) { g.v += (-t.s * (hold ? 30 : 13) - .1 * g.v + (t.s > -.05 ? (8 - g.v) * .8 : 0)) * dt; g.v = clamp(g.v, 7, 25); g.x += g.v * dt; const q = top(g.x); if (q.gap || q.n !== t.n) { g.air2 = 1; g.vy2 = 12.5 + .52 * g.v; g.v = Math.max(10, g.v * .92); A.sfx('jump'); } else g.h = q.y; }
      else { g.vy2 -= (hold ? 48 : 16) * dt; g.x += g.v * dt; g.h += g.vy2 * dt; const q = top(g.x); if (!q.gap && g.h <= q.y) { if (q.y - g.h > 2.6 && q.u < U0 + 3) this.fall(g); else { g.h = q.y; g.air2 = 0; if (q.u > 15 && q.u < 30) { g.perf++; g.v += 5; A.sfx('star'); flash(g.perf > 1 ? `完美！連續 ${g.perf} 次` : '完美落地！', 800); } else { g.v *= q.u <= 15 ? .7 : .85; A.sfx('lane'); } } } else if (g.h <= .1) { if (q.n >= EL.n - 1) { g.h = 0; E.finish(); return; } this.fall(g); } }
      if (g.x >= g.len && !g.lift) { E.finish(); return; } for (const l of g.leaves) if (!l.hit && Math.abs(l.x - g.x) < 1.3 && Math.abs(l.y - g.h - .8) < 1.7) grab(g, l); g.prog = g.x / g.len; g.sp = g.v;
    },
    fall(g) { g.hits++; A.sfx('hit'); flash('風把你撈起來！'); const n = clamp(Math.floor((g.x - EL.x0 + 6) / EL.step), 0, EL.n - 1), nx = EL.x0 + Math.min(EL.n - 1, g.x - EL.x0 - n * EL.step > U1 - 2 ? n + 1 : n) * EL.step + U0 + 4; g.lift = { t: 0, x0: g.x, y0: Math.max(0, g.h), x1: nx, y1: elY(U0 + 4) }; },
    draw(g, dt) { if (g.over) { g.h = Math.max(0, g.h - 14 * dt); g.x += 5 * dt; } const t = top(g.x); g.sl = !g.air2 && !g.lift && !g.over; follow(g, g.x, g.h, 0, dt, g.sl ? Math.atan2(t.s, 1) * .75 : g.air2 ? clamp(g.vy2 * .03, -.7, .4) : 0); g.cam = { x: g.x + 5, y: Math.max(0, g.h * .72 - 1), b: 1.28 }; const n = Math.sin(g.t * 2); g.lp = { x: g.x + 9 + n, y: g.h + 3 + Math.sin(g.t * 2.3), z: 0 }; },
    auto(g) { const t = top(g.x); if (!g.air2) I.a = t.s < -.1; else { const nx = EL.x0 + Math.floor((g.x - EL.x0 + 18) / EL.step) * EL.step + 23, tt = (g.vy2 + Math.sqrt(Math.max(0, g.vy2 ** 2 + 96 * (g.h - 9)))) / 48; I.a = g.x + g.v * tt >= nx; } },
    stars: g => g.perf >= 4 ? 3 : g.perf >= 2 ? 2 : 1, result: g => `完美落地 ${g.perf} 次` + (g.perf < 4 ? '，4 次有三顆星' : '')
  };

  // ───── 6 渡輪：把信頂回空中 ─────
  M.bounce = {
    still: 1,
    build(g) { g.bx = 0; g.p = new T.Vector3(-2, 7, 0); g.v = new T.Vector3(1.6, 0, 0); g.gust = 6; for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) leaf(g, (i - 2.5) * 3.2 + (r % 2) * 1.2 - .6, 6 + r * 1.7 + Math.sin(i) * .4, 0, 1.15); g.ds = put('d1', 1.4, 0, -3, .4); g.ship = put('ship', 2.4, 24, -.3, -7.4); g.face = 1; },
    step(g, dt) {
      const left = g.leaves.filter(l => !l.hit).length; task(`葉子還有 ${left} 片`); const v = I.vec(), old = g.bx; if (I.px !== null) g.bx += clamp(I.px - g.bx, -13 * dt, 13 * dt); else g.bx += clamp(v.x, -1, 1) * 11.5 * dt; g.bx = clamp(g.bx, -8.5, 8.5); if (Math.abs(g.bx - old) > .01) g.face = lerp(g.face, 1, 1);
      g.gust -= dt; if (g.gust < 0) { g.gust = 6 + (g.hits % 3); g.push = (g.p.x > 0 ? -1 : 1) * 4.2; A.sfx('wind'); flash(g.push > 0 ? '起風了 →' : '← 起風了', 900); g.v.x += g.push; }
      g.v.y -= 7 * dt; g.v.x *= Math.exp(-.12 * dt); g.p.addScaledVector(g.v, dt); if (Math.abs(g.p.x) > 10.3) { g.p.x = Math.sign(g.p.x) * 10.3; g.v.x *= -.85; } if (g.p.y > 10.8) { g.p.y = 10.8; g.v.y = -Math.abs(g.v.y) * .4; }
      if (g.v.y < 0 && g.p.y < 3 && g.p.y > 1.6 && Math.abs(g.p.x - g.bx) < 4) { g.p.y = 3; g.v.y = 10.4; g.v.x = clamp((g.p.x - g.bx) * 1.9 + (g.bx - old) / Math.max(dt, .001) * .15, -7.5, 7.5); A.sfx('jump'); g.bump = .25; }
      if (g.p.y < .1) { g.hits++; g.p.y = .15; g.v.set(-Math.sign(g.p.x || 1) * 2.2, 11.5, 0); g.ds.position.x = g.p.x; g.pop2 = 1; A.sfx('hit'); say('p10_04'); flash('小鴨把信頂上來了'); }
      const R = 1.25 + Math.max(0, g.t - 70) * .05; for (const l of g.leaves) if (!l.hit && Math.hypot(l.x - g.p.x, l.y - g.p.y) < R) { grab(g, l); g.v.y *= .92; } g.prog = 1 - left / g.total; if (!left) E.finish();
    },
    draw(g, dt) { g.bump = Math.max(0, (g.bump || 0) - dt); g.pop2 = Math.max(0, (g.pop2 || 0) - dt * 1.2); const o = g.me.o; o.visible = true; o.position.set(g.bx, Math.sin(g.t * 1.7) * .14 - .35 - g.bump * 1.2, 0); o.rotation.z = Math.sin(g.t * 1.3) * .03; g.ds.position.y = -1.7 + Math.sin(g.pop2 * Math.PI) * 2.2; g.ship.position.x -= dt * 1.6; if (g.ship.position.x < -26) g.ship.position.x = 26; if (!g.over) g.lp = { x: g.p.x, y: g.p.y - .5, z: 0 }; else { g.p.x += 9 * dt; g.p.y += 3 * dt; g.lp = { x: g.p.x, y: g.p.y, z: 0 }; } },
    auto(g) { const l = g.leaves.filter(l => !l.hit).sort((a, b) => a.x - b.x)[0]; const aim = l ? clamp((l.x - g.p.x) * .35, -2.8, 2.8) : 0; I.fake = { x: clamp((g.p.x + g.v.x * .15 - aim - g.bx) * 1.2, -1, 1), y: 0 }; },
    stars: g => g.hits <= 1 ? 3 : g.hits <= 5 ? 2 : 1, result: g => `掉進海裡 ${g.hits} 次`
  };

  // ───── 7 騎車：左右輪流踩踏板，跟機車比賽 ─────
  const ped = v => { document.querySelector('#ped').hidden = !v; };
  M.pedal = {
    build(g) { g.v = 0; g.next = 'l'; g.r = put('m2', 3, 6, 0, -3); g.rx = 6; ped(true); g.lite = () => { document.querySelector('#pl').className = g.next === 'l' ? 'on' : ''; document.querySelector('#pr').className = g.next === 'r' ? 'on' : ''; }; g.lite(); },
    act(g, a) { if (a !== 'l' && a !== 'r') return; if (a === g.next) { g.v += 1.95 * (1 - g.v / 19) + .25; g.next = a === 'l' ? 'r' : 'l'; g.lite(); g.lastP = g.t; g.combo = (g.combo || 0) + 1; A.sfx('lane'); if (g.combo % 24 === 0) { g.v += 3; A.sfx('wind'); flash('衝刺！', 800); } } else { g.combo = 0; if (g.t - (g.lastW || 0) > 1) { g.lastW = g.t; flash('左右要輪流踩', 700); } } },
    step(g, dt) {
      const p = g.x / g.len, up = p > .84; g.v -= (g.v * (up ? .56 : .42) + .5) * dt; const idle = g.t - (g.lastP || 0) > 1.6; g.push = lerp(g.push || 0, idle ? 4 : 0, dt * 2); if (idle && g.t > 3 && !g.told) { g.told = 1; flash('熊老闆在後面推'); } g.v = Math.max(g.v, 0); g.sp = Math.max(g.v, g.push); g.x += g.sp * dt;
      const rv = 9.3 + clamp((g.x - g.rx) * .1, -2.2, 2.4); g.rx += rv * dt * (g.t < 1 ? g.t : 1); const lead = g.x - g.rx; task(lead > 0 ? `領先 ${Math.round(lead)} 公尺` : `落後 ${Math.round(-lead)} 公尺`); g.prog = p; if (up && !g.upT) { g.upT = 1; flash('上坡了，踩快一點！', 1400); } if (g.x >= g.len) { g.win = lead > 0; g.lead = lead; ped(false); E.finish(); }
    },
    draw(g, dt) { if (g.over) g.x += Math.max(4, g.sp) * dt * .6; follow(g, g.x, 0, 1, dt, 0); g.r.position.set(g.rx, Math.abs(Math.sin(g.t * 20)) * .05, -3); const c = clamp(g.rx + 1, g.x - 8, g.x + (E.portrait() ? 6 : 12)); g.lp = { x: c, y: 4.3 + Math.sin(g.t * 3) * .5, z: -2 }; },
    auto(g) { g.at = (g.at || 0) + 1; if (g.t - (g.lastP || 0) > .2) this.act(g, g.next); },
    stars: g => g.win ? 3 : g.lead > -30 ? 2 : 1, result: g => g.win ? `贏機車 ${Math.round(g.lead)} 公尺` : `輸機車 ${Math.round(-g.lead)} 公尺，踩快一點就追得上`, end() { ped(false); }
  };

  // ───── 8 柴山：跟猴子玩一二三木頭人 ─────
  M.statue = {
    build(g) { g.v = 0; g.len = 104; g.st = 'go'; g.tm = 2.6; g.mk = [22, 46, 70, 95].map((x, i) => ({ x, a: put('mk3', 4, x, 0, -3.6), b: put('mk2', 4, x, 0, -3.6) })); },
    step(g, dt) {
      g.tm -= dt; const r = () => Math.random(); if (g.tm <= 0) { if (g.st === 'go') { g.st = 'warn'; g.tm = .55; tip('木頭⋯⋯'); A.sfx('lane'); } else if (g.st === 'warn') { g.st = 'look'; g.tm = 1.1 + r() * .9; tip('人！'); A.sfx('hit'); g.grace = .3; } else { g.st = 'go'; g.tm = 1.3 + r() * 2.2; } } if (g.st === 'go') tip('一、二、三'.slice(0, 1 + 2 * Math.floor((g.t * 2.2) % 3)));
      const go = I.a || I.vec().x > .4; if (g.back > 0) { g.back -= dt; g.x = Math.max(0, g.x - 13 * dt); g.v = 0; } else { g.v = lerp(g.v, go ? 7.6 : 0, 1 - Math.exp(-dt * (go ? 6 : 16))); g.x += g.v * dt; }
      if (g.st === 'look') { g.grace -= dt; if (g.grace < 0 && g.v > .9 && !(g.back > 0)) { g.hits++; g.back = .6; A.sfx('hit'); flash('被看到了，退後！', 900); g.st = 'go'; g.tm = 1.6; } } g.sp = g.v; for (const l of g.leaves) if (!l.hit && Math.abs(l.x - g.x) < 1) grab(g, l); g.prog = g.x / g.len; if (g.x >= g.len) { tip(''); E.finish(); }
    },
    draw(g, dt) { follow(g, g.x, 0, 1, dt, 0, g.v > .6); for (const m of g.mk) { const look = g.st === 'look'; m.a.visible = !look; m.b.visible = look; m.a.rotation.z = g.st === 'warn' ? Math.sin(g.t * 40) * .06 : 0; m.b.scale.setScalar(1 + (look ? Math.max(0, .3 - (1.9 - g.tm)) * .2 : 0)); } g.lp = { x: g.x + 8 + Math.sin(g.t), y: 4.6 + Math.sin(g.t * 2.1) * .6, z: 0 }; },
    auto(g) { I.a = g.st === 'go' && g.tm > .05; },
    stars: g => g.hits <= 1 ? 3 : g.hits <= 4 ? 2 : 1, result: g => `被猴子看到 ${g.hits} 次`
  };

  // ───── 9 換你當風：把信吹到媽媽手上 ─────
  M.wind = {
    build(g) {
      g.o = { x: 0, y: 5, vx: 0, vy: 0 }; g.inv = 0; const H = 12.6; g.tr = []; const way = x => 5.4 + Math.sin(x * .16) * 2.9; for (let x = 12; x < g.len - 4; x += 2) leaf(g, x + 5, way(x + 5), 0, .9);
      for (let x = 26, i = 0; x < g.len - 8; x += 13, i++) { const y = way(x + 5), up = y > 5.4, k = up ? ['tree19c', 'plant5', 'tree19'][i % 3] : 'leafA', h = up ? clamp(y - 1.4, 2.4, 6.8) : clamp(H - y - 2.4, 3, 7.2), o = cut(k, h); if (up) pop(o, x + 5, 0); else { o.position.set(x + 5, H + .4, 0); o.scale.y = -1; add(o); } g.tr.push({ x: x + 5, up, h, w: o.w * .3, y: up ? h * .86 : H - h * .8 }); }
      g.zf = 2.4;
    },
    step(g, dt) {
      const v = I.vec(), o = g.o, m = Math.max(1, Math.hypot(v.x, v.y)); o.vx += (v.x / m * 26 - o.vx * 3.2 - o.x * .6) * dt; o.vy += (-v.y / m * 34 - o.vy * 3.2 + Math.sin(g.t * 2.2) * 1.6) * dt; o.x = clamp(o.x + o.vx * dt, -5, 6); o.y = clamp(o.y + o.vy * dt, .9, 10.8); g.inv = Math.max(0, g.inv - dt); g.sp = lerp(g.sp, g.inv > .9 ? 2 : 6.6, dt * 4); g.x += g.sp * dt; const lx = g.x + 5 + o.x;
      for (const t of g.tr) if (g.inv <= 0 && Math.abs(t.x - lx) < t.w + .3 && (t.up ? o.y < t.y : o.y > t.y)) { g.hits++; g.inv = 1.6; o.vy = t.up ? 9 : -9; A.sfx('hit'); flash('卡到樹了，吹開它', 800); break; } for (const l of g.leaves) if (!l.hit && Math.abs(l.x - lx) < 1.1 && Math.abs(l.y - o.y) < 1.35) grab(g, l); g.prog = g.x / g.len; if (g.x >= g.len) { task(''); E.finish(); }
    },
    draw(g, dt) { follow(g, g.x, 0, g.zf, dt, 0); const o = g.o; g.cam = { x: g.x + 4.5, y: 1.4, b: 1.12 }; g.lp = { x: g.x + 5 + o.x, y: o.y - .5, z: 0 }; g.blink = g.inv > 0; },
    auto(g) { const lx = g.x + 5 + g.o.x, l = g.leaves.find(l => !l.hit && l.x > lx + .3); I.fake = l ? { x: 0, y: clamp(-(l.y - g.o.y - g.o.vy * .15) * 1.2, -1, 1) } : { x: 0, y: 0 }; },
    stars: g => 1 + (g.got >= g.total * .6) + (g.hits <= 2), result: g => `葉子 ${g.got}／${g.total}，卡樹 ${g.hits} 次`
  };
  M.task = task; return M;
}
