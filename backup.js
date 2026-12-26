// Logbook: backup, restore, install note, offline use and updates.
'use strict';
const BLAST = 'logbook.lastBackup', BSNOOZE = 'logbook.backupLater', BUNDO = 'logbook.beforeRestore';
const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, lsSet = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); return true; } catch (e) { return false; } };
const lastBackup = () => { const t = +lsGet(BLAST); return t > 0 && t <= now() + 864e5 ? t : 0; };
const daysAgo = t => { const d = Math.round((pY(today()) - pY(ymd(new Date(t)))) / 864e5); return d < 1 ? 'today' : d === 1 ? 'yesterday' : d + ' days ago'; };
// The locker card, a waiting AI request and other small keys live outside S, so they never end up in here.
const backupObj = photos => ({ app: 'logbook', format: 1, saved: new Date().toISOString(), data: S, photos });

// ---------------- Train page notes ----------------
const inFrame = () => { try { return window.top !== window; } catch (e) { return true; } };
const installed = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
function topNote() {
  if (navigator.standalone === false && !installed() && !inFrame()) return '<div class="note"><span class="grow"><b>Install before you log.</b> In Safari, tap Share, then Add to Home Screen, and open Logbook from its icon. What you log here in Safari won’t be there.</span></div>';
  const ss = sessions(); if (!ss.length || S.draft) return ''; const since = Math.max(lastBackup(), ss[ss.length - 1].start);
  if (now() - since < 7 * 864e5 || lsGet(BSNOOZE) === today()) return '';
  return `<div class="note"><span class="grow"><b>Back up your log.</b> ${lastBackup() ? 'Last backup: ' + daysAgo(lastBackup()) + '.' : 'You haven’t made a backup yet.'}</span><button class="lnk" data-a="backup">Back up</button><button class="ib" data-a="backup-later" aria-label="Remind me tomorrow">${ICON.x}</button></div>`;
}
ACT['backup-later'] = () => { lsSet(BSNOOZE, today()); render(); };

// ---------------- save ----------------
function backupCard() {
  return `<div class="card"><h2>Your data</h2><p>It’s saved only on this phone. ${lastBackup() ? 'Last backup: ' + daysAgo(lastBackup()) + '.' : '<b>No backup yet.</b>'}</p><button class="btn primary wide" data-a="backup">Save backup</button><button class="btn wide" data-a="restore">Restore a backup</button>${lsGet(BUNDO) ? '<button class="btn wide" data-a="undo-restore">Undo the last restore</button>' : ''}<p class="meta">A backup holds everything, including photos, labs and your journal, and it isn’t encrypted. Keep it somewhere private. Locker details are never in it. Nothing leaves this phone unless you save or copy it.</p></div>`;
}
let BF = null;
// Two steps on purpose: iPhone only opens the share sheet straight after a tap, so the file has to be ready first.
ACT.backup = async () => {
  BF = null; openSheet('Save backup', '<p id="bkS" role="status">Getting your backup ready…</p><div id="bkB"></div>'); let photos = [], bad = false; try { photos = ((await phDb('readonly', s => s.getAll())) || []).map(cPhoto).filter(Boolean); } catch (e) { bad = true; }
  const text = JSON.stringify(backupObj(photos)); if (!$('#bkS')) return; const name = 'logbook-backup-' + today(); BF = { text, name };
  $('#bkS').textContent = `${plural(sessions().length, 'workout')}, ${plural(photos.length, 'photo')} and everything else, ${text.length < 1e6 ? Math.max(1, Math.round(text.length / 1024)) + ' KB' : (text.length / 1048576).toFixed(1) + ' MB'}.${bad ? ' Your photos couldn’t be read, so they are not in this backup.' : ''}`;
  $('#bkB').innerHTML = '<button class="btn primary wide" data-a="bk-file">Save the file</button><button class="btn wide" data-a="bk-copy">Copy as text instead</button><p class="meta">On iPhone, choose Save to Files, then iCloud Drive or another folder outside this app.</p>';
};
const backedUp = () => { lsSet(BLAST, String(now())); closeSheet(); render(); toast('Backup saved'); };
ACT['bk-file'] = async () => {
  if (!BF) return; let f = null; for (const [ext, type] of [['json', 'application/json'], ['txt', 'text/plain']]) { const x = new File([BF.text], `${BF.name}.${ext}`, { type }); try { if (navigator.canShare && navigator.canShare({ files: [x] })) { f = x; break; } } catch (e) { } }
  if (f) { try { await navigator.share({ files: [f] }); backedUp(); return; } catch (e) { if (e && e.name === 'AbortError') { toast('Not saved. Nothing was backed up.'); return; } } }
  if (inFrame()) { toast('File saving is blocked in this preview. Use Copy as text.'); return; }
  const a = document.createElement('a'), url = URL.createObjectURL(new Blob([BF.text], { type: 'application/json' })); a.href = url; a.download = BF.name + '.json'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 6e4); $('#bkB').innerHTML = '<p>Check that the file is in your downloads.</p><button class="btn primary wide" data-a="bk-ok">It’s there</button><button class="btn wide" data-a="close">It isn’t</button>';
};
ACT['bk-ok'] = backedUp;
ACT['bk-copy'] = async () => { if (!BF) return; try { await navigator.clipboard.writeText(BF.text); $('#bkB').innerHTML = '<p><b>Copied, but not saved yet.</b> Paste it somewhere safe, such as a note, and check the end came through: it finishes with <b>]}</b></p><button class="btn primary wide" data-a="bk-ok">I’ve pasted it</button><button class="btn wide" data-a="close">Not yet</button>'; } catch (e) { toast('Copying was blocked. Save the file instead.'); } };

