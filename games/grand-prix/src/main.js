// The conductor: boot, screens, the fixed-step race loop, HUD and sharing.
import { STEP, LAPS, CARS, CAR_IDS, SEGMENTS } from './config.js'; import { Track, clamp, wrapA } from './track.js'; import { Race } from './race.js'; import { Renderer } from './render.js'; import { Input } from './input.js'; import { Sound } from './audio.js'; import { store } from './store.js'; import { Pacer, early } from './pace.js';
import { img, json } from './assets.js'; import { t, setLang, lang, guess, fmt } from './i18n.js'; import { UI, ic } from './ui.js'; import { card, text } from './share.js';
const $ = s => document.querySelector(s), app = $('#app'), cv = $('#view'), hud = $('#hud'), ctl = $('#ctl'), wipe = $('#wipe'), framed = (() => { try { return self !== top; } catch { return true; } })(), calm = matchMedia('(prefers-reduced-motion: reduce)'), Q = new URLSearchParams(location.search);
export const MEDALS = { gold: 19.6, silver: 21.2, bronze: 23.5 };
const G = { state: 'boot', race: null, acc: 0, last: 0, hold: 0, mode: 'race', seed: (Math.random() * 1e4) | 0, back: null, frames: 0, slow: 0, tier: 0, idle: 0 }; let ren, tr, ui, input, snd;
const pick = { id: CARS[store.get('car')] ? store.get('car') : 'andorinha' }; const ciOf = id => store.get('ci_' + id, 0);

// ---------------------------------------------------------------- layout and adaptive quality
const css = { w: 1, h: 1 }, inset = { l: 0, r: 0, t: 0, b: 0 }, safe = { l: 0, r: 0, t: 0, b: 0 };
const probe = document.createElement('div'); probe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)'; document.body.append(probe);
const TIERS = [[2, 1], [1.5, .85], [1.2, .7], [1, .6], [.8, .55]];
function layout() { const c = getComputedStyle(probe); safe.t = parseFloat(c.paddingTop) || 0; safe.r = parseFloat(c.paddingRight) || 0; safe.b = parseFloat(c.paddingBottom) || 0; safe.l = parseFloat(c.paddingLeft) || 0; css.w = app.clientWidth || innerWidth; css.h = app.clientHeight || innerHeight; const port = css.w <= css.h, touch = input?.touch; inset.t = port ? 112 + safe.t : safe.t; inset.b = port && touch ? 176 + safe.b : safe.b; inset.l = safe.l; inset.r = safe.r; tier(G.tier); if (ren) ren.cam.ready = false; }
function tier(n) { G.tier = clamp(n, 0, TIERS.length - 1); if (!ren) return; const q = store.get('q', 'auto'), [d, k] = q === 'high' ? TIERS[0] : q === 'low' ? [1, .45] : TIERS[G.tier]; ren.dpr = Math.min(devicePixelRatio || 1, d); ren.setQuality(k); }
const pace = new Pacer(TIERS.length, i => tier(i)); function adapt(ms) { if (store.get('q', 'auto') === 'auto' && !document.hidden) pace.add(ms); }
// ?fps in the address shows the real numbers of this phone
const fpsBox = Q.has('fps') && app.appendChild(Object.assign(document.createElement('div'), { style: 'position:absolute;left:50%;top:env(safe-area-inset-top,0);transform:translateX(-50%);z-index:99;font:600 14px/1.3 monospace;background:#000b;color:#7f7;padding:2px 8px;pointer-events:none;white-space:pre' })), fl = []; function meter(ms) { if (!fpsBox) return; fl.push(ms); if (fl.length < 60) return; const s = [...fl].sort((a, b) => a - b), v = ren.gl?.canvas || cv; fpsBox.textContent = `${Math.round(60000 / fl.reduce((a, b) => a + b))} fps  worst ${s[57].toFixed(0)} ms  cpu ${(G.cpu || 0).toFixed(1)}  rung ${pace.i}  ${v.width}x${v.height}`; fl.length = 0; }
new ResizeObserver(layout).observe(app); addEventListener('orientationchange', () => setTimeout(layout, 250));

