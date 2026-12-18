// Seiten des Boards: Übersicht, Tachos, KST-Diagramm, Verlauf, Ampel-Kalender, Rechenweg, Ticker
import {agg, val, ratio, cls, nf, eur, pct, fq, fd, esc, fdate, MON, MONL} from './calc.js';

const $ = id => document.getElementById(id);
const cv = c => `var(--${c})`;
export const FAC = [
  {k:'G', n:'Gesamt', nb:1, sub:'Ges.Kosten [€]'},
  {k:'FZ', n:'FZ', sub:'Fertigungszeit'},
  {k:'RZ', n:'RZ', sub:'Rüstzeit'},
  {k:'AZ', n:'AZ', nb:1, sub:'Ausfallzeit'},
  {k:'AU', n:'Auss.', sub:'Ausschuss'},
  {k:'M', n:'Menge', nb:1, sub:'Menge Ist ÷ Menge S1'}
];
export const F = k => FAC.find(f => f.k === k);
const PARTS = [['FZ','FZ'],['RZ','RZ'],['AZ','AZ'],['AU','Auss.']];
const losses = a => PARTS.map(([k,n]) => [n, a[k+'s'] - a[k+'i'], k]).sort((x,y) => x[1] - y[1]);

export function perTxt(S) {
  return S.per === 'd' ? fdate(S.day)
    : S.per === 'm' ? MONL[+S.day.slice(5,7)-1] + ' ' + S.day.slice(0,4) + ' bis ' + fdate(S.day)
    : 'Jahr ' + S.day.slice(0,4) + ' bis ' + fdate(S.day);
}
const scope = S => S.m === 'all' ? 'Bereich 31010' : 'KST ' + esc(S.m);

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
    const f = F(k), v = val(a, k, 'e'), st = a.rows ? cls(v.r, f.nb) : 'none', mx = Math.max(v.s, v.i, 1);
    const q = val(a, k, 'q');
    const dq = k === 'G' ? `Abw. Gesamt ${pct(v.r)}` : k === 'AU' ? `${fd(q.d,'kg')} gegenüber Aus.Ges. S1` : `${fd(q.d,'h')} gegenüber ${k === 'AZ' ? 'AZ Plan' : k + ' S1'}`;
    return `<div class="bvt ${st}${S.f === k ? ' sel' : ''}" data-f="${k}" role="button" tabindex="0">
      <div class="bvt-top"><div class="bvt-name">${f.n}<small>${f.sub}</small></div><span class="bchip">${pct(v.r)}</span></div>
      <div><div class="bval">${a.rows ? eur(v.d) : '–'}</div><div class="bdelta">${a.rows ? dq : 'keine Buchung'}</div></div>
      <div class="bbar"><div class="bfill" style="width:${(v.i/mx*100).toFixed(1)}%"></div><div class="bm" style="left:${(v.s/mx*100).toFixed(1)}%"></div></div>
      <div class="bvt-foot"><span>${k === 'AZ' ? 'Plan' : 'Soll'} <b>${nf(v.s)} €</b></span><span>Ist <b>${nf(v.i)} €</b></span></div></div>`;
  }).join('');
}

export function rank(c, R) {
  const {S, D, REF, MS} = c;
  const d = MS.map(k => { const a = agg(D.filter(r => r.k === k && R(r)), REF); return {k, v: a.Gs - a.Gi, r: ratio(a.Gs, a.Gi), n: a.rows}; });
  const mx = Math.max(1, ...d.map(x => Math.abs(x.v)));
  $('kstRank').innerHTML = d.map(x => {
    const w = Math.abs(x.v) / mx * 50, st = cls(x.r, 1);
    return `<div class="kr${S.m == x.k ? ' sel' : ''}" data-k="${x.k}" role="button" tabindex="0"><div class="n">${x.k}<small>${esc(REF.desc[x.k])}</small></div>
      <div class="dv"><div class="z"></div>${x.n ? `<div class="b" style="${x.v < 0 ? 'right' : 'left'}:50%;width:${w.toFixed(1)}%;background:${cv(st)}"></div>` : ''}</div>
      <div class="v" style="color:${x.n ? `var(--${st}T)` : 'var(--none)'}">${x.n ? eur(x.v) : '–'}</div></div>`;
  }).join('');
}

