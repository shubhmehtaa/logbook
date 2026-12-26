// Logbook: the Progress page. Weekly sets per muscle, lift graphs and the exercise guide.
'use strict';
let PT = 'sets', PW = 0, P = { ex: null, metric: 'n', mode: 'm', open: false, sel: null };
const srcBtn = k => `<button class="src" data-a="ref" data-k="${k}">${esc(REFS[k].c.split(' · ')[0])}</button>`;
ACT.ref = b => openSheet('Source', refBox(b.dataset.k) + `<p><b>In the app:</b> ${esc(REFS[b.dataset.k].a)}</p>`);
const sgP = (a, cur, o) => seg(a, cur, o);
function vProgress() { return `<h1>Progress</h1>${sgP('pt', PT, [['sets', 'Weekly sets'], ['lifts', 'Lifts']])}<div class="gap"></div>${PT === 'sets' ? vSets() + reviewCard() : vLifts()}`; }
ACT.pt = b => { PT = b.dataset.v; render(); $(`[data-a=pt][data-v=${PT}]`).focus({ preventScroll: true }); };

// ---------------- weekly sets per muscle ----------------
// Logged: finished workouts only. A set counts once it has reps, a one-arm set counts once, and a second muscle counts half.
function setsByMuscle(from, to) {
  const o = {}; MUSCLES.forEach(m => o[m] = 0);
  for (const s of sessions()) { const d = ymd(new Date(s.start)); if (d < from || d >= to) continue; for (const e of s.ex) { const x = X(e.id), n = nDone(e); if (!x || !n) continue; if (x.m1) o[x.m1] += n; if (x.m2 && x.m2 !== x.m1) o[x.m2] += n / 2; } } return o;
}
function setsIn(type) { const o = {}; MUSCLES.forEach(m => o[m] = 0); for (const id of C().days[type]) { const x = X(id), n = planSets(x); if (x.m1) o[x.m1] += n; if (x.m2 && x.m2 !== x.m1) o[x.m2] += n / 2; } return o; }
// Workouts a week for the plan: the setting, or the average of up to 4 full past weeks (2 needed), or 6 until then.
function perWeek() {
  const set = C().settings.perWeek; if (set) return { n: set, from: 'set' }; const ss = sessions(), now0 = weekStart(today()); if (!ss.length) return { n: 6, from: 'guess' };
  const first = addDays(weekStart(ymd(new Date(ss[ss.length - 1].start))), 0); let w = 0, k = now0; while (w < 4 && addDays(k, -7) >= first) { k = addDays(k, -7); w++; } if (w < 2) return { n: 6, from: 'guess' };
  const c = ss.filter(s => { const d = ymd(new Date(s.start)); return d >= k && d < now0; }).length; const n = Math.round(c / w * 2) / 2; return c ? { n: Math.min(7, Math.max(2, n)), from: n < 2 ? 'min' : 'log', w } : { n: 6, from: 'guess' };
}
function vSets() {
  const ws = addDays(weekStart(today()), PW * 7), done = setsByMuscle(ws, addDays(ws, 7)), pw = perWeek(), up = setsIn('upper'), lo = setsIn('lower'), plan = {}; MUSCLES.forEach(m => plan[m] = (up[m] + lo[m]) * pw.n / 2);
  const shown = MUSCLES.filter(m => plan[m] || done[m]), max = Math.max(12, ...shown.map(m => Math.max(plan[m], done[m]))), pc = v => (v / max * 100).toFixed(1), f = v => fw(Math.round(v * 10) / 10);
  const big = MUSCLES.map(m => [m, Math.max(up[m], lo[m])]).sort((a, b) => b[1] - a[1])[0], over = MUSCLES.filter(m => Math.max(up[m], lo[m]) > 11), low = shown.filter(m => plan[m] > 0 && plan[m] < 12), none = MUSCLES.filter(m => !plan[m]);
  const how = pw.from === 'set' ? 'the number you picked' : pw.from === 'min' ? 'the lowest it goes automatically, since you’ve logged fewer lately' : pw.from === 'log' ? `your average over the last ${pw.w} full weeks` : 'a placeholder until you’ve logged 2 full weeks';
  return `<div class="card"><div class="wkh in-c"><button class="ib" data-a="pw" data-n="-1" aria-label="Previous week">${ICON.back}</button><span class="grow">${PW ? fS(pY(ws)) + ' – ' + fS(pY(addDays(ws, 6))) : 'This week'}</span><button class="ib" data-a="pw" data-n="1" aria-label="Next week"${PW ? '' : ' disabled'}>${ICON.chev}</button></div>
  <h2>Hard sets per muscle</h2><p class="meta">Bar: sets logged. Line: your plan. Second muscles count half.</p><div class="bars">${shown.map(m => `<div class="bar"><span>${m}</span><div class="track" aria-hidden="true"><i style="width:${pc(done[m])}%"></i>${plan[m] ? `<u style="left:calc(${pc(plan[m])}% - 2px)"></u>` : ''}</div><b>${f(done[m])}<small> / ${f(plan[m])}</small></b></div>`).join('')}</div>
  <label class="fl">Workouts a week, for the plan<select class="in" data-c="perweek"><option value="">${pw.from === 'set' ? 'Work it out from my log' : `${f(pw.n)} (automatic)`}</option>${[2, 3, 4, 5, 6, 7].map(n => `<option value="${n}"${C().settings.perWeek === n ? ' selected' : ''}>${n}</option>`).join('')}</select></label><p class="meta">This plan assumes ${f(pw.n)} workouts a week, half upper and half lower. That’s ${how}.</p></div>
  <div class="card"><h2>Your plan</h2>${low.length ? `<p><b>Under 12 a week:</b> ${low.map(m => `${m} (${f(plan[m])})`).join(', ')}. On average, more sets grow more, so adding one or two is a simple way to push any of these harder.</p>` : '<p>Every muscle you train is planned at 12 or more sets a week.</p>'}${over.length ? `<p><b>Over 11 in one workout:</b> ${over.join(', ')}. Spreading those sets over more days may use them better.</p>` : `<p><b>Most in one workout:</b> ${big[0]}, ${f(big[1])} sets. That’s below the 11 or so where extra sets stop clearly adding growth.</p>`}${none.length ? `<p class="meta">Not in your plan: ${none.join(', ')}.</p>` : ''}</div>
  <div class="card"><h2>What the research says</h2><p>More weekly sets go with more growth, but each one adds less. ${srcBtn('pelland')} Whether there’s a ceiling isn’t settled.</p><p>12–20 sets a week is a common recommendation for young, trained lifters. ${srcBtn('bazvalle')}</p><p>In one workout, extra growth is hard to detect past about 11 sets for a muscle. It’s a point to be cautious about, not a limit. ${srcBtn('remmert')}</p></div>`;
}
ACT.pw = b => { PW = Math.min(0, PW + +b.dataset.n); render(); const x = $(`[data-a=pw][data-n="${b.dataset.n}"]`); if (x && !x.disabled) x.focus({ preventScroll: true }); };
CHG.perweek = t => { C().settings.perWeek = num(t.value); saveConfig(); render(); $('[data-c=perweek]').focus({ preventScroll: true }); };

