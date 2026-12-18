// Tagesauswertung Board – App: Zustand, Seiten-Rotation, Bedienung, Daten
import {agg, fdate} from './calc.js?v=20261218g';
import * as V from './views.js?v=20261218g';
import {api, all, login, logout, ensureTok, AuthError} from './sb.js?v=20261218g';
import {parseExcel, upload} from './import.js?v=20261218g';

const $ = id => document.getElementById(id);
const stage = $('stage');
// Seiten im Rundlauf (Adresse #… lässt sich direkt verlinken)
const SL = [['uebersicht','Übersicht'],['tachos','Tachos'],['kpi-G','Gesamt'],['kpi-FZ','FZ'],['kpi-RZ','RZ'],['kpi-AZ','AZ'],['kpi-AU','Auss.'],['kpi-M','Menge'],
  ['vergleich','Vergleich'],['anlage','KST'],['verlauf','Verlauf'],['kalender','Kalender'],['rechenweg','Rechenweg']];
const DUR = 20000;
const S = {per:'m', area:'31010', sv:'g', af:'G', day:'', from:'', vu:'q', vs:'', au:'q', m:'all', f:'G', u:'e', s:0, play:true, lt:true, kp:'G', ak:0, km:'tag', kmLock:false};
const C = {S, D:[], REF:null, MS:[], LAST:'', OWN:{}, OWNX:{}, CAT:[], HAS:{}, AREAS:[], ACT:[]};

C.U = () => S.f === 'G' ? 'e' : S.f === 'M' ? 'q' : S.u;
C.inM = r => S.m === 'all' || r.k === +S.m;
C.AK = () => S.m !== 'all' ? +S.m : (C.MS.includes(S.ak) ? S.ak : C.MS[0]);
function range() {
  const d = S.day;
  if (S.per === 'd') return r => r.t === d;
  if (S.per === 'm') return r => r.t.slice(0,7) === d.slice(0,7) && r.t <= d;
  if (S.per === 'r') return r => r.t >= S.from && r.t <= d;
  return r => r.t.slice(0,4) === d.slice(0,4) && r.t <= d;
}
const page = () => SL[S.s][0].split('-')[0];

// Nur die sichtbare Seite zeichnen – so laufen die Animationen bei jedem Wechsel neu
function draw() {
  if (!C.D.length) return;
  const R = range(), a = agg(C.D.filter(r => R(r) && C.inM(r)), C.REF);
  [...$('per').children].forEach(b => b.classList.toggle('on', b.dataset.v === S.per));
  $('from').hidden = $('bis').hidden = S.per !== 'r';
  if (S.per === 'r') { if (!S.from || S.from > S.day) S.from = S.day.slice(0,8) + '01'; $('from').value = S.from; }
  document.querySelectorAll('.ftabs').forEach(t => t.innerHTML = V.FAC.map(f => `<button data-f="${f.k}" class="${S.f === f.k ? 'on' : ''}">${f.n}</button>`).join(''));
  document.querySelectorAll('.unit button').forEach(b => { const fx = S.f === 'G' ? 'e' : S.f === 'M' ? 'q' : null; b.disabled = !!fx && fx !== b.dataset.u; b.classList.toggle('on', C.U() === b.dataset.u); });
  V.header(C, a); V.ticker(C, R); dots(V.status(C, a)); boardOwner();
  const p = page();
  if (p === 'uebersicht') { V.tiles(C, a); V.rank(C, R); V.pareto(C, a); }
  else if (p === 'tachos') V.gauges(C, a);
  else if (p === 'kpi') V.kpi(C, a, R);
  else if (p === 'anlage') V.anlage(C, R);
  else if (p === 'vergleich') V.vergleich(C, R);
  else if (p === 'verlauf') V.trend(C);
  else if (p === 'kalender') V.heat(C);
  else if (p === 'rechenweg') V.calc(C, a);
  try { localStorage.setItem('ta-board2', JSON.stringify({per:S.per, area:S.area, from:S.from, m:S.m, f:S.f, u:S.u, vu:S.vu, au:S.au, lt:S.lt})); } catch (e) {}
}