export function pareto(c, a) {
  const L = losses(a), loss = L.filter(x => x[1] < 0).reduce((s, x) => s + x[1], 0), mx = Math.max(1, ...L.map(x => Math.abs(x[1])));
  $('pareto').innerHTML = L.map(([n, v]) => `<div class="pr"><div class="l">${n}</div><div class="t"><i style="width:${(Math.abs(v)/mx*100).toFixed(1)}%;background:${v < 0 ? 'var(--bad)' : 'var(--good)'}"></i><em>${v < 0 && loss < 0 ? nf(v/loss*100) + ' % der Verluste' : v > 0 ? 'besser als Soll' : ''}</em></div><div class="v" style="color:${v < 0 ? 'var(--badT)' : 'var(--goodT)'}">${eur(v)}</div></div>`).join('');
  if (!a.rows) { $('say').textContent = 'Im gewählten Zeitraum ist nichts gebucht.'; return; }
  const tr = {
    FZ: a.fi > a.fs ? `Die Anlagen liefen <b>${nf(a.fi - a.fs, 1)} h länger</b> als geplant.` : `Die Anlagen liefen <b>${nf(a.fs - a.fi, 1)} h schneller</b> als geplant.`,
    RZ: a.ri > a.rs ? `Das Rüsten dauerte <b>${nf(a.ri - a.rs, 1)} h länger</b>.` : `Das Rüsten war <b>${nf(a.rs - a.ri, 1)} h schneller</b>.`,
    AZ: a.zi > a.zp ? `Die Anlagen standen <b>${nf(a.zi - a.zp, 1)} h länger still</b> als erlaubt.` : `Weniger Ausfall als erlaubt (<b>${nf(a.zp - a.zi, 1)} h</b>).`,
    AU: a.gi > a.gs ? `Es gab <b>${nf(a.gi - a.gs)} kg mehr Ausschuss</b> als geplant.` : `Es gab <b>${nf(a.gs - a.gi)} kg weniger Ausschuss</b> als geplant.`
  };
  $('say').innerHTML = (L[0][1] < 0 ? `Größter Hebel: <b>${L[0][0]}</b>. ` : 'Alles im Soll. ') + tr[L[0][2]] + (L[1][1] < 0 ? ' ' + tr[L[1][2]] : '');
}

function gaugeSvg(r, nb, id) {
  const A = v => Math.PI * (1 - (Math.min(1.5, Math.max(.5, v)) - .5));
  const P = (v, rr) => [200 + rr * Math.cos(A(v)), 200 - rr * Math.sin(A(v))];
  const arc = (a, b, col) => { const p = P(a,150), q = P(b,150); return `<path d="M${p[0].toFixed(1)} ${p[1].toFixed(1)}A150 150 0 0 1 ${q[0].toFixed(1)} ${q[1].toFixed(1)}" stroke="${col}" stroke-width="26" fill="none"/>`; };
  let s = `<path class="g2-rim" d="M28 200A172 172 0 0 1 372 200" fill="none" stroke-width="3"/>` + arc(.5,.9,'var(--bad)') + arc(.9,1,'var(--mid)') + arc(1,1.1,'var(--good)') + arc(1.1,1.5, nb ? 'var(--good)' : 'var(--top)');
  for (let i = 0; i <= 20; i++) { const v = .5 + i * .05, big = i % 2 === 0, p = P(v,180), q = P(v, big ? 166 : 172); s += `<line class="g2-tk" x1="${p[0].toFixed(1)}" y1="${p[1].toFixed(1)}" x2="${q[0].toFixed(1)}" y2="${q[1].toFixed(1)}" stroke-width="${big ? 2.5 : 1.5}"/>`; }
  for (const v of [.5,1,1.5]) { const p = P(v,112); s += `<text class="g2-lim" x="${p[0].toFixed(1)}" y="${(p[1]+5).toFixed(1)}" text-anchor="middle">${Math.round(v*100)}</text>`; }
  const ang = r == null ? -90 : 90 - A(isFinite(r) ? r : 1.5) * 180 / Math.PI;
  s += `<g class="g2-ndlg" data-a="${ang.toFixed(1)}" style="transform:rotate(-90deg)"><path class="g2-ndl" d="M200 52 L208 200 L200 214 L192 200Z"/></g><circle class="g2-hub" cx="200" cy="200" r="15"/>`;
  s += `<text class="g2-val" x="200" y="262" text-anchor="middle" fill="${r == null ? 'var(--none)' : `var(--${cls(r, nb)}T)`}">${pct(r)}</text>`;
  return `<svg viewBox="0 0 400 280" aria-hidden="true">${s}</svg>`;
}
export function gauges(c, a) {
  const {S} = c;
  $('gauges').innerHTML = ['G','FZ','RZ','AZ','AU'].map(k => {
    const f = F(k), v = val(a, k, 'e'), st = a.rows ? cls(v.r, f.nb) : 'none';
    return `<div class="pan gc${S.f === k ? ' sel' : ''}" data-f="${k}" role="button" tabindex="0"><div class="gn">${f.n} <span>${f.sub}</span></div>${gaugeSvg(a.rows ? v.r : null, f.nb)}
      <div class="kn"><div class="kd-n"><b>${nf(v.s)} €</b><span>${k === 'AZ' ? 'Plan' : 'Soll'}</span></div><div class="kd-n"><b>${nf(v.i)} €</b><span>Ist</span></div><div class="kd-n"><b style="color:var(--${st}T)">${eur(v.d)}</b><span>Abw. [€]</span></div></div></div>`;
  }).join('');
  requestAnimationFrame(() => requestAnimationFrame(() => document.querySelectorAll('.g2-ndlg').forEach(g => g.style.transform = `rotate(${g.dataset.a}deg)`)));
}

