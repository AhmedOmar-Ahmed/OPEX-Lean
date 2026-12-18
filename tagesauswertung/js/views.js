// Seiten des Boards
import {agg, val, ratio, cls, nf, eur, pct, fq, fd, esc, fdate, MON, MONL} from './calc.js';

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
  return S.per === 'd' ? fdate(S.day)
    : S.per === 'm' ? MONL[+S.day.slice(5,7)-1] + ' ' + S.day.slice(0,4) + ' bis ' + fdate(S.day)
    : 'Jahr ' + S.day.slice(0,4) + ' bis ' + fdate(S.day);
}
const scope = S => S.m === 'all' ? 'Bereich 31010' : 'KST ' + esc(S.m);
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
  $('loc').innerHTML = `Lengerich<span class="sep">·</span>Blasfolie<span class="sep">·</span><span class="ar">${scope(S)}</span>`;
  const L = losses(a);
  $('find').textContent = a.rows
    ? `${perTxt(S)}: Ges.Kosten ${eur(a.Gs - a.Gi)} gegenüber Soll (${pct(ratio(a.Gs, a.Gi))})` + (L[0][1] < 0 ? ` · größter Verlust: ${L[0][0]} ${eur(L[0][1])}` : ' · alle Faktoren im Soll')
    : `${perTxt(S)}: keine Produktion gebucht`;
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
    return `<div class="pan gc" data-go="kpi-${k}" role="button" tabindex="0"><div class="gn">${f.n} <span>${f.sub}</span></div>${gaugeSvg(a.rows ? v.r : null, f.nb, a.rows ? chip(v, k) : '–')}
      <div class="gst ${st}">${STAT[st]}</div>
      <div class="kn"><div class="kd-n"><b>${nf(v.s)} €</b><span>${k === 'AZ' ? 'Plan' : 'Soll'}</span></div><div class="kd-n"><b>${nf(v.i)} €</b><span>Ist</span></div><div class="kd-n"><b style="color:var(--${st}T)">${eur(v.d)}</b><span>Abw. [€]</span></div></div></div>`;
  }).join('');
  swing();
}

// Größe eines SVG in Bühnen-Pixeln (die Bühne ist skaliert)
function size(svg) {
  const b = svg.getBoundingClientRect(), sc = $('stage').getBoundingClientRect().width / 1920 || 1;
  return [Math.max(200, b.width / sc), Math.max(120, b.height / sc)];
}