// ---------------------------------------------------------------- transitions
let wiping = false; const wait = ms => new Promise(r => setTimeout(r, ms));
async function swap(fn) { if (wiping) return; wiping = true; wipe.className = 'in'; if (!calm.matches) await wait(350); try { await fn(); } catch (e) { console.error(e); } wipe.className = 'out'; wiping = false; await wait(430); if (!wiping) wipe.className = ''; }
const show = v => { hud.hidden = !v; ctl.hidden = v !== 'play' || !input.touch; };

// ---------------------------------------------------------------- race setup
async function start(mode = G.mode) {
  G.mode = mode; G.seed++; const lv = store.get('level', 'race'), id = pick.id, race = new Race(tr, { player: id, mode, level: lv, laps: LAPS, seed: G.seed, get auto() { return autoGas(); }, get thumb() { return input.touch; } }); for (const c of race.cars) c.ci = c.isPlayer ? ciOf(id) : 0; try { await prep(race, true); } catch { try { race.player.ci = 0; await prep(race, true); } catch { ui.toast(t('net')); return; } }
  G.race = race; G.ghost = null; G.rec = []; G.recN = 0; if (mode === 'trial') { const g = store.get('ghost'); if (g && CARS[g.car]) { G.ghost = g; ren.loadCar(g.car, g.ci); } }
  G.acc = 0; G.hold = 0; G.overT = 0; G.lapRec = false; G.first = !store.get('races') && !store.get('hinted'); ren.fx.clear(); ren.skidPrev.clear(); ren.cam.ready = false; input.release(); input.on = true; ui.hide(); layout(); setHud(true); G.state = 'race'; show('play'); snd.music('race'); snd.tempo(1); snd.duck(1); snd.engine(true); hints(); fullscreen(); wake(true);
}
async function prep(race, steer) { const keep = new Set(race.cars.map(c => `${c.id}:${c.ci}`)); keep.add(`${pick.id}:${ciOf(pick.id)}`); ren.freeCars(keep); await Promise.all(race.cars.map(c => ren.loadCar(c.id, c.ci, steer && c.isPlayer))); }
function hints() { const k = $('#keys'); k?.remove(); $('#hint').textContent = ''; $('#hint').style.opacity = 1; if (!G.first) return; if (input.touch) $('#hint').textContent = t(store.get('steer', 'stick') === 'stick' ? 'hTouch' : 'hArrows'); else { const d = document.createElement('div'); d.id = 'keys'; d.innerHTML = `<span><kbd>← ↑ ↓ →</kbd>${t('kSteer')}</span><span><kbd>${t('space')}</kbd>${t('kDrift')}</span><span><kbd>X</kbd>${t('kBoost')}</span>`; hud.append(d); } }
function unhint() { store.set('hinted', 1); $('#hint').style.opacity = 0; const k = $('#keys'); if (k) k.style.opacity = 0; setTimeout(() => { $('#hint').textContent = ''; $('#keys')?.remove(); }, 600); }
function fullscreen() { if (!input.touch || framed || Q.has('nofs') || matchMedia('(display-mode: standalone)').matches) return; const d = document.documentElement; try { if (!document.fullscreenElement && d.requestFullscreen) d.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}); } catch { /* optional nicety */ } }
let lock = null; async function wake(v) { try { if (v && navigator.wakeLock && !framed) lock = await navigator.wakeLock.request('screen'); else { lock?.release(); lock = null; } } catch { lock = null; } }

// attract mode: rivals race on their own behind a "tap to play" sign
async function attract() { G.seed++; const race = new Race(tr, { player: null, mode: 'attract', level: 'race', laps: 99, seed: G.seed }); for (const c of race.cars) c.ci = 0; await prep(race, false); race.clock = -.4; G.race = race; ren.fx.clear(); ren.cam.ready = false; G.state = 'attract'; ui.hide(); hud.hidden = false; ctl.hidden = true; hud.className = 'attract'; $('#demo').hidden = false; $('#demo span').textContent = t('tap'); G.atT = 0; layout(); }

