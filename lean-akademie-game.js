/* Lean-Akademie · Spiele, Punkte, Level, Abzeichen, Begleiter „Kai“, Konfetti */
window.LAG = (function () {
  const FUN = {
    muda: ["Taiichi Ohno ließ neue Ingenieure in einen Kreidekreis auf dem Hallenboden stellen – stundenlang, nur zum Beobachten. Probier’s mal 10 Minuten!", "Fun Fact: Die 8. Verschwendung – ungenutzte Ideen – kam erst später zu den klassischen sieben dazu."],
    s5: ["Säubern ist Inspizieren: Wer putzt, findet Lecks, lose Schrauben und Verschleiß – bevor es teuer wird.", "Ein Schattenbrett verrät in einer Sekunde, welches Werkzeug fehlt. Kein Suchen mehr!"],
    pdca: ["Check ist der Schritt, den alle überspringen. Du nicht!", "PDCA wird oft Deming-Kreis genannt – nach W. Edwards Deming."],
    why5: ["„Menschlicher Fehler“ ist nie die letzte Antwort – frag weiter, warum der Fehler möglich war.", "Fünf ist nur eine Faustregel. Manchmal reichen drei, manchmal braucht man sieben."],
    ishikawa: ["Kaoru Ishikawa hat das Fischgrät-Diagramm bekannt gemacht – darum heißt es so.", "Mitwelt wird gern vergessen: Zugluft, Hallentemperatur, Luftfeuchte."],
    pareto: ["Vilfredo Pareto stellte fest: Ein kleiner Teil der Ursachen macht oft den größten Teil der Wirkung aus.", "Schalte zwischen Anzahl und Kosten um – manchmal dreht sich die Reihenfolge komplett!"],
    a3: ["Ein A3 passt auf ein Blatt – das zwingt zu klarem Denken.", "Links das Problem, rechts die Lösung. Wer nur rechts schreibt, löst vielleicht das falsche Problem."],
    d8: ["D4 hat zwei Fragen: Warum entstand der Fehler – und warum hat ihn niemand entdeckt?", "D7 ist der Gewinn: Andere Anlagen lernen mit, bevor es dort knallt."],
    gemba: ["Gemba heißt „der wirkliche Ort“ – dort, wo Wert entsteht.", "Die beste Frage beim Gemba-Walk: „Was hält dich heute am meisten auf?“"],
    sfm: ["Sicherheit steht im Board immer ganz vorne – auch wenn alles andere grün ist.", "Eine Eskalation ohne Rückmeldung nach unten ist wie eine E-Mail ohne Antwort."]
  };
  const SFM_CARDS = [
    ["Kleiner Folienriss, Ursache bekannt, Einrichter behebt ihn.", 0], ["Ersatzteil fehlt, Anlage steht länger als eine Schicht.", 1],
    ["Board ist nicht aktuell.", 0], ["Kunde droht mit Reklamation wegen Lieferverzug.", 1],
    ["Beinahe-Unfall an einer Staplerkreuzung im ganzen Werk.", 1], ["Werkzeug fehlt am Rüstwagen.", 0],
    ["Zwei Abteilungen streiten über die Reihenfolge der Aufträge.", 1], ["Arbeitsanweisung hängt nicht am Platz.", 0],
    ["Investition für eine neue Messtechnik nötig.", 1], ["Farbreste ohne Kennzeichnung in der Farbküche.", 0]];
  const LEVELS = [[0, "Lean-Neuling"], [120, "Verschwendungs-Jäger"], [300, "KVP-Entdecker"], [520, "Problemlöser"], [800, "Shopfloor-Profi"], [1100, "Lean-Champion"]];
  const shuffle = (a, seed) => { a = a.slice(); let s = seed || Date.now(); for (let i = a.length - 1; i > 0; i--) { s = (s * 9301 + 49297) % 233280; const j = Math.floor(s / 233280 * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = (a, n) => shuffle(a).slice(0, n);

  /* Spiele aus den Beispielen erzeugen */
  function spec(m, ex) {
    const all = m.examples;
    switch (m.id) {
      case "muda": return { type: "sort", title: "Verschwendungs-Jagd", hint: "Welche Verschwendung ist das? Tippe die richtige Kiste.", buckets: ["Transport", "Bestand", "Bewegung", "Warten", "Überproduktion", "Überbearbeitung", "Fehler / Ausschuss", "Ungenutzte Ideen"],
        items: pick(all.flatMap((e) => e.data.items.map((x) => ({ t: x[2], b: x[1], src: e.t }))), 10) };
      case "s5": return { type: "sort", title: "Welches S ist verletzt?", hint: "Ordne jede Beobachtung dem richtigen S zu (oder Sicherheit).", buckets: ["Sortieren", "Setzen", "Säubern", "Standardisieren", "Selbstdisziplin", "Sicherheit"],
        items: pick(all.flatMap((e) => e.data.spots.map((x) => ({ t: x[1], b: x[0], src: e.t }))), 10) };
      case "pdca": return { type: "sort", title: "P, D, C oder A?", hint: "In welche Phase gehört dieser Schritt?", buckets: ["Plan", "Do", "Check", "Act"],
        items: pick(all.flatMap((e) => ["P", "D", "C", "A"].flatMap((k) => e.data[k].filter(Boolean).map((t) => ({ t, b: { P: "Plan", D: "Do", C: "Check", A: "Act" }[k], src: e.t })))), 10) };
      case "why5": return { type: "order", title: "Bau die Warum-Kette", hint: "Problem: " + ex.data.problem + " – tippe die Antworten in der richtigen Reihenfolge an.", items: ex.data.whys.concat("Ursache: " + ex.data.root) };
      case "ishikawa": return { type: "sort", title: "Ab an die Gräte!", hint: "Wirkung: " + ex.data.effect + ". Zu welchem M gehört die mögliche Ursache?", buckets: ["Mensch", "Maschine", "Material", "Methode", "Messung", "Mitwelt"],
        items: shuffle(Object.entries(ex.data.bones).flatMap(([b, cs]) => cs.map((t) => ({ t, b })))) };
      case "pareto": { const it = ex.data.items.filter((x) => x[0] !== "Sonstiges").slice().sort((a, b) => b[1] - a[1]);
        return { type: "order", title: "Was ist das größte Problem?", hint: "Schätze: Tippe die Kategorien von der häufigsten zur seltensten an. Die Zahlen siehst du erst danach.", items: it.map((x) => x[0]), reveal: it.map((x) => x[1].toLocaleString("de-DE") + " " + ex.data.unit) }; }
      case "a3": { const F = [["bg", "Hintergrund"], ["ist", "Ist-Zustand"], ["ziel", "Ziel"], ["analyse", "Ursachenanalyse"], ["mass", "Maßnahmen"], ["check", "Überprüfung"], ["std", "Standardisieren"]];
        return { type: "match", title: "Welcher Text gehört in welches Feld?", hint: "Tippe links ein Feld und rechts den passenden Inhalt.", pairs: F.map(([k, n]) => [n, Array.isArray(ex.data[k]) ? ex.data[k].join(" · ") : ex.data[k]]) }; }
      case "d8": return { type: "order", title: "D1 bis D8 – in die richtige Reihenfolge", hint: ex.t + ": Tippe die Schritte in der Reihenfolge D1 → D8 an.", items: ex.data.D };
      case "gemba": return { type: "match", title: "Was sehe ich – was tun wir?", hint: "Verbinde jede Beobachtung mit der passenden KVP-Idee.", pairs: ex.data.stations.map((s) => [s[0] + ": " + s[1], s[4]]) };
      case "sfm": return { type: "sort", title: "Selbst lösen oder eskalieren?", hint: "Kann das Team das selbst lösen – oder muss es eine Ebene höher?", buckets: ["Team löst selbst", "Eskalieren"], items: shuffle(SFM_CARDS.map(([t, e]) => ({ t, b: e ? "Eskalieren" : "Team löst selbst" }))) };
    }
  }

  /* Konfetti */
  function confetti(n) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const c = document.createElement("div"); c.className = "cf"; const col = ["#009EE3", "#001C49", "#7FCBF0", "#F2C230", "#D64545", "#ffffff"];
    for (let i = 0; i < (n || 90); i++) { const s = document.createElement("i"); s.style.left = Math.random() * 100 + "vw"; s.style.background = col[i % col.length]; s.style.animationDelay = Math.random() * .5 + "s"; s.style.animationDuration = 1.6 + Math.random() * 1.4 + "s"; s.style.setProperty("--r", (Math.random() * 720 - 360) + "deg"); s.style.width = 6 + Math.random() * 6 + "px"; s.style.height = 8 + Math.random() * 8 + "px"; c.appendChild(s); }
    document.body.appendChild(c); setTimeout(() => c.remove(), 3600);
  }
  /* Kleine Töne (aus, bis man sie einschaltet) */
  let AC = null;
  function beep(ok, P) {
    if (!P.sound) return;
    try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); const o = AC.createOscillator(), g = AC.createGain(); o.type = "sine"; o.frequency.value = ok ? 880 : 220; g.gain.value = .06; o.connect(g); g.connect(AC.destination); const t = AC.currentTime;
      if (ok) o.frequency.setValueAtTime(660, t), o.frequency.setValueAtTime(990, t + .08); g.gain.exponentialRampToValueAtTime(.0001, t + .25); o.start(t); o.stop(t + .26); } catch (e) {}
  }

  /* Begleiter Kai */
  const kaiSvg = (mood) => `<svg viewBox="-30 -8 60 78" aria-hidden="true"><ellipse cx="0" cy="66" rx="16" ry="3.5" fill="rgba(0,0,0,.15)"/>
    <g class="kai-body"><line x1="-4" y1="40" x2="-6" y2="64" stroke="#0A2E66" stroke-width="6.5" stroke-linecap="round"/><line x1="4" y1="40" x2="6" y2="64" stroke="#163F7A" stroke-width="6.5" stroke-linecap="round"/>
    <rect x="-12" y="16" width="24" height="28" rx="9" fill="#009EE3"/><rect x="-12" y="27" width="24" height="3" fill="#E8F6FD"/>
    <g class="kai-arm"><line x1="10" y1="20" x2="${mood === "yay" ? 20 : 14}" y2="${mood === "yay" ? 4 : 36}" stroke="#163F7A" stroke-width="5.5" stroke-linecap="round"/></g>
    <line x1="-10" y1="20" x2="${mood === "yay" ? -20 : -14}" y2="${mood === "yay" ? 4 : 36}" stroke="#0A2E66" stroke-width="5.5" stroke-linecap="round"/>
    <circle cx="0" cy="6" r="11" fill="#F2C9A8"/>
    ${mood === "hmm" ? `<circle cx="-4" cy="6" r="1.6" fill="#001C49"/><circle cx="4" cy="6" r="1.6" fill="#001C49"/><path d="M-3.5 11.5h7" stroke="#001C49" stroke-width="1.6" stroke-linecap="round"/>`
      : `<path d="M-5.5 5.5q1.5-2 3 0M2.5 5.5q1.5-2 3 0" stroke="#001C49" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M-4 10q4 ${mood === "yay" ? 5 : 3} 8 0" stroke="#001C49" stroke-width="1.6" fill="${mood === "yay" ? "#fff" : "none"}" stroke-linecap="round"/>`}
    <path d="M-12 3a12 11 0 0 1 24 0z" fill="#fff" stroke="#001C49" stroke-width="1.6"/><rect x="-13.5" y="2" width="27" height="3" rx="1.5" fill="#001C49"/></g></svg>`;
  function kai(text, mood, P) {
    if (P.kaiOff) return;
    let k = document.getElementById("kai");
    if (!k) { k = document.createElement("div"); k.id = "kai"; k.innerHTML = `<div class="kai-b" role="status" aria-live="polite"><button class="kai-x" aria-label="Kai ausblenden">×</button><span></span></div><button class="kai-f" aria-label="Kai – Tipp anzeigen"></button>`; document.body.appendChild(k);
      k.querySelector(".kai-x").onclick = () => { k.classList.add("hide"); }; k.querySelector(".kai-f").onclick = () => { k.classList.toggle("hide"); }; }
    k.classList.remove("hide"); k.querySelector(".kai-f").innerHTML = kaiSvg(mood);
    k.querySelector(".kai-b span").textContent = text;
    k.classList.remove("jump"); void k.offsetWidth; if (mood === "yay") k.classList.add("jump");
    clearTimeout(k._t); k._t = setTimeout(() => k.classList.add("hide"), mood === "yay" ? 3800 : 6500);
  }

  /* XP */
  function level(xp) { let i = 0; LEVELS.forEach((l, k) => { if (xp >= l[0]) i = k; }); const nx = LEVELS[i + 1]; return { i, name: LEVELS[i][1], next: nx ? nx[0] : null, base: LEVELS[i][0] }; }
  function addXp(P, n, save, why) {
    const before = level(P.xp || 0).i; P.xp = (P.xp || 0) + n; save(); paintXp(P);
    const f = document.createElement("div"); f.className = "xpfly"; f.textContent = "+" + n + " XP" + (why ? " · " + why : ""); document.body.appendChild(f); setTimeout(() => f.remove(), 1500);
    const L = level(P.xp); if (L.i > before) { confetti(140); kai("Level aufgestiegen: " + L.name + "! Weiter so.", "yay", P); }
  }
  function paintXp(P) {
    const el = document.getElementById("xpBox"); if (!el) return; const L = level(P.xp || 0);
    el.innerHTML = `<span class="lv">Lv ${L.i + 1}</span><span class="xpt"><b>${L.name}</b><i><em style="width:${L.next ? Math.round(((P.xp || 0) - L.base) / (L.next - L.base) * 100) : 100}%"></em></i></span><span class="xpn">${P.xp || 0} XP</span>`;
  }

  /* Spiel-Oberfläche */
  const G = { s: null };
  function start(m, ex) {
    const sp = spec(m, ex); G.s = { m: m.id, sp, i: 0, miss: 0, t0: Date.now(), done: false, got: [], sel: null, pairsDone: {}, wrongFlash: null, order: sp.type === "order" ? shuffle(sp.items.map((t, k) => k), 7) : null, right: sp.type === "match" ? shuffle(sp.pairs.map((p, k) => k), 11) : null };
    return G.s;
  }
  function stars(s) { const n = s.sp.type === "sort" ? s.sp.items.length : s.sp.type === "order" ? s.sp.items.length : s.sp.pairs.length; const r = s.miss / n; return r === 0 ? 3 : r <= .25 ? 2 : 1; }
  function html(esc, P) {
    const s = G.s; if (!s) return `<div class="game card gstart"><div class="gpic">${kaiSvg("yay")}</div><div><h3 class="gt">Mini-Spiel</h3><p class="muted" style="margin:4px 0 12px">Teste dein Wissen spielerisch – mit den B+K-Beispielen. Je weniger Fehler, desto mehr Sterne und XP.</p><button class="btn pri" data-gstart>Spiel starten ▶</button></div></div>`;
    const sp = s.sp, sec = Math.round(((s.done ? s.t1 : Date.now()) - s.t0) / 1000);
    const head = `<div class="ghead"><div><h3 class="gt">${esc(sp.title)}</h3><p class="muted" style="margin:2px 0 0;font-size:14px">${esc(sp.hint)}</p></div><span class="gstat"><b id="gTime">${sec}</b> s · Fehler <b>${s.miss}</b></span></div>`;
    if (s.done) { const st = stars(s);
      return `<div class="game card">${head}<div class="gend"><div class="stars">${[1, 2, 3].map((k) => `<span class="${k <= st ? "on" : ""}" style="animation-delay:${k * .15}s">★</span>`).join("")}</div>
        <b style="font-size:20px">${st === 3 ? "Perfekt!" : st === 2 ? "Sehr gut!" : "Geschafft!"}</b><span class="muted">${sec} Sekunden · ${s.miss} Fehler${P.games && P.games[s.m] ? " · Bestwert " + P.games[s.m] + " ★" : ""}</span>
        ${sp.reveal ? `<ol class="rev">${sp.items.map((t, k) => `<li><b>${esc(t)}</b><span>${esc(sp.reveal[k])}</span></li>`).join("")}</ol>` : ""}
        <button class="btn pri" data-gstart>Nochmal spielen ↻</button></div></div>`; }
    if (sp.type === "sort") { const it = sp.items[s.i];
      return `<div class="game card">${head}<div class="gprog"><i style="width:${s.i / sp.items.length * 100}%"></i></div>
        <div class="gcard" id="gCard"><small>Karte ${s.i + 1} von ${sp.items.length}${it.src ? " · " + esc(it.src) : ""}</small><p>${esc(it.t)}</p></div>
        <div class="buckets b${sp.buckets.length}">${sp.buckets.map((b) => `<button data-gb="${esc(b)}" class="${s.wrongFlash === b ? "bad" : ""} ${s.showRight && b === it.b ? "hintok" : ""}">${esc(b)}</button>`).join("")}</div></div>`; }
    if (sp.type === "order") {
      return `<div class="game card">${head}<div class="gprog"><i style="width:${s.got.length / sp.items.length * 100}%"></i></div>
        <ol class="olist">${s.got.map((k) => `<li class="in">${esc(sp.items[k])}</li>`).join("")}${s.got.length < sp.items.length ? `<li class="slot">Schritt ${s.got.length + 1} …</li>` : ""}</ol>
        <div class="opool">${s.order.filter((k) => !s.got.includes(k)).map((k) => `<button data-go2="${k}" class="${s.wrongFlash === k ? "bad" : ""}">${esc(sp.items[k])}</button>`).join("")}</div></div>`; }
    /* match */
    return `<div class="game card">${head}<div class="gprog"><i style="width:${Object.keys(s.pairsDone).length / sp.pairs.length * 100}%"></i></div>
      <div class="mgrid"><div class="mcol">${sp.pairs.map((p, k) => `<button data-ml="${k}" class="${s.pairsDone[k] ? "ok" : ""} ${s.sel === k ? "sel" : ""}" ${s.pairsDone[k] ? "disabled" : ""}>${esc(p[0])}</button>`).join("")}</div>
      <div class="mcol">${s.right.map((k) => `<button data-mr="${k}" class="${s.pairsDone[k] ? "ok" : ""} ${s.wrongFlash === k ? "bad" : ""}" ${s.pairsDone[k] ? "disabled" : ""}>${esc(sp.pairs[k][1])}</button>`).join("")}</div></div></div>`;
  }
  /* Antwort verarbeiten: gibt 'ok' | 'bad' | 'end' zurück */
  function answer(kind, val) {
    const s = G.s, sp = s.sp; s.wrongFlash = null;
    if (sp.type === "sort" && kind === "b") { const it = sp.items[s.i]; if (val === it.b) { s.i++; s.showRight = false; s.tries = 0; if (s.i >= sp.items.length) return fin(); return "ok"; } s.miss++; s.tries = (s.tries || 0) + 1; s.wrongFlash = val; if (s.tries >= 2) s.showRight = true; return "bad"; }
    if (sp.type === "order" && kind === "o") { const need = s.got.length; if (+val === need) { s.got.push(need); if (s.got.length >= sp.items.length) return fin(); return "ok"; } s.miss++; s.wrongFlash = +val; return "bad"; }
    if (sp.type === "match") { if (kind === "l") { s.sel = +val; return "sel"; } if (kind === "r") { if (s.sel == null) return "sel"; if (+val === s.sel) { s.pairsDone[s.sel] = 1; s.sel = null; if (Object.keys(s.pairsDone).length >= sp.pairs.length) return fin(); return "ok"; } s.miss++; s.wrongFlash = +val; return "bad"; } }
    return "sel";
  }
  function fin() { const s = G.s; s.done = true; s.t1 = Date.now(); return "end"; }

  return { FUN, spec, confetti, beep, kai, kaiSvg, level, addXp, paintXp, G, start, stars, html, answer, shuffle };
})();