// ---------------- restore ----------------
let RS = null;
ACT.restore = () => openSheet('Restore a backup', '<button class="btn primary wide" data-a="rs-pick">Choose a file</button><input type="file" id="rsF" data-c="rsfile" aria-label="Choose a backup file" hidden><label class="fl">Or paste backup text<textarea class="in" id="rsT" data-in="rs" placeholder="Paste the whole backup"></textarea></label><p class="err" id="rsE" role="alert" hidden></p><button class="btn wide" data-a="rs-check">Check pasted backup</button><p class="meta">You’ll see what’s in it before anything changes.</p>');
ACT['rs-pick'] = () => $('#rsF').click(); INP.rs = () => { $('#rsE').hidden = true; };
const rsErr = m => { const e = $('#rsE'); if (e) { e.textContent = m; e.hidden = false; } };
CHG.rsfile = async t => { const f = t.files && t.files[0]; t.value = ''; if (!f) return; let s = ''; try { s = await f.text(); } catch (e) { rsErr('That file couldn’t be opened.'); return; } rsCheck(s); };
ACT['rs-check'] = () => rsCheck($('#rsT').value);
function rsCheck(s) {
  let d = null; s = s.trim(); if (!s) { rsErr('Paste your backup first.'); return; } try { d = JSON.parse(s); } catch (e) { rsErr('That isn’t a complete backup. The end may be cut off.'); return; }
  if (!isO(d) || d.app !== 'logbook' || !isO(d.data) || !isO(d.data.config)) { rsErr('That isn’t a Logbook backup.'); return; } if (d.format !== 1) { rsErr('That backup is from a newer version. Update the app first.'); return; }
  let st; try { st = readState(d.data); } catch (e) { rsErr('That backup is damaged and can’t be read.'); return; } const live = k => Object.values(st[k] || {}).filter(x => !x.deleted), ss = live('sessions').filter(x => x.end), photos = (Array.isArray(d.photos) ? d.photos : []).map(cPhoto).filter(Boolean), when = Date.parse(d.saved), mine = sessions().length; RS = { st, photos };
  const lost = (isO(d.data.sessions) ? Object.values(d.data.sessions).filter(x => isO(x) && !x.deleted).length : 0) - live('sessions').length;
  openSheet('Restore this backup?', `<p>${isNaN(when) ? '' : `Saved ${fD(when)}, ${new Date(when).getFullYear()}. `}It has <b>${plural(ss.length, 'workout')}</b>, ${plural(live('bw').length, 'weigh-in')}, ${plural(live('cardio').length, 'cardio session')}, ${plural(live('journal').length, 'journal entry').replace('entrys', 'entries')}, ${plural(live('labs').length, 'lab report')} and ${plural(photos.length, 'photo')}.</p>${lost > 0 ? `<p class="err">${plural(lost, 'workout')} in it can’t be read and will be left out.</p>` : ''}<p>${mine || S.draft ? `<b>This replaces what’s on this phone now</b> (${plural(mine, 'workout')}${S.draft ? ' and the one in progress' : ''}). You can undo it from Settings afterwards.` : 'There are no workouts on this phone yet.'} Photos already here are kept, and the backup’s are added.</p><button class="btn primary wide" data-a="rs-go">Restore</button><button class="btn wide" data-a="close">Cancel</button>`);
}
const afterRestore = () => { SEL = null; TAB = 'train'; P.ex = null; LSEL = null; PH = null; closeSheet(); render(); };
ACT['rs-go'] = async () => {
  if (!RS) return; const { st, photos } = RS; RS = null; const hadData = sessions().length || S.draft || Object.keys(CLEAN).some(k => items(k).length);
  if (hadData && !lsSet(BUNDO, JSON.stringify(S))) { openSheet('Couldn’t make a safety copy', '<p>There isn’t enough room to keep an undo copy, so nothing was changed. Save a backup of what’s here first, then clear some space and try again.</p><button class="btn primary wide" data-a="backup">Save backup</button>'); return; } if (!hadData) lsSet(BUNDO, null);
  const prev = S; S = st; saveFailed = true; save(); if (saveFailed) { S = prev; save(); toast('Couldn’t save the restored data, so nothing changed'); return; } let ok = true; if (photos.length) try { await phDb('readwrite', s => { let q; photos.forEach(p => { q = s.put(p); }); return q; }); } catch (e) { ok = false; }
  afterRestore(); toast(ok ? 'Backup restored' : 'Restored, but the photos couldn’t be saved');
};
ACT['undo-restore'] = () => ask('Undo the last restore?', 'Your log goes back to how it was just before. Anything logged since then is lost. Photos stay.', 'Undo restore', () => { try { S = readState(JSON.parse(lsGet(BUNDO))); } catch (e) { toast('The safety copy couldn’t be read'); return; } save(); lsSet(BUNDO, null); afterRestore(); toast('Restore undone'); });