// ---------------------------------------------------------------- HUD
const H = {}; const put = (id, v) => { if (H[id] !== v) { H[id] = v; $('#' + id).textContent = v; return true; } };
function setHud(fresh) { hud.className = G.mode === 'trial' ? 'trial' : ''; $('#demo').hidden = true; document.querySelectorAll('[data-t]').forEach(e => e.textContent = t(e.dataset.t)); document.querySelectorAll('[data-l]').forEach(e => e.setAttribute('aria-label', t(e.dataset.l))); if (fresh) { for (const k in H) delete H[k]; $('#msg').innerHTML = ''; $('#count').innerHTML = ''; $('#count').className = ''; } muteIcon(); ctl.className = `${autoGas() ? '' : 'manual'} ${store.get('steer', 'stick') === 'arrows' ? 'useArrows' : ''}`; }
const autoGas = () => { const a = store.get('auto', 'touch'); return a === 'on' || a === 'touch' && input.touch; };
const muteIcon = () => { $('#bMute').innerHTML = ic(store.get('mute', false) ? 'mute' : 'sound'); };
function say(txt, gold = false, stay = false) { const m = $('#msg'); m.innerHTML = ''; const s = document.createElement('span'); s.className = `${gold ? 'gold' : ''} ${stay ? 'stay' : ''}`; s.textContent = txt; m.append(s); G.msgT = stay ? 1e9 : 1.5; }
function count(txt, cls = '') { const c = $('#count'); c.innerHTML = ''; const s = document.createElement('span'); s.textContent = txt; s.className = cls; c.append(s); }
const map = $('#map').getContext('2d'); let mapBg = null;
function drawMap() {
  const r = G.race, W = 264, Hh = 180, s = Math.min((W - 24) / tr.W, (Hh - 24) / tr.H), ox = (W - tr.W * s) / 2, oy = (Hh - tr.H * s) / 2, X = x => ox + x * s, Y = y => Hh - oy - y * s;
  if (!mapBg) { mapBg = document.createElement('canvas'); mapBg.width = W; mapBg.height = Hh; const c = mapBg.getContext('2d'); c.lineJoin = 'round'; for (const [w, k] of [[17, 'rgba(42,39,45,.9)'], [11, '#fff6df']]) { c.beginPath(); for (let i = 0; i < tr.n; i += 3) c.lineTo(X(tr.cx[i]), Y(tr.cy[i])); c.closePath(); c.lineWidth = w; c.strokeStyle = k; c.stroke(); } c.fillStyle = '#c8322a'; c.fillRect(X(62) - 3, Y(21.5) - 10, 6, 20); }
  map.clearRect(0, 0, W, Hh); map.drawImage(mapBg, 0, 0); if (G.gpos) { map.globalAlpha = .6; dot(G.gpos.x, G.gpos.y, 8, '#fff', '#2a272d'); map.globalAlpha = 1; } for (const c of [...r.order].reverse()) if (!c.isPlayer) dot(c.x, c.y, 8, CARS[c.id].colors[c.ci], '#2a272d'); if (r.player) dot(r.player.x, r.player.y, 11.5, CARS[r.player.id].colors[r.player.ci], '#c8322a', 1);
  function dot(x, y, q, f, st, me) { map.beginPath(); map.arc(X(x), Y(y), q, 0, 7); map.fillStyle = f; map.fill(); map.lineWidth = me ? 5 : 3; map.strokeStyle = me ? '#fff' : st; map.stroke(); if (me) { map.lineWidth = 2.5; map.strokeStyle = st; map.beginPath(); map.arc(X(x), Y(y), q + 3.4, 0, 7); map.stroke(); } }
}
const segs = [...document.querySelectorAll('.h-boost i')], bar = $('.h-boost'), bBoost = $('.cb.boost');
function updHud(dt) {
  const r = G.race, p = r.player; if (!p || G.state === 'attract') return; const was = H.hPos; if (put('hPos', p.pos) && was) { const e = $('.h-pos'); e.classList.remove('up'); if (p.pos < was) { void e.offsetWidth; e.classList.add('up'); } } put('hOrd', t('ord')(p.pos).replace(/^\d+/, '')); put('hOf', '/' + r.cars.length); put('hLap', `${clamp(p.lap, 1, r.laps)}/${r.laps}`);
  const cur = r.clock < 0 ? 0 : p.done ? p.total : r.clock; put('hTime', fmt(cur)); put('hBest', isFinite(p.best) ? `${t('best')} ${fmt(p.best)}` : store.bestLap() ? `${t('best')} ${fmt(store.bestLap())}` : '');
  for (let i = 0; i < SEGMENTS; i++) { const f = clamp(p.meter * SEGMENTS - i, 0, 1), k = Math.round(f * 50) / 50; if (segs[i]._f !== k) { segs[i]._f = k; segs[i].style.setProperty('--f', k); segs[i].classList.toggle('full', k >= .99); } } const rdy = p.meter >= 1 / SEGMENTS - .002; if (H.rdy !== rdy) { H.rdy = rdy; bBoost.classList.toggle('empty', !rdy); } if (H.lit !== p.boostT > 0) { H.lit = p.boostT > 0; bar.classList.toggle('lit', H.lit); }
  if (G.msgT > 0 && (G.msgT -= dt) <= 0) $('#msg').innerHTML = ''; if (p.wrong > .7 && !(G.msgT > 0)) say(t('wrong')); G.mapT = (G.mapT || 0) + dt; if (G.mapT > .05) { G.mapT = 0; drawMap(); }
}

// ---------------------------------------------------------------- simulation events -> sound, sparkle, words
const near = c => { const f = G.race.player || G.focus; if (!f) return 0; return c === f ? 1 : clamp(1 - Math.hypot(c.x - f.x, c.y - f.y) / 32, 0, 1) * .5; };
function events() {
  const r = G.race, p = r.player, fx = ren.fx, demo = G.state === 'attract'; for (const { type, car: c, data } of r.ev) {
    const me = c && c === p, v = demo ? 0 : c ? near(c) : 1, pan = c && p && !me ? clamp((c.x - p.x) / 24, -1, 1) : 0, sfx = (n, k = 1, rate = 1) => v > .04 && snd.play(n, v * k, rate, pan);
    switch (type) {
      case 'count': if (!demo) { count(data); snd.play('count'); } break;
      case 'go': if (!demo) { count(t('GO'), 'go'); snd.play('go'); snd.play('crowd', .5); setTimeout(() => { if (!p.done) $('#count').innerHTML = ''; }, 900); if (r.rocket === 'early') { say(t('early')); p.slowT = .55; } } break;
      case 'rocket': sfx('boost'); if (me) { say(t('rocket'), true); ren.cam.shake = .8; } fx.ring(c.x, c.y, 2, 9); break;
      case 'pad': case 'boost': case 'mini1': case 'mini2': sfx('boost', type === 'mini1' ? .7 : 1, type === 'pad' ? 1.06 : type === 'boost' ? 1 : 1.12); fx.ring(c.x, c.y, type === 'mini1' ? 1 : 2, 7); if (me) { ren.cam.shake = Math.max(ren.cam.shake, .45); if (type === 'mini2') say(t('nitro'), true); } break;
      case 'turbo': sfx('boost'); if (me) say(t('turbo'), true); break;
      case 'pick': if (v > .04) snd.play(data.kind === 'turbo' ? 'pickup' : data.kind, v, 1, pan); for (let i = 0; i < 8; i++) fx.star(data.x, data.y); if (me && data.kind !== 'turbo') say(t({ grip: 'gripT', bubble: 'bubble', confetti: 'confetti' }[data.kind]), true); if (data.kind === 'confetti') fx.confetti(c.x - Math.cos(c.a) * 4, c.y - Math.sin(c.a) * 4, 1, 34, .8); break;
      case 'confettied': sfx('confetti', .9); fx.confetti(c.x, c.y, 1, 26); if (me) say(t('slowed')); break;
      case 'pop': sfx('bubble', .9, 1.3); fx.ring(c.x, c.y, 6, 8); if (me) say(t('saved'), true); break;
      case 'bump': sfx('bump', .9, .94 + Math.random() * .14); for (let i = 0; i < 5; i++) fx.spark(c.x, c.y, c.vx, c.vy, 2); if (me) { ren.cam.shake = Math.max(ren.cam.shake, .75); buzz(18); } break;
      case 'charge': if (me) { snd.play('driftup', .8, c.charge >= 1 ? 1.2 : 1); fx.ring(c.x, c.y, c.charge >= 1 ? 2 : 1, 5); buzz(10); } break;
      case 'drift': if (c) for (let i = 0; i < 4; i++) fx.smoke(c.x - Math.cos(c.a) * 1.4, c.y - Math.sin(c.a) * 1.4, c.vx, c.vy, 1); break;
      case 'lap': if (me) { const rec = store.lap(c.id, data.t); snd.play('lap'); fx.confetti(c.x, c.y, 2, 24, .8); if (rec) G.lapRec = true; if (G.mode === 'trial') { const g = store.get('ghost'); if (!g || data.t < g.t) { const n = { car: c.id, ci: c.ci, t: +data.t.toFixed(3), p: G.rec }; store.set('ghost', n); G.ghost = n; ren.loadCar(n.car, n.ci); } G.rec = []; G.recN = 0; } if (data.n < r.laps) say(`${fmt(data.t)}  ${t(rec ? 'record' : data.best && data.n > 1 ? 'bestlap' : '')}`.trim(), rec); } break;
      case 'start': if (me) { G.rec = []; G.recN = 0; } break;
      case 'lastlap': if (me) { setTimeout(() => { if (G.race === r && !p.done) { say(t('last'), true); snd.play('horn', .7); } }, 1300); snd.tempo(1.08); } break;
      case 'finish': if (me) finish(); else if (!demo) fx.confetti(c.x, c.y, 2, 14, .8); break;
      case 'reset': if (me) { say(t('reset')); ren.cam.ready = false; } break;
    }
  } r.ev.length = 0;
}
const buzz = ms => { if (input.touch && navigator.vibrate && !calm.matches) try { navigator.vibrate(ms); } catch { /* blocked */ } };
function finish() { const p = G.race.player; $('#count').className = 'fin'; count(t('finish'), 'go'); $('#msg').innerHTML = ''; for (let i = 0; i < 4; i++) setTimeout(() => G.state === 'race' && ren.fx.confetti(p.x + (Math.random() - .5) * 8, p.y + (Math.random() - .5) * 6, 5, 60, 1.5), i * 420); snd.play('horn', .8); snd.play('crowd'); snd.tempo(1); snd.duck(.25); G.overT = .001; G.slowmo = 1; ctl.hidden = true; input.release(); }