let t0 = performance.now();
function show(i, opt = {}) {
  const prev = S.s;
  S.s = (i + SL.length) % SL.length;
  const id = SL[S.s][0];
  if (id.startsWith('kpi-')) S.kp = id.slice(4);
  // Im Rundlauf zeigt die Anlagen-Seite jedes Mal die nächste KST
  if (id === 'anlage' && opt.auto) S.az = '';
  if (id === 'anlage' && opt.auto && S.m === 'all' && C.MS.length) { const j = C.MS.indexOf(S.ak); S.ak = C.MS[(j + 1) % C.MS.length]; }
  if (id.startsWith('kpi-')) { S.km = 'tag'; S.kmLock = false; }
  document.querySelectorAll('.sl').forEach(s => s.classList.toggle('on', s.id === id.split('-')[0]));
  t0 = performance.now();
  if (!opt.fromHash) try { history.replaceState(null, '', '#' + id); } catch (e) {}
  requestAnimationFrame(draw);
}
// Seitenleiste unten mit Ampelpunkt je Kennzahl (wie im KPI Cockpit)
let lastSt = {};
function dots(st) {
  if (st) lastSt = st;
  $('dots').innerHTML = SL.map(([sid, n], j) => { const k = sid.startsWith('kpi-') ? sid.slice(4) : null;
    return `<button class="bvd${j === S.s ? ' on' : ''}" data-i="${j}">${k ? `<i class="${lastSt[k] || 'none'}"></i>` : ''}${n}</button>`; }).join('');
}
// Board-Verantwortliche/r oben links wie im KPI Cockpit: Foto (oder Initialen), Name, Funktion, grüner Hinweis
const initials = n => n ? n.split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase() : '?';
function ownerOf(key) {
  const o = C.OWNX[key] || {}, cat = C.CAT.find(x => x.area === S.area), isHa = !cat && C.HAS[S.area];
  const name = o.name || (cat ? cat.owner : isHa ? C.HAS[S.area].lead : '') || '';
  const role = o.role || (cat ? cat.role : isHa ? 'Leitung ' + C.HAS[S.area].name : '') || '';
  return {name, role, photo: o.photo || ''};
}
function setAv(el, o) { el.innerHTML = o.photo ? `<img src="${o.photo}" alt="">` : initials(o.name); }
function boardOwner() {
  const key = 'board|' + S.area, o = ownerOf(key);
  $('bown').dataset.own = key;
  $('bownN').textContent = o.name || 'Verantwortliche Person festlegen';
  $('bownS').textContent = (o.role ? o.role + ' · ' : '') + 'Werk Lengerich';
  setAv($('bownAv'), o);
}
const go = id => { const i = SL.findIndex(s => s[0] === id); if (i >= 0) show(i); };
function loop(now) {
  const p = Math.min(1, (now - t0) / DUR);
  $('prog').style.width = (S.play ? p * 100 : 0) + '%';
  if (S.play && p >= 1) show(S.s + 1, {auto: true});
  // Auf KPI-Seiten wechselt das Diagramm nach der Hälfte der Zeit von „Je Tag“ zu „Je KST“
  const nw = new Date(), hh = nw.getHours();
  $('clock').textContent = nw.toLocaleTimeString('de-DE', {hour:'2-digit', minute:'2-digit'});
  $('shift').textContent = hh >= 6 && hh < 14 ? 'Frühschicht' : hh >= 14 && hh < 22 ? 'Spätschicht' : 'Nachtschicht';
  requestAnimationFrame(loop);
}
// Das Board füllt immer den ganzen Bildschirm (wie im KPI Cockpit): Höhe 1080, Breite passt sich an
function fit() {
  let sc = innerHeight / 1080, w = innerWidth / sc, h = 1080;
  if (w < 1760) { sc = innerWidth / 1760; w = 1760; h = innerHeight / sc; }
  window.__sc = sc;
  stage.style.width = w + 'px'; stage.style.height = h + 'px';
  stage.style.transform = `scale(${sc})`;
}
const hold = () => { t0 = performance.now(); };
function setPlay(p) { S.play = p; $('play').textContent = p ? '⏸' : '▶'; $('play').setAttribute('aria-label', p ? 'Rotation anhalten' : 'Rotation starten'); t0 = performance.now(); }
function setTheme(lt) {
  S.lt = lt; stage.classList.toggle('lt', lt);
  document.documentElement.style.colorScheme = lt ? 'light' : 'dark';
  document.body.style.background = lt ? '#f4f8fb' : '#041426';
  $('theme').textContent = lt ? '🌙' : '☀';
}