// KST-Diagramm: je Anlage Soll (hell, gestrichelt) neben Ist (farbig)
export function kst(c, R) {
  const {S, D, REF, MS, U} = c, svg = $('kstSvg'), [W, H] = size(svg), u = U(), f = F(S.f);
  const unit = S.f === 'G' ? '€' : S.f === 'M' ? 'kg' : u === 'e' ? '€' : S.f === 'AU' ? 'kg' : 'Stunden';
  $('kstH').textContent = `KST-Diagramm · ${f.title} in ${unit} · ${perTxt(S)}`;
  $('kstExp').textContent = f.exp;
  const d = MS.map(k => ({k, v: val(agg(D.filter(r => r.k === k && R(r)), REF), S.f, u)}));
  const top = Math.max(1, ...d.map(x => Math.max(x.v.s, x.v.i))), mx = top * 1.15;
  const pl = 100, pr = 10, pt = 34, pb = 118, cw = (W - pl - pr) / d.length, ih = H - pt - pb, y = v => pt + ih - v / mx * ih, base = pt + ih;
  const short = (v, un) => fq(v, un).replace(/ (€|kg|h)$/, '');
  let s = '';
  for (let i = 0; i <= 4; i++) { const v = top * i / 4, yy = y(v); s += `<line class="c-grid" x1="${pl}" x2="${W-pr}" y1="${yy}" y2="${yy}"/><text class="c-ax" x="${pl-10}" y="${yy+5}" text-anchor="end">${fq(v, d[0].v.un)}</text>`; }
  d.forEach((x, i) => {
    const cx = pl + i * cw + cw / 2, bw = Math.min(64, cw * .3), st = cls(x.v.r, f.nb), none = !x.v.s && !x.v.i;
    if (S.m == x.k) s += `<rect x="${pl+i*cw+4}" y="${pt-24}" width="${cw-8}" height="${ih+pb+20}" rx="14" fill="#009fe31f"/>`;
    s += `<g class="kb" data-ak="${x.k}" style="cursor:pointer"><rect x="${pl+i*cw}" y="${pt-24}" width="${cw}" height="${ih+pb+20}" fill="transparent"/>`;
    if (!none) {
      const hs = Math.max(0, base - y(x.v.s)), hi = Math.max(4, base - y(x.v.i));
      s += `<rect class="c-soll grow" x="${cx-bw-4}" y="${base-hs}" width="${bw}" height="${hs}" rx="6"/>`
        + `<rect class="grow" x="${cx+4}" y="${base-hi}" width="${bw}" height="${hi}" rx="6" fill="${cv(st)}" style="animation-delay:.15s"/>`
        + `<text class="c-sv" x="${cx-4-bw/2}" y="${base-hs-8}" text-anchor="middle">${short(x.v.s, x.v.un)}</text>`
        + `<text class="c-val" x="${cx+4+bw/2}" y="${base-hi-8}" text-anchor="middle" fill="var(--${st}T)">${short(x.v.i, x.v.un)}</text>`
        + `<text class="c-bl" x="${cx-4-bw/2}" y="${base+17}" text-anchor="middle">Soll</text><text class="c-bl" x="${cx+4+bw/2}" y="${base+17}" text-anchor="middle">Ist</text>`;
    }
    s += `<text class="c-lab" x="${cx}" y="${base+48}" text-anchor="middle">${x.k}</text>`;
    s += none ? `<text class="c-ax" x="${cx}" y="${base+76}" text-anchor="middle">keine Buchung</text>`
      : `<rect x="${cx-62}" y="${base+60}" width="124" height="26" rx="13" fill="${cv(st)}"/><text x="${cx}" y="${base+78}" text-anchor="middle" fill="#fff" font-size="15" font-weight="800">${chip(x.v, S.f)}</text><text x="${cx}" y="${base+108}" text-anchor="middle" font-size="17" font-weight="800" fill="var(--${st}T)">${fd(x.v.d, x.v.un)}</text>`;
    s += '</g>';
  });
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.innerHTML = s;
}

// Abw. [%] je Tag (oder Monat) mit Ziellinie 100 % – wie im KPI Cockpit
function dayKeys(S) {
  const y0 = S.day.slice(0,4);
  return S.per === 'y' ? MON.map((m, i) => y0 + '-' + String(i+1).padStart(2,'0'))
    : Array.from({length: new Date(+y0, +S.day.slice(5,7), 0).getDate()}, (_, i) => S.day.slice(0,7) + '-' + String(i+1).padStart(2,'0'));
}
function ratioChart(svg, c, f, filt, opt = {}) {
  const {S, D, REF} = c, [W, H] = size(svg), byM = S.per === 'y', keys = dayKeys(S), fo = F(f);
  const pts = keys.map(k => { const rs = D.filter(r => filt(r) && (byM ? r.t.slice(0,7) === k : r.t === k)); const v = val(agg(rs, REF), f, 'e'); return {k, v, has: rs.length > 0}; });
  const small = !!opt.small, pl = small ? 46 : 64, pr = 10, pt = small ? 10 : 18, pb = small ? 24 : 34, ih = H - pt - pb, cw = (W - pl - pr) / keys.length;
  const y = v => pt + ih - Math.min(1.5, v) / 1.5 * ih, base = pt + ih;
  let s = '';
  for (const g of [0, .5, 1, 1.5]) s += `<line class="c-grid" x1="${pl}" x2="${W-pr}" y1="${y(g)}" y2="${y(g)}"/><text class="c-ax${small ? ' sm' : ''}" x="${pl-8}" y="${y(g)+5}" text-anchor="end">${g * 100} %</text>`;
  let ok = 0, n = 0;
  pts.forEach((p, i) => {
    if (!p.has || p.v.r == null) return;
    n++; if (p.v.r >= 1) ok++;
    const r = isFinite(p.v.r) ? p.v.r : 1.5, x = pl + i * cw, bw = Math.max(2, cw * .62), sel = byM ? S.day.slice(0,7) === p.k : S.day === p.k;
    s += `<rect class="tb grow" data-t="${p.k}" x="${(x+(cw-bw)/2).toFixed(1)}" y="${y(r).toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(3, base - y(r)).toFixed(1)}" rx="3" fill="${cv(cls(p.v.r, fo.nb))}" style="animation-delay:${(i*.015).toFixed(3)}s;cursor:pointer" ${sel ? 'stroke="var(--ink)" stroke-width="3"' : ''}><title>${byM ? MONL[i] : fdate(p.k)}: ${chip(p.v, f)} · ${eur(p.v.d)}</title></rect>`;
  });
  s += `<line class="c-tgt" x1="${pl}" x2="${W-pr}" y1="${y(1)}" y2="${y(1)}"/>`;
  if (!small) s += `<text class="c-tl" x="${W-pr-6}" y="${y(1)-8}" text-anchor="end">Ziel 100 %</text>`;
  const step = small ? (byM ? 2 : 7) : (byM ? 1 : 2);
  keys.forEach((k, i) => { if (i % step === 0 || (!byM && S.day === k)) s += `<text class="c-ax${small ? ' sm' : ''}" x="${(pl + i*cw + cw/2).toFixed(1)}" y="${H-6}" text-anchor="middle" ${S.day === k ? 'style="fill:var(--ink);font-weight:800"' : ''}>${byM ? MON[i] : +k.slice(8)}</text>`; });
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.innerHTML = s;
  return {ok, n};
}