// Größe eines SVG in Bühnen-Pixeln (die Bühne ist skaliert)
function size(svg) {
  const b = svg.getBoundingClientRect(), sc = $('stage').getBoundingClientRect().width / 1920 || 1;
  return [Math.max(300, b.width / sc), Math.max(200, b.height / sc)];
}

export function kst(c, R) {
  const {S, D, REF, MS, U} = c, svg = $('kstSvg'), [W, H] = size(svg), u = U(), f = F(S.f);
  $('kstH').textContent = `KST-Diagramm · ${f.n} ${S.f === 'G' ? '[€]' : S.f === 'M' ? '[kg]' : u === 'e' ? '[€]' : S.f === 'AU' ? '[kg]' : '[h]'} · ${perTxt(S)}`;
  const d = MS.map(k => ({k, v: val(agg(D.filter(r => r.k === k && R(r)), REF), S.f, u)}));
  const top = Math.max(1, ...d.map(x => Math.max(x.v.s, x.v.i))), mx = top * 1.12;
  const pl = 100, pr = 10, pt = 40, pb = 100, cw = (W - pl - pr) / d.length, ih = H - pt - pb, y = v => pt + ih - v / mx * ih;
  const short = (v, un) => fq(v, un).replace(/ (€|kg|h)$/, '');
  let s = '';
  for (let i = 0; i <= 4; i++) { const v = top * i / 4, yy = y(v); s += `<line class="c-grid" x1="${pl}" x2="${W-pr}" y1="${yy}" y2="${yy}"/><text class="c-ax" x="${pl-10}" y="${yy+5}" text-anchor="end">${fq(v, d[0].v.un)}</text>`; }
  d.forEach((x, i) => {
    const cx = pl + i * cw + cw / 2, bw = Math.min(70, cw * .34), st = cls(x.v.r, f.nb), none = !x.v.s && !x.v.i;
    if (S.m == x.k) s += `<rect x="${pl+i*cw+4}" y="${pt-30}" width="${cw-8}" height="${ih+pb+26}" rx="14" fill="#009fe31f"/>`;
    s += `<g class="kb" data-k="${x.k}" style="cursor:pointer"><rect x="${pl+i*cw}" y="${pt-30}" width="${cw}" height="${ih+pb+26}" fill="transparent"/>`;
    if (!none) s += `<rect class="c-soll" x="${cx-bw-3}" y="${y(x.v.s)}" width="${bw}" height="${Math.max(1, pt+ih-y(x.v.s))}" rx="6"/>`
      + `<rect x="${cx+3}" y="${y(x.v.i)}" width="${bw}" height="${Math.max(1, pt+ih-y(x.v.i))}" rx="6" fill="${cv(st)}"/>`
      + `<text class="c-val" x="${cx+3+bw/2}" y="${y(x.v.i)-8}" text-anchor="middle">${short(x.v.i, x.v.un)}</text>`
      + `<text class="c-ax" x="${cx-3-bw/2}" y="${y(x.v.s)-8}" text-anchor="middle">${short(x.v.s, x.v.un)}</text>`;
    s += `<text class="c-lab" x="${cx}" y="${H-pb+30}" text-anchor="middle">${x.k}</text>`;
    s += none ? `<text class="c-ax" x="${cx}" y="${H-pb+58}" text-anchor="middle">keine Buchung</text>`
      : `<rect x="${cx-50}" y="${H-pb+40}" width="100" height="26" rx="13" fill="${cv(st)}"/><text x="${cx}" y="${H-pb+58}" text-anchor="middle" fill="#fff" font-size="15" font-weight="800">${pct(x.v.r)}</text><text x="${cx}" y="${H-pb+90}" text-anchor="middle" font-size="16" font-weight="800" fill="var(--${st}T)">${fd(x.v.d, x.v.un)}</text>`;
    s += '</g>';
  });
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.innerHTML = s;
}