// Bedienung
stage.addEventListener('click', e => {
  const af = e.target.closest('[data-af]');
  if (af) { S.af = af.dataset.af; setPlay(false); draw(); return; }
  const sv = e.target.closest('#kpiSide [data-sv]');
  if (sv) { S.sv = sv.dataset.sv; setPlay(false); draw(); return; }
  const vs = e.target.closest('th[data-vs]');
  if (vs) { S.vs = S.vs === vs.dataset.vs ? '' : vs.dataset.vs; setPlay(false); draw(); return; }
  const vu = e.target.closest('#vgTog button');
  if (vu) { S.vu = vu.dataset.vu; setPlay(false); draw(); return; }
  const au = e.target.closest('#anlTog button');
  if (au) { S.au = au.dataset.au; setPlay(false); draw(); return; }
  const km = e.target.closest('#kpiTog button');
  if (km) { S.km = km.dataset.km; S.kmLock = true; setPlay(false); draw(); return; }
  const azx = e.target.closest('[data-azx]');
  if (azx) { S.az = ''; draw(); return; }
  const azn = e.target.closest('[data-azn]');
  if (azn) { S.az = azn.dataset.azn; draw(); return; }
  const akp = e.target.closest('[data-akpi]');
  if (akp) { S.az = akp.dataset.akpi; setPlay(false); draw(); return; }
  const own = e.target.closest('[data-own]');
  if (own) { openOwner(own.dataset.own); return; }
  const g = e.target.closest('[data-go]');
  if (g) { setPlay(false); if (g.dataset.ak) S.ak = +g.dataset.ak; go(g.dataset.go); return; }
  const b = e.target.closest('.ftabs [data-f]');
  if (b) { S.f = b.dataset.f; hold(); draw(); return; }
  const u = e.target.closest('.unit button');
  if (u && !u.disabled) { S.u = u.dataset.u; hold(); draw(); return; }
  const c = e.target.closest('.hm .c');
  if (c) { S.day = c.dataset.t; S.ak = +c.dataset.k; S.per = 'd'; $('day').value = S.day; setPlay(false); go('anlage'); return; }
  const ak = e.target.closest('[data-ak]');
  if (ak) { S.ak = +ak.dataset.ak; setPlay(false); if (S.m !== 'all' && page() !== 'anlage') { S.m = String(S.ak); $('mach').value = S.m; } if (page() === 'anlage' && S.m !== 'all') { S.m = String(S.ak); $('mach').value = S.m; } go('anlage'); return; }
  const tb = e.target.closest('.tb');
  if (tb) { const t = tb.dataset.t;
    if (t.length === 7) { const l = C.D.filter(r => r.t.slice(0,7) === t).map(r => r.t).sort().pop(); if (l) { S.day = l; S.per = 'm'; } }
    else { S.day = t; S.per = 'd'; }
    $('day').value = S.day; setPlay(false); draw(); return; }
  const d = e.target.closest('.bvd');
  if (d) { setPlay(false); show(+d.dataset.i); }
});
// Auswahl oben auf den Seiten (Kennzahl, Ansicht, KST)
stage.addEventListener('change', e => {
  const t = e.target; if (!t.matches('select')) return;
  setPlay(false);
  if (t.id === 'fK') go('kpi-' + t.value);
  else if (t.id === 'fM') { S.m = t.value; if (S.m !== 'all') S.ak = +S.m; $('mach').value = S.m; draw(); }
  else if (t.id === 'aK') { S.ak = +t.value; if (S.m !== 'all') { S.m = t.value; $('mach').value = S.m; } draw(); }
});
stage.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role=button]')) { e.preventDefault(); e.target.click(); } });
$('prev').onclick = () => { setPlay(false); show(S.s - 1); };
$('next').onclick = () => { setPlay(false); show(S.s + 1); };
$('play').onclick = () => setPlay(!S.play);
$('per').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { S.per = b.dataset.v; hold(); draw(); } });
$('from').addEventListener('change', e => { if (e.target.value) { S.from = e.target.value > S.day ? S.day : e.target.value; setPlay(false); draw(); } });
$('day').addEventListener('change', e => { if (e.target.value) { S.day = e.target.value > C.LAST ? C.LAST : e.target.value; hold(); draw(); } });
// Bereichsauswahl: Hauptabteilungen mit ihren Abteilungen
function openPicker() {
  setPlay(false);
  const has = new Set(C.AREAS.map(m => m.area)), meta = Object.fromEntries(C.AREAS.map(m => [m.area, m]));
  const groups = Object.keys(C.HAS);
  $('apkG').innerHTML = groups.map(g => { const H = C.HAS[g], list = C.CAT.filter(x => x.ha === g), n = list.filter(x => has.has(x.area)).length;
    return `<div class="apc"><button class="aph${S.area === g ? ' on' : ''}" data-area="${g}" ${n ? '' : 'disabled'}><span class="hc">${g}</span><span><b>${H.name}</b><small>Leitung ${H.lead || '–'} · ${n} von ${list.length} Abteilungen mit Daten</small></span><i>Alle ansehen ›</i></button>
      ${list.map(x => `<button class="apr${S.area === x.area ? ' on' : ''}${has.has(x.area) ? '' : ' no'}" data-area="${x.area}"><span class="an">${x.area}</span><span><b>${x.name}</b><small>${x.betrieb || ''}${x.owner ? ' · ' + x.owner : ''}</small></span><em>${has.has(x.area) ? 'Daten bis ' + fdate(meta[x.area].last_day) : 'noch keine Daten'}</em></button>`).join('')}</div>`; }).join('');
  $('apk').hidden = false;
}
$('areaBtn').onclick = $('areaBtn2').onclick = openPicker;
$('apkX').onclick = () => { $('apk').hidden = true; };
$('apkG').addEventListener('click', e => { const b = e.target.closest('[data-area]'); if (!b || b.disabled) return;
  if (b.classList.contains('no')) { $('apk').hidden = true; $('impOpen').click(); $('impStep').textContent = `Für ${b.dataset.area} gibt es noch keine Daten: bitte die Tagesauswertung dieser Abteilung vom Laufwerk wählen.`; return; }
  S.area = b.dataset.area; S.m = 'all'; $('apk').hidden = true; load(); });
