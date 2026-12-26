// Logbook: state, storage, progression, gyms and machines, Train, workout screen, History, Settings.
'use strict';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const now = () => Date.now(), clone = o => o == null ? o : JSON.parse(JSON.stringify(o));
const rid = () => now().toString(36) + Math.random().toString(36).slice(2, 8);
const p2 = n => String(n).padStart(2, '0');
const ymd = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
const today = () => ymd(new Date());
const pY = s => { const a = String(s || '').split('-').map(Number); return new Date(a[0] || 1970, (a[1] || 1) - 1, a[2] || 1); };
const addDays = (k, n) => { const d = pY(k); d.setDate(d.getDate() + n); return ymd(d); };
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], DOWL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const fS = ts => { const d = new Date(ts); return MON[d.getMonth()] + ' ' + d.getDate(); };
const fD = ts => DOW[new Date(ts).getDay()] + ', ' + fS(ts);
const num = v => { if (v == null || v === '') return null; const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : null; };
const fw = w => w == null ? '–' : String(Math.round(w * 100) / 100);
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
const dur = ms => { const m = Math.max(0, Math.round(ms / 60000)); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + (m % 60) + ' min'; };
const clock = ms => { const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return (h ? h + ':' + p2(m) : m) + ':' + p2(s % 60); };
const weekStart = k => { const d = pY(k); return addDays(k, -((d.getDay() + 6) % 7)); };
const sv = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
const ICON = { x: sv + '<path d="M6 6l12 12M18 6L6 18"/></svg>', back: sv + '<path d="M15 5l-7 7 7 7"/></svg>', chev: sv + '<path d="M9 5l7 7-7 7"/></svg>', check: sv + '<path d="M5 12l5 5 9-10"/></svg>',
  up: sv + '<path d="M6 14l6-6 6 6"/></svg>', down: sv + '<path d="M6 10l6 6 6-6"/></svg>',
  gear: sv + '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>' };

// ---------------- state and storage (this phone only) ----------------
const LS = 'logbook.v1';
const CLEAN = {};  // checks for the optional collections, added by wellness.js
let S = { config: defaults(), sessions: {}, rest: {}, draft: null };
let TAB = 'train', SEL = null, W = null, WM = 'draft', saveFailed = false;
const ACT = {}, CHG = {}, INP = {};             // click, change and typing handlers, by data-a / data-c / data-in

// Where a machine feels heaviest, from the hold test
const PROF = { stretch: 'At the stretch (descending)', mid: 'Halfway (bell)', squeeze: 'At the squeeze (ascending)', even: 'About the same (flat)' };

// Everything loaded from storage (and, later, from a backup) passes through these checks,
// so a damaged or hostile file can't put anything but plain numbers and strings into the app.
const isO = v => !!v && typeof v === 'object' && !Array.isArray(v);
const okId = v => typeof v === 'string' && /^[A-Za-z0-9_-]{1,80}$/.test(v) && !['__proto__', 'constructor', 'prototype'].includes(v);
const str = (v, n) => typeof v === 'string' ? v.slice(0, n || 200) : '';
const rng = (v, lo, hi) => typeof v === 'number' && isFinite(v) && v >= lo && v <= hi ? v : null;
const cSet = x => ({ w: rng(x && x.w, 0, 5000), r: rng(x && x.r, 1, 500), rpe: rng(x && x.rpe, 1, 10), ok: x && typeof x.ok === 'boolean' ? x.ok : null });
function cEntry(e) {
  if (!isO(e) || !okId(e.id)) return null; const uni = !!e.uni;
  return Object.assign({}, e, { name: str(e.name), m: okId(e.m) ? e.m : null, uni, skip: !!e.skip, bwx: !!e.bwx, planned: rng(e.planned, 1, 50),
    sets: (Array.isArray(e.sets) ? e.sets : []).filter(isO).map(s => uni ? { L: cSet(s.L), R: cSet(s.R) } : cSet(s)) });
}
function cSession(s, id) {
  if (!isO(s)) return null; if (s.deleted) return { id, deleted: true, updatedAt: rng(s.updatedAt, 0, 1e14) || 0 };
  const start = rng(s.start, 0, 1e14); if (start == null || !['upper', 'lower'].includes(s.type)) return null;
  return Object.assign({}, s, { id, start, end: rng(s.end, 0, 1e14) || 0, noTime: !!s.noTime, gym: okId(s.gym) ? s.gym : null, bw: rng(s.bw, 1, 2000), cur: rng(s.cur, 0, 500) || 0, restEnd: rng(s.restEnd, 0, 1e14) || 0,
    prl: isO(s.prl) ? s.prl : {}, updatedAt: rng(s.updatedAt, 0, 1e14) || 0, ex: (Array.isArray(s.ex) ? s.ex : []).map(cEntry).filter(Boolean),
    prs: (Array.isArray(s.prs) ? s.prs : []).filter(p => isO(p) && okId(p.id) && ['top', 'reps', 'e1'].includes(p.kind)).map(p => ({ id: p.id, name: str(p.name), m: okId(p.m) ? p.m : null, sd: p.sd === 'L' || p.sd === 'R' ? p.sd : null, w: rng(p.w, 0, 5000) || 0, r: rng(p.r, 1, 500) || 1, bwx: !!p.bwx, kind: p.kind, prev: rng(p.prev, 0, 1e5) || 0, val: rng(p.val, 0, 1e5) || 0 })) });
}
function migrate(c) {
  const d = defaults(); if (!isO(c)) return d; const o = Object.assign({}, c), s = isO(c.settings) ? c.settings : {}, ds = d.settings;
  o.settings = Object.assign({}, ds, s, { repMin: rng(s.repMin, 1, 100) || ds.repMin, repMax: rng(s.repMax, 1, 100) || ds.repMax, sets: rng(s.sets, 1, 20) || ds.sets, rpeMax: rng(s.rpeMax, 5, 10) || ds.rpeMax, restSec: rng(s.restSec, 10, 1800) || ds.restSec, units: s.units === 'kg' ? 'kg' : 'lbs', awake: s.awake !== false, perWeek: rng(s.perWeek, 1, 7) });
  o.profile = Object.assign({}, d.profile, isO(c.profile) ? c.profile : {}); o.profile.bw0 = rng(o.profile.bw0, 1, 2000); o.profile.age = rng(o.profile.age, 18, 120); o.profile.cm = rng(o.profile.cm, 100, 250); o.profile.sex = ['male', 'female'].includes(o.profile.sex) ? o.profile.sex : '';
  o.supps = (Array.isArray(c.supps) ? c.supps : []).filter(x => isO(x) && okId(x.id)).slice(0, 40).map(x => ({ id: x.id, n: str(x.n, 80), d: str(x.d, 80) }));
  o.gyms = (Array.isArray(c.gyms) ? c.gyms : []).filter(g => isO(g) && okId(g.id)).map(g => Object.assign({}, g, { name: str(g.name, 80), lockers: !!g.lockers })); if (!o.gyms.length) o.gyms = d.gyms;
  o.gym = o.gyms.some(g => g.id === c.gym) ? c.gym : o.gyms[0].id;
  o.mach = {}; const mm = isO(c.mach) ? c.mach : d.mach;
  for (const k in mm) { const m = mm[k]; if (!okId(k) || !isO(m) || !okId(m.ex)) continue; o.mach[k] = Object.assign({}, m, { id: k, gym: okId(m.gym) ? m.gym : o.gym, name: str(m.name, 80), notes: str(m.notes, 1000), unit: m.unit === 'pin' ? 'pin' : 'lbs', step: c.v >= 2 || m.step !== 5 ? rng(m.step, .1, 500) : null, // version 1 filled in 5 for every machine
     uni: typeof m.uni === 'boolean' ? m.uni : null, prof: PROF[m.prof] ? m.prof : null, gone: !!m.gone }); }
  o.ex = {}; const xs = isO(c.ex) ? c.ex : d.ex;
  for (const k in xs) { const e = xs[k]; if (!okId(k) || !isO(e)) continue; o.ex[k] = Object.assign({}, e, { id: k, name: str(e.name) || 'Exercise', uni: !!e.uni, bw: !!e.bw, earn: !!e.earn, m1: MUSCLES.includes(e.m1) ? e.m1 : '', m2: MUSCLES.includes(e.m2) ? e.m2 : '', repMin: rng(e.repMin, 1, 100), repMax: rng(e.repMax, 1, 100), sets: rng(e.sets, 1, 20), mach: (Array.isArray(e.mach) ? e.mach : []).filter(m => o.mach[m]) }); }
  o.split = ['upper', 'lower']; const dy = isO(c.days) ? c.days : d.days;
  o.days = Object.assign({}, dy); for (const t of o.split) o.days[t] = (Array.isArray(dy[t]) ? dy[t] : []).filter(id => typeof id === 'string' && o.ex[id]);
  o.v = d.v; ensureGym(o, o.gym); return o;
}
// Each gym keeps its own machine for every exercise; bodyweight exercises share one. Ids are built from
// the exercise and gym, so a reload never makes a duplicate.
function ensureGym(c, gid) {
  for (const id in c.ex) {
    const e = c.ex[id], live = e.mach.map(m => c.mach[m]).filter(m => m && !m.gone); if (live.some(m => m.gym === gid) || (e.bw && live.length)) continue;
    let mid = 'm_' + id + '_' + gid, k = 2; while (c.mach[mid]) mid = 'm_' + id + '_' + gid + '_' + (k++);
    c.mach[mid] = { id: mid, ex: id, gym: gid, name: '', unit: 'lbs', step: null, notes: '', uni: null }; e.mach.push(mid);
  }
}
// Turn saved or imported data into a clean state. Used for loading and for restoring a backup.
function readState(d) {
  const n = { config: migrate(d.config), sessions: {}, rest: {}, draft: null };
  if (isO(d.sessions)) for (const id in d.sessions) { const s = okId(id) && cSession(d.sessions[id], id); if (s) n.sessions[id] = s; }
  if (isO(d.rest)) for (const k in d.rest) if (/^\d{4}-\d\d-\d\d$/.test(k)) n.rest[k] = { date: k, deleted: !!(d.rest[k] && d.rest[k].deleted), updatedAt: rng(d.rest[k] && d.rest[k].updatedAt, 0, 1e14) || 0 };
  for (const k in CLEAN) { n[k] = {}; if (isO(d[k])) for (const id in d[k]) { const o = d[k][id]; if (!okId(id) || !isO(o)) continue; const at = rng(o.updatedAt, 0, 1e14) || 0, v = o.deleted ? { id, deleted: true } : CLEAN[k](o, id); if (v) n[k][id] = Object.assign(v, { updatedAt: at }); } }
  if (isO(d.draft) && okId(d.draft.id)) n.draft = cSession(d.draft, d.draft.id);
  return n;
}
function load() {
  let raw = null; try { raw = localStorage.getItem(LS); } catch (e) { return; } if (!raw) return;
  try { S = readState(JSON.parse(raw)); } catch (e) { // never overwrite a log that couldn't be read: keep a copy first
    try { localStorage.setItem(LS + '.unreadable', raw); } catch (e2) { }
    setTimeout(() => toast('Your saved log couldn’t be read. A copy was kept on this phone.'), 300);
  }
}
function save() {
  try { localStorage.setItem(LS, JSON.stringify(S)); saveFailed = false; }
  catch (e) { if (!saveFailed) toast('Couldn’t save. Your phone’s storage may be full or blocked.'); saveFailed = true; }
}
const items = k => Object.values(S[k] || {}).filter(x => !x.deleted);
const saveConfig = () => { S.config.updatedAt = now(); save(); };
const put = (k, id, o) => { o.updatedAt = now(); S[k][id] = o; save(); };
const drop = (k, id) => put(k, id, k === 'rest' ? { date: id, deleted: true } : { id, deleted: true });