// ---------------------------------------------------------------- results
function results() {
  const r = G.race, p = r.player; let n = 0; if (G.mode === 'race') while (r.cars.some(c => !c.done) && n++ < 9000) r.step(STEP); r.ev.length = 0; // let the others reach the line
  const raceRec = G.mode === 'race' ? store.race(p.total) : (store.set('trials', store.get('trials', 0) + 1), false); store.set('hinted', 1); const best = p.best, medal = best <= MEDALS.gold ? 'gold' : best <= MEDALS.silver ? 'silver' : best <= MEDALS.bronze ? 'bronze' : null, next = medal === 'gold' ? null : medal === 'silver' ? MEDALS.gold : medal === 'bronze' ? MEDALS.silver : MEDALS.bronze;
  const rows = G.mode === 'trial' ? p.lapTimes.map((x, i) => ({ n: i + 1, name: t('lap'), time: fmt(x), me: x === best })) : r.order.map(c => ({ id: c.id, ci: c.ci, me: c === p, name: c === p ? `${t('you')} · ${t(c.id)[0]}` : `${t(CARS[c.id].driver)} · ${t(c.id)[0]}`, time: c.done ? fmt(c.total) : '–' }));
  const rr = { mode: G.mode, pos: G.mode === 'trial' ? null : p.finish, rows, total: p.total, best, laps: p.lapTimes, medal, next, car: p.id, ci: p.ci, driver: CARS[p.id].driver, raceRec, lapRec: G.lapRec, bestRace: G.mode === 'race' ? store.get('bestRace') : null, ever: store.bestLap() }; G.res = rr; G.state = 'results'; input.on = false; snd.engine(false); wake(false); ui.results(rr); hud.hidden = true; ctl.hidden = true; const good = G.mode === 'trial' ? medal || G.lapRec : p.finish <= 3; snd.music(null); snd.play(good ? 'win' : 'lose'); setTimeout(() => { if (G.state === 'results') { snd.music('menu'); } }, 3600);
}
async function openShare() { const c = await card(G.res), blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .92)); G.blob = blob; G.file = new File([blob], 'roddertown-grand-prix.jpg', { type: 'image/jpeg' }); if (G.shot) URL.revokeObjectURL(G.shot); G.shot = framed ? c.toDataURL('image/jpeg', .92) : URL.createObjectURL(blob); let can = false; try { can = !framed && !!navigator.canShare && navigator.canShare({ files: [G.file] }); } catch { can = false; } G.back = () => ui.results(G.res); ui.share(G.shot, can, !framed); }