$('mach').addEventListener('change', e => { S.m = e.target.value; if (S.m !== 'all') S.ak = +S.m; hold(); draw(); });
$('theme').onclick = () => { setTheme(!S.lt); draw(); };
$('fs').onclick = () => { try { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}); } catch (e) {} };
addEventListener('keydown', e => {
  if (e.key === 'Escape' && S.az && page() === 'anlage') { S.az = ''; draw(); return; }
  if (e.target.matches('input,select') || !$('ownDlg').hidden || !$('imp').hidden || !$('apk').hidden) return;
  if (e.key === 'ArrowRight') { setPlay(false); show(S.s + 1); }
  if (e.key === 'ArrowLeft') { setPlay(false); show(S.s - 1); }
});
addEventListener('hashchange', () => { const i = SL.findIndex(s => '#' + s[0] === location.hash); if (i >= 0 && i !== S.s) { setPlay(false); show(i, {fromHash: true}); } });
let rz = 0;
const ro = new ResizeObserver(() => { fit(); clearTimeout(rz); rz = setTimeout(draw, 150); });
ro.observe(document.body);
fit();

// Verantwortliche Personen (je Kennzahl und je KST)
let ownKey = '', ownPhoto = '';
$('ownPh').addEventListener('change', e => { const f = e.target.files[0]; if (!f) return; const img = new Image(); img.onload = () => { const cv = document.createElement('canvas'), z = 180, m = Math.min(img.width, img.height); cv.width = cv.height = z; cv.getContext('2d').drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, z, z); ownPhoto = cv.toDataURL('image/jpeg', .82); setAv($('ownAv'), {photo: ownPhoto}); URL.revokeObjectURL(img.src); }; img.src = URL.createObjectURL(f); e.target.value = ''; });
$('ownPhX').onclick = () => { ownPhoto = ''; setAv($('ownAv'), {name: $('ownName').value}); };
function openOwner(k) {
  ownKey = k; const [sc, key] = k.split('|');
  $('ownT').textContent = sc === 'kpi' ? `Verantwortlich für ${V.F(key.split('|').pop()).title}` : sc === 'board' ? 'Verantwortlich für dieses Board' : `Verantwortlich für KST ${key}`;
  $('ownP').textContent = sc === 'kpi' ? 'Wer kümmert sich um diese Kennzahl? Der Name erscheint auf dem Board für alle.' : sc === 'board' ? `Wer ist für das Board ${C.AREAN || ''} verantwortlich? Der Name erscheint oben links für alle.` : 'Wer ist für diese Anlage verantwortlich? Der Name erscheint auf dem Board für alle.';
  const ox = sc === 'board' ? ownerOf(k) : {name: C.OWN[k] || '', role: (C.OWNX[k] || {}).role || '', photo: (C.OWNX[k] || {}).photo || ''};
  $('ownName').value = ox.name; $('ownRole').value = ox.role; ownPhoto = ox.photo; setAv($('ownAv'), ox); $('ownErr').textContent = '';
  $('ownRoleL').hidden = $('ownPhL').hidden = sc !== 'board';
  setPlay(false); $('ownDlg').hidden = false; setTimeout(() => $('ownName').focus(), 50);
}
$('ownX').onclick = () => { $('ownDlg').hidden = true; };
$('ownForm').addEventListener('submit', async e => {
  e.preventDefault();
  const [sc, key] = ownKey.split('|'), name = $('ownName').value.trim();
  $('ownSave').disabled = true;
  try {
    const role = sc === 'board' ? $('ownRole').value.trim() || null : null, photo = sc === 'board' ? ownPhoto || null : null;
    await api('/rest/v1/ta_owner', {m: 'POST', b: [{location: 'LEN', scope: sc, key, name: name || null, role, photo, updated_at: new Date().toISOString()}], h: {Prefer: 'resolution=merge-duplicates,return=minimal'}});
    if (name) C.OWN[ownKey] = name; else delete C.OWN[ownKey];
    C.OWNX[ownKey] = {name, role, photo};
    $('ownDlg').hidden = true; draw();
  } catch (err) {
    $('ownErr').textContent = err instanceof AuthError ? 'Bitte neu anmelden.' : /row-level security|permission/i.test(err.message) ? 'Keine Berechtigung: nur Admins und Leiter können Verantwortliche festlegen.' : err.message;
  } finally { $('ownSave').disabled = false; }
});