// KPI-Seite: Titel wie im KPI Cockpit, Tacho, Verlauf mit Ziellinie, je KST, Verantwortlich
export function kpi(c, a, R) {
  const {S, D, REF, MS} = c, k = S.kp, f = F(k), v = val(a, k, 'e'), q = val(a, k, 'q'), st = a.rows ? cls(v.r, f.nb) : 'none';
  const unitQ = k === 'G' ? '€' : k === 'AU' || k === 'M' ? 'kg' : 'h';
  $('kpiHead').innerHTML = `<div class="kd-status ${st}"><div class="kd-ico" style="background:${cv(st)}">${f.ic}</div>
    <div class="kt"><b>${f.title}</b><small>${f.exp}</small></div>
    <div class="kr2"><span class="pill ${st}">${STAT[st]}</span>${owner(c, 'kpi', k)}<div class="kd-range"><small>Zeitraum</small><b>${perTxt(S)}</b><small>${scope(S)}</small></div></div></div>`;
  $('kpiGauge').innerHTML = `<h3>Abw. = Soll ÷ Ist</h3>${gaugeSvg(a.rows ? (k === 'M' ? q.r : v.r) : null, f.nb, a.rows ? chip(k === 'M' ? q : v, k) : '–')}
    <div class="kn">${k === 'M'
      ? `<div class="kd-n"><b>${nf(a.ms)} kg</b><span>Menge S1</span></div><div class="kd-n"><b>${nf(a.mi)} kg</b><span>Menge Ist</span></div><div class="kd-n"><b style="color:var(--${st}T)">${fd(a.mi - a.ms, 'kg')}</b><span>Ist − Soll</span></div>`
      : `<div class="kd-n"><b>${fq(q.s, unitQ)}</b><span>${k === 'AZ' ? 'AZ Plan' : k === 'G' ? 'Soll [€]' : 'Soll'}</span></div><div class="kd-n"><b>${fq(q.i, unitQ)}</b><span>Ist</span></div><div class="kd-n big"><b style="color:var(--${st}T)" data-cu="${v.d}">${eur(v.d)}</b><span>${k === 'G' ? 'Ges.Kosten [€]' : f.n + ' [€]'}</span></div>`}</div>`;
  const filt = r => c.inM(r), res = ratioChart($('kpiSvg'), c, k, filt);
  $('kpiChH').innerHTML = `<h3>Abw. ${f.n} je ${S.per === 'y' ? 'Monat' : 'Tag'} · ${S.per === 'y' ? 'Jahr ' + S.day.slice(0,4) : MONL[+S.day.slice(5,7)-1] + ' ' + S.day.slice(0,4)}</h3><span class="inz"><b>${res.ok}</b> von ${res.n} ${S.per === 'y' ? 'Monaten' : 'Tagen'} im Ziel</span>`;
  // je KST
  const d = MS.map(m => { const b = agg(D.filter(r => r.k === m && R(r)), REF), w = val(b, k, k === 'M' ? 'q' : 'e'); return {m, w, n: b.rows}; });
  const mx = Math.max(1, ...d.map(x => Math.abs(x.w.d)));
  $('kpiKst').innerHTML = `<h3>${f.n} je KST · ${perTxt(S)} · anklicken = Anlagen-Seite</h3><div class="kk">` + d.map(x => {
    const s2 = x.n ? cls(x.w.r, f.nb) : 'none';
    return `<div class="kkc ${s2}${S.m == x.m ? ' sel' : ''}" data-ak="${x.m}" role="button" tabindex="0"><b>${x.m}</b><em>${x.n ? fd(x.w.d, x.w.un) : 'keine Buchung'}</em><span class="chp ${s2}">${x.n ? chip(x.w, k) : '–'}</span></div>`;
  }).join('') + '</div>';
  swing(); countUp($('kpiGauge'));
}