// ---------------- offline use and updates ----------------
let shownAt = now(), checkedAt = now(), REG = null, reloading = false;
const busy = () => { const a = document.activeElement; return !!W || !$('#sw').hidden || (!!a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)); };
const goNew = w => { reloading = true; w.postMessage('update-now'); };
function newVersion(w) { // reload by itself only if the app was just opened and nothing is in progress
  if (now() - shownAt < 1e4 && !busy()) { goNew(w); return; } if ($('#upd')) return;
  const b = document.createElement('button'); b.id = 'upd'; b.className = 'upd'; b.textContent = 'New version ready · Tap to update'; b.onclick = () => { if (W && WM === 'edit' && W.dirty) { toast('Save or close this workout first'); return; } save(); goNew(w); }; document.body.append(b);
}
if ('serviceWorker' in navigator && !inFrame() && /^https?:$/.test(location.protocol)) {
  addEventListener('load', async () => {
    try { REG = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }); } catch (e) { return; }
    const watch = w => { if (w) w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) newVersion(w); }); };
    if (REG.waiting && navigator.serviceWorker.controller) newVersion(REG.waiting); watch(REG.installing); REG.addEventListener('updatefound', () => watch(REG.installing));
  });
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (reloading) location.reload(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) return; shownAt = now(); if (!REG) return; if (REG.waiting) { newVersion(REG.waiting); return; } if (now() - checkedAt > 3e4) { checkedAt = now(); REG.update().catch(() => { }); } });
}
if (installed() && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { });
