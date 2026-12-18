// Seiten des Boards
import {agg, val, ratio, cls, nf, eur, pct, fq, fd, esc, fdate, MON, MONL} from './calc.js?v=20261218n';

const $ = id => document.getElementById(id);
const cv = c => `var(--${c})`;
export const FAC = [
  {k:'G', n:'Gesamt', ic:'Σ', nb:1, sub:'Ges.Kosten [€]', title:'Gesamt · Ges.Kosten',
   exp:'Summe aus FZ, RZ, AZ und Ausschuss in Euro. Plus = günstiger als geplant, minus = teurer als geplant.'},
  {k:'FZ', n:'FZ', ic:'FZ', sub:'Fertigungszeit', title:'FZ · Fertigungszeit',
   exp:'Wie lange die Anlage für die Aufträge lief. Soll = FZ S1 aus SAP, Ist = gebuchte Laufzeit. Weniger Ist als Soll = schneller = gut.'},
  {k:'RZ', n:'RZ', ic:'RZ', sub:'Rüstzeit', title:'RZ · Rüstzeit',
   exp:'Zeit für das Umrüsten zwischen den Aufträgen. Soll = RZ S1, Ist = RZ Ist. Weniger Ist als Soll = gut.'},
  {k:'AZ', n:'AZ', ic:'AZ', nb:1, sub:'Ausfallzeit', title:'AZ · Ausfallzeit',
   exp:'Stillstand durch Störungen. Soll = erlaubter Ausfall (AZ Plan), Ist = gebuchter Ausfall (AUZ Ist). Kein Ausfall = Plus.'},
  {k:'AU', n:'Auss.', ic:'A', sub:'Ausschuss', title:'Auss. · Ausschuss',
   exp:'Anfahrausschuss + laufender Ausschuss in kg, bewertet mit 1,80 €/kg. Weniger Ist als Soll = gut.'},
  {k:'M', n:'Menge', ic:'M', nb:1, sub:'Menge Ist ÷ Menge S1', title:'Menge · produzierte Menge',
   exp:'Produzierte Menge in kg, Ist gegen Soll (Menge S1). Kein Euro-Wert: wie schnell die Anlage lief, steckt in FZ.'}
];
export const F = k => FAC.find(f => f.k === k);
const PARTS = [['FZ','FZ'],['RZ','RZ'],['AZ','AZ'],['AU','Auss.']];
const losses = a => PARTS.map(([k,n]) => [n, a[k+'s'] - a[k+'i'], k]).sort((x,y) => x[1] - y[1]);
const STAT = {top:'Deutlich besser als Soll', good:'Ziel erreicht', mid:'Knapp unter Soll', bad:'Ziel nicht erreicht', none:'Keine Buchung'};
const ASTAT = {3:['erledigt','good'], 2:['wird erledigt','mid'], 1:['offen','bad'], 0:['keine Lösung','none']};

// Text im Ampel-Chip: statt „> 150 %“ klar sagen, was los ist
export function chip(v, f) {
  if (v.r == null) return '–';
  if (!isFinite(v.r)) return f === 'AZ' ? 'kein Ausfall' : f === 'AU' ? 'kein Ausschuss' : 'Ist = 0';
  return pct(v.r);
}

export function perTxt(S) {
  if (S.per === 'r') return fdate(S.from) + ' – ' + fdate(S.day);
  return S.per === 'd' ? fdate(S.day)
    : S.per === 'm' ? MONL[+S.day.slice(5,7)-1] + ' ' + S.day.slice(0,4) + ' bis ' + fdate(S.day)
    : 'Jahr ' + S.day.slice(0,4) + ' bis ' + fdate(S.day);
}
const scope = S => S.m === 'all' ? 'Bereich ' + esc(S.area) : 'KST ' + esc(S.m);
const owner = (c, sc, key) => {
  const n = c.OWN[sc + '|' + key];
  return `<button class="own" data-own="${sc}|${esc(key)}" title="Verantwortliche Person ändern"><span>Verantwortlich</span><b>${n ? esc(n) : 'nicht festgelegt'}</b><i>✎</i></button>`;
};

// Zahlen hochzählen lassen (dynamisch, aber kurz)
export function countUp(root) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.querySelectorAll('[data-cu]').forEach(el => {
    const to = +el.dataset.cu, unit = el.dataset.u || '€';
    const out = v => unit === '€' ? eur(v) : unit === '%' ? pct(v) : fd(v, unit);
    if (still) { el.textContent = out(to); return; }
    const t0 = performance.now(), D = 900;
    const st = now => { const p = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - p, 3); el.textContent = out(to * e); if (p < 1) requestAnimationFrame(st); };
    requestAnimationFrame(st);
  });
}

export function header(c, a) {
  const {S} = c;
  $('loc').innerHTML = `<span class="ha">${esc(c.AHA || 'LEN')}</span><span class="sep">·</span><span class="ar">${esc(c.AREAN || S.area)}</span><small class="an">${esc(S.m === 'all' ? (c.AHA === S.area ? (c.AREAS_IN || []).join(' · ') : S.area) : 'KST ' + S.m)}</small>`;
  const L = losses(a);
  $('find').textContent = a.rows ? `${perTxt(S)}: Ges.Kosten ${eur(a.Gs - a.Gi)} (${pct(ratio(a.Gs, a.Gi))})` + (L[0][1] < 0 ? ` · größter Verlust: ${L[0][0]} ${eur(L[0][1])}` : '') : `${perTxt(S)}: keine Produktion gebucht`;
}

export function tiles(c, a) {
  const {S} = c;
  $('tiles').innerHTML = ['G','FZ','RZ','AZ','AU'].map(k => {
    const f = F(k), v = val(a, k, 'e'), st = a.rows ? cls(v.r, f.nb) : 'none', mx = Math.max(v.s, v.i, 1), q = val(a, k, 'q');
    const dq = k === 'G' ? STAT[st] : k === 'AU' ? `${fd(q.d,'kg')} gegenüber Soll` : `${fd(q.d,'h')} gegenüber ${k === 'AZ' ? 'AZ Plan' : 'Soll'}`;
    return `<div class="bvt ${st}${S.f === k ? ' sel' : ''}" data-go="kpi-${k}" role="button" tabindex="0" title="${f.title} öffnen">
      <div class="bvt-top"><div class="bvt-name">${f.n}<small>${f.sub}</small></div><span class="bchip">${chip(v, k)}</span></div>
      <div><div class="bval" data-cu="${a.rows ? v.d : 0}">${a.rows ? eur(v.d) : '–'}</div><div class="bdelta">${a.rows ? dq : 'keine Buchung'}</div></div>
      <div class="bbar"><div class="bfill grow-x" style="width:${(v.i/mx*100).toFixed(1)}%"></div><div class="bm" style="left:${(v.s/mx*100).toFixed(1)}%" title="Soll"></div></div>
      <div class="bvt-foot"><span>${k === 'AZ' ? 'Plan' : 'Soll'} <b>${nf(v.s)} €</b></span><span>Ist <b>${nf(v.i)} €</b></span></div></div>`;
  }).join('');
  countUp($('tiles'));
}

export function rank(c, R) {
  const {S, D, REF, MS} = c;
  const d = MS.map(k => { const a = agg(D.filter(r => r.k === k && R(r)), REF); return {k, v: a.Gs - a.Gi, r: ratio(a.Gs, a.Gi), n: a.rows}; });
  const mx = Math.max(1, ...d.map(x => Math.abs(x.v)));
  $('kstRank').innerHTML = d.map(x => {
    const w = Math.abs(x.v) / mx * 50, st = cls(x.r, 1), on = c.OWN['kst|' + x.k];
    return `<div class="kr${S.m == x.k ? ' sel' : ''}" data-go="anlage" data-ak="${x.k}" role="button" tabindex="0" title="Anlage ${x.k} öffnen"><div class="n">${x.k}<small>${esc(REF.desc[x.k])}${on ? ' · ' + esc(on) : ''}</small></div>
      <div class="dv"><div class="z"></div>${x.n ? `<div class="b grow-x" style="${x.v < 0 ? 'right' : 'left'}:50%;width:${w.toFixed(1)}%;background:${cv(st)};transform-origin:${x.v < 0 ? 'right' : 'left'}"></div>` : ''}</div>
      <div class="v" style="color:${x.n ? `var(--${st}T)` : 'var(--none)'}">${x.n ? eur(x.v) : 'keine Buchung'}</div></div>`;
  }).join('');
}