// Anlagen-Seite: eine KST allein mit allen KPIs
export function anlage(c, R) {
  const {S, D, REF, MS} = c, k = c.AK(), a = agg(D.filter(r => r.k === k && R(r)), REF);
  $('anlHead').innerHTML = `<div class="kd-status ${a.rows ? cls(ratio(a.Gs, a.Gi), 1) : 'none'}"><div class="kd-ico" style="background:#009fe3">${k}</div>
    <div class="kt"><b>KST ${k} · ${esc(REF.desc[k] || '')}</b><small>Alle Kennzahlen dieser Anlage. ${S.m === 'all' ? 'Im Rundlauf wechselt die Anlage automatisch.' : 'Anlage ist fest ausgewählt.'}</small></div>
    <div class="kr2">${owner(c, 'kst', String(k))}<div class="kd-range"><small>Zeitraum</small><b>${perTxt(S)}</b></div></div></div>
    <div class="ktabs">${MS.map(m => `<button data-ak="${m}" class="${m === k ? 'on' : ''}">${m}</button>`).join('')}</div>`;
  $('anlTiles').innerHTML = ['G','FZ','RZ','AZ','AU'].map(x => {
    const f = F(x), v = val(a, x, 'e'), st = a.rows ? cls(v.r, f.nb) : 'none';
    return `<div class="mt ${st}" data-go="kpi-${x}" role="button" tabindex="0"><div><b>${f.n}</b><small>${f.sub}</small></div><div class="mv"><b data-cu="${a.rows ? v.d : 0}">${a.rows ? eur(v.d) : '–'}</b><span class="chp ${st}">${a.rows ? chip(v, x) : '–'}</span></div></div>`;
  }).join('');
  ['FZ','RZ','AZ','AU'].forEach(x => { const r = ratioChart($('anl' + x), c, x, r2 => r2.k === k, {small: true}); $('anl' + x + 'h').innerHTML = `<b>${F(x).title}</b><span>${r.ok} von ${r.n} im Ziel</span>`; });
  // Bemerkungen & Maßnahmen aus der Excel (Spalten Problem, Ursache, Maßnahmen, Verantwortlicher, Status)
  let acts = c.ACT.filter(x => x.kst === k && R({t: x.day})), head = `Bemerkungen &amp; Maßnahmen · ${acts.length} im Zeitraum`;
  if (!acts.length) { acts = c.ACT.filter(x => x.kst === k && x.day <= S.day); head = 'Letzte Bemerkungen &amp; Maßnahmen vor dem ' + fdate(S.day); }
  $('anlAct').innerHTML = `<h3>${head}</h3>` + (acts.length ? acts.slice(0, 7).map(x => {
    const s3 = ASTAT[x.status];
    return `<div class="ac"><div class="ah"><b>${fdate(x.day)}</b>${x.problem ? `<span class="tg">${esc(x.problem)}</span>` : ''}${s3 ? `<span class="chp ${s3[1]}">${s3[0]}</span>` : ''}</div>
      ${x.ursache ? `<div class="au">${esc(x.ursache)}</div>` : ''}${x.massnahme ? `<div class="am"><span>Maßnahme</span> ${esc(x.massnahme)}</div>` : ''}${x.verantwortlich ? `<div class="av"><span>Verantwortlich</span> <b>${esc(x.verantwortlich)}</b>${x.zieltermin ? ` · bis ${fdate(x.zieltermin)}` : ''}</div>` : ''}</div>`;
  }).join('') : '<div class="ac none">Für diese Anlage gibt es keine Bemerkungen.</div>');
  countUp($('anlTiles'));
}