// ---------------------------------------------------------------- everything the buttons can do
const setOpt = (k, v) => { store.set(k, v); if (k === 'q') { pace.reset(); tier(0); } if (k === 'music' || k === 'sfx') snd.volumes(); if (k === 'shake') ren.reduced = calm.matches || v === 'off'; };
const api = {
  racing: () => G.state === 'pause' && !!G.race,  click: () => { snd.unlock(); snd.play('click', .7); }, set: setOpt, car: () => ({ id: pick.id, ci: ciOf(pick.id) }),
  play: m => swap(() => { G.mode = m; garage(); }), launch: () => { snd.rev(pick.id, .9); swap(() => start(G.mode)); }, restart: () => swap(() => start(G.mode)), change: () => swap(() => { leave(); garage(); }), title: () => swap(title), resume, how: () => modal('how'), settings: () => modal('settings'),
  mute: () => { store.set('mute', !store.get('mute', false)); snd.volumes(); muteIcon(); redraw(); }, lang: l => { store.set('lang', l); setLang(l); document.title = 'Roddertown Grand Prix'; for (const k in H) delete H[k]; setHud(false); redraw(); }, wipe: (x, b) => { const keep = ['lang', 'car', 'music', 'sfx', 'steer', 'auto', 'q', 'shake', 'level', 'mute'].map(k => [k, store.get(k)]); store.wipe(); keep.forEach(([k, v]) => v !== undefined && store.set(k, v)); b.textContent = t('wiped'); b.disabled = true; },
  step: d => { const i = CAR_IDS.indexOf(pick.id); api.pick(CAR_IDS[(i + +d + 6) % 6]); }, pick: id => { pick.id = id; store.set('car', id); ui.fill(true); ui.spin.kick(); snd.rev(id); warm(); }, rev: () => { ui.spin.kick(.45); snd.rev(pick.id); }, paint: i => { store.set('ci_' + pick.id, +i); ui.fill(); warm(); }, level: l => { store.set('level', l); ui.fill(); },
  opt: s => { const [k, v] = s.split('='); setOpt(k, v); ui.settings(); if (G.race) setHud(false); }, closeModal: () => { const b = G.back; G.back = null; b ? b() : title(); },
  share: () => openShare(), doShare: () => navigator.share({ files: [G.file], text: text(G.res) }).catch(() => {}), doSave: () => { const a = document.createElement('a'); a.href = G.shot; a.download = 'roddertown-grand-prix.jpg'; a.click(); }, doCopy: async (x, b) => { const s = text(G.res); try { await navigator.clipboard.writeText(s); } catch { const i = document.createElement('textarea'); i.value = s; document.body.append(i); i.select(); try { document.execCommand('copy'); } catch { /* nothing else to try */ } i.remove(); } b.textContent = t('copied'); },
};
const warm = () => ren.loadCar(pick.id, ciOf(pick.id), true).catch(() => {});
function leave() { G.race = null; input.on = false; input.release(); hud.hidden = true; ctl.hidden = true; snd.engine(false); wake(false); }
function garage() { G.state = 'select'; ui.select(G.mode); snd.music('menu'); snd.duck(1); warm(); snd.revs([pick.id]).then(() => snd.revs(CAR_IDS)); }
function title() { leave(); G.state = 'title'; G.idle = 0; ui.title(); snd.music('menu'); snd.duck(1); }
function modal(k) { const s = ui.scr, from = G.state; if (s !== 'how' && s !== 'settings') G.back = { title: () => ui.title(), select: () => ui.select(G.mode), pause: () => ui.pause(), results: () => ui.results(G.res) }[from === 'pause' ? 'pause' : from] || (() => ui.title()); ui[k](); }
function redraw() { const s = ui.scr; if (s === 'title') ui.title(); else if (s === 'select') ui.select(G.mode); else if (s === 'settings') ui.settings(); else if (s === 'pause') ui.pause(); }
function pause() { if (G.state !== 'race' || G.overT || wiping) return; G.state = 'pause'; input.on = false; input.release(); snd.engine(false); snd.duck(.3); ctl.hidden = true; ui.pause(); }
function resume() { if (G.state !== 'pause') return; ui.hide(); G.state = 'race'; input.on = true; ctl.hidden = !input.touch; snd.duck(1); snd.engine(true); setHud(false); G.last = 0; if (G.race.clock > 0) { G.hold = 1.8; G.holdN = 4; } }

