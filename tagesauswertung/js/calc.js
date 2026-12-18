// Rechenlogik der Tagesauswertung – identisch zur Excel-Datei
// FZ/RZ/AZ: Stunden × Grenzkosten (Stundensätze, Spalte O)
// Auss.:    kg × Ausschusskosten (Ausschussbewertung, Spalte E)
// AZ Plan:  AZ-Anteil (Plandaten BI: AZ Plan ÷ GZ Plan) × (FZ Ist + RZ Ist + AUZ Ist)
// Abw. [%] = Soll ÷ Ist · [€] = Soll − Ist

export const FIELDS = ['n','ms','mi','fs','fi','rs','ri','zi','as','ai','ls','li','gs','gi'];

export function agg(rows, REF) {
  const a = {rows: rows.length, zp: 0, FZs:0, FZi:0, RZs:0, RZi:0, AZs:0, AZi:0, AUs:0, AUi:0};
  for (const f of FIELDS) a[f] = 0;
  for (const r of rows) {
    const R = REF.rate[r.k], K = REF.scrap[r.k], z = REF.az[r.k];
    for (const f of FIELDS) a[f] += r[f];
    const zp = z[0] / z[1] * (r.fi + r.ri + r.zi);
    a.zp += zp;
    a.FZs += r.fs * R; a.FZi += r.fi * R;
    a.RZs += r.rs * R; a.RZi += r.ri * R;
    a.AZs += zp * R;   a.AZi += r.zi * R;
    a.AUs += r.gs * K; a.AUi += r.gi * K;
  }
  a.Gs = a.FZs + a.RZs + a.AZs + a.AUs;
  a.Gi = a.FZi + a.RZi + a.AZi + a.AUi;
  return a;
}

export const ratio = (s, i) => (!s && !i) ? null : !i ? Infinity : s / i;

// Soll, Ist, Abw. und Differenz für einen Faktor. u: 'e' = Euro, 'q' = Stunden/kg
export function val(a, f, u) {
  if (f === 'M') return {s: a.ms, i: a.mi, r: ratio(a.mi, a.ms), d: a.mi - a.ms, un: 'kg'};
  if (f === 'G') return {s: a.Gs, i: a.Gi, r: ratio(a.Gs, a.Gi), d: a.Gs - a.Gi, un: '€'};
  const m = {FZ: ['fs','fi','h'], RZ: ['rs','ri','h'], AZ: ['zp','zi','h'], AU: ['gs','gi','kg']}[f];
  if (u === 'q') return {s: a[m[0]], i: a[m[1]], r: ratio(a[m[0]], a[m[1]]), d: a[m[0]] - a[m[1]], un: m[2]};
  return {s: a[f+'s'], i: a[f+'i'], r: ratio(a[f+'s'], a[f+'i']), d: a[f+'s'] - a[f+'i'], un: '€'};
}

// Ampel: blau ≥ 110 %, grün 100–110 %, gelb 90–100 %, rot < 90 % (AZ, Gesamt, Menge ohne Blau)
export const cls = (r, noBlue) => r == null ? 'none' : r >= 1.1 && !noBlue ? 'top' : r >= 1 ? 'good' : r >= .9 ? 'mid' : 'bad';

// Formatierung
export const nf = (v, d = 0) => new Intl.NumberFormat('de-DE', {maximumFractionDigits: d, minimumFractionDigits: d}).format(v);
export const sg = v => v > 0 ? '+' : v < 0 ? '−' : '';
export const eur = v => sg(Math.round(v)) + nf(Math.abs(v)) + ' €';
export const pct = v => v == null ? '–' : !isFinite(v) ? '> 150 %' : nf(v * 100, 1) + ' %';
export const fq = (v, un) => un === '€' ? nf(v) + ' €' : un === 'h' ? nf(v, 2) + ' h' : nf(v) + ' kg';
export const fd = (v, un) => un === '€' ? eur(v) : sg(v) + (un === 'h' ? nf(Math.abs(v), 2) + ' h' : nf(Math.abs(v)) + ' kg');
export const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
export const fdate = t => t.slice(8,10) + '.' + t.slice(5,7) + '.' + t.slice(0,4);
export const MON = ['Jan','Feb','Mrz','Apr','Mai','Jun','Jul','Aug','Sep','Okt','Nov','Dez'];
export const MONL = ['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
