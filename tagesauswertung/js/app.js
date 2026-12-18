// Tagesauswertung Board – App: Zustand, Seiten-Rotation, Bedienung
import {agg, fdate} from './calc.js';
import {all, login, logout, ensureTok, AuthError} from './sb.js';
import {parseExcel, upload} from './import.js';
import * as V from './views.js';

const $ = id => document.getElementById(id);
const stage = $('stage');
const SL = [['uebersicht','Übersicht'],['tachos','Tachos'],['kst','KST-Diagramm'],['verlauf','Verlauf'],['kalender','Ampel-Kalender'],['rechenweg','Rechenweg']];
const DUR = 20000;                       // 20 s je Seite
const S = {per:'d', day:'', m:'all', f:'G', u:'e', s:0, play:true, lt:false};
const C = {S, D:[], REF:null, MS:[], LAST:''};

C.U = () => S.f === 'G' ? 'e' : S.f === 'M' ? 'q' : S.u;
C.inM = r => S.m === 'all' || r.k === +S.m;
function range() {
  const d = S.day;
  if (S.per === 'd') return r => r.t === d;
  if (S.per === 'm') return r => r.t.slice(0,7) === d.slice(0,7) && r.t <= d;
  return r => r.t.slice(0,4) === d.slice(0,4) && r.t <= d;
}

function draw() {
  const R = range(), a = agg(C.D.filter(r => R(r) && C.inM(r)), C.REF);
  [...$('per').children].forEach(b => b.classList.toggle('on', b.dataset.v === S.per));
  document.querySelectorAll('.ftabs').forEach(t => t.innerHTML = V.FAC.map(f => `<button data-f="${f.k}" class="${S.f === f.k ? 'on' : ''}">${f.n}</button>`).join(''));
  document.querySelectorAll('.unit button').forEach(b => { const fx = S.f === 'G' ? 'e' : S.f === 'M' ? 'q' : null; b.disabled = !!fx && fx !== b.dataset.u; b.classList.toggle('on', C.U() === b.dataset.u); });
  V.header(C, a); V.tiles(C, a); V.rank(C, R); V.pareto(C, a); V.gauges(C, a);
  V.kst(C, R); V.trend(C); V.heat(C); V.calc(C, a); V.ticker(C, R);
  try { localStorage.setItem('ta-board', JSON.stringify({per:S.per, m:S.m, f:S.f, u:S.u, lt:S.lt})); } catch (e) {}
}

// Seiten und Rotation (Adresse #uebersicht, #tachos … lässt sich direkt verlinken)
let t0 = performance.now();
function show(i, fromHash) {
  S.s = (i + SL.length) % SL.length;
  document.querySelectorAll('.sl').forEach(s => s.classList.toggle('on', s.id === SL[S.s][0]));
  $('dots').innerHTML = SL.map(([id, n], j) => `<button class="bvd${j === S.s ? ' on' : ''}" data-i="${j}">${n}</button>`).join('');
  t0 = performance.now();
  if (!fromHash) try { history.replaceState(null, '', '#' + SL[S.s][0]); } catch (e) {}
  if (C.D.length) requestAnimationFrame(() => { const R = range(); V.kst(C, R); V.trend(C); if (S.s === 1) V.gauges(C, agg(C.D.filter(r => R(r) && C.inM(r)), C.REF)); });
}
function loop(now) {
  const p = Math.min(1, (now - t0) / DUR);
  $('prog').style.width = (S.play ? p * 100 : 0) + '%';
  if (S.play && p >= 1) show(S.s + 1);
  $('clock').textContent = new Date().toLocaleTimeString('de-DE', {hour:'2-digit', minute:'2-digit'});
  requestAnimationFrame(loop);
}
function fit() {
  const sc = Math.min(innerWidth / 1920, innerHeight / 1080);
  stage.style.transform = `translate(${(innerWidth - 1920*sc) / 2}px,${(innerHeight - 1080*sc) / 2}px) scale(${sc})`;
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
  const b = e.target.closest('[data-f]');
  if (b && b.closest('.ftabs,.tiles,.gg')) { S.f = b.dataset.f; hold(); draw(); if (b.closest('.tiles,.gg')) { setPlay(false); show(5); } return; }
  const u = e.target.closest('.unit button');
  if (u && !u.disabled) { S.u = u.dataset.u; hold(); draw(); return; }
  const c = e.target.closest('.hm .c');
  if (c) { S.day = c.dataset.t; S.m = c.dataset.k; S.per = 'd'; $('day').value = S.day; $('mach').value = S.m; setPlay(false); draw(); show(0); return; }
  const k = e.target.closest('[data-k]');
  if (k) { S.m = S.m == k.dataset.k ? 'all' : k.dataset.k; $('mach').value = S.m; hold(); draw(); return; }
  const tb = e.target.closest('.tb');
  if (tb) { const t = tb.dataset.t;
    if (t.length === 7) { const l = C.D.filter(r => r.t.slice(0,7) === t).map(r => r.t).sort().pop(); if (l) { S.day = l; S.per = 'm'; } }
    else { S.day = t; S.per = 'd'; }
    $('day').value = S.day; setPlay(false); draw(); show(0); return; }
  const d = e.target.closest('.bvd');
  if (d) { setPlay(false); show(+d.dataset.i); }
});
stage.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role=button]')) { e.preventDefault(); e.target.click(); } });
$('prev').onclick = () => { setPlay(false); show(S.s - 1); };
$('next').onclick = () => { setPlay(false); show(S.s + 1); };
$('play').onclick = () => setPlay(!S.play);
$('per').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { S.per = b.dataset.v; hold(); draw(); } });
$('day').addEventListener('change', e => { if (e.target.value) { S.day = e.target.value > C.LAST ? C.LAST : e.target.value; hold(); draw(); } });
$('mach').addEventListener('change', e => { S.m = e.target.value; hold(); draw(); });
$('theme').onclick = () => { setTheme(!S.lt); draw(); };
$('fs').onclick = () => { try { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}); } catch (e) {} };
addEventListener('keydown', e => {
  if (e.target.matches('input,select')) return;
  if (e.key === 'ArrowRight') { setPlay(false); show(S.s + 1); }
  if (e.key === 'ArrowLeft') { setPlay(false); show(S.s - 1); }
});
addEventListener('hashchange', () => { const i = SL.findIndex(s => '#' + s[0] === location.hash); if (i >= 0 && i !== S.s) { setPlay(false); show(i, true); } });
const ro = new ResizeObserver(() => { fit(); if (C.D.length) { const R = range(); V.kst(C, R); V.trend(C); } });
ro.observe(document.body);
fit();