export function pareto(c, a) {
  const L = losses(a), loss = L.filter(x => x[1] < 0).reduce((s, x) => s + x[1], 0), mx = Math.max(1, ...L.map(x => Math.abs(x[1])));
  $('pareto').innerHTML = L.map(([n, v, k]) => `<div class="pr" data-go="kpi-${k}" role="button" tabindex="0"><div class="l">${n}</div><div class="t"><i class="grow-x" style="width:${(Math.abs(v)/mx*100).toFixed(1)}%;background:${v < 0 ? 'var(--bad)' : 'var(--good)'}"></i><em>${v < 0 && loss < 0 ? nf(v/loss*100) + ' % der Verluste' : v > 0 ? 'besser als Soll' : ''}</em></div><div class="v" style="color:${v < 0 ? 'var(--badT)' : 'var(--goodT)'}">${eur(v)}</div></div>`).join('');
  if (!a.rows) { $('say').textContent = 'Im gewählten Zeitraum ist nichts gebucht.'; return; }
  const tr = {
    FZ: a.fi > a.fs ? `Die Anlagen liefen <b>${nf(a.fi - a.fs, 1)} h länger</b> als geplant.` : `Die Anlagen liefen <b>${nf(a.fs - a.fi, 1)} h schneller</b> als geplant.`,
    RZ: a.ri > a.rs ? `Das Rüsten dauerte <b>${nf(a.ri - a.rs, 1)} h länger</b>.` : `Das Rüsten war <b>${nf(a.rs - a.ri, 1)} h schneller</b>.`,
    AZ: a.zi > a.zp ? `Die Anlagen standen <b>${nf(a.zi - a.zp, 1)} h länger still</b> als erlaubt.` : `Weniger Ausfall als erlaubt (<b>${nf(a.zp - a.zi, 1)} h</b>).`,
    AU: a.gi > a.gs ? `Es gab <b>${nf(a.gi - a.gs)} kg mehr Ausschuss</b> als geplant.` : `Es gab <b>${nf(a.gs - a.gi)} kg weniger Ausschuss</b> als geplant.`
  };
  $('say').innerHTML = (L[0][1] < 0 ? `Größter Hebel: <b>${L[0][0]}</b>. ` : 'Alles im Soll. ') + tr[L[0][2]] + (L[1][1] < 0 ? ' ' + tr[L[1][2]] : '');
}

function gaugeSvg(r, nb, label) {
  const A = v => Math.PI * (1 - (Math.min(1.5, Math.max(.5, v)) - .5));
  const P = (v, rr) => [200 + rr * Math.cos(A(v)), 200 - rr * Math.sin(A(v))];
  const arc = (a, b, col) => { const p = P(a,150), q = P(b,150); return `<path d="M${p[0].toFixed(1)} ${p[1].toFixed(1)}A150 150 0 0 1 ${q[0].toFixed(1)} ${q[1].toFixed(1)}" stroke="${col}" stroke-width="26" fill="none"/>`; };
  let s = `<path class="g2-rim" d="M28 200A172 172 0 0 1 372 200" fill="none" stroke-width="3"/>` + arc(.5,.9,'var(--bad)') + arc(.9,1,'var(--mid)') + arc(1,1.1,'var(--good)') + arc(1.1,1.5, nb ? 'var(--good)' : 'var(--top)');
  for (let i = 0; i <= 20; i++) { const v = .5 + i * .05, big = i % 2 === 0, p = P(v,180), q = P(v, big ? 166 : 172); s += `<line class="g2-tk" x1="${p[0].toFixed(1)}" y1="${p[1].toFixed(1)}" x2="${q[0].toFixed(1)}" y2="${q[1].toFixed(1)}" stroke-width="${big ? 2.5 : 1.5}"/>`; }
  for (const v of [.5,1,1.5]) { const p = P(v,112); s += `<text class="g2-lim" x="${p[0].toFixed(1)}" y="${(p[1]+5).toFixed(1)}" text-anchor="middle">${v === 1 ? 'Ziel 100' : Math.round(v*100)}</text>`; }
  const ang = r == null ? -90 : 90 - A(isFinite(r) ? r : 1.5) * 180 / Math.PI;
  s += `<g class="g2-ndlg" data-a="${ang.toFixed(1)}" style="transform:rotate(-90deg)"><path class="g2-ndl" d="M200 52 L208 200 L200 214 L192 200Z"/></g><circle class="g2-hub" cx="200" cy="200" r="15"/>`;
  s += `<text class="g2-val" x="200" y="262" text-anchor="middle" fill="${r == null ? 'var(--none)' : `var(--${cls(r, nb)}T)`}">${label}</text>`;
  return `<svg viewBox="0 0 400 280" aria-hidden="true">${s}</svg>`;
}
const swing = () => requestAnimationFrame(() => requestAnimationFrame(() => document.querySelectorAll('.sl.on .g2-ndlg').forEach(g => g.style.transform = `rotate(${g.dataset.a}deg)`)));

export function gauges(c, a) {
  $('gauges').innerHTML = ['G','FZ','RZ','AZ','AU'].map(k => {
    const f = F(k), v = val(a, k, 'e'), st = a.rows ? cls(v.r, f.nb) : 'none';
    return `<div class="pan gc" data-go="kpi-${k}" role="button" tabindex="0"><div class="gn">${f.n} <span>${f.sub}</span></div><div class="gw ${st}">${cwsGauge(a.rows ? v.r : null, f.nb, st, {val: a.rows ? chip(v, k) : '–', small: 1})}</div>
      <div class="gst ${st}">${STAT[st]}</div>
      <div class="kn"><div class="kd-n"><b>${nf(v.s)} €</b><span>${k === 'AZ' ? 'Plan' : 'Soll'}</span></div><div class="kd-n"><b>${nf(v.i)} €</b><span>Ist</span></div><div class="kd-n"><b style="color:var(--${st}T)">${eur(v.d)}</b><span>Abw. [€]</span></div></div></div>`;
  }).join('');
  swing();
}

// Größe eines SVG in Bühnen-Pixeln (die Bühne ist skaliert)
function size(svg) {
  const b = svg.getBoundingClientRect(), sc = window.__sc || 1;
  return [Math.max(200, b.width / sc), Math.max(120, b.height / sc)];
}

// Je KST: Soll (hell, gestrichelt) neben Ist (farbig) – für eine Kennzahl
function kstChart(svg, c, f, u, R) {
  const {S, D, REF, MS} = c, [W, H] = size(svg), fo = F(f);
  const d = MS.map(k => ({k, v: val(agg(D.filter(r => r.k === k && R(r)), REF), f, u)}));
  const top = Math.max(1, ...d.map(x => Math.max(x.v.s, x.v.i))), mx = top * 1.15;
  const pl = 92, pr = 10, pt = 26, pb = 112, cw = (W - pl - pr) / d.length, ih = H - pt - pb, y = v => pt + ih - v / mx * ih, base = pt + ih;
  const short = (v, un) => fq(v, un).replace(/ (€|kg|h)$/, '');
  let s = '';
  for (let i = 0; i <= 4; i++) { const v = top * i / 4, yy = y(v); s += `<line class="c-grid" x1="${pl}" x2="${W-pr}" y1="${yy}" y2="${yy}"/><text class="c-ax" x="${pl-10}" y="${yy+5}" text-anchor="end">${fq(v, d[0].v.un)}</text>`; }
  d.forEach((x, i) => {
    const cx = pl + i * cw + cw / 2, bw = Math.min(60, cw * .3), st = cls(x.v.r, fo.nb), none = !x.v.s && !x.v.i;
    if (S.m == x.k) s += `<rect x="${pl+i*cw+4}" y="${pt-20}" width="${cw-8}" height="${ih+pb+16}" rx="14" fill="#009fe31f"/>`;
    s += `<g class="kb" data-ak="${x.k}" style="cursor:pointer"><rect x="${pl+i*cw}" y="${pt-20}" width="${cw}" height="${ih+pb+16}" fill="transparent"/>`;
    if (!none) {
      const hs = Math.max(0, base - y(x.v.s)), hi = Math.max(4, base - y(x.v.i));
      s += `<rect class="c-soll grow" x="${cx-bw-4}" y="${base-hs}" width="${bw}" height="${hs}" rx="6"/>`
        + `<rect class="grow" x="${cx+4}" y="${base-hi}" width="${bw}" height="${hi}" rx="6" fill="${cv(st)}" style="animation-delay:.15s"/>`
        + `<text class="c-sv" x="${cx-4-bw/2}" y="${base-hs-8}" text-anchor="middle">${short(x.v.s, x.v.un)}</text>`
        + `<text class="c-val" x="${cx+4+bw/2}" y="${base-hi-8}" text-anchor="middle" fill="var(--${st}T)">${short(x.v.i, x.v.un)}</text>`
        + `<text class="c-bl" x="${cx-4-bw/2}" y="${base+17}" text-anchor="middle">Soll</text><text class="c-bl" x="${cx+4+bw/2}" y="${base+17}" text-anchor="middle">Ist</text>`;
    }
    s += `<text class="c-lab" x="${cx}" y="${base+46}" text-anchor="middle">${x.k}</text>`;
    s += none ? `<text class="c-ax" x="${cx}" y="${base+74}" text-anchor="middle">keine Buchung</text>`
      : `<rect x="${cx-60}" y="${base+58}" width="120" height="25" rx="12.5" fill="${cv(st)}"/><text x="${cx}" y="${base+75}" text-anchor="middle" fill="#fff" font-size="14" font-weight="800">${chip(x.v, f)}</text><text x="${cx}" y="${base+103}" text-anchor="middle" font-size="16" font-weight="800" fill="var(--${st}T)">${fd(x.v.d, x.v.un)}</text>`;
    s += '</g>';
  });
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.innerHTML = s;
}