export function trend(c) {
  const {S, D, REF, inM, U, LAST} = c, svg = $('trSvg'), [W, H] = size(svg), u = U(), f = F(S.f), y0 = S.day.slice(0,4), byM = S.per === 'y';
  const keys = byM ? MON.map((m, i) => y0 + '-' + String(i+1).padStart(2,'0'))
    : Array.from({length: new Date(+y0, +S.day.slice(5,7), 0).getDate()}, (_, i) => S.day.slice(0,7) + '-' + String(i+1).padStart(2,'0'));
  const pts = keys.map(k => { const rs = D.filter(r => inM(r) && (byM ? r.t.slice(0,7) === k : r.t === k)); return {k, v: val(agg(rs, REF), S.f, u), has: rs.length > 0}; });
  let cum = 0; pts.forEach(p => { cum += p.has ? p.v.d : 0; p.c = cum; });
  const un = pts[0].v.un, mx = Math.max(1, ...pts.map(p => Math.abs(p.v.d))) * 1.1, cm = Math.max(1, ...pts.map(p => Math.abs(p.c))) * 1.1;
  const pl = 120, pr = 120, pt = 24, pb = 44, cw = (W - pl - pr) / keys.length, mid = pt + (H - pt - pb) / 2, hh = (H - pt - pb) / 2;
  $('trH').textContent = `Verlauf · ${f.n} · Soll − Ist je ${byM ? 'Monat' : 'Tag'} · ${scope(S)} · ${byM ? 'Jahr ' + y0 : MONL[+S.day.slice(5,7)-1] + ' ' + y0}`;
  let s = '', path = '';
  for (const t of [-1, -.5, 0, .5, 1]) { const yy = mid - t * hh; s += `<line class="c-grid" x1="${pl}" x2="${W-pr}" y1="${yy}" y2="${yy}" ${t === 0 ? 'stroke-width="2"' : ''}/><text class="c-ax" x="${pl-10}" y="${yy+5}" text-anchor="end">${fd(t*mx/1.1, un)}</text><text class="c-ax" x="${W-pr+10}" y="${yy+5}" style="fill:#5ccbf5">${fd(t*cm/1.1, un)}</text>`; }
  pts.forEach((p, i) => {
    const x = pl + i * cw, bw = Math.max(3, cw * .62), h = Math.abs(p.v.d) / mx * hh, yy = p.v.d >= 0 ? mid - h : mid, sel = byM ? S.day.slice(0,7) === p.k : S.day === p.k;
    if (p.has) s += `<rect class="tb" data-t="${p.k}" x="${(x+(cw-bw)/2).toFixed(1)}" y="${yy.toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(2,h).toFixed(1)}" rx="4" fill="${cv(cls(p.v.r, f.nb))}" ${sel ? 'stroke="var(--ink)" stroke-width="3"' : ''} style="cursor:pointer"><title>${byM ? MONL[i] : fdate(p.k)}: ${fd(p.v.d, un)} (${pct(p.v.r)})</title></rect>`;
    const cx = x + cw / 2, cy = mid - p.c / cm * hh;
    if (p.has || (!byM && p.k <= LAST)) path += (path ? 'L' : 'M') + cx.toFixed(1) + ' ' + cy.toFixed(1);
    s += `<text class="c-ax" x="${cx.toFixed(1)}" y="${H-14}" text-anchor="middle" ${sel ? 'style="fill:var(--ink);font-weight:800"' : ''}>${byM ? MON[i] : +p.k.slice(8)}</text>`;
  });
  s += `<path d="${path}" fill="none" stroke="#5ccbf5" stroke-width="3.5" stroke-linejoin="round"/>`;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.innerHTML = s;
}