// Daten aus der Datenbank laden (nur für angemeldete Nutzer)
function showLogin(msg) { $('login').hidden = false; $('loginErr').textContent = msg || ''; setTimeout(() => { const u = $('loginUser'); (u.value ? $('loginPw') : u).focus(); }, 50); }
let started = false;
async function load() {
  $('find').textContent = 'Daten werden geladen …';
  try {
    const [metas, cat] = await Promise.all([all('/rest/v1/ta_meta?select=*&location=eq.LEN&order=area'), all('/rest/v1/ta_area?select=*&location=eq.LEN&order=sort').catch(() => [])]);
    C.AREAS = metas; C.CAT = cat; C.HAS = {};
    for (const x of cat) if (!C.HAS[x.ha]) C.HAS[x.ha] = {name: x.ha_name, lead: x.ha_lead};
    const has = new Set(metas.map(m => m.area));
    const isHa = !!C.HAS[S.area];
    if (!isHa && metas.length && !has.has(S.area)) S.area = metas[0].area;
    const mine = cat.find(x => x.area === S.area);
    const inA = isHa ? cat.filter(x => x.ha === S.area && has.has(x.area)).map(x => x.area) : [S.area];
    C.AREAS_IN = inA; C.AHA = isHa ? S.area : mine ? mine.ha : 'LEN';
    C.AREAN = isHa ? C.HAS[S.area].name : (mine && mine.name) || (metas.find(m => m.area === S.area) || {}).area_name || S.area;
    const meta = metas.filter(m => inA.includes(m.area));
    const order = [...Object.keys(C.HAS), ...cat.map(x => x.area)].filter(x => C.HAS[x] ? cat.some(y => y.ha === x && has.has(y.area)) : has.has(x));
    $('areaN').textContent = `Bereich ${Math.max(1, order.indexOf(S.area) + 1)} von ${Math.max(1, order.length)}`;
    const ar = '&area=in.(' + inA.map(encodeURIComponent).join(',') + ')';
    const [daily, ref, own, act] = await Promise.all([
      all('/rest/v1/ta_daily?select=kst,day,m_s,m_i,fz_s,fz_i,rz_s,rz_i,auz_i,anf_s,anf_i,lfd_s,lfd_i,aus_s,aus_i,n_auf,pc&location=eq.LEN' + ar + '&order=day,kst'),
      all('/rest/v1/ta_ref?select=*&location=eq.LEN' + ar),
      all('/rest/v1/ta_owner?select=scope,key,name,role,photo&location=eq.LEN').catch(() => []),
      all('/rest/v1/ta_actions?select=kst,day,auftrag,problem,ursache,massnahme,verantwortlich,zieltermin,status&location=eq.LEN' + ar + '&order=day.desc,id.desc').catch(() => [])]);
    C.REF = {rate:{}, scrap:{}, az:{}, desc:{}};
    for (const r of ref) { C.REF.rate[r.kst] = +r.rate; C.REF.scrap[r.kst] = +r.scrap; C.REF.az[r.kst] = [+r.az_plan, +r.gz_plan]; C.REF.desc[r.kst] = r.descr || ''; }
    C.OWN = {}; C.OWNX = {}; for (const o of own) { if (o.name) C.OWN[o.scope + '|' + o.key] = o.name; C.OWNX[o.scope + '|' + o.key] = o; }
    C.ACT = act;
    C.D = daily.filter(r => C.REF.rate[r.kst]).map(r => ({k: r.kst, t: r.day, ms: +r.m_s, mi: +r.m_i, fs: +r.fz_s, fi: +r.fz_i, rs: +r.rz_s, ri: +r.rz_i, zi: +r.auz_i,
      as: +r.anf_s, ai: +r.anf_i, ls: +r.lfd_s, li: +r.lfd_i, gs: +r.aus_s, gi: +r.aus_i, n: +r.n_auf, pc: r.pc || ''}));
    if (!C.D.length) { empty(); return; }
    C.LAST = meta.reduce((m, x) => x.last_day > m ? x.last_day : m, '') || C.D.reduce((m, r) => r.t > m ? r.t : m, '');
    C.MS = [...new Set(C.D.map(r => r.k))].sort((a, b) => a - b);
    $('mach').innerHTML = `<option value="all">Alle KST · ${C.AREAN}</option>` + C.MS.map(k => `<option value="${k}">KST ${k}</option>`).join('');
    if (S.m !== 'all' && !C.MS.includes(+S.m)) S.m = 'all';
    S.day = C.LAST; $('day').value = C.LAST; $('day').max = C.LAST; $('from').max = C.LAST;
    $('day').min = C.D.reduce((m, r) => r.t < m ? r.t : m, C.LAST);
    $('mach').value = S.m;
    $('stand').textContent = 'Daten vom ' + fdate(C.LAST);
    document.querySelector('main .empty')?.remove();
    if (!started) { started = true; const h = SL.findIndex(s => '#' + s[0] === location.hash); show(h >= 0 ? h : 0, {fromHash: h >= 0}); requestAnimationFrame(loop); }
    else show(S.s, {fromHash: true});
  } catch (e) {
    if (e instanceof AuthError) showLogin(e.message); else $('find').textContent = 'Daten konnten nicht geladen werden: ' + e.message;
  }
}
function empty() {
  $('find').textContent = 'Noch keine Daten vorhanden.';
  document.querySelectorAll('.sl').forEach(s => s.classList.remove('on'));
  if (!document.querySelector('main .empty')) document.querySelector('main').insertAdjacentHTML('beforeend', '<div class="empty"><div><b>Noch keine Daten</b>Unten rechts auf „⇪“ klicken und die Tagesauswertung vom Laufwerk einlesen.</div></div>');
}