// Abw. [%] je Tag (oder Monat) mit Ziellinie 100 % – wie im KPI Cockpit
// Zeitachse: Tage des Monats, Monate des Jahres oder freier Zeitraum (bis 62 Tage täglich, sonst monatlich)
export function axis(S) {
  const y0 = S.day.slice(0,4), pad = n => String(n).padStart(2,'0');
  if (S.per === 'y') return {byM: true, keys: MON.map((m, i) => y0 + '-' + pad(i+1)), in: r => r.t.slice(0,4) === y0};
  if (S.per === 'r') {
    const a = new Date(S.from + 'T00:00:00'), b = new Date(S.day + 'T00:00:00'), n = Math.round((b - a) / 864e5) + 1, keys = [];
    if (n <= 62) { for (let i = 0; i < n; i++) { const d = new Date(a); d.setDate(a.getDate() + i); keys.push(d.getFullYear() + '-' + pad(d.getMonth()+1) + '-' + pad(d.getDate())); } return {byM: false, keys, in: r => r.t >= S.from && r.t <= S.day}; }
    for (let d = new Date(a.getFullYear(), a.getMonth(), 1); d <= b; d.setMonth(d.getMonth() + 1)) keys.push(d.getFullYear() + '-' + pad(d.getMonth()+1));
    return {byM: true, keys, in: r => r.t >= S.from && r.t <= S.day};
  }
  return {byM: false, keys: Array.from({length: new Date(+y0, +S.day.slice(5,7), 0).getDate()}, (_, i) => S.day.slice(0,7) + '-' + pad(i+1)), in: () => true};
}
const hit = (A, r, k) => A.in(r) && (A.byM ? r.t.slice(0,7) === k : r.t === k);
const klab = (A, k, long) => A.byM ? (long ? MONL : MON)[+k.slice(5,7)-1] + (long ? ' ' + k.slice(0,4) : '') : long ? fdate(k) : String(+k.slice(8));
export const axisTxt = S => S.per === 'y' ? 'Jahr ' + S.day.slice(0,4) : S.per === 'r' ? fdate(S.from) + ' – ' + fdate(S.day) : MONL[+S.day.slice(5,7)-1] + ' ' + S.day.slice(0,4);
let cid = 0;
function ratioChart(svg, c, f, filt, opt = {}) {
  const {S, D, REF} = c, [W, H] = size(svg), A = axis(S), byM = A.byM, fo = F(f), id = 'rc' + (++cid);
  // nur Tage/Monate mit Buchung zeigen – wenige Werte = breite Balken, mehr Werte = schmalere Balken (wie im KPI Cockpit)
  const pts = A.keys.map(k => { const rs = D.filter(r => filt(r) && hit(A, r, k)); const v = val(agg(rs, REF), f, f === 'M' ? 'q' : 'e'); return {k, v, has: rs.length > 0}; }).filter(p => p.has);
  const keys = pts.map(p => p.k);
  const tot = val(agg(D.filter(r => filt(r) && A.in(r)), REF), f, f === 'M' ? 'q' : 'e');
  const small = !!opt.small, pl = small ? 46 : 70, pr = small ? 10 : 96, pt = small ? 10 : 30, pb = small ? 24 : 34, ih = H - pt - pb, cw = (W - pl - pr) / Math.max(1, keys.length);
  const y = v => pt + ih - Math.min(1.5, v) / 1.5 * ih, base = pt + ih;
  const G = {top:['#5b9bf0','#2f6fdb'], good:['#4cc27d','#28a05a'], mid:['#f8c463','#f2a521'], bad:['#f07a7e','#e2474d'], none:['#c9d4de','#9fb0c0']};
  let s = `<defs>${Object.entries(G).map(([k, [a, b]]) => `<linearGradient id="${id}${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`).join('')}</defs>`;
  for (const g of [0, .5, 1, 1.5]) s += `<line class="c-grid" x1="${pl}" x2="${W-pr}" y1="${y(g)}" y2="${y(g)}"/><text class="c-ax${small ? ' sm' : ''}" x="${pl-10}" y="${y(g)+5}" text-anchor="end">${g * 100} %</text>`;
  let ok = 0, n = 0;
  pts.forEach((p, i) => {
    if (!p.has || p.v.r == null) return;
    n++; if (p.v.r >= 1) ok++;
    const r = isFinite(p.v.r) ? p.v.r : 1.5, x = pl + i * cw, bw = Math.min(small ? 40 : 96, Math.max(2, cw * (small ? .62 : .6))), sel = byM ? S.day.slice(0,7) === p.k : S.day === p.k, st = cls(p.v.r, fo.nb);
    const x0 = x + (cw - bw) / 2, y0 = y(r), h = Math.max(3, base - y0), rr = Math.min(small ? 3 : 9, bw / 4, h);
    s += `<path class="tb grow" data-t="${p.k}" d="M${x0.toFixed(1)} ${base}V${(y0 + rr).toFixed(1)}Q${x0.toFixed(1)} ${y0.toFixed(1)} ${(x0 + rr).toFixed(1)} ${y0.toFixed(1)}H${(x0 + bw - rr).toFixed(1)}Q${(x0 + bw).toFixed(1)} ${y0.toFixed(1)} ${(x0 + bw).toFixed(1)} ${(y0 + rr).toFixed(1)}V${base}Z" fill="url(#${id}${st})" style="animation-delay:${(i*.02).toFixed(3)}s;cursor:pointer" ${sel ? 'stroke="#082b50" stroke-width="3"' : ''}><title>${klab(A, p.k, true)}: ${chip(p.v, f)} · ${fd(p.v.d, p.v.un)}</title></path>`;
    const lab = isFinite(p.v.r) ? (bw >= 34 ? nf(p.v.r * 100, 1) : String(Math.round(p.v.r * 100))) : '✓';
    if (!small && bw >= 13 && lab.length * 8.5 <= cw + 2) s += `<text class="c-vl" x="${(x + cw/2).toFixed(1)}" y="${(y0 - 9).toFixed(1)}" text-anchor="middle" fill="var(--${st}T)" style="animation-delay:${(.5 + i*.02).toFixed(2)}s;font-size:${bw >= 34 ? 16 : 13.5}px">${lab}</text>`;
  });
  if (!small) s += `<text class="c-ax" transform="translate(16 ${(pt + ih/2).toFixed(0)}) rotate(-90)" text-anchor="middle" style="font-weight:700">Abweichung in %</text>`;
  // Ziellinie durchgezogen, Durchschnitt im Zeitraum gepunktet – wie im KPI Cockpit
  s += `<line class="c-tgt" x1="${pl}" x2="${W-pr}" y1="${y(1)}" y2="${y(1)}"/>`;
  if (!small) {
    s += `<text class="c-tl" x="${W-pr+10}" y="${y(1)+6}">Ziel 100 %</text>`;
    if (tot.r != null && isFinite(tot.r)) { const ya = y(tot.r), dy = Math.abs(ya - y(1)) < 22 ? (ya > y(1) ? 22 : -22) : 0;
      s += `<line class="c-avg" x1="${pl}" x2="${W-pr}" y1="${ya.toFixed(1)}" y2="${ya.toFixed(1)}"/><text class="c-al" x="${W-pr+10}" y="${(ya + 6 + dy).toFixed(1)}">Ø ${nf(tot.r * 100, 1)} %</text>`; }
  }
  const step = Math.max(1, Math.ceil(keys.length / (small ? 8 : 16)));
  const lb = k => byM ? klab(A, k) : small ? String(+k.slice(8)) : k.slice(8) + '.' + k.slice(5, 7) + '.';
  keys.forEach((k, i) => { if (i % step === 0 || (!byM && S.day === k)) s += `<text class="c-ax${small ? ' sm' : ''}" x="${(pl + i*cw + cw/2).toFixed(1)}" y="${H-6}" text-anchor="middle" ${S.day === k ? 'style="fill:#082b50;font-weight:800"' : ''}>${lb(k)}</text>`; });
  if (!keys.length) s += `<text class="c-ax" x="${W/2}" y="${pt + ih/2}" text-anchor="middle">Im Zeitraum nichts gebucht</text>`;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.innerHTML = s;
  return {ok, n};
}