export function trend(c) {
  const {S, D, REF, inM, U, LAST} = c, svg = $('trSvg'), [W, H] = size(svg), u = U(), f = F(S.f), y0 = S.day.slice(0,4), byM = S.per === 'y', keys = dayKeys(S);
  const pts = keys.map(k => { const rs = D.filter(r => inM(r) && (byM ? r.t.slice(0,7) === k : r.t === k)); return {k, v: val(agg(rs, REF), S.f, u), has: rs.length > 0}; });
  let cum = 0; pts.forEach(p => { cum += p.has ? p.v.d : 0; p.c = cum; });
  const un = pts[0].v.un, mx = Math.max(1, ...pts.map(p => Math.abs(p.v.d))) * 1.1, cm = Math.max(1, ...pts.map(p => Math.abs(p.c))) * 1.1;
  const pl = 120, pr = 120, pt = 24, pb = 44, cw = (W - pl - pr) / keys.length, mid = pt + (H - pt - pb) / 2, hh = (H - pt - pb) / 2;
  $('trH').textContent = `Verlauf · ${f.title} · ${byM ? 'je Monat' : 'je Tag'} · ${scope(S)} · ${byM ? 'Jahr ' + y0 : MONL[+S.day.slice(5,7)-1] + ' ' + y0}`;
  $('trExp').textContent = `Balken = Soll − Ist je ${byM ? 'Monat' : 'Tag'}: über der Null = günstiger als geplant, unter der Null = Verlust. Die blaue Linie zählt alles zusammen (rechte Achse).`;
  let s = '', path = '';
  for (const t of [-1, -.5, 0, .5, 1]) { const yy = mid - t * hh; s += `<line class="c-grid" x1="${pl}" x2="${W-pr}" y1="${yy}" y2="${yy}" ${t === 0 ? 'stroke-width="2.5"' : ''}/><text class="c-ax" x="${pl-10}" y="${yy+5}" text-anchor="end">${fd(t*mx/1.1, un)}</text><text class="c-ax" x="${W-pr+10}" y="${yy+5}" style="fill:#5ccbf5">${fd(t*cm/1.1, un)}</text>`; }
  pts.forEach((p, i) => {
    const x = pl + i * cw, bw = Math.max(3, cw * .62), h = Math.abs(p.v.d) / mx * hh, yy = p.v.d >= 0 ? mid - h : mid, sel = byM ? S.day.slice(0,7) === p.k : S.day === p.k;
    if (p.has) s += `<rect class="tb ${p.v.d >= 0 ? 'grow' : 'growd'}" data-t="${p.k}" x="${(x+(cw-bw)/2).toFixed(1)}" y="${yy.toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(2,h).toFixed(1)}" rx="4" fill="${cv(cls(p.v.r, f.nb))}" ${sel ? 'stroke="var(--ink)" stroke-width="3"' : ''} style="cursor:pointer;animation-delay:${(i*.015).toFixed(3)}s"><title>${byM ? MONL[i] : fdate(p.k)}: ${fd(p.v.d, un)} (${chip(p.v, S.f)})</title></rect>`;
    const cx = x + cw / 2, cy = mid - p.c / cm * hh;
    if (p.has || (!byM && p.k <= LAST)) path += (path ? 'L' : 'M') + cx.toFixed(1) + ' ' + cy.toFixed(1);
    s += `<text class="c-ax" x="${cx.toFixed(1)}" y="${H-14}" text-anchor="middle" ${sel ? 'style="fill:var(--ink);font-weight:800"' : ''}>${byM ? MON[i] : +p.k.slice(8)}</text>`;
  });
  s += `<path class="draw" d="${path}" fill="none" stroke="#5ccbf5" stroke-width="3.5" stroke-linejoin="round" pathLength="1"/>`;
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
  const head = `<div class="kd-status ${st}"><div class="kd-ico" style="background:${cv(st)}">${f.ic}</div><div class="kt"><b>${S.f === 'G' ? 'Ges.Kosten [€]' : S.f === 'M' ? 'Menge Ist' : f.n + ' [€]'} ${S.f === 'M' ? nf(a.mi) + ' kg' : eur(v.d)}</b><small>${one ? 'KST ' + esc(S.m) + ' · ' + esc(REF.desc[S.m]) : 'Bereich 31010'} · ${perTxt(S)}</small></div></div>`;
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