try { const o = JSON.parse(localStorage.getItem('ta-board2') || 'null'); if (o) Object.assign(S, o); } catch (e) {}
try { $('loginUser').value = localStorage.getItem('pm_user') || ''; } catch (e) {}
$('today').textContent = new Date().toLocaleDateString('de-DE', {day:'2-digit', month:'2-digit', year:'numeric'});
setTheme(!!S.lt);

$('loginForm').addEventListener('submit', async e => {
  e.preventDefault();
  const us = $('loginUser').value.trim(), pw = $('loginPw').value; if (!us || !pw) return;
  $('loginBtn').disabled = true; $('loginErr').textContent = '';
  try { await login(us, pw); try { localStorage.setItem('pm_user', us); } catch (x) {} $('loginPw').value = ''; $('login').hidden = true; load(); }
  catch (err) { $('loginErr').textContent = err.status === 400 ? 'E-Mail/Benutzername oder Passwort ist falsch.' : 'Anmeldung nicht möglich: ' + err.message; }
  finally { $('loginBtn').disabled = false; }
});
$('logout').onclick = async () => { await logout(); location.reload(); };

// Excel importieren
let impFile = null;
const step = t => { $('impStep').textContent = t; };
function pick(f) { impFile = f || null; $('impName').textContent = f ? f.name + ' · ' + (f.size / 1048576).toFixed(1) + ' MB' : 'Datei auswählen oder hierher ziehen'; $('impGo').disabled = !f; $('impErr').textContent = ''; step(''); }
$('impOpen').onclick = () => { setPlay(false); pick(null); $('imp').hidden = false; };
$('impClose').onclick = () => { $('imp').hidden = true; };
$('impFile').addEventListener('change', e => pick(e.target.files[0]));
const drop = $('drop');
drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('on'); });
drop.addEventListener('dragleave', () => drop.classList.remove('on'));
drop.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('on'); pick(e.dataTransfer.files[0]); });
$('impGo').onclick = async () => {
  if (!impFile) return;
  $('impGo').disabled = true; $('impClose').disabled = true; $('impErr').textContent = '';
  try {
    if (!(await ensureTok())) throw new AuthError('Bitte anmelden.');
    const res = await parseExcel(impFile, step);
    await upload(res, step, impFile);
    S.area = String(res.area); S.m = 'all';
    step(`Fertig: ${res.daily.length} Tageswerte für ${new Set(res.daily.map(d => d.kst)).size} KST und ${res.actions.length} Bemerkungen übernommen, Datenstand ${fdate(res.last)}.` + (res.missing.length ? ` Ohne Preise und daher ausgelassen: KST ${res.missing.join(', ')}.` : ''));
    await load();
  } catch (e) {
    $('impErr').textContent = e instanceof AuthError ? 'Bitte zuerst anmelden.' : /row-level security|permission/i.test(e.message) ? 'Keine Berechtigung: Import ist nur für Admins und Leiter freigeschaltet.' : e.message;
    step('');
  } finally { $('impClose').disabled = false; $('impGo').disabled = !impFile; }
};

ensureTok().then(ok => { if (ok) load(); else showLogin(''); });