// Tacho im Stil des KPI Cockpit: grauer Außenring, breites Ampelband, orange Nadel, Wert groß darunter, farbiger Schein
let gid = 0;
export function cwsGauge(r, nb, st, o = {}) {
  // Aufbau wie im KPI Cockpit: dicker grauer Ring, breites Farbband, weiße Striche, weiße Mitte, schmale orange Nadel, blauer Knopf
  const cx = 250, cy = 262, R = 168, W = 50, id = 'gg' + (++gid), sm = !!o.small;
  const T = v => (225 - (Math.min(1.5, Math.max(.5, v)) - .5) * 270) * Math.PI / 180;
  const P = (v, rr) => [cx + rr * Math.cos(T(v)), cy - rr * Math.sin(T(v))];
  const arc = (a, b, col, rr, w, cl = '', dl = 0, cap = 'butt') => { const p = P(a, rr), q = P(b, rr), big = (b - a) * 270 > 180 ? 1 : 0;
    return `<path class="${cl}" d="M${p[0].toFixed(1)} ${p[1].toFixed(1)}A${rr} ${rr} 0 ${big} 1 ${q[0].toFixed(1)} ${q[1].toFixed(1)}" stroke="${col}" stroke-width="${w}" stroke-linecap="${cap}" fill="none" pathLength="1" style="animation-delay:${dl}s"/>`; };
  const gc = {top:'#2a78d6', good:'#22a13a', mid:'#f39c12', bad:'#e8452c', none:'#9fb0c0'}[st];
  let s = `<defs><radialGradient id="${id}"><stop offset="45%" stop-color="${gc}" stop-opacity=".55"/><stop offset="70%" stop-color="${gc}" stop-opacity=".2"/><stop offset="100%" stop-color="${gc}" stop-opacity="0"/></radialGradient></defs>
    <circle class="gw-glow" cx="${cx}" cy="${cy}" r="285" fill="url(#${id})"/>`;
  // grauer Außenring mit runden Enden und heller Innenkante
  s += arc(.5, 1.5, '#c5ccd3', R + W / 2 + 15, 20, 'gw-ring', 0, 'round') + arc(.5, 1.5, '#e9edf1', R + W / 2 + 8, 6, 'gw-ring2', 0, 'round');
  s += `<circle class="gw-in" cx="${cx}" cy="${cy}" r="${R - W / 2}"/>`;
  s += arc(.5, .9, '#e8452c', R, W, 'gw-band', 0) + arc(.9, 1, '#f39c12', R, W, 'gw-band', .1) + arc(1, 1.1, '#22a13a', R, W, 'gw-band', .2) + arc(1.1, 1.5, nb ? '#22a13a' : '#2a78d6', R, W, 'gw-band', .3);
  // weiße Striche im Band
  for (let i = 0; i <= 10; i++) { if (i === 5) continue; const v = .5 + i * .1, p = P(v, R - W / 2 + 6), q = P(v, R - W / 2 + 22);
    s += `<line x1="${p[0].toFixed(1)}" y1="${p[1].toFixed(1)}" x2="${q[0].toFixed(1)}" y2="${q[1].toFixed(1)}" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`; }
  // dunkle Grenzen der Zielzone
  for (const v of [.9, 1.1]) { const p = P(v, R + W / 2), q = P(v, R - W / 2); s += `<line x1="${p[0].toFixed(1)}" y1="${p[1].toFixed(1)}" x2="${q[0].toFixed(1)}" y2="${q[1].toFixed(1)}" stroke="#173650" stroke-width="4"/>`; }
  if (!sm) { const l = P(.5, R - W / 2 - 34), h = P(1.5, R - W / 2 - 34);
    s += `<text class="gw-lim2" x="${l[0].toFixed(1)}" y="${l[1].toFixed(1)}" text-anchor="middle">50 %</text><text class="gw-lim2" x="${h[0].toFixed(1)}" y="${h[1].toFixed(1)}" text-anchor="middle">150 %</text>`; }
  const ang = r == null ? -135 : (90 - T(isFinite(r) ? r : 1.5) * 180 / Math.PI);
  s += `<g class="g2-ndlg" data-a="${ang.toFixed(1)}" style="transform:rotate(-135deg);transform-origin:${cx}px ${cy}px"><path class="gw-ndl" d="M${cx} ${cy - R + W / 2 - 2} L${cx + 9} ${cy - 4} L${cx - 9} ${cy - 4}Z"/></g><circle class="gw-hub" cx="${cx}" cy="${cy}" r="${sm ? 26 : 22}"/>`;
  let H = sm ? 440 : 470;
  if (o.val != null) { s += `<text class="gw-v" x="${cx}" y="${cy + 250}" text-anchor="middle" fill="var(--${st}T)">${o.val}</text>`; H = 538; }
  if (o.sub) { s += `<text class="gw-s" x="${cx}" y="${cy + 294}" text-anchor="middle" fill="var(--${st}T)">${o.sub}</text>`; H = 574; }
  return `<svg viewBox="0 ${sm ? 30 : 20} 500 ${H - (sm ? 30 : 20)}" aria-hidden="true">${s}</svg>`;
}
// Kurzer Rechenweg für die rechte Seite der KPI-Seite
function calcSteps(c, a, k) {
  const {S, REF} = c, one = S.m !== 'all', R = one ? REF.rate[S.m] : null, K = one ? REF.scrap[S.m] : 1.8, z = one ? REF.az[S.m] : null;
  if (!a.rows) return '<p class="hint">Im gewählten Zeitraum ist nichts gebucht.</p>';
  const pr = one ? nf(R, 2) + ' €/h' : 'Grenzkosten je KST', row = (n, e) => `<li><div class="nm">${n}</div><div>${e}</div></li>`;
  const blk = (kk, nm, sh, ih, p) => { const s = a[kk+'s'], i = a[kk+'i'], st = cls(ratio(s, i), kk === 'AZ');
    return row(`${nm} (${kk === 'AZ' ? 'Plan' : 'Soll'}) [€]`, `${sh} × ${p} = <b>${nf(s)} €</b>`) + row(`${nm} (Ist) [€]`, `${ih} × ${p} = <b>${nf(i)} €</b>`)
      + row(`Abw. ${nm} [%]`, `${nf(s)} € ÷ ${nf(i)} € = <b class="${st}">${chip({r: ratio(s, i)}, kk)}</b>`) + row(`${nm} [€]`, `${nf(s)} € − ${nf(i)} € = <b class="${st}">${eur(s - i)}</b>`); };
  let L = '';
  if (k === 'FZ') L = row('Preis', `Grenzkosten = <b>${pr}</b>`) + blk('FZ', 'FZ', `FZ S1 ${nf(a.fs,2)} h`, `FZ Ist ${nf(a.fi,2)} h`, pr);
  else if (k === 'RZ') L = row('Preis', `Grenzkosten = <b>${pr}</b>`) + blk('RZ', 'RZ', `RZ S1 ${nf(a.rs,2)} h`, `RZ Ist ${nf(a.ri,2)} h`, pr);
  else if (k === 'AZ') L = row('AZ Plan', one ? `${nf(z[0]/z[1]*100,2)} % × (FZ Ist + RZ Ist + AUZ Ist) ${nf(a.fi+a.ri+a.zi,2)} h = <b>${nf(a.zp,2)} h</b>` : `AZ-Anteil je KST × (FZ Ist + RZ Ist + AUZ Ist) = <b>${nf(a.zp,2)} h</b>`) + blk('AZ', 'AZ', `AZ Plan ${nf(a.zp,2)} h`, `AUZ Ist ${nf(a.zi,2)} h`, pr);
  else if (k === 'AU') L = row('Ausschuss [kg]', `Soll ${nf(a.as)} + ${nf(a.ls)} = <b>${nf(a.gs)} kg</b> · Ist ${nf(a.ai)} + ${nf(a.li)} = <b>${nf(a.gi)} kg</b><br><small>Anfahraus. + Aus.lfd</small>`) + blk('AU', 'Auss.', `${nf(a.gs)} kg`, `${nf(a.gi)} kg`, nf(K,2) + ' €/kg');
  else if (k === 'M') L = row('Menge S1 / Menge Ist', `${nf(a.ms)} kg / <b>${nf(a.mi)} kg</b>`) + row('Abw. Menge [%]', `Ist ÷ Soll = <b class="${cls(ratio(a.mi, a.ms), 1)}">${pct(ratio(a.mi, a.ms))}</b>`) + row('Leistung Ist', `Menge Ist ÷ FZ Ist = <b>${a.fi ? nf(a.mi/a.fi) : '–'} kg/h</b>`) + row('Leistung S1', `Menge Ist ÷ FZ S1 = <b>${a.fs ? nf(a.mi/a.fs) : '–'} kg/h</b>`);
  else L = PARTS.map(([kk, n]) => row(n + ' [€]', `${nf(a[kk+'s'])} € − ${nf(a[kk+'i'])} € = <b class="${cls(ratio(a[kk+'s'], a[kk+'i']), kk === 'AZ')}">${eur(a[kk+'s'] - a[kk+'i'])}</b>`)).join('')
    + row('Gesamt (Soll) [€] ÷ Gesamt (Ist) [€]', `${nf(a.Gs)} € ÷ ${nf(a.Gi)} € = <b class="${cls(ratio(a.Gs, a.Gi), 1)}">${pct(ratio(a.Gs, a.Gi))}</b>`) + row('Ges.Kosten [€]', `<b class="${cls(ratio(a.Gs, a.Gi), 1)}">${eur(a.Gs - a.Gi)}</b>`);
  return `<ol class="stp sm">${L}</ol><p class="hint">Gleiche Rechnung wie in der Excel-Tagesauswertung.</p>`;
}