// ---------------------------------------------------------------- the loop
function ghostAt(g, time) { const f = time * 15, i = Math.floor(f), P = g.p, n = P.length / 3; if (i < 0 || i + 1 >= n) return null; const k = f - i, a0 = P[i * 3 + 2] / 1e3, a1 = P[i * 3 + 5] / 1e3; return { id: g.car, ci: g.ci, x: (P[i * 3] + (P[i * 3 + 3] - P[i * 3]) * k) / 100, y: (P[i * 3 + 1] + (P[i * 3 + 4] - P[i * 3 + 1]) * k) / 100, a: a0 + wrapA(a1 - a0) * k }; }
function sim() {
  const r = G.race, p = r.player; if (p && !p.done) input.apply(p, ren); r.step(STEP); if (p && G.mode === 'trial' && p.lap > 0 && !p.done) while (G.recN <= p.lapT * 15) { G.rec.push(Math.round(p.x * 100), Math.round(p.y * 100), Math.round(p.a * 1e3)); G.recN++; }
  events(); if (G.race !== r) return; for (const c of r.cars) ren.trail(c, STEP); ren.fx.step(STEP);
}
function frame(now) {
  requestAnimationFrame(frame); if (early(now, G.last)) return; const ms = G.last ? now - G.last : 16.7; G.last = now; const dt = Math.min(.1, ms / 1000);
  if (G.state === 'title' && ui.scr === 'title' && !framedIdle()) { G.idle += dt; if (G.idle > 24 && !document.hidden) { G.idle = -1e9; swap(attract); } }
  if (G.state !== 'race' && G.state !== 'attract' && G.state !== 'pause') return; const r = G.race; if (!r) return; let live = G.state !== 'pause';
  if (live && G.hold > 0) { live = false; const n = Math.ceil(G.hold / .6); if (n !== G.holdN) { G.holdN = n; count(n); snd.play('tick'); } if ((G.hold -= dt) <= 0) { $('#count').innerHTML = ''; live = true; } }
  if (live) { let k = 1; if (G.overT) { G.overT += dt; k = G.overT < 1.1 && !calm.matches ? .45 : 1; if (G.overT > 3.4 && !wiping) { G.overT = -1e9; swap(results); } } G.acc = Math.min(G.acc + dt * k, STEP * 6); while (G.acc >= STEP) { G.acc -= STEP; sim(); if (G.race !== r) return; } if (G.first && r.clock > 7) { G.first = false; unhint(); } }
  let foc = r.player; if (G.state === 'attract') { G.atT += dt; if (!G.focus || !r.cars.includes(G.focus) || G.atT > 9) { G.atT = 0; G.focus = r.order[(r.order.indexOf(G.focus) + 2) % 6]; } foc = G.focus; }
  const alpha = clamp(G.acc / STEP, 0, 1); ren.follow(foc, live ? dt : 0, css.w, css.h, inset, alpha); G.gpos = null; if (G.mode === 'trial' && G.ghost && foc.lap > 0 && !foc.done) G.gpos = ghostAt(G.ghost, foc.lapT); const t0 = performance.now(); ren.draw(r, live ? dt : 0, alpha, css, inset, { focus: foc, attract: G.state === 'attract', ghost: G.gpos }); G.cpu = performance.now() - t0;
  if (G.state === 'race') { updHud(dt); snd.drive(foc); } if (live) { adapt(ms); meter(ms); }
}
const framedIdle = () => Q.has('noidle');