// ---------------- lifting logic ----------------
const C = () => S.config, X = id => C().ex[id], M = id => C().mach[id];
const OPP = { upper: 'lower', lower: 'upper' }, TN = t => t === 'upper' ? 'Upper' : 'Lower';
const U = () => C().settings.units;
const RR = ex => ({ min: ex && ex.repMin != null ? ex.repMin : C().settings.repMin, max: ex && ex.repMax != null ? ex.repMax : C().settings.repMax });
const SIDES = e => e.uni ? ['L', 'R'] : [null];
const pick = (set, sd) => sd ? set && set[sd] : set;
// A machine may set its own one-arm / both-arms way; otherwise the exercise's default applies. Logged entries keep theirs.
const uniOf = (exId, mid) => { const m = M(mid); return m && typeof m.uni === 'boolean' ? m.uni : !!(X(exId) || {}).uni; };
const good = x => !!x && x.r > 0 && x.ok !== false;                        // a set counts once it has reps, unless it was unticked
const isDone = (e, set) => SIDES(e).some(sd => good(pick(set, sd)));
const hasReps = (e, set) => SIDES(e).some(sd => pick(set, sd).r > 0);
// Bodyweight: the latest weigh-in on or before a day, else the first one after it, else the profile's number
const weighIns = () => items('bw').sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.updatedAt - b.updatedAt);
function bwAt(day) { const l = weighIns(), p = l.filter(x => x.date <= day); return p.length ? p[p.length - 1].w : l.length ? l[0].w : C().profile.bw0; }
const nDone = e => e.skip ? 0 : e.sets.filter(s => isDone(e, s)).length;
const isPin = m => !!m && m.unit === 'pin';
const e1 = (w, r) => !(r > 0) || w == null ? null : r === 1 ? w : w * (1 + r / 30);  // Epley, from reps actually done
const loadOf = (e, s, w) => e.bwx ? (s && s.bw ? s.bw + w : null) : w;
const gymOf = id => C().gyms.find(g => g.id === id), gymName = id => { const g = gymOf(id); return g ? g.name || 'Main gym' : 'Removed gym'; };
const mLabel = m => !m ? 'Machine' : m.name || ((X(m.ex) || {}).bw && C().gyms.length > 1 ? 'All gyms' : gymName(m.gym));
const liveMach = ex => ex.mach.map(M).filter(m => m && !m.gone).sort((a, b) => (a.gym === C().gym ? 0 : 1) - (b.gym === C().gym ? 0 : 1));  // this gym first
const sessions = () => Object.values(S.sessions).filter(s => !s.deleted && s.end).sort((a, b) => b.start - a.start);
// Past entries for one exercise on one machine, newest first
function entries(exId, mId, before, n) {
  const out = []; for (const s of sessions()) { if (s.start >= before) continue; const e = s.ex.find(e => e.id === exId && e.m === mId && !e.skip && e.sets.some(x => isDone(e, x))); if (e) { out.push({ s, e }); if (out.length >= n) break; } } return out;
}
const sideSets = (e, sd) => e.sets.map(x => e.uni ? (sd ? x[sd] : null) : x).filter(x => good(x) && x.w != null);
// ---------- weight steps, learned per machine from what's been logged ----------
// Steps differ by gym and machine, so none is assumed. The smallest gap between weights logged on a machine is its step so far.
// Working from history means fixing a mistyped weight also fixes the step. A step typed in machine settings wins.
const r2 = v => Math.round(v * 100) / 100;
function weightsOn(exId, mId, before) { const o = new Set(); for (const { e } of entries(exId, mId, before, Infinity)) for (const sd of SIDES(e)) for (const x of sideSets(e, sd)) o.add(x.w); return [...o].sort((a, b) => a - b); }
function stepOf(exId, mId, before = Infinity) {
  const m = M(mId); if (m && m.step) return m.step; if (isPin(m)) return 1;
  const w = weightsOn(exId, mId, before); let g = null; for (let i = 1; i < w.length; i++) { const d = r2(w[i] - w[i - 1]); if (d >= .5 && (g == null || d < g)) g = d; } return g;
}
// The next weight up (dir 1) or down (dir -1), or null if this machine's step isn't known yet.
// A nearby weight already used here beats top + step, since stacks can have uneven steps.
function nextWeight(exId, mId, top, dir, before) {
  const g = stepOf(exId, mId, before); if (!g) return null; if (M(mId) && M(mId).step) return r2(top + dir * g);
  const near = weightsOn(exId, mId, before).filter(w => { const d = (w - top) * dir; return d >= .5 && d <= 2 * g + .001; }); return near.length ? (dir > 0 ? Math.min(...near) : Math.max(...near)) : r2(top + dir * g);
}
// Earned jumps: reps needed at weight w so the Epley formula gives at least `min` reps at weight w2, both at the RPE limit.
function repsToEarn(w, w2, min, lim) { const left = 10 - lim; return Math.ceil(30 * (w2 / w * (1 + (min + left) / 30) - 1) - left - 1e-9); }

// The next target for an exercise on one machine. One-arm lifts follow the weaker side.
function suggest(exId, mId, before = Infinity) {
  const ex = X(exId), m = M(mId), { min, max } = RR(ex), lim = C().settings.rpeMax, base = { min, max, lim };
  const [L, P] = entries(exId, mId, before, 2); if (!L) return Object.assign(base, { kind: 'new' });
  const planned = L.e.planned || L.e.sets.length, res = []; let missingSide = false;
  for (const sd of SIDES(L.e)) {
    const sets = sideSets(L.e, sd); if (!sets.length) { missingSide = true; continue; }
    const top = Math.max(...sets.map(x => x.w)), low = sets.some(x => x.r < min), prev = P ? sideSets(P.e, P.e.uni ? sd || 'L' : null) : [];
    const o = { sd, w: top, top, sets, noRpe: sets.some(x => x.rpe == null) };
    if (low) {
      const w = nextWeight(exId, mId, top, -1, before), twice = prev.some(x => x.r < min);
      if (twice && w == null && top > 0) Object.assign(o, { kind: 'down', open: true }); else if (twice && (w > 0 || (L.e.bwx && w === 0))) Object.assign(o, { kind: 'down', w }); else Object.assign(o, { kind: 'miss', twice });
    }
    else if (sets.length < planned) o.kind = 'short';
    else if (!sets.every(x => x.r >= max)) o.kind = 'hold';
    else if (!sets.every(x => x.rpe == null || x.rpe <= lim)) o.kind = 'grind';
    else {
      const w2 = nextWeight(exId, mId, top, 1, before), need = w2 != null && ex.earn && top > 0 && !isPin(m) && !L.e.bwx ? repsToEarn(top, w2, min, lim) : 0;
      if (need > max && !sets.every(x => x.r >= need)) Object.assign(o, { kind: 'earn', need, next: w2 }); else Object.assign(o, w2 == null ? { kind: 'up', open: true } : { kind: 'up', w: w2, need: need > max ? need : 0 });
    }
    res.push(o);
  }
  if (!res.length) return Object.assign(base, { kind: 'new' });
  const rank = { down: 0, miss: 1, short: 2, hold: 3, grind: 4, earn: 5, up: 6 };
  const weak = res.reduce((a, b) => b.w < a.w || (b.w === a.w && rank[b.kind] < rank[a.kind]) ? b : a);
  if (missingSide) { weak.kind = 'short'; weak.w = weak.top; weak.open = false; }
  return Object.assign(base, weak, { last: L, uni: !!L.e.uni });
}
// The machine to use now: the last one used at this gym. Bodyweight exercises share theirs across gyms.
function pickMachine(exId) {
  const ex = X(exId), ms = liveMach(ex), here = ex.bw ? ms : ms.filter(m => m.gym === C().gym);
  for (const s of sessions()) { const e = s.ex.find(e => e.id === exId && !e.skip); if (e && here.some(m => m.id === e.m)) return e.m; }
  return (here[0] || ms[0] || {}).id || null;
}
// Stalled: over the last 3 sessions here, neither the best set nor the average set beat the session before them.
function stalled(exId, mId) {
  const h = entries(exId, mId, Infinity, 4); if (h.length < 4) return false;
  const score = ({ s, e }) => { const v = SIDES(e).map(sd => sideSets(e, sd).map(x => e1(loadOf(e, s, x.w) != null ? loadOf(e, s, x.w) : x.w, x.r))).filter(a => a.length); if (!v.length) return null; return [Math.min(...v.map(a => Math.max(...a))), Math.min(...v.map(a => a.reduce((x, y) => x + y, 0) / a.length))]; };
  const base = score(h[3]); return !!base && h.slice(0, 3).every(x => { const v = score(x); return v && v[0] <= base[0] + .01 && v[1] <= base[1] + .01; });
}
const oneSet = x => `${fw(x.w)} × ${x.r}${x.rpe != null ? ' @' + x.rpe : ''}`;
function setsTxt(e) {
  if (!e.uni) return e.sets.filter(good).map(oneSet).join(', ');
  return ['L', 'R'].map(sd => { const a = e.sets.map(x => x[sd]).filter(good); return a.length ? sd + ' ' + a.map(oneSet).join(', ') : ''; }).filter(Boolean).join(' · ');
}
const wTxt = (w, m, bwx) => isPin(m) ? 'pin ' + fw(w) : (bwx ? '+' : '') + fw(w) + ' ' + U();

// ---------- PRs: only against earlier sessions on the same machine and side ----------
// Kinds: top = heaviest weight, reps = most reps at that weight or more, e1 = best estimated max (reps done only, no RPE guess).
function prHist(e, sd, t, skipId) {
  const out = []; for (const s of sessions()) { if (s.id === skipId || s.start >= t) continue; for (const x of s.ex) if (x.id === e.id && x.m === e.m && !x.skip && !!x.uni === !!e.uni) for (const v of sideSets(x, sd)) out.push({ w: v.w, r: v.r, L: loadOf(x, s, v.w), t: s.start }); } return out;
}
function prJudge(hist, c) {
  if (!hist.length) return null; const top = Math.max(...hist.map(a => a.w)); if (c.w > top) return { kind: 'top', prev: top };
  const same = hist.filter(a => a.w >= c.w), reps = Math.max(0, ...same.map(a => a.r)); if (hist.some(a => a.w === c.w) && c.r > reps) return { kind: 'reps', prev: reps };
  const old = hist.filter(a => a.L != null).map(a => e1(a.L, a.r)); if (c.L != null && old.length === hist.length) { const v = e1(c.L, c.r), best = Math.max(...old); if (v > best + .05) return { kind: 'e1', val: v, prev: best }; }
  return null;
}
function prLine(p) {
  const m = M(p.m), at = wTxt(p.w, m, p.bwx); return p.kind === 'top' ? `${at} × ${p.r} · heaviest ever (was ${wTxt(p.prev, m, p.bwx)})`
    : p.kind === 'reps' ? `${p.r} reps at ${at} · best was ${p.prev}` : `${at} × ${p.r} · est. max ${Math.round(p.val)}${isPin(m) ? '' : ' ' + U()} (was ${Math.round(p.prev)})`;
}
function sessionPRs(s) {
  const out = [], rank = { top: 3, reps: 2, e1: 1 };
  for (const e of s.ex) { if (e.skip || !e.m) continue;
    for (const sd of SIDES(e)) { const hist = prHist(e, sd, s.start, s.id); let best = null; if (!hist.length) continue;
      for (const v of sideSets(e, sd)) { const p = prJudge(hist, { w: v.w, r: v.r, L: loadOf(e, s, v.w) }); if (p && (!best || rank[p.kind] > rank[best.kind] || (p.kind === best.kind && e1(v.w, v.r) > e1(best.w, best.r)))) best = Object.assign({ id: e.id, name: e.name, m: e.m, sd, w: v.w, r: v.r, bwx: !!e.bwx }, p); }
      if (best) out.push(best); } }
  return out;
}
// Editing, adding or deleting an older workout can change what counted as a PR later.
function recalcPRs(from) { for (const s of sessions()) if (s.start >= from) s.prs = sessionPRs(s); save(); }