// KPI-Seite im Aufbau des KPI Cockpit: Status, Banner mit Verantwortlichem, ein Diagramm (je Tag ↔ je KST), Trendpfeil, Tacho mit Kennzahlen
export function kpi(c, a, R) {
  const {S, D, REF} = c, k = S.kp, f = F(k), u = k === 'M' ? 'q' : 'e', v = val(a, k, u), q = val(a, k, k === 'G' ? 'e' : 'q'), st = a.rows ? cls(v.r, f.nb) : 'none';
  const on = c.OWN['kpi|' + S.area + '|' + k], ok = st === 'top' || st === 'good';
  $('kpiHead').innerHTML = `<div class="stc">${ampel(a.rows ? st : 'none', f.nb)}<div><b>${a.rows ? (ok ? 'Ziel erreicht' : st === 'mid' ? 'Knapp unter Soll' : 'Ziel nicht erreicht') : 'Keine Buchung'}</b><small>${f.n} · ${S.m === 'all' ? 'Bereich gesamt' : 'KST ' + esc(S.m)}</small></div></div>
    <div class="ban ${st}" title="${esc(f.exp)}"><div class="bl">${f.ic}</div><div class="bt"><b>${{G:'Gesamt · Ges.Kosten', M:'Menge', FZ:'Fertigungszeit', RZ:'Rüstzeit', AZ:'Ausfallzeit', AU:'Ausschuss'}[k]}</b>
      <button class="bo" data-own="kpi|${esc(S.area)}|${k}" title="Verantwortliche Person ändern">Owner / Verantw.: <u>${on ? esc(on) : 'nicht festgelegt'}</u> ✎</button></div></div>
    <div class="kd-range"><small>Zeitraum</small><b>${perTxt(S)}</b><small>${S.m === 'all' ? 'Bereich gesamt' : 'nur KST ' + esc(S.m)}</small></div>`;
  // ein Diagramm, zwei Ansichten
  const mode = S.km || 'tag', svg = $('kpiSvg');
  $('kpiTog').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.km === mode));
  if (mode === 'kst') {
    kstChart(svg, c, k, u, R);
    $('kpiChT').innerHTML = `${f.title} je KST · ${perTxt(S)}<span class="pct">Angaben in ${u === 'q' ? (k === 'M' || k === 'AU' ? 'kg' : 'Stunden') : 'Euro'} · Soll und Ist</span>`;
    $('kpiInz').innerHTML = `Soll gestrichelt · Ist farbig · Anlage anklicken = Anlagen-Seite`;
    $('kpiLeg').innerHTML = `<span><i class="soll"></i>Soll</span><span><i style="background:var(--top)"></i>≥ 110 %</span><span><i style="background:var(--good)"></i>100–110 %</span><span><i style="background:var(--mid)"></i>90–100 %</span><span><i style="background:var(--bad)"></i>&lt; 90 %</span>`;
  } else {
    const res = ratioChart(svg, c, k, r => c.inM(r));
    const A = axis(S);
    $('kpiChT').innerHTML = `${f.title} · Abw. je ${A.byM ? 'Monat' : 'Tag'} · ${axisTxt(S)} · ${scope(S)}<span class="pct big">%</span><span class="pct">Angaben in Prozent · Abw. = ${k === 'M' ? 'Ist ÷ Soll' : 'Soll ÷ Ist'} · 100 % = genau im Soll</span>`;
    $('kpiInz').innerHTML = `<b>${res.ok}</b> von ${res.n} ${A.byM ? 'Monaten' : 'Tagen'} im Ziel`;
    $('kpiLeg').innerHTML = `<span><i style="background:#1f5fa8;height:3px"></i>Ziel 100 %</span><span><i class="dot"></i>Ø im Zeitraum</span><span><i style="background:var(--top)"></i>≥ 110 %</span><span><i style="background:var(--good)"></i>100–110 %</span><span><i style="background:var(--mid)"></i>90–100 %</span><span><i style="background:var(--bad)"></i>&lt; 90 %</span><span>Balken anklicken = Tag öffnen</span>`;
  }
  // Trendpfeil
  const gap = a.rows && isFinite(v.r) ? (v.r - 1) * 100 : null;
  $('kpiArr').innerHTML = !a.rows ? '' : `<div class="ar ${ok ? 'up' : 'dn'}"><svg viewBox="0 0 60 90" aria-hidden="true"><path d="M30 4 58 40H42v46H18V40H2z" class="a1"/></svg><svg viewBox="0 0 60 90" aria-hidden="true"><path d="M30 86 58 50H42V4H18v46H2z" class="a2"/></svg></div>
    <b class="${ok ? 'gd' : 'bd'}">${ok ? 'Im Ziel' : 'Nicht im Ziel'}</b><small>${gap == null ? (k === 'AZ' ? 'kein Ausfall' : 'Ist = 0') : 'zum Ziel ' + (gap >= 0 ? '+' : '−') + nf(Math.abs(gap), 1) + ' %-Pkt.'}</small>`;
  // Tacho und Kennzahlen rechts
  const days = [...new Set(D.filter(r => c.inM(r) && r.t.slice(0,7) === S.day.slice(0,7) && r.t <= S.day).map(r => r.t))].sort();
  const dv = days.map(t => ({t, v: val(agg(D.filter(r => c.inM(r) && r.t === t), REF), k, u)})).filter(x => x.v.r != null && isFinite(x.v.r));
  const best = dv.reduce((m, x) => !m || x.v.r > m.v.r ? x : m, null), worst = dv.reduce((m, x) => !m || x.v.r < m.v.r ? x : m, null);
  const prevDay = D.filter(r => c.inM(r) && r.t < S.day).reduce((m, r) => r.t > m ? r.t : m, '');
  const pv = prevDay ? val(agg(D.filter(r => c.inM(r) && r.t === prevDay), REF), k, u) : null;
  const pm = new Date(+S.day.slice(0,4), +S.day.slice(5,7) - 2, 1), pmk = pm.getFullYear() + '-' + String(pm.getMonth() + 1).padStart(2, '0');
  const vm = val(agg(D.filter(r => c.inM(r) && r.t.slice(0,7) === pmk), REF), k, u);
  const dtag = v.r != null && pv && pv.r != null && isFinite(v.r) && isFinite(pv.r) ? (v.r - pv.r) * 100 : null;
  const inZ = dv.filter(x => x.v.r >= 1).length;
  const un = k === 'G' ? '€' : k === 'AU' || k === 'M' ? 'kg' : 'h';
  const tabs = `<div class="tabs" id="sideTog"><button data-sv="g" class="${(S.sv || 'g') === 'g' ? 'on' : ''}">Tacho</button><button data-sv="r" class="${S.sv === 'r' ? 'on' : ''}">Rechenweg</button></div>`;
  if (S.sv === 'r') {
    $('kpiSide').innerHTML = `<div class="pan gcard rwc"><div class="sth"><h4>Rechenweg · ${f.title}</h4>${tabs}</div><div class="rw">${calcSteps(c, a, k)}</div><button class="back2" data-sv="g">◀ zurück zum Tacho</button></div>`; return; }
  const big = a.rows ? chip(v, k) : '–', sub = a.rows ? (k === 'M' ? fd(a.mi - a.ms, 'kg') : eur(v.d)) : '';
  $('kpiSide').innerHTML = `<div class="pan gcard ${st}"><div class="sth"><h4>${f.n} · aktueller Wert</h4>${tabs}</div>
    <div class="gw big ${st}" data-sv="r" role="button" tabindex="0" title="Klicken = Rechenweg anzeigen">${cwsGauge(a.rows ? v.r : null, f.nb, st, {val: big, sub})}<span class="ghint">Tacho anklicken = Rechenweg</span></div></div>
    <div class="k3"><div><b class="${best ? cls(best.v.r, f.nb) : ''}">${best ? chip(best.v, k) : '–'}</b><span>Bester Tag${best ? ' · ' + fdate(best.t).slice(0,6) : ''}</span></div>
    <div class="mid"><b>${fq(q.i, un)}</b><span>Ist · ${k === 'AZ' ? 'Plan' : 'Soll'} ${fq(q.s, un)}</span></div>
    <div><b class="${worst ? cls(worst.v.r, f.nb) : ''}">${worst ? chip(worst.v, k) : '–'}</b><span>Schwächster Tag${worst ? ' · ' + fdate(worst.t).slice(0,6) : ''}</span></div></div>
    <dl class="kl"><dt>Veränderung zum Vortag</dt><dd class="${dtag == null ? '' : dtag >= 0 ? 'gd' : 'bd'}">${dtag == null ? '–' : (dtag >= 0 ? '▲ +' : '▼ −') + nf(Math.abs(dtag), 1) + ' %-Pkt.'}</dd>
    <dt>${f.n} am Vortag${prevDay ? ' (' + fdate(prevDay).slice(0,6) + ')' : ''}</dt><dd>${pv && pv.r != null ? chip(pv, k) : '–'}</dd>
    <dt>Ø Vormonat (${MON[pm.getMonth()]})</dt><dd>${vm.r != null ? chip(vm, k) : '–'}</dd>
    <dt>Tage im Ziel (${MON[+S.day.slice(5,7)-1]})</dt><dd>${dv.length ? inZ + ' von ' + dv.length : '–'}</dd></dl>`;
  swing(); }

// Einheit je Faktor: Menge immer kg, Gesamt immer €, sonst Menge/Stunden oder €
const uOf = (f, u) => f === 'M' ? 'q' : f === 'G' ? 'e' : u;
const COLS = ['M','FZ','RZ','AZ','AU','G'];
const unitName = f => ({M:'kg', FZ:'h', RZ:'h', AZ:'h', AU:'kg', G:'€'})[f];

// KST-Vergleich: alle Anlagen × alle Faktoren, immer Soll und Ist
export function vergleich(c, R) {
  const {S, D, REF, MS} = c, u = S.vu || 'q';
  $('vgTog').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.vu === u));
  $('vgH').textContent = `KST-Vergleich · alle Faktoren · ${perTxt(S)} · ${u === 'e' ? 'in Euro' : 'in Menge und Stunden'}`;
  const rows = MS.map(k => ({k, a: agg(D.filter(r => r.k === k && R(r)), REF)}));
  const tot = agg(D.filter(r => R(r)), REF);
  const V = (a, f) => val(a, f, uOf(f, u));
  const mx = {}; for (const f of COLS) mx[f] = Math.max(1, ...rows.map(x => Math.max(V(x.a, f).s, V(x.a, f).i)));
  if (S.vs) rows.sort((x, y) => { const a = V(x.a, S.vs).r, b = V(y.a, S.vs).r; return (a == null) - (b == null) || (isFinite(a) ? a : 9) - (isFinite(b) ? b : 9); });
  const cell = (a, f, bar) => {
    const fo = F(f), v = V(a, f), st = a.rows ? cls(v.r, fo.nb) : 'none';
    if (!a.rows || (!v.s && !v.i)) return `<td class="vc none"><span class="vn">keine Buchung</span></td>`;
    return `<td class="vc ${st}"><div class="vt"><b>${fd(v.d, v.un)}</b><span class="chp ${st}">${chip(v, f)}</span></div>
      <div class="vs"><span>Soll <b>${fq(v.s, v.un)}</b></span><span>Ist <b>${fq(v.i, v.un)}</b></span></div>
      ${bar ? `<div class="vb"><i class="grow-x" style="width:${(v.i / mx[f] * 100).toFixed(1)}%"></i><em style="left:${(v.s / mx[f] * 100).toFixed(1)}%"></em></div>` : ''}</td>`;
  };
  const head = `<tr><th>KST</th>${COLS.map(f => `<th class="${S.vs === f ? 'on' : ''}" data-vs="${f}" title="Nach ${F(f).n} sortieren (schlechteste zuerst)">${F(f).n}<small>${F(f).sub.replace(' [€]', '')} · ${uOf(f, u) === 'e' ? '€' : unitName(f)}</small>${S.vs === f ? ' ▲' : ''}</th>`).join('')}</tr>`;
  const body = rows.map(x => `<tr data-go="anlage" data-ak="${x.k}" role="button" tabindex="0" class="${S.m == x.k ? 'sel' : ''}"><th><b>${x.k}</b><small>${esc(REF.desc[x.k] || '')}${c.OWN['kst|' + x.k] ? ' · ' + esc(c.OWN['kst|' + x.k]) : ''}</small></th>${COLS.map(f => cell(x.a, f, true)).join('')}</tr>`).join('');
  const foot = `<tr class="sum"><th><b>Bereich</b><small>alle KST zusammen</small></th>${COLS.map(f => cell(tot, f, false)).join('')}</tr>`;
  $('vgT').innerHTML = `<table class="vg"><thead>${head}</thead><tbody>${body}</tbody><tfoot>${foot}</tfoot></table>`;
}

