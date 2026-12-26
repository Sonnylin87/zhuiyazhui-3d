let ctx, mus, musG, voG, sfxG, cur, buf = {}, muted = localStorage.getItem('zyz-mute') === '1', want;
export const isMuted = () => muted;
export function unlock() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)(); const m = ctx.createGain(); m.connect(ctx.destination); m.gain.value = muted ? 0 : 1; ctx.master = m;
    musG = ctx.createGain(); voG = ctx.createGain(); sfxG = ctx.createGain(); musG.gain.value = .34; voG.gain.value = 1.15; sfxG.gain.value = .5; for (const g of [musG, voG, sfxG]) g.connect(m); if (want) music(want);
  }
  if (ctx.state === 'suspended') ctx.resume();
}
export function mute(v) { muted = v; localStorage.setItem('zyz-mute', v ? '1' : '0'); if (ctx) ctx.master.gain.value = v ? 0 : 1; }
export function pause(v) { if (ctx) v ? ctx.suspend() : ctx.resume(); }
const load = u => buf[u] ??= fetch(u).then(r => { if (!r.ok) throw Error(u + ' ' + r.status); return r.arrayBuffer(); }).then(b => ctx.decodeAudioData(b)).catch(e => { delete buf[u]; console.warn('audio', e.message); });
export async function music(n) {
  want = n; if (!ctx) return; const b = await load(`assets/mus/${n}.mp3`); if (!b || want !== n || cur === n) return; cur = n;
  if (mus) { const o = mus; o.g.gain.linearRampToValueAtTime(0, ctx.currentTime + .6); o.s.stop(ctx.currentTime + .7); }
  const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.loop = true; s.connect(g).connect(musG); g.gain.value = 0; g.gain.linearRampToValueAtTime(1, ctx.currentTime + .5); s.start(); mus = { s, g };
}
export function preVoice(ids) { if (ctx) ids.forEach(i => load(`assets/vo/${i}.mp3`)); }
let vs; export async function voice(id) { stopVoice(); if (!ctx) return; const my = vs = {}; const b = await load(`assets/vo/${id}.mp3`); if (!b || vs !== my) return; const s = ctx.createBufferSource(); s.buffer = b; s.connect(voG); s.start(); vs = s; const t = ctx.currentTime; musG.gain.setTargetAtTime(.17, t, .08); musG.gain.setTargetAtTime(.34, t + b.duration, .3); }
export function stopVoice() { try { vs?.stop?.(); } catch {} vs = null; }
function tone(f0, f1, d, type, v, t = 0) { const o = ctx.createOscillator(), g = ctx.createGain(), n = ctx.currentTime + t; o.type = type; o.frequency.setValueAtTime(f0, n); o.frequency.exponentialRampToValueAtTime(f1, n + d); g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(.001, n + d); o.connect(g).connect(sfxG); o.start(n); o.stop(n + d); }
let nb; function noise(d, f, v, q = 1, f2 = f) { if (!nb) { nb = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const a = nb.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; } const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(), n = ctx.currentTime; s.buffer = nb; s.loop = true; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f, n); b.frequency.exponentialRampToValueAtTime(f2, n + d); g.gain.setValueAtTime(.001, n); g.gain.linearRampToValueAtTime(v, n + d * .3); g.gain.exponentialRampToValueAtTime(.001, n + d); s.connect(b).connect(g).connect(sfxG); s.start(); s.stop(n + d); }
let combo = 0, last = 0; const PENTA = [523, 587, 659, 784, 880, 1047, 1175, 1319];
export function sfx(k) {
  if (!ctx || ctx.state !== 'running') return;
  if (k === 'leaf') { const n = performance.now(); combo = n - last < 700 ? Math.min(combo + 1, 7) : 0; last = n; tone(PENTA[combo], PENTA[combo], .22, 'triangle', .3); }
  else if (k === 'jump') tone(280, 620, .2, 'sine', .35); else if (k === 'hit') { tone(190, 70, .25, 'square', .16); noise(.2, 500, .5); }
  else if (k === 'flip') noise(.35, 900, .5, .7, 3200); else if (k === 'wind') noise(1.4, 350, .9, 1.2, 1500); else if (k === 'lane') noise(.12, 1600, .22, .8, 2400);
  else if (k === 'join' || k === 'star') [0, 2, 4].forEach((i, j) => tone(PENTA[i], PENTA[i], .3, 'triangle', .28, j * .09)); else if (k === 'crash') { noise(.7, 260, 1.2, .6, 90); tone(140, 45, .6, 'square', .2); }
}