export function heat(c) {
  const {S, D, REF, MS, U} = c, ym = S.day.slice(0,7), n = new Date(+ym.slice(0,4), +ym.slice(5,7), 0).getDate(), f = F(S.f), u = U(), hm = $('hm');
  $('hmH').textContent = `Ampel-Kalender · ${f.n} · ${MONL[+ym.slice(5,7)-1]} ${ym.slice(0,4)}`;
  hm.style.gridTemplateColumns = `80px repeat(${n},minmax(0,1fr))`;
  hm.style.gridTemplateRows = `28px repeat(${MS.length},minmax(0,1fr))`;
  let s = '<div></div>' + Array.from({length: n}, (_, i) => { const w = new Date(+ym.slice(0,4), +ym.slice(5,7)-1, i+1).getDay(); return `<div class="h" style="${w === 0 || w === 6 ? 'opacity:.5' : ''}">${i+1}</div>`; }).join('');
  for (const k of MS) {
    s += `<div class="l">${k}</div>`;
    for (let i = 1; i <= n; i++) {
      const t = ym + '-' + String(i).padStart(2,'0'), rs = D.filter(r => r.k === k && r.t === t), v = rs.length ? val(agg(rs, REF), S.f, u) : null;
      s += `<button class="c${S.day === t && S.m == k ? ' sel' : ''}" data-k="${k}" data-t="${t}" style="background:${v ? cv(cls(v.r, f.nb)) : 'var(--none)'};opacity:${v ? 1 : .25}" title="${k} · ${fdate(t)}${v ? ': ' + pct(v.r) + ' · ' + fd(v.d, v.un) : ''}" aria-label="${k} ${fdate(t)}"></button>`;
    }
  }
  hm.innerHTML = s;
}

const li = (n, e) => `<li><div class="nm">${n}</div><div>${e}</div></li>`;
export function calc(c, a) {
  const {S, REF} = c, f = F(S.f), one = S.m !== 'all', R = one ? REF.rate[S.m] : null, K = one ? REF.scrap[S.m] : 1.8, z = one ? REF.az[S.m] : null;
  if (!a.rows) { $('calcL').innerHTML = '<div class="big">Im gewählten Zeitraum ist nichts gebucht.</div>'; $('calcR').innerHTML = ''; return; }
  const v = val(a, S.f, 'e'), st = cls(v.r, f.nb), pr = one ? nf(R, 2) + ' €/h' : 'Grenzkosten je KST';
  const head = `<div class="kd-status"><div class="kd-ico" style="background:${cv(st)}">${{G:'Σ',AU:'A',M:'M'}[S.f] || S.f}</div><div><b>${S.f === 'G' ? 'Ges.Kosten [€]' : S.f === 'M' ? 'Menge Ist' : f.n + ' [€]'} ${S.f === 'M' ? nf(a.mi) + ' kg' : eur(v.d)}</b><small>${one ? 'KST ' + esc(S.m) + ' · ' + esc(REF.desc[S.m]) : 'Bereich 31010'} · ${perTxt(S)}</small></div></div>`;
  const blk = (k, nm, sh, ih, p, abw, e) => { const s = a[k+'s'], i = a[k+'i'];
    return li(`${nm} (${k === 'AZ' ? 'Plan' : 'Soll'}) [€]`, `${sh} × ${p} = <b>${nf(s)} €</b>`) + li(`${nm} (Ist) [€]`, `${ih} × ${p} = <b>${nf(i)} €</b>`)
      + li(abw, `${nf(s)} € ÷ ${nf(i)} € = <b style="color:var(--${cls(ratio(s,i), k === 'AZ')}T)">${pct(ratio(s,i))}</b>`) + li(e, `${nf(s)} € − ${nf(i)} € = <b>${eur(s-i)}</b>`); };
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
    $('calcL').innerHTML = head + L; $('calcR').innerHTML = `<h3>In einem Satz</h3><div class="big">${T}</div>`; return;
  }
  $('calcL').innerHTML = head + `<ol class="stp">${L}</ol>`;
  $('calcR').innerHTML = `<h3>In einem Satz</h3><div class="big">${T}</div>`;
}

export function ticker(c, R) {
  const {D, REF, MS} = c;
  const it = MS.map(k => {
    const a = agg(D.filter(r => r.k === k && R(r)), REF);
    if (!a.rows) return `<span class="tk-i"><b>${k}</b> keine Buchung</span>`;
    const v = val(a, 'G', 'e'), st = cls(v.r, 1), L = losses(a);
    return `<span class="tk-i"><b>${k}</b> Ges.Kosten <b>${eur(v.d)}</b> (${pct(v.r)}) <span class="tag ${st}">${{top:'TOP', good:'IM SOLL', mid:'KNAPP', bad:'ROT'}[st]}</span>${L[0][1] < 0 ? ` · größter Verlust ${L[0][0]} ${eur(L[0][1])}` : ''}</span>`;
  });
  const run = it.join('<span class="sep2"></span>') + '<span class="sep2"></span>';
  $('tk').innerHTML = run + run;
}