// Symbole der Ampel: grün = Haken (Ziel erreicht), gelb = Warnschild, rot = Feuer, blau = Rakete (deutlich über Plan)
export const ICON = {
  good: '<svg viewBox="0 0 24 24" class="ic-good"><path d="M4.5 12.8l4.6 4.6L19.5 7" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  mid: '<svg viewBox="0 0 24 24" class="ic-mid"><path d="M12 3.2 22 20.5H2z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><path d="M12 9.5v5" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><circle cx="12" cy="17.6" r="1.5" fill="currentColor"/></svg>',
  bad: '<svg viewBox="0 0 24 24" class="ic-bad"><path d="M12.2 2.2c.6 3.6 4.8 5.6 4.8 10.6a5 5 0 0 1-10 0c0-2.3 1.1-3.9 2.3-5 .1 1.8 1 3 2.3 3.2-.6-2.6-.3-5.9.6-8.8z" fill="currentColor"/><path d="M12 21c-1.7 0-2.8-1.1-2.8-2.7 0-1.4.9-2.4 1.6-3 .1 1 .7 1.6 1.4 1.7-.2-1.2 0-2.4.5-3.4 1 1.3 2.2 2.4 2.2 4.4 0 1.7-1.2 3-2.9 3z" fill="#ffd36b"/></svg>',
  top: '<svg viewBox="0 0 24 24" class="ic-top"><path d="M12 2.5c3.2 2.3 4.6 6 4.3 10.4l-2.1 2.6H9.8l-2.1-2.6C7.4 8.5 8.8 4.8 12 2.5z" fill="currentColor"/><circle cx="12" cy="9.2" r="1.9" fill="#2f6fdb"/><path d="M7.8 12.4 5 15.6l3.3-.4M16.2 12.4l2.8 3.2-3.3-.4" fill="currentColor"/><path class="flm" d="M10.2 16.2h3.6L12 21.5z" fill="#ffb347"/></svg>',
  none: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3" fill="currentColor"/></svg>'
};
export function ampel(st, nb) {
  const L = [['bad','< 90 %'],['mid','90–100 %'],['good','100–110 %']].concat(nb ? [] : [['top','≥ 110 %']]);
  const on = nb && st === 'top' ? 'good' : st;
  return `<div class="amp${nb ? '' : ' a4'}" title="Ampel: rot &lt; 90 %, gelb 90–100 %, grün 100–110 %${nb ? '' : ', blau ≥ 110 %'}" role="img" aria-label="Ampel: ${({top:'blau',good:'grün',mid:'gelb',bad:'rot',none:'aus'})[on]}">${L.map(([k, t]) => `<span class="lp ${k}${k === on ? ' on' : ''}" title="${t}">${ICON[k]}</span>`).join('')}</div>`;
}

// KST-Seite: eine Kostenstelle, alle Faktoren als Karten (Tacho + Verlauf). Karte anklicken = groß anzeigen
const ORD = ['G','M','FZ','RZ','AZ','AU'];
export function anlage(c, R) {
  const {S, D, REF, MS} = c, k = c.AK(), a = agg(D.filter(r => r.k === k && R(r)), REF), st0 = a.rows ? cls(ratio(a.Gs, a.Gi), 1) : 'none', A = axis(S);
  const kopt = MS.map(m => `<option value="${m}" ${m === k ? 'selected' : ''}>KST ${m} · ${esc(REF.desc[m] || '')}</option>`).join('');
  $('anlHead').innerHTML = `<div class="kd-status ${st0}"><div class="kd-ico">KST</div>
    <div class="kt"><label class="bigsel"><select id="aK" aria-label="Kostenstelle wählen">${kopt}</select></label><small>Alle Faktoren dieser Kostenstelle · Karte anklicken = groß anzeigen</small></div>
    <div class="kr2">${owner(c, 'kst', String(k))}<div class="kd-range"><small>Zeitraum</small><b>${perTxt(S)}</b><small>Balken ${A.byM ? 'je Monat' : 'je Tag'} in %</small></div></div></div>`;
  const V = f => { const fo = F(f), e = val(a, f, f === 'M' ? 'q' : 'e'), q = val(a, f, f === 'G' ? 'e' : 'q'); return {fo, e, q, st: a.rows ? cls(e.r, fo.nb) : 'none'}; };
  $('anlGrid').innerHTML = ORD.map(f => { const {fo, e, q, st} = V(f);
    return `<div class="ac2 ${st}" data-akpi="${f}" role="button" tabindex="0" title="${fo.title} groß anzeigen">
      <div class="ach"><b>${fo.n}</b><small>${fo.sub.replace(' [€]', '')}</small><span class="chp ${st}">${a.rows ? chip(e, f) : '–'}</span><i class="zm" aria-hidden="true">⤢</i></div>
      <div class="acb"><div class="acg">${cwsGauge(a.rows ? e.r : null, fo.nb, st, {small: 1})}</div>
        <div class="acr"><div class="acv" style="color:var(--${st}T)">${a.rows ? fd(q.d, q.un) : 'keine Buchung'}</div>
        <div class="ace">${a.rows && f !== 'M' && f !== 'G' ? eur(e.d) : '&nbsp;'}</div>
        <div class="acs"><span>${f === 'AZ' ? 'Plan' : 'Soll'} <b>${fq(q.s, q.un)}</b></span><span>Ist <b>${fq(q.i, q.un)}</b></span></div></div></div>
      <svg class="acsv" data-f="${f}" aria-hidden="true"></svg></div>`; }).join('');
  $('anlGrid').querySelectorAll('.acsv').forEach(svg => ratioChart(svg, c, svg.dataset.f, r => r.k === k, {small: true}));
  // vergrößerte Karte
  const z = $('anlZoom');
  if (S.az && ORD.includes(S.az)) {
    const f = S.az, {fo, e, q, st} = V(f), i = ORD.indexOf(f), pv = ORD[(i + 5) % 6], nx = ORD[(i + 1) % 6];
    z.hidden = false; z.className = 'azoom pan ' + st;
    z.innerHTML = `<div class="azh"><button class="azn" data-azn="${pv}" title="${F(pv).n}">‹</button><div class="azt"><b>${fo.title}</b><small>KST ${k} · ${esc(REF.desc[k] || '')} · ${perTxt(S)}</small></div>
      <span class="chp ${st}">${a.rows ? chip(e, f) : '–'}</span><button class="azn" data-azn="${nx}" title="${F(nx).n}">›</button><button class="azx" data-azx="1">✕ Schließen</button></div>
      <div class="azb"><div class="azl"><div class="azg">${cwsGauge(a.rows ? e.r : null, fo.nb, st, {val: a.rows ? chip(e, f) : '–'})}</div>
        <div class="azk"><div><b style="color:var(--${st}T)">${a.rows ? fd(q.d, q.un) : '–'}</b><span>Abweichung${f !== 'M' && f !== 'G' && a.rows ? ' · ' + eur(e.d) : ''}</span></div>
        <div><b>${fq(q.s, q.un)}</b><span>${f === 'AZ' ? 'Plan' : 'Soll'}</span></div><div><b>${fq(q.i, q.un)}</b><span>Ist</span></div></div></div>
        <div class="azc"><h4>Abw. je ${A.byM ? 'Monat' : 'Tag'} in %<span class="pct big">%</span><span class="pct">Zahl über dem Balken = Abw. in % · 100 = genau im Soll</span></h4><svg id="anlZsvg" role="img" aria-label="Verlauf groß"></svg>
        <div class="leg"><span><i style="background:#1f5fa8;height:3px"></i>Ziel 100 %</span><span><i class="dot"></i>Ø im Zeitraum</span><span><i style="background:var(--top)"></i>≥ 110 %</span><span><i style="background:var(--good)"></i>100–110 %</span><span><i style="background:var(--mid)"></i>90–100 %</span><span><i style="background:var(--bad)"></i>&lt; 90 %</span><span>Balken anklicken = Tag öffnen</span></div></div></div>`;
    ratioChart($('anlZsvg'), c, f, r => r.k === k);
  } else { z.hidden = true; z.innerHTML = ''; }
  swing();
  let acts = c.ACT.filter(x => x.kst === k && R({t: x.day})), head = `Bemerkungen &amp; Maßnahmen · ${acts.length} im Zeitraum`;
  if (!acts.length) { acts = c.ACT.filter(x => x.kst === k && x.day <= S.day); head = 'Letzte Bemerkungen &amp; Maßnahmen vor dem ' + fdate(S.day); }
  $('anlAct').innerHTML = `<h3>${head}</h3>` + (acts.length ? acts.slice(0, 8).map(x => { const s3 = ASTAT[x.status];
    return `<div class="ac"><div class="ah"><b>${fdate(x.day)}</b>${x.problem ? `<span class="tg">${esc(x.problem)}</span>` : ''}${s3 ? `<span class="chp ${s3[1]}">${s3[0]}</span>` : ''}</div>
      ${x.ursache ? `<div class="au">${esc(x.ursache)}</div>` : ''}${x.massnahme ? `<div class="am"><span>Maßnahme</span> ${esc(x.massnahme)}</div>` : ''}${x.verantwortlich ? `<div class="av"><span>Verantwortlich</span> <b>${esc(x.verantwortlich)}</b>${x.zieltermin ? ` · bis ${fdate(x.zieltermin)}` : ''}</div>` : ''}</div>`; }).join('') : '<div class="ac none">Für diese Kostenstelle gibt es keine Bemerkungen.</div>');
}