// ---------------- lift graphs ----------------
const repN = ex => { const { min, max } = RR(ex); return Math.max(1, Math.round((min + max) / 2)); };
// One set, converted. Possible reps = reps done + reps left from RPE (RPE 8 = 2 left); no RPE counts as none left.
// Rough: more than 10 possible reps, or RPE under 7.
function convert(L, r, rpe, N) { const left = rpe != null ? Math.max(0, 10 - rpe) : 0, R = r + left, max = L * (1 + R / 30); return { n: max / (1 + N / 30), e: max, R, rough: R > 10 || (rpe != null && rpe < 7) }; }
function series(exId, metric, mode) {
  const ex = X(exId), N = repN(ex), out = {}, order = ex.mach.slice(); let noBw = false, pin = false;
  for (const s of sessions().slice().reverse()) for (const e of s.ex) {
    if (e.id !== exId || e.skip) continue; const m = M(e.m), isP = isPin(m); if (isP && metric !== 'w') { pin = true; continue; }
    for (const sd of SIDES(e)) {
      let best = null; for (const x of sideSets(e, sd)) {
        let L = x.w; if (e.bwx && metric !== 'w') { const bw = s.bw || bwAt(today()); if (!bw) { noBw = true; continue; } L = bw + x.w; }
        const c = convert(L, x.r, x.rpe, N), v = metric === 'w' ? x.w : metric === 'e' ? c.e : c.n; if (!best || v > best.v) best = { v, x, R: c.R, rough: metric !== 'w' && c.rough, curBw: e.bwx && metric !== 'w' && !s.bw };
      }
      if (!best) continue; const k = e.m + '|' + (sd || ''); if (!out[k]) out[k] = { key: k, mid: e.m, sd, m, bwx: e.bwx, name: mLabel(m) + (sd ? sd === 'L' ? ' · left' : ' · right' : ''), pts: [] }; out[k].pts.push(Object.assign({ t: s.start, raw: best.v }, best));
    }
  }
  let arr = Object.values(out); const mids = [...new Set(arr.map(a => a.mid))]; let hidden = 0;
  if (mids.length > 4) { const last = id => Math.max(...arr.filter(a => a.mid === id).map(a => a.pts[a.pts.length - 1].t)), keepIds = new Set(mids.slice().sort((a, b) => last(b) - last(a)).slice(0, 4)); hidden = mids.length - 4; arr = arr.filter(a => keepIds.has(a.mid)); }
  const rank = id => { const i = order.indexOf(id); return i < 0 ? 99 : i; }, ids = [...new Set(arr.map(a => a.mid))].sort((a, b) => rank(a) - rank(b)); arr.sort((a, b) => rank(a.mid) - rank(b.mid) || (a.sd || '').localeCompare(b.sd || '')); arr.forEach(a => { a.c = ids.indexOf(a.mid); a.dash = a.sd === 'R'; });
  if (mode === 'r') arr = arr.map(a => { const base = a.pts.find(p => p.raw > 0 && !p.rough) || a.pts.find(p => p.raw > 0); return base ? Object.assign(a, { pts: a.pts.filter(p => p.t >= base.t).map(p => Object.assign(p, { v: (p.raw / base.raw - 1) * 100 })) }) : null; }).filter(Boolean);
  return { arr, N, noBw, pin, hidden };
}
const sgn = v => (Math.round(v) > 0 ? '+' : Math.round(v) < 0 ? '−' : '') + Math.abs(Math.round(v)) + '%';
// Under the chart, one line each: since the start, over 4 weeks, and distance from the best. Rough points are left out.
function progLine(a) {
  const p = a.pts.filter(q => !q.rough && q.raw > 0), sw = `<svg class="key" viewBox="0 0 24 8" aria-hidden="true"><path d="M1 4H23" stroke="var(--s${a.c + 1})" stroke-width="3"${a.dash ? ' stroke-dasharray="5 4"' : ''}/></svg>`, bits = [];
  if (p.length < 2) bits.push(a.pts.length < 2 ? 'first session' : 'not enough solid sessions to compare'); else {
    const f = p[0], l = p[p.length - 1], ago = p.filter(q => q.t <= l.t - 28 * 864e5).pop(), best = Math.max(...p.map(q => q.raw)), gap = (1 - l.raw / best) * 100;
    bits.push(`<b>${sgn((l.raw / f.raw - 1) * 100)}</b> since ${fS(f.t)}`); if (ago && ago !== f) bits.push(`<b>${sgn((l.raw / ago.raw - 1) * 100)}</b> over the last 4 weeks`); bits.push(gap < .5 ? 'at your best' : Math.round(gap) + '% below your best'); if (p.length < a.pts.length) bits.push('rough points left out');
  }
  return `<div class="pl">${sw}<span><strong>${esc(a.name)}</strong><br>${bits.join(' · ')}</span></div>`;
}
function ptText(p, a, N) {
  const pin = isPin(a.m), u = pin ? '' : ' ' + U(); let t = `${fD(p.t)} · ${a.name}: ${wTxt(p.x.w, a.m, a.bwx)} × ${p.x.r}${p.x.rpe != null ? ' @ RPE ' + p.x.rpe : ''}`;
  if (P.metric === 'n') t += ` → about ${Math.round(p.raw)}${u} for ${N}`; else if (P.metric === 'e') t += ` → estimated max about ${Math.round(p.raw)}${u}`; if (a.bwx && P.metric !== 'w') t += ' with bodyweight'; if (P.mode === 'r') t += ` (${sgn(p.v)})`;
  if (p.rough) t += p.R > 10 ? `. Rough: ${fw(p.R)} possible reps` : '. Rough: RPE under 7'; else if (P.metric !== 'w' && p.x.rpe == null) t += '. No RPE logged, so it counts as no reps left'; if (p.curBw) t += '. Uses your current bodyweight'; return t + '.';
}
let CH = null;
function drawChart() {
  const fig = $('#fig'); if (!fig || !CH) return; const Wd = fig.clientWidth, H = 230, L = 44, R = 12, T = 12, B = 26; if (!Wd) return; const all = CH.arr.flatMap(a => a.pts); if (!all.length) return;
  let t0 = Math.min(...all.map(p => p.t)), t1 = Math.max(...all.map(p => p.t)); if (t1 - t0 < 1728e5) { t0 -= 1728e5; t1 += 1728e5; } let y0 = Math.min(...all.map(p => p.v)), y1 = Math.max(...all.map(p => p.v)); if (P.mode === 'r') { y0 = Math.min(y0, 0); y1 = Math.max(y1, 0); }
  const mid = (y0 + y1) / 2, minSpan = P.mode === 'r' ? 10 : Math.max(4, Math.abs(mid) * .1); if (y1 - y0 < minSpan) { y0 = mid - minSpan / 2; y1 = mid + minSpan / 2; } const pad = (y1 - y0) * .1; y0 -= pad; y1 += pad;
  const x = t => L + (t - t0) / (t1 - t0) * (Wd - L - R), y = v => T + (1 - (v - y0) / (y1 - y0)) * (H - T - B), raw = (y1 - y0) / 4, pw = Math.pow(10, Math.floor(Math.log10(raw))), q = raw / pw, st = (q < 1.5 ? 1 : q < 3.5 ? 2 : q < 7.5 ? 5 : 10) * pw; let g = '';
  for (let v = Math.ceil(y0 / st) * st; v <= y1 + 1e-9; v += st) g += `<path d="M${L} ${y(v).toFixed(1)}H${Wd - R}" stroke="var(--ln)"/><text x="${L - 6}" y="${(y(v) + 4).toFixed(1)}" text-anchor="end">${fw(Math.round(v * 10) / 10)}${P.mode === 'r' ? '%' : ''}</text>`;
  g += `<text x="${L}" y="${H - 6}">${fS(t0)}</text><text x="${Wd - R}" y="${H - 6}" text-anchor="end">${fS(t1)}</text>`; CH.geo = [];
  CH.arr.forEach((a, ai) => { const c = `var(--s${a.c + 1})`; g += `<path class="ln" d="${a.pts.map((p, i) => (i ? 'L' : 'M') + x(p.t).toFixed(1) + ' ' + y(p.v).toFixed(1)).join('')}" fill="none" stroke="${c}" stroke-width="2" stroke-linejoin="round"${a.dash ? ' stroke-dasharray="6 5"' : ''}/>`; a.pts.forEach((p, pi) => { const X1 = x(p.t), Y1 = y(p.v); CH.geo.push({ X1, Y1, ai, pi }); g += `<circle class="dot${p.rough ? ' rough' : ''}" cx="${X1.toFixed(1)}" cy="${Y1.toFixed(1)}" r="4.5" fill="${p.rough ? 'var(--card)' : c}" stroke="${p.rough ? c : 'var(--card)'}" stroke-width="2"/>`; }); });
  const s = P.sel && CH.geo.find(o => CH.arr[o.ai].key === P.sel.k && CH.arr[o.ai].pts[o.pi].t === P.sel.t); if (s) g += `<circle cx="${s.X1}" cy="${s.Y1}" r="9" fill="none" stroke="var(--ink)" stroke-width="2"/>`;
  fig.innerHTML = `<svg viewBox="0 0 ${Wd} ${H}" width="${Wd}" height="${H}" role="img" aria-label="Line chart. The same numbers are in the table below.">${g}</svg>`; if (s) { const a = CH.arr[s.ai]; $('#pt').textContent = ptText(a.pts[s.pi], a, CH.N); }
}
document.addEventListener('click', ev => { const fig = ev.target.closest && ev.target.closest('#fig'); if (!fig || !CH || !CH.geo) return; const r = fig.getBoundingClientRect(), px = ev.clientX - r.left, py = ev.clientY - r.top; let b = null, bd = 1e9; for (const o of CH.geo) { const d = (o.X1 - px) ** 2 + (o.Y1 - py) ** 2; if (d < bd) { bd = d; b = o; } } if (b) { const a = CH.arr[b.ai]; P.sel = { k: a.key, t: a.pts[b.pi].t }; drawChart(); } });
addEventListener('resize', drawChart);
function vLifts() {
  const all = [...C().days.upper, ...C().days.lower], old = Object.keys(C().ex).filter(id => !all.includes(id) && sessions().some(s => s.ex.some(e => e.id === id && !e.skip))); if (!P.ex || !X(P.ex)) P.ex = all.find(id => sessions().some(s => s.ex.some(e => e.id === id && !e.skip))) || all[0] || old[0]; if (!P.ex) return '<div class="card"><p>Add exercises in Settings first.</p></div>';
  const ex = X(P.ex), r = series(P.ex, P.metric, P.mode), N = r.N, og = (l, ids) => ids.length ? `<optgroup label="${l}">${ids.map(id => `<option value="${id}"${id === P.ex ? ' selected' : ''}>${esc(X(id).name)}</option>`).join('')}</optgroup>` : ''; CH = r; r.arr = r.arr.filter(a => a.pts.length); Promise.resolve().then(drawChart);
  const note = P.metric === 'n' ? `Your best set each session, converted to the weight you could do for ${N} reps. Reps you had left count too. Hollow dots are rough: more than 10 possible reps, or RPE under 7.` : P.metric === 'e' ? 'Estimated max from your best set, with the Epley formula. It’s a trend, not a tested max. Hollow dots are rough.' : 'Heaviest set each session, as logged. Reps aren’t counted.';
  const extra = [P.mode === 'r' ? 'Each machine starts at 0%, so different machines can share a chart.' : '', ex.bw ? (P.metric === 'w' ? 'This is added weight only.' : 'Bodyweight is included.') : '', r.pin ? 'Pin-position machines only show under Top weight.' : '', r.noBw ? 'Some sessions have no bodyweight. Log yours in Wellness to include them.' : '', r.hidden ? `Showing your 4 most recent machines. ${plural(r.hidden, 'older one')} left out.` : ''].filter(Boolean).join(' ');
  const rows = r.arr.flatMap(a => a.pts.map(p => ({ a, p }))).sort((a, b) => b.p.t - a.p.t);
  return `<label class="fl">Exercise<select class="in" data-c="pex">${og('Upper', C().days.upper)}${og('Lower', C().days.lower)}${og('No longer in your plan', old)}</select></label>${sgP('pm', P.metric, [['n', N + '-rep weight'], ['w', 'Top weight'], ['e', 'Est. max']])}<div class="gap"></div>${sgP('pv', P.mode, [['m', 'By machine'], ['r', 'Relative %']])}<div class="gap"></div>
  ${rows.length ? `<div class="card"><div class="lh2"><span>${P.mode === 'r' ? 'Change since the first session' : P.metric === 'w' && r.arr.every(a => isPin(a.m)) ? 'Pin position' : U()}</span></div><div class="fig" id="fig"></div><p class="ptx" id="pt" role="status">Tap a dot to see the real set.</p>${r.arr.map(progLine).join('')}<p class="meta">${note} ${extra}</p>
  <details class="how"><summary>Show as a table</summary><div class="tw"><table><thead><tr><th>Date</th><th>Machine</th><th>Set</th><th>${P.metric === 'w' ? 'Weight' : P.metric === 'e' ? 'Est. max' : N + '-rep'}</th></tr></thead><tbody>${rows.map(({ a, p }) => `<tr><td>${fS(p.t)}</td><td>${esc(a.name)}</td><td>${oneSet(p.x)}</td><td>${Math.round(p.raw * 10) / 10}${P.mode === 'r' ? ' (' + sgn(p.v) + ')' : ''}${p.rough ? ' rough' : ''}</td></tr>`).join('')}</tbody></table></div></details>
  <details class="how"><summary>Why it’s built this way</summary><p>The link between reps and weight is a curve, so the app only converts a few reps, to the middle of your range. ${srcBtn('nuzzo')}</p><p>People misjudge their reps left by about one, so small wiggles don’t mean much. ${srcBtn('halperin')}</p><p>Estimates get worse past 10 reps, which is why those dots are hollow. ${srcBtn('reynolds')} ${srcBtn('mayhew')}</p><p>Gains usually slow as you get more trained, so the last 4 weeks say more than the change since day one. <span class="meta"><b>Theory:</b> widely accepted, but no study was checked for this one.</span></p></details></div>`
    : `<div class="card"><p>${r.pin ? 'This machine logs pin positions, so it only shows under Top weight.' : r.noBw ? 'Log your bodyweight in Wellness to see this graph, or switch to Top weight.' : 'Log this exercise once and its graph starts here.'}</p></div>`}${guideCard(P.ex)}`;
}
const pSet = (k, b) => { P[k] = b.dataset.v; render(); $(`[data-a=${b.dataset.a}][data-v=${b.dataset.v}]`).focus({ preventScroll: true }); };
ACT.pm = b => pSet('metric', b); ACT.pv = b => pSet('mode', b); CHG.pex = t => { P.ex = t.value; P.sel = null; render(); $('[data-c=pex]').focus({ preventScroll: true }); };

