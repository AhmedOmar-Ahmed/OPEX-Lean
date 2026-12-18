// Excel importieren: "Tagesauswertung – 31010 Blasfolie.xlsm" vom Laufwerk einlesen,
// je KST und Tag zusammenfassen und in die Datenbank schreiben.
// Gelesen werden nur die gespeicherten Ergebnisse der Excel-Formeln (Datei vorher in Excel speichern).
import {api} from './sb.js?v=20261218c';

const LIB = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
const SHEETS = ['Ampel & Allg. Daten', 'Aufträge', 'Stundensätze', 'Ausschussbewertung', 'Plandaten (BI)'];
// Spalten im Blatt "Aufträge" (Kopfzeile 6) → Feld in der Datenbank
const COLS = {'Datum':'day', 'ArbPl. Ist':'kst', 'Anz. Aufträge':'n_auf', 'Menge S1':'m_s', 'Menge Ist':'m_i', 'FZ S1':'fz_s', 'FZ Ist':'fz_i',
  'RZ S1':'rz_s', 'RZ Ist':'rz_i', 'AUZ Ist':'auz_i', 'Anfahraus. S1':'anf_s', 'Anfahraus. Ist':'anf_i', 'Aus.lfd S1':'lfd_s', 'Aus.lfd Ist':'lfd_i',
  'Aus.Ges. S1':'aus_s', 'Aus.Ges. Ist':'aus_i', 'Problem':'problem'};
// Bemerkungen je Auftrag (für „Bemerkungen & Maßnahmen“)
const ACOLS = {'Auftrag':'auftrag', 'Ursache':'ursache', 'Maßnahmen':'massnahme', 'Verantwortlicher':'verantwortlich', 'Zieltermin':'zieltermin', 'Status':'status'};
const NUM = ['n_auf','m_s','m_i','fz_s','fz_i','rz_s','rz_i','auz_i','anf_s','anf_i','lfd_s','lfd_i','aus_s','aus_i'];

function loadLib() {
  if (window.XLSX) return Promise.resolve(window.XLSX);
  return new Promise((ok, no) => { const s = document.createElement('script'); s.src = window.TA_XLSX_SRC || LIB; s.onload = () => ok(window.XLSX); s.onerror = () => no(new Error('Excel-Leser konnte nicht geladen werden.')); document.head.appendChild(s); });
}
const norm = s => String(s ?? '').replace(/\s+/g, ' ').trim();
const num = v => typeof v === 'number' && isFinite(v) ? v : (typeof v === 'string' && v.trim() !== '' && !isNaN(+v.replace(',', '.')) ? +v.replace(',', '.') : 0);
function serialToISO(v) {
  if (v instanceof Date) return new Date(Date.UTC(v.getFullYear(), v.getMonth(), v.getDate())).toISOString().slice(0, 10);
  if (typeof v !== 'number' || v < 20000 || v > 80000) return null;
  return new Date(Date.UTC(1899, 11, 30) + Math.round(v) * 86400000).toISOString().slice(0, 10);
}
function cat(p) {
  if (typeof p !== 'string' || !p.trim()) return null;
  p = p.toLowerCase(); let o = '';
  for (const [k, l] of [['prod','P'], ['elektr','E'], ['mech','M'], ['buchung','B'], ['techn','M']]) if (p.includes(k) && !o.includes(l)) o += l;
  return o || 'S';
}