export function trend(c) {
  const {S, D, REF, inM, U, LAST} = c, svg = $('trSvg'), [W, H] = size(svg), u = U(), f = F(S.f), A = axis(S), byM = A.byM, keys = A.keys;
  const pts = keys.map(k => { const rs = D.filter(r => inM(r) && hit(A, r, k)); return {k, v: val(agg(rs, REF), S.f, u), has: rs.length > 0}; });
  let cum = 0, last = -1; pts.forEach((p, i) => { cum += p.has ? p.v.d : 0; p.c = cum; if (p.has) last = i; });
  const un = pts[0].v.un, mx = Math.max(1, ...pts.map(p => Math.abs(p.v.d))) * 1.1, cm = Math.max(1, ...pts.map(p => Math.abs(p.c))) * 1.15;
  $('trH').textContent = `Verlauf · ${f.title} · ${byM ? 'je Monat' : 'je Tag'} · ${scope(S)} · ${axisTxt(S)}`;
  $('trExp').textContent = `Oben: Soll − Ist je ${byM ? 'Monat' : 'Tag'} (über der Null = günstiger als geplant, darunter = Verlust). Unten: alles zusammengezählt seit Beginn des Zeitraums.`;
  const pl = 120, pr = 150, gap = 84, t1 = 34, h1 = (H - gap - t1 - 14) * .62, h2 = H - gap - t1 - 14 - h1, t2 = t1 + h1 + gap, cw = (W - pl - pr) / keys.length;
  const m1 = t1 + h1 / 2, m2 = t2 + h2 / 2;
  let s = `<text class="c-st" x="${pl}" y="${t1 - 14}">${f.n} je ${byM ? 'Monat' : 'Tag'} (${un === '€' ? 'Euro' : un === 'h' ? 'Stunden' : 'kg'})</text>`;
  for (const t of [-1, -.5, 0, .5, 1]) { const yy = m1 - t * h1 / 2; s += `<line class="c-grid" x1="${pl}" x2="${W-pr}" y1="${yy}" y2="${yy}" ${t === 0 ? 'stroke-width="2.5"' : ''}/><text class="c-ax" x="${pl-10}" y="${yy+5}" text-anchor="end">${fd(t*mx/1.1, un)}</text>`; }
  pts.forEach((p, i) => {
    const x = pl + i * cw, bw = Math.max(3, cw * .62), h = Math.abs(p.v.d) / mx * h1 / 2, yy = p.v.d >= 0 ? m1 - h : m1, sel = byM ? S.day.slice(0,7) === p.k : S.day === p.k;
    if (p.has) s += `<rect class="tb ${p.v.d >= 0 ? 'grow' : 'growd'}" data-t="${p.k}" x="${(x+(cw-bw)/2).toFixed(1)}" y="${yy.toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(2,h).toFixed(1)}" rx="4" fill="${cv(cls(p.v.r, f.nb))}" ${sel ? 'stroke="var(--ink)" stroke-width="3"' : ''} style="cursor:pointer;animation-delay:${(i*.015).toFixed(3)}s"><title>${klab(A, p.k, true)}: ${fd(p.v.d, un)} (${chip(p.v, S.f)})</title></rect>`;
    if (i % Math.max(1, Math.ceil(keys.length / 31)) === 0 || sel) s += `<text class="c-ax" x="${(x + cw/2).toFixed(1)}" y="${t1 + h1 + 26}" text-anchor="middle" ${sel ? 'style="fill:var(--ink);font-weight:800"' : ''}>${klab(A, p.k)}</text>`;
  });
  // kumuliert: eigene Fläche mit eigener Achse
  s += `<text class="c-st" x="${pl}" y="${t2 - 16}">Kumuliert seit ${klab(A, keys[0], true)}</text>`;
  for (const t of [-1, 0, 1]) { const yy = m2 - t * h2 / 2; s += `<line class="c-grid" x1="${pl}" x2="${W-pr}" y1="${yy}" y2="${yy}" ${t === 0 ? 'stroke-width="2.5"' : ''}/><text class="c-ax" x="${pl-10}" y="${yy+5}" text-anchor="end">${fd(t*cm/1.15, un)}</text>`; }
  if (last >= 0) {
    const P = pts.slice(0, last + 1).map((p, i) => [pl + i * cw + cw / 2, m2 - p.c / cm * h2 / 2]);
    const line = P.map((q, i) => (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('');
    const end = pts[last].c, ec = end >= 0 ? 'var(--good)' : 'var(--bad)';
    s += `<path d="${line}L${P[P.length-1][0].toFixed(1)} ${m2}L${P[0][0].toFixed(1)} ${m2}Z" fill="${ec}" opacity=".14"/>`
      + `<path class="draw" d="${line}" fill="none" stroke="${ec}" stroke-width="4" stroke-linejoin="round" pathLength="1"/>`
      + P.map((q, i) => `<circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="4" fill="${ec}"><title>${klab(A, pts[i].k, true)}: kumuliert ${fd(pts[i].c, un)}</title></circle>`).join('')
      + `<rect x="${(P[P.length-1][0] + 12).toFixed(1)}" y="${(P[P.length-1][1] - 17).toFixed(1)}" width="128" height="34" rx="17" fill="${ec}"/><text x="${(P[P.length-1][0] + 76).toFixed(1)}" y="${(P[P.length-1][1] + 6).toFixed(1)}" text-anchor="middle" fill="#fff" font-size="17" font-weight="800">${fd(end, un)}</text>`;
  }
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.innerHTML = s;
}

export function heat(c) {
  const {S, D, REF, MS, U} = c, ym = S.day.slice(0,7), n = new Date(+ym.slice(0,4), +ym.slice(5,7), 0).getDate(), f = F(S.f), u = U(), hm = $('hm');
  $('hmH').textContent = `Ampel-Kalender · ${f.title} · ${MONL[+ym.slice(5,7)-1]} ${ym.slice(0,4)}`;
  $('hmExp').textContent = 'Jedes Feld ist ein Tag einer Anlage. Die Farbe zeigt, wie gut der Tag im Vergleich zum Soll war. Grau = an dem Tag nichts gebucht.';
  hm.style.gridTemplateColumns = `80px repeat(${n},minmax(0,1fr)) 90px`;
  hm.style.gridTemplateRows = `28px repeat(${MS.length},minmax(0,1fr))`;
  let s = '<div></div>' + Array.from({length: n}, (_, i) => { const w = new Date(+ym.slice(0,4), +ym.slice(5,7)-1, i+1).getDay(); return `<div class="h" style="${w === 0 || w === 6 ? 'opacity:.5' : ''}">${i+1}</div>`; }).join('') + '<div class="h">im Ziel</div>';
  for (const k of MS) {
    s += `<div class="l">${k}</div>`; let ok = 0, nn = 0;
    for (let i = 1; i <= n; i++) {
      const t = ym + '-' + String(i).padStart(2,'0'), rs = D.filter(r => r.k === k && r.t === t), v = rs.length ? val(agg(rs, REF), S.f, u) : null;
      if (v && v.r != null) { nn++; if (v.r >= 1) ok++; }
      s += `<button class="c pop${S.day === t && S.m == k ? ' sel' : ''}" data-k="${k}" data-t="${t}" style="background:${v ? cv(cls(v.r, f.nb)) : 'var(--none)'};opacity:${v ? 1 : .25};animation-delay:${(i*.012).toFixed(3)}s" title="${k} · ${fdate(t)}${v ? ': ' + chip(v, S.f) + ' · ' + fd(v.d, v.un) : ': keine Buchung'}" aria-label="${k} ${fdate(t)}"></button>`;
    }
    s += `<div class="q">${nn ? `<b>${ok}</b>/${nn}` : '–'}</div>`;
  }
  hm.innerHTML = s;
}

const li = (n, e) => `<li><div class="nm">${n}</div><div>${e}</div></li>`;
export function calc(c, a) {
  const {S, REF} = c, f = F(S.f), one = S.m !== 'all', R = one ? REF.rate[S.m] : null, K = one ? REF.scrap[S.m] : 1.8, z = one ? REF.az[S.m] : null;
  if (!a.rows) { $('calcL').innerHTML = '<div class="big">Im gewählten Zeitraum ist nichts gebucht.</div>'; $('calcR').innerHTML = ''; return; }
  const v = val(a, S.f, 'e'), st = cls(v.r, f.nb), pr = one ? nf(R, 2) + ' €/h' : 'Grenzkosten je KST';
  const head = `<div class="kd-status ${st}"><div class="kd-ico" style="background:${cv(st)}">${f.ic}</div><div class="kt"><b>${S.f === 'G' ? 'Ges.Kosten [€]' : S.f === 'M' ? 'Menge Ist' : f.n + ' [€]'} ${S.f === 'M' ? nf(a.mi) + ' kg' : eur(v.d)}</b><small>${one ? 'KST ' + esc(S.m) + ' · ' + esc(REF.desc[S.m]) : 'Bereich ' + esc(S.area)} · ${perTxt(S)}</small></div></div>`;
  const blk = (k, nm, sh, ih, p, abw, e) => { const s = a[k+'s'], i = a[k+'i'];
    return li(`${nm} (${k === 'AZ' ? 'Plan' : 'Soll'}) [€]`, `${sh} × ${p} = <b>${nf(s)} €</b>`) + li(`${nm} (Ist) [€]`, `${ih} × ${p} = <b>${nf(i)} €</b>`)
      + li(abw, `${nf(s)} € ÷ ${nf(i)} € = <b style="color:var(--${cls(ratio(s,i), k === 'AZ')}T)">${chip({r: ratio(s,i)}, k)}</b>`) + li(e, `${nf(s)} € − ${nf(i)} € = <b>${eur(s-i)}</b>`); };
  let L = '', T = '';
  if (S.f === 'FZ') {
    L = li('Preis', `Grenzkosten = <b>${pr}</b> (Blatt „Stundensätze“, Spalte O)`) + blk('FZ','FZ',`FZ S1 ${nf(a.fs,2)} h`,`FZ Ist ${nf(a.fi,2)} h`, one ? pr : 'Grenzkosten','Abw. FZ [%]','FZ [€]');
    T = a.fi > a.fs ? `Die Anlage lief <b>${nf(a.fi-a.fs,2)} h länger</b> als geplant. Jede Stunde kostet ${one ? '<b>' + nf(R,2) + ' €</b>' : 'die Grenzkosten der KST'}. Das ergibt <b>${eur(v.d)}</b>.` : `Die Anlage lief <b>${nf(a.fs-a.fi,2)} h schneller</b> als geplant: <b>${eur(v.d)}</b>.`;
  } else if (S.f === 'RZ') {
    L = li('Preis', `Grenzkosten = <b>${pr}</b>`) + blk('RZ','RZ',`RZ S1 ${nf(a.rs,2)} h`,`RZ Ist ${nf(a.ri,2)} h`, one ? pr : 'Grenzkosten','Abw. RZ [%]','RZ [€]');
    T = a.ri > a.rs ? `Das Rüsten dauerte <b>${nf(a.ri-a.rs,2)} h länger</b> als geplant: <b>${eur(v.d)}</b>.` : `Das Rüsten war <b>${nf(a.rs-a.ri,2)} h schneller</b>: <b>${eur(v.d)}</b>.`;
  } else if (S.f === 'AZ') {
    L = li('AZ Plan', one ? `AZ-Anteil ${nf(z[0],2)} h ÷ ${nf(z[1],2)} h = <b>${nf(z[0]/z[1]*100,2)} %</b> (Plandaten BI) × (FZ Ist + RZ Ist + AUZ Ist) ${nf(a.fi+a.ri+a.zi,2)} h = <b>${nf(a.zp,2)} h</b>` : `AZ-Anteil je KST × (FZ Ist + RZ Ist + AUZ Ist) = <b>${nf(a.zp,2)} h</b>`)
      + blk('AZ','AZ',`AZ Plan ${nf(a.zp,2)} h`,`AUZ Ist ${nf(a.zi,2)} h`, one ? pr : 'Grenzkosten','Abw. AZ [%]','AZ [€]');
    T = a.zi > a.zp ? `Erlaubt waren <b>${nf(a.zp,2)} h</b> Ausfall, gestanden hat die Anlage <b>${nf(a.zi,2)} h</b>: <b>${eur(v.d)}</b>.` : `Weniger Ausfall als erlaubt. Der nicht genutzte Zuschlag zählt als Plus: <b>${eur(v.d)}</b>.`;
  } else if (S.f === 'AU') {
    L = li('Ausschuss [kg]', `Aus.Ges. S1 = Anfahraus. S1 ${nf(a.as)} + Aus.lfd S1 ${nf(a.ls)} = <b>${nf(a.gs)} kg</b><br>Aus.Ges. Ist = Anfahraus. Ist ${nf(a.ai)} + Aus.lfd Ist ${nf(a.li)} = <b>${nf(a.gi)} kg</b>`)
      + blk('AU','Auss.',`${nf(a.gs)} kg`,`${nf(a.gi)} kg`, nf(K,2) + ' €/kg','Abw. Auss. [%]','Auss. [€]');
    T = a.gi > a.gs ? `<b>${nf(a.gi-a.gs)} kg mehr</b> Ausschuss als geplant: beim Anfahren ${fd(a.ai-a.as,'kg')}, im laufenden Betrieb ${fd(a.li-a.ls,'kg')}. Ergebnis: <b>${eur(v.d)}</b>.` : `<b>${nf(a.gs-a.gi)} kg weniger</b> Ausschuss als geplant: <b>${eur(v.d)}</b>.`;
  } else if (S.f === 'M') {
    L = li('Menge S1 / Menge Ist', `${nf(a.ms)} kg / <b>${nf(a.mi)} kg</b> (${pct(ratio(a.mi, a.ms))})`) + li('Leistung S1', `Menge Ist ÷ FZ S1 = <b>${a.fs ? nf(a.mi/a.fs) : '–'} kg/h</b>`) + li('Leistung Ist', `Menge Ist ÷ FZ Ist = <b>${a.fi ? nf(a.mi/a.fi) : '–'} kg/h</b>`) + li('Anz. Aufträge', `<b>${nf(a.n)}</b>`);
    T = 'Menge hat keinen eigenen Euro-Wert. Wie schnell die Anlage lief (Leistung), steckt in <b>FZ</b>.';
  } else {
    const tab = `<table class="tr"><tr><th></th><th>Soll / Plan [€]</th><th>Ist [€]</th><th>[€]</th></tr>${PARTS.map(([k,n]) => `<tr><td>${n}</td><td>${nf(a[k+'s'])}</td><td>${nf(a[k+'i'])}</td><td style="color:var(--${a[k+'s'] - a[k+'i'] < 0 ? 'bad' : 'good'}T)">${eur(a[k+'s'] - a[k+'i'])}</td></tr>`).join('')}<tr><td>Gesamt</td><td><b>${nf(a.Gs)}</b></td><td><b>${nf(a.Gi)}</b></td><td><b>${eur(a.Gs - a.Gi)}</b></td></tr></table>`;
    L = tab + '<ol class="stp" style="margin-top:8px">' + li('Abw. Gesamt [%]', `Gesamt (Soll) [€] ÷ Gesamt (Ist) [€] = <b style="color:var(--${st}T)">${pct(v.r)}</b>`) + li('Ges.Kosten [€]', `Gesamt (Soll) [€] − Gesamt (Ist) [€] = <b>${eur(v.d)}</b>`) + '</ol>';
    const Lx = losses(a); T = Lx[0][1] < 0 ? `Größter Verlust: <b>${Lx[0][0]}</b> mit <b>${eur(Lx[0][1])}</b>.` : 'Alle vier Faktoren liegen im Soll.';
    $('calcL').innerHTML = head + L; $('calcR').innerHTML = `<h3>In einem Satz</h3><div class="big">${T}</div><h3 style="margin-top:22px">So lesen</h3><div class="hint">Abw. = Soll ÷ Ist. 100 % heißt genau im Soll. Über 100 % = günstiger als geplant, unter 100 % = teurer.</div>`; return;
  }
  $('calcL').innerHTML = head + `<ol class="stp">${L}</ol>`;
  $('calcR').innerHTML = `<h3>In einem Satz</h3><div class="big">${T}</div><h3 style="margin-top:22px">Was wird gemessen?</h3><div class="hint">${f.exp}</div>`;
}

export function ticker(c, R) {
  const {D, REF, MS} = c;
  const it = MS.map(k => {
    const a = agg(D.filter(r => r.k === k && R(r)), REF), on = c.OWN['kst|' + k];
    if (!a.rows) return `<span class="tk-i"><b>${k}</b> keine Buchung</span>`;
    const v = val(a, 'G', 'e'), st = cls(v.r, 1), L = losses(a);
    return `<span class="tk-i"><b>${k}</b> Ges.Kosten <b>${eur(v.d)}</b> (${pct(v.r)}) <span class="tag ${st}">${{top:'TOP', good:'IM SOLL', mid:'KNAPP', bad:'ROT'}[st]}</span>${L[0][1] < 0 ? ` · größter Verlust ${L[0][0]} ${eur(L[0][1])}` : ''}${on ? ` · ${esc(on)}` : ''}</span>`;
  });
  const run = it.join('<span class="sep2"></span>') + '<span class="sep2"></span>';
  $('tk').innerHTML = run + run;
}

// Ampelpunkt je Kennzahl für die Seitenleiste unten
export function status(c, a) { const o = {}; for (const f of FAC) { const v = val(a, f.k, f.k === 'M' ? 'q' : 'e'); o[f.k] = a.rows ? cls(v.r, f.nb) : 'none'; } return o; }