// ---------------------------------------------------------------- boot
async function boot() {
  setLang(store.get('lang') || Q.get('lang') || guess()); if (CARS[Q.get('car')]) pick.id = Q.get('car'); snd = new Sound(() => ({ mute: store.get('mute', false), music: store.get('music', .7), sfx: store.get('sfx', .8) })); ui = new UI($('#ui'), api); ui.boot();
  tr = new Track(await json('track.json')); try { ren = new Renderer(cv, tr); } catch { ui.error(); return; } input = new Input(app, { steer: () => store.get('steer', 'stick'), auto: autoGas }); ren.reduced = calm.matches || store.get('shake', 'on') === 'off';
  let n = 0; const tick = () => ui.progress(++n / 6), port = innerWidth < innerHeight, jobs = [ren.boot(), img(port ? 'ui/titlep.webp' : 'ui/title.webp'), document.fonts.load('40px Lobster'), document.fonts.load('40px "Racing Sans One"'), document.fonts.load('600 20px "Barlow Condensed"'), warm()].map(p => Promise.resolve(p).catch(e => console.warn(e)).finally(tick)); await Promise.all(jobs); layout();
  input.onPress = k => { snd.unlock(); if (G.state === 'race' && ['g', 'gas', 'n', 'boost'].includes(k)) G.race.press(); };
  input.onKey = e => { snd.unlock(); const k = e.code; if (G.state === 'attract') { e.preventDefault(); swap(title); return; } G.idle = 0; if (k === 'KeyM') { api.mute(); return; } if (k === 'KeyR' && (G.state === 'race' || G.state === 'pause') && !wiping) { api.restart(); return; } if (k === 'Escape' || k === 'KeyP') { if (G.state === 'race') pause(); else if (['how', 'settings', 'share'].includes(ui.scr)) api.closeModal(); else if (G.state === 'pause') resume(); else if (G.state === 'select') api.title(); return; } if (G.state === 'select' && ui.scr === 'select') { if (k === 'ArrowLeft') api.step(-1); if (k === 'ArrowRight') api.step(1); if (k === 'Enter' && !document.activeElement?.closest('button')) api.launch(); } };
  for (const e of ['pointerdown', 'touchend']) addEventListener(e, () => { snd.unlock(); G.idle = 0; }, { passive: true }); $('#demo').addEventListener('click', () => { snd.play('click'); swap(title); }); $('#bPause').innerHTML = ic('pause'); $('#bPause').addEventListener('click', pause); $('#bMute').addEventListener('click', api.mute); for (const [s, k] of [['drift', 'drift'], ['boost', 'boost'], ['brake', 'brake'], ['gas', 'gas']]) $('.cb.' + s).insertAdjacentHTML('afterbegin', ic(k)); $('.arrow[data-in=left]').innerHTML = ic('left'); $('.arrow[data-in=right]').innerHTML = ic('right');
  document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); snd.suspend(true); } else { snd.suspend(false); G.last = 0; } }); addEventListener('blur', () => { if (G.state === 'race' && !input.touch) pause(); });
  addEventListener('pointerdown', e => { const was = input.touch; if (e.pointerType === 'touch') input.touch = true; if (input.touch !== was) { layout(); if (G.state === 'race') { ctl.hidden = false; setHud(false); } } }, true); document.addEventListener('gesturestart', e => e.preventDefault()); document.addEventListener('dblclick', e => e.preventDefault());
  title(); requestAnimationFrame(frame); idle(() => { for (const id of CAR_IDS) if (id !== pick.id) ren.loadCar(id, 0).catch(() => {}); }); if ('serviceWorker' in navigator && !framed && /^https?:$/.test(location.protocol) && !window.__RGP_ASSETS && isSecureContext) navigator.serviceWorker.register('sw.js').catch(() => {});
}
const idle = f => (window.requestIdleCallback || (g => setTimeout(g, 600)))(f); window.__rgp = { G, get ren() { return ren; }, get input() { return input; }, get snd() { return snd; }, api, store, MEDALS };
boot().catch(e => { console.error(e); ui?.error(); });