// Daten aus der Datenbank laden (nur für angemeldete Nutzer)
function showLogin(msg) { $('login').hidden = false; $('loginErr').textContent = msg || ''; setTimeout(() => { const u = $('loginUser'); (u.value ? $('loginPw') : u).focus(); }, 50); }
let started = false;
async function load() {
  $('find').textContent = 'Daten werden geladen …';
  try {
    const [daily, ref, meta] = await Promise.all([
      all('/rest/v1/ta_daily?select=kst,day,m_s,m_i,fz_s,fz_i,rz_s,rz_i,auz_i,anf_s,anf_i,lfd_s,lfd_i,aus_s,aus_i,n_auf,pc&location=eq.LEN&order=day,kst'),
      all('/rest/v1/ta_ref?select=*&location=eq.LEN'),
      all('/rest/v1/ta_meta?select=*&location=eq.LEN')]);
    C.REF = {rate:{}, scrap:{}, az:{}, desc:{}};
    for (const r of ref) { C.REF.rate[r.kst] = +r.rate; C.REF.scrap[r.kst] = +r.scrap; C.REF.az[r.kst] = [+r.az_plan, +r.gz_plan]; C.REF.desc[r.kst] = r.descr || ''; }
    C.D = daily.filter(r => C.REF.rate[r.kst]).map(r => ({k: r.kst, t: r.day, ms: +r.m_s, mi: +r.m_i, fs: +r.fz_s, fi: +r.fz_i, rs: +r.rz_s, ri: +r.rz_i, zi: +r.auz_i,
      as: +r.anf_s, ai: +r.anf_i, ls: +r.lfd_s, li: +r.lfd_i, gs: +r.aus_s, gi: +r.aus_i, n: +r.n_auf, pc: r.pc || ''}));
    if (!C.D.length) { empty(); return; }
    C.LAST = (meta[0] && meta[0].last_day) || C.D.reduce((m, r) => r.t > m ? r.t : m, '');
    C.MS = [...new Set(C.D.map(r => r.k))].sort((a, b) => a - b);
    $('mach').innerHTML = '<option value="all">Bereich 31010</option>' + C.MS.map(k => `<option value="${k}">KST ${k}</option>`).join('');
    if (S.m !== 'all' && !C.MS.includes(+S.m)) S.m = 'all';
    S.day = C.LAST; $('day').value = C.LAST; $('day').max = C.LAST;
    $('day').min = C.D.reduce((m, r) => r.t < m ? r.t : m, C.LAST);
    $('mach').value = S.m;
    $('stand').textContent = 'Datenstand ' + fdate(C.LAST);
    document.querySelector('main .empty')?.remove();
    draw();
    if (!started) { started = true; const h = SL.findIndex(s => '#' + s[0] === location.hash); show(h >= 0 ? h : 0, h >= 0); requestAnimationFrame(loop); }
    else show(S.s, true);
  } catch (e) {
    if (e instanceof AuthError) showLogin(e.message); else $('find').textContent = 'Daten konnten nicht geladen werden: ' + e.message;
  }
}
function empty() {
  $('find').textContent = 'Noch keine Daten vorhanden.';
  document.querySelectorAll('.sl').forEach(s => s.classList.remove('on'));
  if (!document.querySelector('main .empty')) document.querySelector('main').insertAdjacentHTML('beforeend', '<div class="empty"><div><b>Noch keine Daten</b>Unten rechts auf „⇪ Excel“ klicken und die Tagesauswertung vom Laufwerk einlesen.</div></div>');
}

try { const o = JSON.parse(localStorage.getItem('ta-board') || 'null'); if (o) Object.assign(S, o); } catch (e) {}
try { $('loginUser').value = localStorage.getItem('pm_user') || ''; } catch (e) {}
$('today').textContent = new Date().toLocaleDateString('de-DE', {weekday:'long', day:'2-digit', month:'long', year:'numeric'});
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
    step(`Fertig: ${res.daily.length} Tageswerte für ${new Set(res.daily.map(d => d.kst)).size} KST übernommen, Datenstand ${fdate(res.last)}.` + (res.missing.length ? ` Ohne Preise und daher ausgelassen: KST ${res.missing.join(', ')}.` : ''));
    await load();
  } catch (e) {
    $('impErr').textContent = e instanceof AuthError ? 'Bitte zuerst anmelden.' : /row-level security|permission/i.test(e.message) ? 'Keine Berechtigung: Import ist nur für Admins und Leiter freigeschaltet.' : e.message;
    step('');
  } finally { $('impClose').disabled = false; $('impGo').disabled = !impFile; }
};

ensureTok().then(ok => { if (ok) load(); else showLogin(''); });