// ---------------- exercise guide ----------------
const CONF = { tested: ['Tested directly', 'trials on this exercise, usually one or two small ones, so low to moderate certainty'], related: ['Related studies', 'trials on similar exercises, so low certainty'], theory: ['Theory', 'mechanics and common practice only, so very low certainty'] };
function guideCard(id) {
  const g = GUIDE[id], ex = X(id); if (!g) return '<div class="card"><p class="meta">There’s no guide card for exercises you add yourself. Nothing here is written without checking sources first.</p></div>'; const [l, d] = CONF[g.conf], ms = ex.bw ? [] : liveMach(ex);
  return `<details class="card gd" id="gd"${P.open ? ' open' : ''}><summary><span class="grow"><b>${esc(g.best)}</b><br><span class="meta">Exercise guide</span></span><span class="cf ${g.conf}">${l}</span>${ICON.down}</summary>
  <h3>Why</h3><p>${esc(g.why)}</p><h3>Best profile: ${esc(g.type.toLowerCase())}</h3><p>${esc(g.spot)}</p><button class="lnk" data-a="gd-how">How profiles work</button><h3>Setup</h3><p>${esc(g.setup)}</p>
  ${ms.length ? `<h3>Your machines</h3>${ms.map(m => `<button class="li tl" data-a="mset" data-m="${m.id}"><span class="grow">${esc(mLabel(m))}<br><span class="meta">${m.prof ? 'Heaviest ' + esc(PROF[m.prof].toLowerCase()) : 'Hold test not done'}</span></span>${ICON.chev}</button>`).join('')}` : ''}
  <p class="meta"><b>${l}:</b> ${d}. Setup cues without a study behind them are ordinary coaching practice.</p>${g.refs.length ? `<div class="srcs">${g.refs.map(srcBtn).join('')}</div>` : '<p class="meta">No sources: a search turned up no trial that answers this.</p>'}</details>`;
}
document.addEventListener('toggle', ev => { if (ev.target.id === 'gd') P.open = ev.target.open; }, true);
ACT['gd-how'] = () => openSheet('How profiles work', `<p>A machine’s resistance profile is where in the rep it feels heaviest.</p><div class="li b"><b>Descending:</b> heaviest when the muscle is stretched.</div><div class="li b"><b>Bell:</b> heaviest mid-rep.</div><div class="li b"><b>Ascending:</b> heaviest at the squeeze.</div><div class="li b"><b>Flat:</b> about even.</div><h3>How much does it matter?</h3><p>Probably not much. You’ll often hear that loading the stretch builds more muscle. Some single trials support it, but pooled results and a large trial found small or trivial differences. For most lifts, full reps with good effort are enough.</p>${['varovic', 'gschneidner', 'wolf23', 'nunes'].map(refBox).join('')}`);