// Excel lesen → {area, ref:[…], daily:[…], last}
export async function parseExcel(file, step) {
  step('Excel-Leser wird geladen …');
  const XLSX = await loadLib();
  step(`Datei wird gelesen (${(file.size / 1048576).toFixed(1)} MB) …`);
  const buf = await file.arrayBuffer();
  await new Promise(r => setTimeout(r, 30));
  step('Blätter werden ausgewertet – das dauert bei großen Dateien bis zu einer Minute …');
  await new Promise(r => setTimeout(r, 30));
  const wb = XLSX.read(buf, {type: 'array', sheets: SHEETS, cellFormula: false, cellHTML: false, cellText: false, cellStyles: false, cellDates: false});
  const rows = n => { const ws = wb.Sheets[n]; if (!ws) throw new Error(`Blatt „${n}“ fehlt in der Datei.`); return XLSX.utils.sheet_to_json(ws, {header: 1, raw: true, defval: null, blankrows: true}); };

  const allg = rows('Ampel & Allg. Daten');
  const area = num(allg[13]?.[1]), areaName = norm(allg[13]?.[2]);
  if (!area) throw new Error('In der Datei steht keine Abteilung (Blatt „Ampel & Allg. Daten“, Zelle B14).');

  step('Preise werden gelesen …');
  const ref = {};
  for (const r of rows('Stundensätze')) { const k = num(r[9]); if (k > 1000 && k < 10000 && num(r[14])) ref[k] = {kst: k, rate: num(r[14]), descr: norm(r[10])}; }
  const scrap = {};
  for (const r of rows('Ausschussbewertung')) { const k = num(r[1]); if (k > 1000 && k < 10000 && num(r[4])) scrap[k] = num(r[4]); }
  const plan = {};
  for (const r of rows('Plandaten (BI)')) { const k = num(r[0]); if (k > 1000 && k < 10000 && num(r[9])) plan[k] = [num(r[6]), num(r[9])]; }

  step('Aufträge werden zusammengefasst …');
  const A = rows('Aufträge'), head = (A[5] || []).map(norm), ix = {};
  for (const [h, f] of Object.entries(COLS)) { const i = head.indexOf(h); if (i < 0) throw new Error(`Spalte „${h}“ fehlt im Blatt „Aufträge“.`); ix[f] = i; }
  const ia = {}; for (const [h, f] of Object.entries(ACOLS)) ia[f] = head.indexOf(h);
  const txt = (r, i) => i >= 0 && r[i] != null && String(r[i]).trim() ? String(r[i]).trim() : null;
  const actions = [];
  const g = new Map();
  for (const r of A.slice(6)) {
    const day = serialToISO(r[ix.day]), kst = num(r[ix.kst]);
    if (!day || !kst) continue;
    const key = kst + '|' + day;
    let o = g.get(key);
    if (!o) { o = {location: 'LEN', area: String(area), kst, day, pc: ''}; for (const f of NUM) o[f] = 0; g.set(key, o); }
    for (const f of NUM) o[f] += num(r[ix[f]]);
    const c = cat(r[ix.problem]); if (c) o.pc += c;
    const a = {location: 'LEN', area: String(area), kst, day, auftrag: txt(r, ia.auftrag), problem: txt(r, ix.problem), ursache: txt(r, ia.ursache), massnahme: txt(r, ia.massnahme),
      verantwortlich: txt(r, ia.verantwortlich), zieltermin: ia.zieltermin >= 0 ? serialToISO(r[ia.zieltermin]) : null, status: ia.status >= 0 && r[ia.status] !== null && r[ia.status] !== '' ? Math.round(num(r[ia.status])) : null};
    if (a.problem || a.ursache || a.massnahme) actions.push(a);
  }
  const daily = [...g.values()].map(o => { for (const f of NUM) o[f] = Math.round(o[f] * 100) / 100; o.n_auf = Math.round(o.n_auf); return o; });
  if (!daily.length) throw new Error('Im Blatt „Aufträge“ wurden keine Daten gefunden. Bitte die Datei in Excel öffnen, neu berechnen lassen und speichern.');
  const used = [...new Set(daily.map(d => d.kst))];
  const refRows = used.filter(k => ref[k] && plan[k] && scrap[k]).map(k => ({location: 'LEN', area: String(area), kst: k, rate: ref[k].rate, scrap: scrap[k], az_plan: plan[k][0], gz_plan: plan[k][1], descr: ref[k].descr}));
  const missing = used.filter(k => !(ref[k] && plan[k] && scrap[k]));
  const last = daily.reduce((m, d) => d.day > m ? d.day : m, '');
  const first = daily.reduce((m, d) => d.day < m ? d.day : m, last);
  return {area, areaName, ref: refRows, daily, actions, first, last, missing};
}

// In die Datenbank schreiben (vorhandene Tage werden überschrieben)
export async function upload(res, step, file) {
  const up = (t, rows) => api(`/rest/v1/${t}`, {m: 'POST', b: rows, h: {Prefer: 'resolution=merge-duplicates,return=minimal'}});
  step('Preise werden gespeichert …');
  if (res.ref.length) await up('ta_ref', res.ref);
  for (let i = 0; i < res.daily.length; i += 500) {
    step(`Tageswerte werden gespeichert … ${Math.min(i + 500, res.daily.length)} von ${res.daily.length}`);
    await up('ta_daily', res.daily.slice(i, i + 500));
  }
  step('Bemerkungen und Maßnahmen werden gespeichert …');
  await api(`/rest/v1/ta_actions?location=eq.LEN&area=eq.${res.area}&day=gte.${res.first}&day=lte.${res.last}`, {m: 'DELETE', h: {Prefer: 'return=minimal'}});
  for (let i = 0; i < res.actions.length; i += 500) await api('/rest/v1/ta_actions', {m: 'POST', b: res.actions.slice(i, i + 500), h: {Prefer: 'return=minimal'}});
  await up('ta_meta', [{location: 'LEN', area: String(res.area), area_name: res.areaName, last_day: res.last, source: file.name, updated_at: new Date().toISOString()}]);
}