// ---------------- UI helpers ----------------
let tT = 0; function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tT); tT = setTimeout(() => t.classList.remove('on'), 2800); }
let ASK = null, backTo = null;
// Only the top layer can be reached by touch, keyboard or screen reader.
function layers() { const sheet = !$('#sw').hidden, wo = !$('#wo').hidden; $('#view').inert = $('#tabs').inert = sheet || wo; $('#wo').inert = sheet; document.body.classList.toggle('lock', sheet || wo); }
function openSheet(title, html) {
  if ($('#sw').hidden) backTo = document.activeElement; ASK = null;
  $('#sheet').innerHTML = `<div class="sh-h"><h2 id="shT">${esc(title)}</h2><button class="ib" data-a="close" aria-label="Close">${ICON.x}</button></div>` + html;
  $('#sw').hidden = false; layers(); $('#sheet').scrollTop = 0; $('#sheet').focus({ preventScroll: true });
}
function closeSheet() { if ($('#sw').hidden) return; $('#sw').hidden = true; $('#sheet').innerHTML = ''; ASK = null; layers(); const f = backTo; backTo = null; if (f && f.isConnected && f !== document.body) f.focus({ preventScroll: true }); else ($('#wo').hidden ? $('#view') : $('#wo .ib')).focus({ preventScroll: true }); }
function ask(title, msg, yes, fn) { openSheet(title, `<p>${esc(msg)}</p><div class="col"><button class="btn primary" data-a="yes">${esc(yes)}</button><button class="btn" data-a="close">Cancel</button></div>`); ASK = fn; }
ACT.yes = () => { const f = ASK; closeSheet(); if (f) f(); };
ACT.close = closeSheet;
const seg = (a, cur, opts) => `<div class="seg" role="group">${opts.map(([v, l]) => `<button type="button" data-a="${a}" data-v="${v}" class="${v === cur ? 'on' : ''}" aria-pressed="${v === cur}">${l}</button>`).join('')}</div>`;
const KIND = { guide: 'Official guideline, not a study', reg: 'Regulator notice, not a study', ref: 'Reference data, not a study', single: 'Single-group study, weaker evidence', meta: 'Meta-analysis', review: 'Systematic review', trial: 'Randomized trial', valid: 'Validation study', note: 'Not a study' };
const refBox = k => { const r = REFS[k]; return `<div class="refbox"><b>${esc(r.t)}</b><p class="meta"><b>${KIND[r.k]}</b> · ${esc(r.d)}</p><p>${esc(r.f)}</p><p class="meta">Limits: ${esc(r.q)}</p>${r.u ? `<a class="ref" href="${esc(r.u)}" target="_blank" rel="noopener">${esc(r.c)}</a>` : `<p class="meta">${esc(r.c)}</p>`}</div>`; };
function render() {
  let h; try { h = ({ train: vTrain, progress: vProgress, wellness: vWellness, history: vHistory, settings: vSettings }[TAB])(); } catch (e) { console.error(e); h = `<div class="card"><h2>Something went wrong</h2><p>${esc(e && e.message)}</p></div>`; }
  $('#view').innerHTML = h; $$('#tabs button').forEach(b => b.dataset.t === TAB ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
}
ACT.tab = b => { TAB = b.dataset.t; if (TAB === 'train') SEL = today(); render(); scrollTo(0, 0); };

// ---------------- Train ----------------
// A day's workout follows the last one actually done. Today and later days not marked as rest each use a turn;
// past days with nothing logged don't. So a swap, a rest day or a missed day shifts every later day.
const isRest = k => !!(S.rest[k] && !S.rest[k].deleted);
function planFor(k) {
  const td = today(); let last = null, at = -Infinity;
  for (const s of sessions()) { if (ymd(new Date(s.start)) < k && s.start > at) { at = s.start; last = s; } }
  if (S.draft && ymd(new Date(S.draft.start)) < k && S.draft.start > at) last = S.draft;
  const type = last ? last.type : 'lower'; let n = 0, d = last ? addDays(ymd(new Date(last.start)), 1) : td; if (d < td) d = td;
  for (; d < k; d = addDays(d, 1)) if (!isRest(d)) n++;
  return n % 2 ? type : OPP[type];
}
function tgtTxt(sg, m) {
  if (sg.kind === 'new') return '<span class="tgt new">New</span>'; const p = isPin(m) ? 'pin ' : sg.last.e.bwx ? '+' : '';
  return `<span class="tgt${sg.kind === 'up' ? ' up' : ''}">${sg.kind === 'up' ? '<span aria-label="up to">↑</span> ' : sg.kind === 'down' ? '<span aria-label="down to">↓</span> ' : ''}${sg.open ? 'from ' : ''}${p}${fw(sg.w)}</span>`;
}
function vTrain() {
  const td = today(); if (!SEL) SEL = td; const sd = pY(SEL), isT = SEL === td, past = SEL < td, ss = sessions(), plan = planFor(SEL), other = OPP[plan], mon = weekStart(SEL);
  const next = isRest(addDays(SEL, 1)) ? 'rest day' : TN(planFor(addDays(SEL, 1)));
  let wk = ''; for (let i = 0; i < 7; i++) {
    const k = addDays(mon, i), d = pY(k), did = ss.find(s => ymd(new Date(s.start)) === k), rest = !did && isRest(k) && !(k === td && S.draft), p = did ? did.type : k === td && S.draft ? S.draft.type : planFor(k);
    wk += `<button class="wd${did ? ' done' : ''}${rest ? ' off' : ''}${k === td ? ' today' : ''}${k === SEL ? ' sel' : ''}" data-a="day" data-d="${k}" aria-pressed="${k === SEL}" aria-label="${DOWL[d.getDay()]} ${fS(d)}, ${rest ? 'rest' : TN(p) + (did ? ' done' : '')}"><small>${DOW[d.getDay()][0]}</small><span>${did ? ICON.check : rest ? 'Rest' : TN(p)[0]}</span></button>`;
  }
  const label = mon === weekStart(td) ? 'This week' : fS(pY(mon)) + ' – ' + fS(pY(addDays(mon, 6)));
  const when = (isT ? DOWL[sd.getDay()] : DOWL[sd.getDay()] + ', ' + fS(sd)) + (isT ? '' : past ? ' · past' : ' · coming up');
  const list = t => `<div class="card list"><div class="lh2"><span>${plural(C().days[t].length, 'exercise')}</span><span>Target${U() === 'kg' ? ' (kg)' : ' (lbs)'}</span></div>${C().days[t].map(id => { const mid = pickMachine(id), sg = suggest(id, mid, past ? sd.getTime() + 432e5 : Infinity); return `<div class="li"><span class="grow">${esc(X(id).name)}${!past && stalled(id, mid) ? ' <span class="stl">stalled</span>' : ''}</span>${tgtTxt(sg, M(mid))}</div>`; }).join('')}</div>`;
  const lk = (a, t, d) => `<button class="lnk" data-a="${a}" data-d="${SEL}"${d ? ` data-t="${d}"` : ''}>${t}</button>`;
  const did = ss.find(s => ymd(new Date(s.start)) === SEL), atGym = C().gyms.length > 1 && !did && !(past && isRest(SEL)) && SEL <= td ? `<button class="atg" data-a="gym-pick">At <b>${esc(gymName(C().gym))}</b> · <span>Switch</span></button>` : ''; let h = atGym + `<div class="meta">${when}</div>`;
  if (isT && S.draft) { const d = S.draft, n = d.ex.filter(e => nDone(e)).length;
    h += `<h1>${TN(d.type)} in progress</h1><p class="meta">${n} of ${d.ex.length} exercises logged · started ${dur(now() - d.start)} ago</p><button class="btn primary big" data-a="resume">Resume workout</button><div class="links">${lk('start', `Do ${TN(OPP[d.type])} instead`, OPP[d.type])}${lk('rest-day', 'Take a rest day')}</div>${lockerCard()}`;
  } else if (did) h += `<h1>${isT ? 'Done for today' : TN(did.type) + ' done'}</h1><p>${sumLine(did, true)}</p>${isT ? `<p>Tomorrow: ${next}.</p>` : ''}<button class="btn wide" data-a="hs" data-id="${did.id}">View workout</button>`;
  else if (isRest(SEL)) h += `<h1>Rest day</h1>${past ? '' : `<p>${isT ? 'Tomorrow' : 'The day after'}: ${next}.</p>`}<button class="btn wide" data-a="unrest" data-d="${SEL}">${isT ? 'Train today instead' : 'Undo rest day'}</button>`;
  else if (isT) h += `<h1>${TN(plan)} day</h1><button class="btn primary big" data-a="start" data-t="${plan}">Start ${TN(plan)}</button><div class="links">${lk('rest-day', 'Take a rest day')}${lk('start', `Do ${TN(other)} instead`, other)}</div>${lockerCard()}${list(plan)}`;
  else if (past) h += `<h1>${TN(plan)} day</h1><p class="meta">Nothing logged for this day.</p><button class="btn primary big" data-a="log-past" data-d="${SEL}" data-t="${plan}">Log this workout</button><div class="links">${lk('rest-day', 'Mark as rest day')}${lk('log-past', `Log ${TN(other)} instead`, other)}</div>${list(plan)}`;
  else h += `<h1>${TN(plan)} day</h1><div class="links">${lk('start', 'Start it now', plan)}${lk('rest-day', 'Make it a rest day')}</div>${list(plan)}<p class="meta">Targets update after each workout you log.</p>`;
  return `<div class="wm">Logbook</div>${topNote()}<div class="wkh"><button class="ib" data-a="wk" data-n="-7" aria-label="Previous week">${ICON.back}</button><span class="grow">${label}</span>${isT ? '' : '<button class="lnk" data-a="day-today">Today</button>'}<button class="ib" data-a="wk" data-n="7" aria-label="Next week">${ICON.chev}</button></div><div class="week" role="group" aria-label="Pick a day">${wk}</div>${h}${isT ? trainExtra() : ''}`;
}
function reDay(b) { render(); const x = $(`.wd[data-d="${SEL}"]`); if (b && x) x.focus({ preventScroll: true }); }
ACT.day = b => { SEL = b.dataset.d; reDay(b); };
ACT.wk = b => { SEL = addDays(SEL, +b.dataset.n); reDay(b); };
ACT['day-today'] = b => { SEL = today(); reDay(b); };
const draftHasSets = () => !!S.draft && S.draft.ex.some(e => e.sets.some(s => hasReps(e, s)));
ACT['rest-day'] = b => { const d = b.dataset.d, dr = d === today() && S.draft, go = () => { if (dr) S.draft = null; put('rest', d, { date: d }); render(); };
  if (dr && draftHasSets()) ask('Take a rest day?', `Your ${TN(S.draft.type)} workout has sets logged. Taking a rest day discards them.`, 'Discard and rest', go); else go(); };
ACT.unrest = b => { drop('rest', b.dataset.d); render(); };

// ---------------- workout ----------------
const bSet = () => ({ w: null, r: null, rpe: null, ok: null }), blank = e => e.uni ? { L: bSet(), R: bSet() } : bSet();
function prefill(e, before) { const sg = e.m ? suggest(e.id, e.m, before) : { kind: 'new' }; if (sg.kind === 'new') return; for (const s of e.sets) for (const sd of SIDES(e)) { const x = pick(s, sd); if (!(x.r > 0)) x.w = sg.open ? null : sg.w; } }
const planSets = ex => ex.sets != null ? ex.sets : C().settings.sets;
function mkEntry(id, before) { const ex = X(id), m = pickMachine(id), e = { id, name: ex.name, m, uni: uniOf(id, m), bwx: ex.bw, skip: false, sets: [] }; for (let i = 0; i < planSets(ex); i++) e.sets.push(blank(e)); prefill(e, before); return e; }
// An entry with no reps yet follows its machine's one-arm / both-arms setting.
function fitLayout(e, before) { const u = uniOf(e.id, e.m); if (e.uni === u || e.sets.some(s => hasReps(e, s))) return; e.uni = u; e.sets = e.sets.map(() => blank(e)); prefill(e, before); }
function fitSets(e, n) { while (e.sets.length > n && !hasReps(e, e.sets[e.sets.length - 1])) e.sets.pop(); while (e.sets.length < n) e.sets.push(blank(e)); prefill(e); }
const bare = e => !e.sets.some(s => hasReps(e, s));
// Put an entry on another machine. Sets with reps are kept; empty ones take that machine's target and layout.
function moveTo(e, mid, before) { e.m = mid; for (const s of e.sets) for (const sd of SIDES(e)) { const x = pick(s, sd); if (!(x.r > 0)) x.w = null; } fitLayout(e, before); prefill(e, before); }
// Point an unfinished workout at the current gym. Exercises with anything logged stay where they are.
function repointDraft() {
  const d = S.draft; if (!d) return 0; let n = 0; d.gym = C().gym;
  for (const e of d.ex) { if (!bare(e) || !X(e.id)) continue; const m = pickMachine(e.id); if (m !== e.m) { moveTo(e, m); n++; } } return n;
}
function startWorkout(type) {
  const t = now(); if (isRest(today())) drop('rest', today()); SEL = today();
  S.draft = { id: rid(), type, start: t, end: 0, gym: C().gym, bw: bwAt(today()), restEnd: 0, cur: 0, prl: {}, ex: C().days[type].map(id => mkEntry(id)) }; save(); openWo('draft');
}
ACT.start = b => { const t = b.dataset.t; if (!C().days[t].length) { toast(`Add exercises to ${TN(t)} in Settings first`); return; }
  if (draftHasSets()) ask('Start a new workout?', `Your ${TN(S.draft.type)} workout has sets logged. Starting ${TN(t)} discards them.`, 'Discard and start', () => startWorkout(t)); else startWorkout(t); };
ACT['log-past'] = b => { const t = b.dataset.t, st = pY(b.dataset.d).getTime() + 432e5; openWo('edit', { id: rid(), type: t, start: st, end: st, noTime: true, isNew: true, gym: C().gym, bw: bwAt(b.dataset.d), cur: 0, ex: C().days[t].map(id => mkEntry(id, st)) }); };
// Keep an unfinished workout in step with its day's list. An exercise with any reps stays, even if removed from the day.
function syncDraft() {
  const d = S.draft; if (!d) return; const old = d.ex, ids = C().days[d.type], cur = old[d.cur];
  const ex = ids.map(id => old.find(e => e.id === id) || mkEntry(id)).concat(old.filter(e => !ids.includes(e.id) && e.sets.some(s => hasReps(e, s)))); if (!ex.length) return;
  for (const e of ex) if (X(e.id)) e.name = X(e.id).name;
  const o = {}; for (const k in d.prl) { const [i, ...r] = k.split('-'), j = ex.indexOf(old[+i]); if (j >= 0) o[[j, ...r].join('-')] = d.prl[k]; }
  d.prl = o; d.ex = ex; d.cur = Math.max(0, ex.indexOf(cur)); save();
}
ACT.resume = () => openWo('draft');
let TT = 0, LOCK = null, beeped = true;
async function keepAwake() { try { if (W && WM === 'draft' && C().settings.awake && navigator.wakeLock && !document.hidden) { if (!LOCK || LOCK.released) LOCK = await navigator.wakeLock.request('screen'); } else if (LOCK) { LOCK.release(); LOCK = null; } } catch (e) { } }
function openWo(mode, obj) { WM = mode; W = mode === 'edit' ? obj : S.draft; if (!W || !W.ex.length) { W = null; return; } $('#wo').hidden = false; layers(); renderWo(); beeped = !(W.restEnd > now()); clearInterval(TT); TT = setInterval(tick, 250); keepAwake(); $('#wo .ib').focus({ preventScroll: true }); }
function closeWo() { $('#wo').hidden = true; $('#wo').innerHTML = ''; W = null; clearInterval(TT); keepAwake(); layers(); render(); $('#view').focus({ preventScroll: true }); }
ACT['wo-close'] = () => { if (WM === 'edit' && W.dirty) ask('Leave without saving?', 'The changes you made to this workout won’t be saved.', 'Leave', closeWo); else closeWo(); };
const keep = () => { if (WM === 'draft') save(); else W.dirty = true; };
const before = () => WM === 'edit' ? W.start : Infinity;
const nLogged = () => W.ex.filter(e => nDone(e)).length;
function renderWo() {
  const edit = WM === 'edit', i = W.cur = Math.min(Math.max(W.cur || 0, 0), W.ex.length - 1), last = i === W.ex.length - 1;
  $('#wo').innerHTML = `<div class="wo-top"><div class="wo-h"><button class="ib" data-a="wo-close" aria-label="${edit ? 'Close' : 'Back to Train. Your workout is saved.'}">${ICON.back}</button><div><b>${edit ? (W.isNew ? 'Log · ' : 'Edit · ') : ''}${TN(W.type)}</b><span id="woT">${edit ? fS(W.start) : clock(now() - W.start)}</span></div>${edit ? '<button class="btn sm primary" data-a="save-edit">Save</button>' : '<button class="btn sm" data-a="finish">Finish</button>'}</div>
  <div class="wo-prog"><button class="lnk" data-a="wo-list">Exercise ${i + 1} of ${W.ex.length} ▾</button>${edit ? '' : lockerNote()}<span class="meta" id="woN">${nLogged()} logged</span></div><div class="pbar"><i style="width:${(i + 1) / W.ex.length * 100}%"></i></div></div>
  <div class="wo-body" id="woB">${exCard(W.ex[i], i)}</div>
  <div class="wo-nav"><div class="rest" id="rest" hidden><span>Rest</span><b id="restT"></b><button class="btn sm" data-a="rest-add">+30 s</button><button class="btn sm" data-a="rest-skip">Skip</button></div>
  <div class="row"><button class="btn" data-a="wo-go" data-i="${i - 1}"${i ? '' : ' disabled'} aria-label="Previous exercise">${ICON.back}</button><button class="btn primary grow nx" ${last ? `data-a="${edit ? 'save-edit' : 'finish'}"` : `data-a="wo-go" data-i="${i + 1}"`}>${last ? (edit ? 'Save workout' : 'Finish workout') : 'Next: ' + esc(W.ex[i + 1].name)}</button></div></div>`;
  $('#wo').scrollTop = 0; tick();
}
function reCard(focus) { $('#woB').innerHTML = exCard(W.ex[W.cur], W.cur); $('#woN').textContent = nLogged() + ' logged'; const f = focus && $('#wo ' + focus); if (f) f.focus({ preventScroll: true }); }
ACT['wo-go'] = b => { W.cur = +b.dataset.i; closeSheet(); if (WM === 'draft') save(); renderWo(); $('#wo .ib').focus({ preventScroll: true }); };
ACT['wo-list'] = () => openSheet('Exercises', W.ex.map((e, i) => { const n = nDone(e); return `<button class="li tl" data-a="wo-go" data-i="${i}"${i === W.cur ? ' aria-current="true"' : ''}><span class="grow">${i === W.cur ? `<b>${esc(e.name)}</b>` : esc(e.name)}</span><span class="meta">${e.skip ? 'Skipped' : n ? n + ' of ' + e.sets.length + ' sets' : ''}</span>${n && n >= e.sets.length ? `<span class="okc">${ICON.check}</span>` : ''}</button>`; }).join(''));
const repList = sg => sg.sets.map(x => x.r).join(' and ');
function targetInfo(sg, m, bwx) {
  const at = w => wTxt(w, m, bwx) + (bwx ? ' added' : '');
  return { new: () => ['', 'New: find a weight', `Aim for ${sg.max} reps at RPE 8–9. This session is your baseline.`],
    up: () => sg.open ? ['up', 'Go up from ' + at(sg.w), `Every set reached ${sg.max}. Use the next weight up here and type it in. The app learns the step from it.${sg.noRpe ? ' (No RPE logged on some sets.)' : ''}`] : ['up', 'Go up to ' + at(sg.w), sg.need ? `You earned the jump. Aim for ${sg.min} or more reps.` : `Every set reached ${sg.max}. Aim for ${sg.min} or more.${sg.noRpe ? ' (No RPE logged on some sets.)' : ''}`],
    earn: () => ['', 'Stay at ' + at(sg.w), `Earn ${at(sg.next)} with ${sg.need} reps on every set. Last time: ${repList(sg)}.`],
    grind: () => ['', 'Stay at ' + at(sg.w), `You reached ${sg.max}, but above RPE ${sg.lim}. Repeat it a little easier.`],
    hold: () => ['', 'Stay at ' + at(sg.w), `Beat your reps. Last time: ${repList(sg)}. Aim for ${sg.max}.`],
    short: () => ['', 'Stay at ' + at(sg.w), 'You didn’t log every planned set last time. Get them all this time.'],
    miss: () => ['', 'Stay at ' + at(sg.w), sg.twice ? `A set fell below ${sg.min} reps again, but there’s no lighter step on this machine.` : `A set fell below ${sg.min} reps. One more session at this weight before dropping.`],
    down: () => sg.open ? ['', 'Drop from ' + at(sg.w), `Sets fell below ${sg.min} reps two sessions in a row. Use the next lighter weight here and type it in.`] : ['', 'Drop to ' + at(sg.w), `Sets fell below ${sg.min} reps two sessions in a row.`] }[sg.kind]();
}
function totTxt(e) { const w = num((pick(e.sets[0], SIDES(e)[0]) || {}).w) || 0; return W.bw ? `Total: ${fw(W.bw)} bodyweight + ${fw(w)} = ${fw(W.bw + w)} ${U()}` : 'Log your bodyweight in Wellness to see the total load.'; }
function exCard(e, i) {
  const m = M(e.m), pin = isPin(m), [L] = e.m ? entries(e.id, e.m, before(), 1) : [], sg = suggest(e.id, e.m, before()), step = stepOf(e.id, e.m, before()), [tc, tt, td] = targetInfo(sg, m, e.bwx), rg = RR(X(e.id));
  if (e.skip) return `<div class="exf"><h2>${esc(e.name)}</h2><p>Skipped for today.</p><button class="btn" data-a="skip">Undo skip</button></div>`;
  const rows = e.sets.map((s, si) => SIDES(e).map(sd => {
    const x = pick(s, sd), on = WM === 'edit' ? good(x) : x.ok === true, ph = L && !!L.e.uni === e.uni && L.e.sets[si] ? pick(L.e.sets[si], sd).r : null, at = `data-s="${si}" data-sd="${sd || ''}"`, nm = `set ${si + 1}${sd ? (sd === 'L' ? ' left' : ' right') : ''}`, pr = on && W.prl && W.prl[i + '-' + si + '-' + (sd || '')];
    return `<div class="srow${on ? ' ok' : ''}">${pr ? '<i class="prc">PR</i>' : ''}<span class="sn">${si + 1}${sd ? `<em>${sd}</em>` : ''}</span><input inputmode="decimal" enterkeyhint="done" autocomplete="off" aria-label="Weight, ${nm}" data-in="set" data-f="w" ${at} value="${x.w == null ? '' : fw(x.w)}" placeholder="${sg.open ? (sg.kind === 'up' ? '>' : '<') + fw(sg.w) : pin ? 'pin' : U()}">
<button class="stp" data-a="rstep" data-d="-1" ${at} aria-label="One rep fewer, ${nm}">−</button><input inputmode="numeric" enterkeyhint="done" autocomplete="off" aria-label="Reps, ${nm}" data-in="set" data-f="r" ${at} value="${x.r == null ? '' : x.r}" placeholder="${ph || '–'}"><button class="stp" data-a="rstep" data-d="1" ${at} aria-label="One rep more, ${nm}">+</button>
<button class="chk${on ? ' on' : ''}" data-a="chk" ${at} aria-label="Done, ${nm}" aria-pressed="${on}">${ICON.check}</button></div><div class="rpe" role="group" ${at} aria-label="RPE, ${nm}"${on ? '' : ' hidden'}><span>RPE</span>${[6, 7, 8, 9, 9.5, 10].map(v => `<button class="rc${x.rpe === v ? ' on' : ''}" data-a="rc" data-v="${v}" ${at} aria-pressed="${x.rpe === v}">${v}</button>`).join('')}</div>`;
  }).join('')).join('');
  return `<div class="exf"><div class="ex-h"><h2>${esc(e.name)}</h2><span class="tag">${rg.min}–${rg.max} reps${e.uni ? ' · one arm' : ''}</span></div>
<div class="mrow"><select class="in grow" data-c="mach" aria-label="Machine">${machOpts(e)}</select><button class="ib" data-a="mset" data-m="${e.m}" aria-label="Machine settings">${ICON.gear}</button></div><p class="meta sm">${step ? (m && m.step ? 'Weight step set to ' : pin ? 'Steps of ' : 'Smallest step so far: ') + fw(step) : 'Weight step not known yet'}</p>${m && m.notes ? `<p class="meta">${esc(m.notes)}</p>` : ''}
<div class="target ${tc}"><b>${esc(tt)}</b><span>${esc(td)}</span><button class="lnk" data-a="why">Why?</button></div>${L ? `<p class="meta">Last time (${fS(L.s.start)}): ${esc(setsTxt(L.e))}</p>` : ''}
${WM === 'draft' && stalled(e.id, e.m) ? '<div class="stall">Stalled for 3 sessions<button class="lnk" data-a="stall-why">What to try</button></div>' : ''}
<div class="sets"><div class="sh"><span>Set</span><span>${e.bwx ? '+ ' + U() : pin ? 'Pin' : U()}</span><span class="c3">Reps</span><span>Done</span></div>${rows}</div>${e.bwx ? `<p class="meta" id="tot">${esc(totTxt(e))}</p>` : ''}
<div class="ex-f"><button class="lnk" data-a="addset">Add set</button>${e.sets.length > 1 ? '<button class="lnk" data-a="rmset">Remove set</button>' : ''}<span class="grow"></span><button class="lnk" data-a="skip">Skip</button></div></div>`;
}
function machOpts(e) {
  const ms = X(e.id) ? liveMach(X(e.id)) : [], cur = M(e.m); if (cur && !ms.includes(cur)) ms.push(cur);
  return ms.map(m => `<option value="${m.id}"${m.id === e.m ? ' selected' : ''}>${esc(mLabel(m))}${m.name && m.gym !== C().gym ? ' · ' + esc(gymName(m.gym)) : ''}${m.gone ? ' (removed)' : ''}</option>`).join('') + (X(e.id) ? '<option value="__new">Add machine…</option>' : '');
}
function useMachine(mid) { const e = W.ex[W.cur]; moveTo(e, mid, before()); if (W.prl) for (const k in W.prl) if (k.startsWith(W.cur + '-')) delete W.prl[k]; keep(); }
CHG.mach = t => { if (t.value === '__new') { t.value = W.ex[W.cur].m; machSheet(null, W.ex[W.cur].id, true); return; } useMachine(t.value); reCard('[data-c=mach]'); };
const ref = b => { const e = W.ex[W.cur], si = +b.dataset.s, sd = b.dataset.sd || null; return { e, si, sd, x: pick(e.sets[si], sd), key: W.cur + '-' + si + '-' + (sd || ''), q: `[data-s="${si}"][data-sd="${sd || ''}"]` }; };
INP.set = t => {
  const { e, si, sd, x, key } = ref(t);
  if (t.dataset.f === 'w') { // a new weight carries over to the sets below that have no reps yet
    const old = x.w, v = num(t.value); x.w = v != null && v >= 0 && v <= 5000 ? v : null; const carry = (y, j, s2) => { if (y.r > 0 || (y.w !== old && y.w != null)) return; y.w = x.w; const el = $(`#wo input[data-f="w"][data-s="${j}"][data-sd="${s2 || ''}"]`); if (el) el.value = x.w == null ? '' : fw(x.w); };
    if (sd === 'L') carry(e.sets[si].R, si, 'R'); for (let j = si + 1; j < e.sets.length; j++) for (const s2 of (sd === 'L' ? ['L', 'R'] : [sd])) carry(pick(e.sets[j], s2), j, s2);
    const tt = $('#tot'); if (tt) tt.textContent = totTxt(e);
  } else { const r = parseInt(t.value, 10); x.r = r > 0 && r <= 500 ? r : null; if (WM === 'edit' && x.ok === false) x.ok = null; if (!x.r && x.ok) { x.ok = null; delete (W.prl || {})[key]; } }
  if (W.prl && W.prl[key] && !judge(e, si, sd, x)) delete W.prl[key]; keep(); syncRow(ref(t));
};
// Refresh one row in place after typing. Redrawing the card here could swallow the tap that ended the typing.
function syncRow({ x, q, key }) {
  const on = WM === 'edit' ? good(x) : x.ok === true, c = $('#wo .chk' + q), row = c.closest('.srow'), rp = $('#wo .rpe' + q), pr = row.querySelector('.prc');
  c.classList.toggle('on', on); c.setAttribute('aria-pressed', on); row.classList.toggle('ok', on); rp.hidden = !on; if (pr && !(W.prl && W.prl[key])) pr.remove(); $('#woN').textContent = nLogged() + ' logged';
}
ACT.rstep = b => { const { e, si, sd, x, q, key } = ref(b), el = $('#wo input[data-f="r"]' + q), ph = num(el.placeholder); x.r = x.r ? Math.min(500, Math.max(1, x.r + +b.dataset.d)) : ph || RR(X(e.id)).min; el.value = x.r; if (WM === 'edit' && x.ok === false) x.ok = null; if (W.prl && W.prl[key] && !judge(e, si, sd, x)) delete W.prl[key]; keep(); syncRow(ref(b)); };
function judge(e, si, sd, x) {
  if (!e.m || !(x.r > 0) || x.w == null) return null; const h = prHist(e, sd, W.start, W.id); if (!h.length) return null;
  e.sets.forEach((s, j) => { const y = pick(s, sd); if (j !== si && y.ok === true && y.r > 0 && y.w != null) h.push({ w: y.w, r: y.r, L: loadOf(e, W, y.w) }); }); // set 2 must also beat set 1
  return prJudge(h, { w: x.w, r: x.r, L: loadOf(e, W, x.w) });
}
ACT.chk = b => {
  const { e, si, sd, x, q, key } = ref(b), on = WM === 'edit' ? good(x) : x.ok === true; $$('.prm,.prb').forEach(n => n.remove());
  if (on) { x.ok = false; if (W.prl) delete W.prl[key]; } else {
    if (!(x.r > 0)) { toast('Enter your reps first'); $('#wo input[data-f="r"]' + q).focus(); return; }
    if (x.w == null) { if (e.bwx) x.w = 0; else { toast('Enter the weight you used'); $('#wo input[data-f="w"]' + q).focus(); return; } }
    x.ok = true;
    if (WM === 'draft') { W.restEnd = now() + C().settings.restSec * 1000; beeped = false; const p = judge(e, si, sd, x); if (p) { W.prl[key] = p.kind; prShow(Object.assign({ name: e.name, m: e.m, sd, w: x.w, r: x.r, bwx: e.bwx }, p)); } }
  }
  keep(); reCard('.chk' + q); tick();
};
ACT.rc = b => { const { x, q } = ref(b), v = +b.dataset.v; x.rpe = x.rpe === v ? null : v; $$('#wo .rc' + q).forEach(c => { const o = +c.dataset.v === x.rpe; c.classList.toggle('on', o); c.setAttribute('aria-pressed', o); }); keep(); };
ACT.addset = () => { const e = W.ex[W.cur], n = blank(e), l = e.sets[e.sets.length - 1]; for (const sd of SIDES(e)) pick(n, sd).w = pick(l, sd).w; e.sets.push(n); keep(); reCard('[data-a=addset]'); };
ACT.rmset = () => { const e = W.ex[W.cur], w = W, i = W.cur, go = () => { const si = e.sets.length - 1; e.sets.pop(); if (w.prl) for (const sd of ['', 'L', 'R']) delete w.prl[i + '-' + si + '-' + sd]; keep(); reCard('[data-a=addset]'); };
  if (hasReps(e, e.sets[e.sets.length - 1])) ask('Remove the last set?', 'It has reps logged.', 'Remove', go); else go(); };
ACT.skip = () => { const e = W.ex[W.cur]; e.skip = !e.skip; keep(); if (e.skip && W.cur < W.ex.length - 1) { W.cur++; keep(); renderWo(); } else renderWo(); $('#wo .ib').focus({ preventScroll: true }); };

// rest timer, sound and PR moments
let AC = null;
function audio() { try { if (!AC) { const A = window.AudioContext || window.webkitAudioContext; if (A) AC = new A(); } if (AC && AC.state !== 'running') AC.resume(); } catch (e) { } }
function tones(list) { try { if (!AC) return; const t = AC.currentTime; list.forEach(([f, d]) => { const o = AC.createOscillator(), g = AC.createGain(); o.frequency.value = f; g.gain.setValueAtTime(.0001, t + d); g.gain.exponentialRampToValueAtTime(.3, t + d + .02); g.gain.exponentialRampToValueAtTime(.0001, t + d + .22); o.connect(g).connect(AC.destination); o.start(t + d); o.stop(t + d + .25); }); } catch (e) { } }
function tick() {
  if (!W || WM !== 'draft') return; $('#woT').textContent = clock(now() - W.start); const r = $('#rest'), left = W.restEnd - now(); r.hidden = !W.restEnd || left < -6000; if (r.hidden) return;
  r.classList.toggle('go', left <= 0); $('#restT').textContent = left > 0 ? clock(left) : 'Go'; if (left <= 0 && !beeped) { beeped = true; tones([[880, 0], [880, .25], [880, .5]]); }
}
ACT['rest-add'] = () => { W.restEnd = Math.max(W.restEnd, now()) + 3e4; beeped = false; save(); tick(); };
ACT['rest-skip'] = () => { W.restEnd = 0; save(); tick(); };
function prShow(p) {
  const big = p.kind === 'top', el = document.createElement(big ? 'button' : 'div'), who = esc(p.name) + (p.sd ? p.sd === 'L' ? ' · left' : ' · right' : ''); el.className = big ? 'prm' : 'prb'; if (big) el.dataset.a = 'pr-close'; else el.setAttribute('role', 'status');
  el.innerHTML = big ? `<span><b>PR</b><h2>Heaviest ever</h2><p>${who}</p><p class="n">${esc(wTxt(p.w, M(p.m), p.bwx))} × ${p.r}</p><p>Up from ${esc(wTxt(p.prev, M(p.m), p.bwx))}</p><p>Tap to keep going</p></span>` : `<b>PR</b><span><strong>${who}</strong><br>${esc(prLine(p))}</span>`;
  $('#wo').appendChild(el); if (big) { tones([[660, 0], [880, .12], [1320, .24]]); setTimeout(() => el.classList.add('out'), 3000); } setTimeout(() => el.remove(), 3500);
}
ACT['pr-close'] = b => b.remove();

ACT.why = () => {
  const e = W.ex[W.cur], sg = suggest(e.id, e.m, before()), m = M(e.m), rough = sg.kind === 'earn' && sg.need + 10 - sg.lim > 10;
  const why = { new: 'There’s no history on this machine yet. Weights are never copied between machines, because cams and pulleys change how heavy they feel.', up: sg.need ? 'You reached the reps needed to earn this jump.' : 'Every set reached the top of your range within your effort limit.', earn: `Every set reached ${sg.max}, but the next step is a big one. By the formula, you need about ${sg.need} reps here to get ${sg.min} there.${rough ? ' That’s a rough guess: these formulas get less accurate above 10 reps. If this machine has a smaller step than you’ve logged so far, use it instead. The app will learn it, and this number drops.' : ''}`,
    grind: 'You reached the top of the range, but at least one set was above your effort limit.', hold: 'Not every set has reached the top of your range yet.', short: 'Some planned sets weren’t logged, so there isn’t enough to go on.', miss: 'One low session can be a bad day, so the weight holds once.', down: 'Two low sessions in a row suggest the weight is too heavy for now.' }[sg.kind];
  openSheet('Why this target', `<p>${esc(why)}</p><p><b>Your rule:</b> add weight when every set reaches ${sg.max} reps at RPE ${sg.lim} or lower. If a set falls below ${sg.min} two sessions in a row, drop one step. Otherwise keep the weight and beat your reps.</p><p><b>Weight steps:</b> the app takes the smallest gap between weights you’ve logged on this machine. If you’ve only used one weight here, it just tells you to go up.</p>${e.uni ? '<p>One-arm lifts go by your weaker side.</p>' : ''}
  <p class="meta"><b>Theory:</b> building reps before weight has support below. The exact cut-offs, including dropping after two low sessions, are practical choices and no direct trial of them was found.</p>${sg.kind === 'earn' || (sg.kind === 'up' && sg.need) ? refBox('epley') + refBox('reynolds') + refBox('mayhew') + refBox('nuzzo') : ''}${refBox('plotkin')}${refBox('robinson')}${refBox('refalo')}${refBox('halperin')}`);
};
ACT['stall-why'] = () => openSheet('Breaking a stall', `<p>No gain in weight or reps over your last 3 sessions here. Three things to try, one at a time:</p><div class="li b"><b>Check your effort.</b> If your sets end with 3 or more reps left, push closer to RPE 9.</div><div class="li b"><b>Add one set</b> to this exercise.</div><div class="li b"><b>Swap it</b> for a similar exercise for a while, and leave the rest alone.</div><p class="meta"><b>Related studies:</b> these come from research on growth and strength in general. None tested how to break a stall.</p>${refBox('robinson')}${refBox('pelland')}${refBox('kassiano22')}`);

// finish, save, edit
const loose = () => W.ex.reduce((n, e) => n + (e.skip ? 0 : e.sets.reduce((k, s) => k + SIDES(e).filter(sd => { const x = pick(s, sd); return x.r > 0 && x.ok !== true; }).length, 0)), 0);
ACT.finish = () => { const n = W.ex.reduce((a, e) => a + nDone(e), 0), l = loose(); openSheet('Finish workout?', `<p>${plural(nLogged(), 'exercise')} and ${plural(n, 'set')} logged in ${dur(now() - W.start)}.</p>${l ? `<label class="tg"><input type="checkbox" id="fL" checked><span>${l === 1 ? '1 set has reps but no tick. Save it too' : l + ' sets have reps but no tick. Save them too'}</span></label>` : ''}<div class="col"><button class="btn primary" data-a="do-finish">Finish and save</button><button class="btn" data-a="close">Keep going</button><button class="lnk" data-a="discard">Discard workout</button></div>`); };
function tidy(w, all) { // drop empty and unticked sets, but remember how many were planned
  const s = clone(w); s.ex = s.ex.map(e => { const ok = x => x.r > 0 && (x.ok === true || all === true || (all == null && x.ok !== false)); const planned = e.sets.length, sets = e.skip ? [] : e.sets.filter(t => SIDES(e).some(sd => ok(pick(t, sd))));
    for (const t of sets) for (const sd of SIDES(e)) { const x = pick(t, sd); if (ok(x)) x.ok = true; else Object.assign(x, bSet()); }
    return Object.assign(e, { sets, planned: WM === 'edit' && !w.isNew && e.planned ? Math.max(e.planned, planned) : planned, skip: e.skip || !sets.length }); });
  for (const k of ['cur', 'restEnd', 'prl', 'isNew', 'dirty']) delete s[k]; return s;
}
ACT['do-finish'] = () => {
  const box = $('#fL'), s = tidy(W, box ? box.checked : false); if (!s.ex.some(e => e.sets.length)) { toast('Log at least one set first, or discard the workout'); return; }
  s.end = now(); s.prs = sessionPRs(s); S.draft = null; put('sessions', s.id, s); closeSheet(); closeWo();
  const ups = s.ex.filter(e => !e.skip).map(e => ({ e, sg: suggest(e.id, e.m) })).filter(x => x.sg.kind === 'up');
  openSheet('Workout saved', `<p>${sumLine(s)}</p>${s.prs.length ? `<h3>${plural(s.prs.length, 'PR')}</h3>${s.prs.map(p => `<div class="li b"><b>${esc(p.name)}${p.sd ? ' · ' + p.sd : ''}</b><br><span class="meta">${esc(prLine(p))}</span></div>`).join('')}` : ''}${ups.length ? `<h3>Next time, go up on</h3>${ups.map(x => `<div class="li"><span class="grow">${esc(x.e.name)}</span>${tgtTxt(x.sg, M(x.e.m))}</div>`).join('')}` : ''}<button class="btn primary wide" data-a="close">Done</button>`);
};
ACT.discard = () => ask('Discard this workout?', 'Nothing from this session will be saved.', 'Discard', () => { S.draft = null; save(); closeWo(); });
ACT['save-edit'] = () => { const isNew = W.isNew, s = tidy(W); if (!s.ex.some(e => e.sets.length)) { toast(isNew ? 'Log at least one set first' : 'To remove it all, delete the workout from History'); return; } if (isNew) { const d = ymd(new Date(s.start)); if (isRest(d)) drop('rest', d); } put('sessions', s.id, s); recalcPRs(s.start); closeWo(); toast(isNew ? 'Workout logged' : 'Workout updated'); };

// machine settings
let MS = null;
ACT.mset = b => { if (M(b.dataset.m)) machSheet(b.dataset.m, M(b.dataset.m).ex); };
ACT['m-new'] = b => machSheet(null, b.dataset.ex);
function machSheet(mid, exId, inWo) {
  const ex = X(exId), n = ex.mach.length + 1, m = mid ? M(mid) : { name: 'Machine ' + n, gym: C().gym, unit: 'lbs', step: null, notes: '', prof: null }; MS = { id: mid, ex: exId, inWo, unit: m.unit, uni: mid ? uniOf(exId, mid) : ex.uni };
  const others = mid ? liveMach(ex).filter(x => x.id !== mid && (ex.bw || x.gym === m.gym)).length : 0;
  openSheet(mid ? 'Machine settings' : 'Add machine', `<p class="meta">${esc(ex.name)}</p><label class="fl">Machine name${mid ? ' (optional)' : ''}<input class="in" id="mN" maxlength="80" value="${esc(m.name)}" placeholder="${esc(gymName(m.gym))}"></label>
  ${C().gyms.length > 1 && !ex.bw ? `<label class="fl">Gym<select class="in" id="mG">${C().gyms.map(g => `<option value="${g.id}"${g.id === m.gym ? ' selected' : ''}>${esc(gymName(g.id))}</option>`).join('')}</select></label>` : ''}
  <div class="fl">How I do it here${seg('muni', MS.uni ? '1' : '0', [['0', 'Both arms'], ['1', 'One arm']])}</div><div class="fl">What I log${seg('munit', m.unit, [['lbs', U() + ' on the stack'], ['pin', 'Pin position']])}</div>
  <label class="fl">Weight step (optional)<input class="in" id="mS" inputmode="decimal" value="${m.step ? fw(m.step) : ''}" placeholder="Learned from what you log"></label>
  <label class="fl">Seat, pad and handle notes<textarea class="in" id="mT" maxlength="1000">${esc(m.notes)}</textarea></label>
  ${ex.bw ? '' : `<label class="fl">Hold test: where it feels heaviest<select class="in" id="mP"><option value="">Not tested</option>${Object.entries(PROF).map(([k, l]) => `<option value="${k}"${m.prof === k ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
  <details class="how"><summary>How to do the hold test</summary><p class="meta">With a light weight, about half of what you normally use, hold still for around 5 seconds near the start, middle and end of the rep. Pick the spot that felt hardest.</p><p class="meta"><b>Theory:</b> this is a practical check based on mechanics. No study was found that validates it.</p></details>`}
  <button class="btn primary wide" data-a="m-save">${mid ? 'Save' : 'Add machine'}</button>${others ? '<button class="btn wide" data-a="m-del">Remove machine</button>' : ''}<p class="meta">Each machine keeps its own history and targets. Leave the step blank and the app works it out. Changing arms never changes workouts you’ve already logged.</p>`);
}
const segOn = b => [...b.parentNode.children].forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
ACT.munit = b => { MS.unit = b.dataset.v; segOn(b); };
ACT.muni = b => { MS.uni = b.dataset.v === '1'; segOn(b); };
ACT['m-save'] = () => {
  const ex = X(MS.ex), raw = $('#mS').value.trim(), st = raw ? rng(num(raw), .1, 500) : null; if (raw && !st) { toast('Enter a step above 0, or leave it blank'); return; }
  const isNew = !MS.id; if (isNew) { MS.id = 'm_' + rid(); C().mach[MS.id] = { id: MS.id, ex: ex.id, gym: C().gym }; ex.mach.push(MS.id); }
  const m = M(MS.id), was = m.gym; Object.assign(m, { name: $('#mN').value.trim() || (isNew ? 'Machine ' + ex.mach.length : ''), gym: $('#mG') ? $('#mG').value : m.gym, unit: MS.unit, step: st, notes: $('#mT').value.trim(), uni: MS.uni === ex.uni ? null : MS.uni, prof: $('#mP') ? $('#mP').value || null : null });
  if (m.gym !== was && !isNew) { dropBlanks(m.gym, new Set([m.id])); ensureGym(C(), C().gym); }
  if (MS.inWo && W) useMachine(m.id);
  for (const w of new Set([S.draft, W])) if (w) { const bf = w === S.draft ? Infinity : w.start; for (const e of w.ex) { if (!bare(e)) continue; if (!M(e.m)) moveTo(e, pickMachine(e.id), bf); else if (e.m === m.id) { if (w === S.draft && m.gym !== was && !isNew) moveTo(e, pickMachine(e.id), bf); else { fitLayout(e, bf); prefill(e, bf); } } } }
  saveConfig(); closeSheet(); if (W) reCard('[data-a=mset]'); else render(); toast(isNew ? 'Machine added' : 'Saved');
};
ACT['m-del'] = () => { const id = MS.id; ask('Remove this machine?', 'Workouts logged on it stay in your history. It just won’t show in the list.', 'Remove', () => { const m = M(id); m.gone = true; ensureGym(C(), C().gym); for (const w of new Set([S.draft, W])) if (w) for (const e of w.ex) if (e.m === id && bare(e)) moveTo(e, pickMachine(m.ex), w === S.draft ? Infinity : w.start); saveConfig(); if (W) reCard(); else render(); }); };

// ---------------- gyms ----------------
const usedMach = () => { const o = new Set(); for (const s of Object.values(S.sessions)) if (!s.deleted) for (const e of s.ex) if (e.sets.length) o.add(e.m); for (const w of [S.draft, W]) if (w) for (const e of w.ex) if (!bare(e)) o.add(e.m); return o; };
// Drop machines the app made automatically at a gym when a real one now takes their place. Anything used or customized stays.
function dropBlanks(gid, moved) {
  const c = C(), used = usedMach(), exs = new Set([...moved].filter(k => !M(k).gone).map(k => M(k).ex));
  for (const k in c.mach) { const m = c.mach[k]; if (m.gym === gid && !moved.has(k) && exs.has(m.ex) && !used.has(k) && !m.name && !m.notes && !m.prof && !m.step && m.uni == null) { delete c.mach[k]; const e = c.ex[m.ex]; if (e) e.mach = e.mach.filter(x => x !== k); } }
}
const gymUsed = id => { const u = usedMach(); return Object.values(C().mach).some(m => m.gym === id && u.has(m.id)) || sessions().some(s => s.gym === id); };
function switchGym(id) { if (!gymOf(id)) return; C().gym = id; ensureGym(C(), id); const n = repointDraft(); saveConfig(); render(); toast(`Now at ${gymName(id)}${n ? '. Your workout switched its machines' : ''}`); }
ACT['gym-pick'] = () => openSheet('Which gym?', `<p class="meta">Each gym keeps its own machines and weights.</p><div class="col">${C().gyms.map(g => `<button class="btn${g.id === C().gym ? ' primary' : ''}" data-a="gym-go" data-id="${g.id}"${g.id === C().gym ? ' aria-current="true"' : ''}>${esc(gymName(g.id))}${g.id === C().gym ? ' · here now' : ''}</button>`).join('')}</div>`);
ACT['gym-go'] = b => { const id = b.dataset.id; closeSheet(); if (id !== C().gym) switchGym(id); };
function gymCard() {
  return `<div class="card"><h2>Gyms</h2>${C().gyms.map(g => `<button class="li tl" data-a="gym-edit" data-id="${g.id}"><span class="grow"><b>${esc(gymName(g.id))}</b><br><span class="meta">${[g.id === C().gym ? 'Here now' : '', g.lockers ? 'locker card on' : 'no locker card'].filter(Boolean).join(' · ')}</span></span>${ICON.chev}</button>`).join('')}<button class="btn wide" data-a="gym-edit">Add gym</button></div>`;
}
ACT['gym-edit'] = b => {
  const id = b.dataset.id || '', g = gymOf(id) || { name: '', lockers: false }, same = id && !gymUsed(id) ? C().gyms.filter(o => o.id !== id && gymUsed(o.id)) : [];
  openSheet(id ? 'Gym settings' : 'Add gym', `${id ? '' : `<p class="meta">Every exercise starts fresh there, with its own machine and targets. ${esc(gymName(C().gym))} keeps everything it has. If the same gym just changed its name, rename it instead.</p>`}<label class="fl">Name<input class="in" id="gN" maxlength="80" value="${esc(g.name)}" placeholder="${id ? esc(gymName(id)) : 'Name'}"></label><label class="tg"><input type="checkbox" id="gL"${g.lockers ? ' checked' : ''}><span>I use a locker here</span></label>
  <button class="btn primary wide" data-a="gym-save" data-id="${id}">${id ? 'Save' : 'Add and switch to it'}</button>${id && id !== C().gym ? `<button class="btn wide" data-a="gym-go" data-id="${id}">Switch to this gym</button>` : ''}
  ${same.length ? `<h3>Nothing logged here yet</h3><p class="meta">Is this the same place as another gym? You can move that gym’s machines and history here.</p>${same.map(o => `<button class="btn wide" data-a="gym-merge" data-id="${o.id}" data-to="${id}">Same place as ${esc(gymName(o.id))}</button>`).join('')}` : ''}${id && C().gyms.length > 1 && !gymUsed(id) ? `<button class="btn wide" data-a="gym-del" data-id="${id}">Remove this gym</button>` : ''}`);
};
ACT['gym-save'] = b => {
  const id = b.dataset.id, name = $('#gN').value.trim(), lockers = $('#gL').checked, g = gymOf(id); if (!name && !(g && !g.name)) { toast('Give the gym a name'); return; }
  if (name && C().gyms.some(o => o.id !== id && gymName(o.id).toLowerCase() === name.toLowerCase())) { toast('You already have a gym with that name'); return; }
  if (g) { Object.assign(g, { name, lockers }); saveConfig(); closeSheet(); render(); toast('Saved'); return; } const n = 'g_' + rid(); C().gyms.push({ id: n, name, lockers }); closeSheet(); switchGym(n);
};
ACT['gym-merge'] = b => {
  const from = b.dataset.id, to = b.dataset.to, fn = gymName(from), tn = gymName(to); ask(`Move ${fn} into ${tn}?`, `Only do this if they’re the same place. All of ${fn}’s machines and history move to ${tn}, and ${fn} leaves your list.`, 'Move machines', () => {
    const c = C(), moved = new Set(); for (const k in c.mach) if (c.mach[k].gym === from) { c.mach[k].gym = to; moved.add(k); } dropBlanks(to, moved);
    for (const s of Object.values(S.sessions)) if (s.gym === from) { s.gym = to; s.updatedAt = now(); } gymOf(to).lockers = gymOf(to).lockers || gymOf(from).lockers;
    c.gyms = c.gyms.filter(g => g.id !== from); if (c.gym === from) c.gym = to; ensureGym(c, c.gym); repointDraft(); saveConfig(); render(); toast(`Moved to ${tn}`);
  });
};
ACT['gym-del'] = b => { const id = b.dataset.id; ask(`Remove ${gymName(id)}?`, 'Nothing is logged there. Any machine notes you added for it go too.', 'Remove', () => {
  const c = C(); for (const k in c.mach) if (c.mach[k].gym === id) { const e = c.ex[c.mach[k].ex]; if (e) e.mach = e.mach.filter(x => x !== k); delete c.mach[k]; } c.gyms = c.gyms.filter(g => g.id !== id); if (c.gym === id) c.gym = c.gyms[0].id; ensureGym(c, c.gym); repointDraft(); saveConfig(); render(); toast('Removed'); }); };

// ---------------- locker (its own key, so backups and AI requests never include it) ----------------
const LK = 'logbook.locker';
// Clears the next day, except during a workout that ran past midnight.
function locker() {
  let o = null; try { o = JSON.parse(localStorage.getItem(LK) || 'null'); } catch (e) { } if (!isO(o)) return { date: today(), gym: C().gym, number: '', code: '' };
  const late = S.draft && ymd(new Date(S.draft.start)) === o.date && now() - S.draft.start < 432e5; if (o.date !== today() && !late) { try { localStorage.removeItem(LK); } catch (e) { } return { date: today(), gym: C().gym, number: '', code: '' }; }
  return o.gym === C().gym ? { date: str(o.date, 10), gym: o.gym, number: str(o.number, 20), code: str(o.code, 20) } : { date: today(), gym: C().gym, number: '', code: '' };
}
const hasLocker = () => !!(gymOf(C().gym) || {}).lockers;
function lockerCard() { if (!hasLocker()) return ''; const o = locker(), f = (k, l) => `<label class="fl">${l}<input class="in" data-in="lk" data-f="${k}" maxlength="20" value="${esc(o[k])}" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done"></label>`; return `<div class="card lk"><div class="g2">${f('number', 'Locker number')}${f('code', 'Code')}</div><p class="meta">Optional. Stays on this phone and clears tomorrow.</p></div>`; }
INP.lk = t => { const o = locker(); o[t.dataset.f] = t.value.trim(); try { if (o.number || o.code) localStorage.setItem(LK, JSON.stringify(o)); else localStorage.removeItem(LK); } catch (e) { } };
function lockerNote() { if (!hasLocker()) return ''; const o = locker(); return o.number || o.code ? `<span class="lkn">${o.number ? 'Locker ' + esc(o.number) : 'Locker'}${o.code ? ' · ' + esc(o.code) : ''}</span>` : ''; }

// ---------------- History ----------------
const nSets = s => s.ex.reduce((a, e) => a + (e.skip ? 0 : e.sets.length), 0);
const sumLine = (s, t) => [t ? TN(s.type) : '', s.noTime ? '' : dur(s.end - s.start), plural(nSets(s), 'set'), s.prs && s.prs.length ? plural(s.prs.length, 'PR') : ''].filter(Boolean).join(' · ');
function vHistory() {
  let mo = '', h = ''; for (const s of sessions()) { const d = new Date(s.start), m = MON[d.getMonth()] + ' ' + d.getFullYear(); if (m !== mo) { mo = m; h += `<div class="mo">${m}</div>`; } h += `<button class="li hc tl" data-a="hs" data-id="${s.id}"><span class="badge" aria-hidden="true">${TN(s.type)[0]}</span><span class="grow"><b>${TN(s.type)}</b> · ${fD(s.start)}<br><span class="meta">${sumLine(s)}${C().gyms.length > 1 ? ' · ' + esc(gymName(s.gym)) : ''}</span></span>${ICON.chev}</button>`; }
  return '<h1>History</h1>' + (h || '<div class="card"><p>Finished workouts show up here.</p></div>');
}
ACT.hs = b => { const s = S.sessions[b.dataset.id]; if (!s || s.deleted) return;
  openSheet(`${TN(s.type)} · ${fD(s.start)}`, `<p class="meta">${sumLine(s)}${s.noTime ? ' · added afterwards' : ''}${C().gyms.length > 1 ? ' · ' + esc(gymName(s.gym)) : ''}</p>${s.ex.map(e => `<div class="li b"><b>${esc(e.name)}</b>${M(e.m) && M(e.m).name ? ` <span class="meta">${esc(M(e.m).name)}</span>` : ''}${s.prs.filter(p => p.id === e.id).map(p => `<div class="meta prt"><i class="prc">PR</i> ${esc((p.sd ? p.sd + ' · ' : '') + prLine(p))}</div>`).join('')}<div class="meta">${e.skip ? 'Skipped' : esc(setsTxt(e))}</div></div>`).join('')}<div class="col"><button class="btn" data-a="h-edit" data-id="${s.id}">Edit</button><button class="btn" data-a="h-del" data-id="${s.id}">Delete workout</button></div>`); };
ACT['h-edit'] = b => { const s = clone(S.sessions[b.dataset.id]); s.cur = 0; s.ex.forEach(e => { e.skip = false; if (!e.sets.length) e.sets.push(blank(e)); }); closeSheet(); openWo('edit', s); };
ACT['h-del'] = b => { const id = b.dataset.id, t = S.sessions[id].start; ask('Delete this workout?', 'It’s removed from your history, targets and PRs.', 'Delete', () => { drop('sessions', id); recalcPRs(t); render(); }); };

// ---------------- Settings ----------------
function vSettings() {
  const st = C().settings, f = (k, l, v) => `<label class="fl">${l}<input class="in" inputmode="decimal" data-c="rule" data-k="${k}" value="${v}"></label>`;
  const day = t => `<div class="card"><h2>${TN(t)} exercises</h2>${C().days[t].map((id, i, a) => { const e = X(id), r = RR(e); return `<div class="li"><button class="grow tl" data-a="ex-edit" data-id="${id}" data-day="${t}" style="min-height:44px"><b>${esc(e.name)}</b><br><span class="meta">${planSets(e)} × ${r.min}–${r.max}${e.uni ? ' · one arm' : ''}${e.bw ? ' · added weight' : ''}</span></button><button class="ib" data-a="ex-mv" data-day="${t}" data-i="${i}" data-n="-1" aria-label="Move ${esc(e.name)} up"${i ? '' : ' disabled'}>${ICON.up}</button><button class="ib" data-a="ex-mv" data-day="${t}" data-i="${i}" data-n="1" aria-label="Move ${esc(e.name)} down"${i < a.length - 1 ? '' : ' disabled'}>${ICON.down}</button></div>`; }).join('')}<button class="btn wide" data-a="ex-edit" data-day="${t}">Add exercise</button></div>`;
  return `<h1>Settings</h1><div class="card"><h2>Training defaults</h2><div class="g2">${f('repMin', 'Reps, bottom', st.repMin)}${f('repMax', 'Reps, top', st.repMax)}${f('sets', 'Sets per exercise', st.sets)}${f('restSec', 'Rest (seconds)', st.restSec)}<label class="fl">RPE limit<select class="in" data-c="rule" data-k="rpeMax">${[7, 8, 9, 9.5, 10].map(v => `<option${v === st.rpeMax ? ' selected' : ''}>${v}</option>`).join('')}</select></label><label class="fl">Units<select class="in" data-c="units"><option${U() === 'lbs' ? ' selected' : ''}>lbs</option><option${U() === 'kg' ? ' selected' : ''}>kg</option></select></label></div>
  <label class="tg"><input type="checkbox" data-c="awake"${st.awake ? ' checked' : ''}><span>Keep the screen on during a workout</span></label><p class="meta">The rest timer beeps only while Logbook is open on your screen. A web app like this can’t alert you in the background.</p></div>${profileCard()}${suppCard()}${gymCard()}${day('upper')}${day('lower')}
  <div class="card"><h2>Sources</h2><p class="meta">Every study behind the rules, with its limits.</p><button class="btn wide" data-a="refs">See sources</button></div>${backupCard()}`;
}
ACT.refs = () => openSheet('Sources', Object.keys(REFS).map(refBox).join(''));
const LIM = { repMin: [1, 100], repMax: [1, 100], sets: [1, 20], restSec: [10, 1800], rpeMax: [5, 10] };
CHG.rule = t => { const k = t.dataset.k, st = C().settings; let v = num(t.value); if (v != null && k !== 'rpeMax') v = Math.round(v); const bad = v == null || v < LIM[k][0] || v > LIM[k][1] || (k === 'repMin' && v > st.repMax) || (k === 'repMax' && v < st.repMin);
  if (bad) { t.value = st[k]; toast(k.startsWith('rep') ? 'The bottom of the range can’t be above the top' : `Use a number from ${LIM[k][0]} to ${LIM[k][1]}`); return; } st[k] = v; t.value = v; if (k === 'sets') draftSets(e => X(e.id) && X(e.id).sets == null); else draftSets(() => false); saveConfig(); toast('Saved'); };
CHG.units = t => { C().settings.units = t.value === 'kg' ? 'kg' : 'lbs'; saveConfig(); render(); toast('Label changed. Weights you’ve logged aren’t converted.'); };
CHG.awake = t => { C().settings.awake = t.checked; saveConfig(); };
function draftSets(which) { if (S.draft) for (const e of S.draft.ex) { if (which(e)) fitSets(e, planSets(X(e.id))); else prefill(e); } }
ACT['ex-mv'] = b => { const a = C().days[b.dataset.day], i = +b.dataset.i, j = i + +b.dataset.n; [a[i], a[j]] = [a[j], a[i]]; saveConfig(); syncDraft(); render(); const f = $(`[data-a=ex-mv][data-day=${b.dataset.day}][data-i="${j}"][data-n="${b.dataset.n}"]`); if (f && !f.disabled) f.focus({ preventScroll: true }); };
ACT['ex-edit'] = b => { const id = b.dataset.id || '', day = b.dataset.day, e = id ? X(id) : { name: '', uni: false, bw: false, earn: false, m1: '', m2: '', repMin: null, repMax: null, sets: null }, st = C().settings, mo = v => '<option value="">None</option>' + MUSCLES.map(m => `<option${m === v ? ' selected' : ''}>${m}</option>`).join(''), tg = (i, on, l) => `<label class="tg"><input type="checkbox" id="${i}"${on ? ' checked' : ''}><span>${l}</span></label>`;
  openSheet(id ? 'Exercise settings' : `Add to ${TN(day)}`, `<label class="fl">Name<input class="in" id="eN" maxlength="120" value="${esc(e.name)}"></label>${tg('eU', e.uni, 'One arm at a time, unless a machine says otherwise')}${tg('eB', e.bw, 'Bodyweight plus added weight')}<div class="g2"><label class="fl">Main muscle<select class="in" id="e1">${mo(e.m1)}</select></label><label class="fl">Also works<select class="in" id="e2">${mo(e.m2)}</select></label><label class="fl">Reps, bottom<input class="in" id="eMin" inputmode="numeric" value="${e.repMin == null ? '' : e.repMin}" placeholder="${st.repMin}"></label><label class="fl">Reps, top<input class="in" id="eMax" inputmode="numeric" value="${e.repMax == null ? '' : e.repMax}" placeholder="${st.repMax}"></label></div><label class="fl">Sets<input class="in" id="eS" inputmode="numeric" value="${e.sets == null ? '' : e.sets}" placeholder="${st.sets}"></label>${tg('eE', e.earn, 'Earn big weight jumps with extra reps')}<button class="btn primary wide" data-a="ex-save" data-id="${id}" data-day="${day}">Save</button>${id ? `<h3>Machines</h3>${liveMach(e).map(m => `<button class="li tl" data-a="mset" data-m="${m.id}"><span class="grow"><b>${esc(mLabel(m))}</b><br><span class="meta">${m.name && !e.bw ? esc(gymName(m.gym)) + ' · ' : ''}${uniOf(id, m.id) ? 'one arm' : 'both arms'}${isPin(m) ? ' · pin position' : ''}${m.prof ? ' · heaviest ' + esc(PROF[m.prof].split(' (')[0].toLowerCase()) : ''}</span></span>${ICON.chev}</button>`).join('')}<button class="btn wide" data-a="m-new" data-ex="${id}">Add machine</button><button class="btn wide" data-a="ex-rm" data-id="${id}" data-day="${day}">Remove from ${TN(day)}</button>` : ''}`); };
ACT['ex-save'] = b => {
  let id = b.dataset.id; const c = C(), st = c.settings, name = $('#eN').value.trim(), g = (q, lo, hi) => { const s = $(q).value.trim(); if (!s) return null; const v = rng(num(s), lo, hi); return v == null ? NaN : Math.round(v); }, lo = g('#eMin', 1, 100), hi = g('#eMax', 1, 100), n = g('#eS', 1, 20);
  if (!name) { toast('Give it a name'); return; } if ([lo, hi, n].some(v => v !== null && !isFinite(v)) || (lo ?? st.repMin) > (hi ?? st.repMax)) { toast('Check the reps and sets'); return; }
  const isNew = !id; if (isNew) { id = 'x_' + rid(); c.ex[id] = { id, mach: [] }; c.days[b.dataset.day].push(id); }
  const e = c.ex[id], o = { name, uni: $('#eU').checked, bw: $('#eB').checked, earn: $('#eE').checked, m1: $('#e1').value, m2: $('#e2').value, repMin: lo, repMax: hi, sets: n }, setsNew = !isNew && e.sets !== n; Object.assign(e, o); ensureGym(c, c.gym);
  if (S.draft) for (const x of S.draft.ex) if (x.id === id) { if (!x.sets.some(s => hasReps(x, s))) x.bwx = e.bw; fitLayout(x); if (setsNew) fitSets(x, planSets(e)); else prefill(x); }
  saveConfig(); syncDraft(); closeSheet(); render(); toast(isNew && S.draft && S.draft.type === b.dataset.day ? 'Added, and to today’s workout too' : 'Saved');
};
ACT['ex-rm'] = b => { const { id, day } = b.dataset; ask('Remove from this day?', 'Workouts you’ve logged keep it.', 'Remove', () => { C().days[day] = C().days[day].filter(x => x !== id); saveConfig(); syncDraft(); render(); }); };

// ---------------- events and start ----------------
document.addEventListener('click', ev => { if (W) audio(); if (ev.target.id === 'sw') { ACT.close(); return; } const b = ev.target.closest('[data-a]'); if (b && !b.disabled && ACT[b.dataset.a]) ACT[b.dataset.a](b); });
document.addEventListener('change', ev => { const d = ev.target.dataset || {}; if (d.c && CHG[d.c]) CHG[d.c](ev.target); else if (d.in && CHG[d.in]) CHG[d.in](ev.target); });
document.addEventListener('input', ev => { const k = ev.target.dataset && ev.target.dataset.in; if (k && INP[k]) INP[k](ev.target); });
document.addEventListener('keydown', ev => { if (ev.key === 'Enter' && ev.target.matches('input')) { ev.target.blur(); return; } if (ev.key !== 'Escape') return; if (!$('#sw').hidden) ACT.close(); else if ($('.prm')) $('.prm').remove(); else if (W) ACT['wo-close'](); });
let DAYK = today();
document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); return; } keepAwake(); if (DAYK !== today()) { if (SEL === DAYK) SEL = null; DAYK = today(); } if (!W && $('#sw').hidden && TAB === 'train') render(); });
addEventListener('DOMContentLoaded', () => { load(); syncDraft(); render(); });
