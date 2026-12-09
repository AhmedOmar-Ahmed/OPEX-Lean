/* Lean-Akademie · Wissen, Teil 2 */
window.LAW = (window.LAW || []).concat([
/* =================================================================== PDCA, A3, 8D */
{ id: "pdca", title: "PDCA, A3 und 8D", cat: "Problemlösung", mins: 9, rel: ["pdca", "a3", "d8", "probleme"],
  lead: "PDCA ist der Grundkreis jeder Verbesserung. A3 und 8D sind zwei Formate, die diesen Kreis für größere Themen strukturieren – A3 für Verbesserungsprojekte, 8D für Reklamationen.",
  b: [
  ["h", "PDCA – Plan, Do, Check, Act"],
  ["tbl", ["Phase", "Fragen", "Ergebnis"], [
    ["Plan", "Was ist das Problem? Warum tritt es auf? Was ist das Ziel? Was probieren wir?", "Problem, Ursache, Ziel, Maßnahmenplan"],
    ["Do", "Wie testen wir im Kleinen?", "Umgesetzte Maßnahme an einer Anlage / in einer Schicht"],
    ["Check", "Hat es gewirkt? Gibt es Nebenwirkungen?", "Daten vorher/nachher"],
    ["Act", "Wirkt es: Standard und übertragen. Wirkt es nicht: neuer Zyklus.", "Neuer Standard oder neuer Plan"]]],
  ["tip", "Plan ist die längste Phase. Ein guter Plan macht Do kurz – und Check eindeutig, weil man vorher festgelegt hat, woran man Erfolg misst."],
  ["warn", "Der häufigste Fehler: Plan → Do → „erledigt“. Ohne Check weiß niemand, ob die Maßnahme gewirkt hat."],
  ["h", "A3 – ein Problem auf einem Blatt"],
  ["p", "Das A3 erzählt die Geschichte eines Verbesserungsthemas auf einem Blatt Papier im Format A3. Links steht das Problem, rechts die Lösung. Die Begrenzung zwingt zu Klarheit: kurze Sätze, Bilder, Diagramme."],
  ["ol", ["Hintergrund: Warum ist das Thema wichtig?", "Ist-Zustand: Fakten, Daten, Bilder.", "Ziel: messbar, mit Termin.", "Ursachenanalyse: Pareto, Ishikawa, 5-Why.", "Maßnahmen: wer, was, bis wann.", "Überprüfung: Daten vorher/nachher.", "Standardisieren: Was wird festgeschrieben, wohin übertragen?"]],
  ["p", "Ein A3 entsteht im Gespräch: Der Verantwortliche schreibt, ein Coach oder die Führungskraft fragt nach. Es ist damit auch ein Führungs- und Lernwerkzeug."],
  ["h", "8D – die Antwort auf Reklamationen"],
  ["tbl", ["D", "Inhalt"], [
    ["D1", "Team bilden – alle betroffenen Bereiche"], ["D2", "Problem beschreiben – was, wo, wann, wie viel"], ["D3", "Sofortmaßnahmen – Kunden schützen (sperren, sortieren)"],
    ["D4", "Ursache – warum entstanden und warum nicht entdeckt"], ["D5", "Abstellmaßnahmen auswählen und Wirksamkeit nachweisen"], ["D6", "Einführen, Sofortmaßnahme beenden"],
    ["D7", "Vorbeugen – auf ähnliche Produkte und Anlagen übertragen"], ["D8", "Abschluss – Team würdigen, Wissen sichern"]]],
  ["ex", "Beispiel undichte Schweißnaht", "D3: Lieferung gesperrt und sortiert. D4: Schweißtemperatur nach Heizelement-Tausch zu niedrig; nicht entdeckt, weil nur einmal pro Schicht geprüft wurde. D5/D6: Temperaturüberwachung mit automatischem Stopp, Zugprüfung nach jedem Eingriff. D7: dieselbe Überwachung an allen Konfektionsmaschinen."],
  ["h", "Wann was?"],
  ["ul", ["PDCA: immer, wenn die Wirkung einer Maßnahme nicht sicher ist.", "A3: für Verbesserungsthemen über mehrere Wochen oder wenn eine Entscheidung vorbereitet werden muss.", "8D: bei Kundenreklamationen und wiederkehrenden Qualitätsfehlern."]]
  ] },

/* =================================================================== Wertstrom */
{ id: "vsm", title: "Wertstromanalyse", cat: "Fluss & Produktivität", mins: 8, rel: ["muda", "smed", "kanban"],
  lead: "Die Wertstromanalyse zeichnet den Weg eines Produkts vom Rohstoff bis zum Kunden – mit allen Schritten, Beständen und Informationsflüssen. Sie zeigt, wie wenig der Durchlaufzeit wirklich wertschöpfend ist.",
  b: [
  ["h", "Was man sieht"],
  ["p", "Typisch ist das Ergebnis: Die reine Bearbeitungszeit liegt bei Minuten oder Stunden, die Durchlaufzeit bei Tagen oder Wochen. Der Unterschied ist Liegezeit – Material wartet zwischen den Schritten."],
  ["fig", "vsm"],
  ["h", "Ablauf"],
  ["ol", ["Produktfamilie wählen: Produkte, die ähnliche Schritte durchlaufen.", "Kundenbedarf klären: Menge pro Tag, daraus der Kundentakt (verfügbare Zeit ÷ Bedarf).", "Ist-Zustand aufnehmen – am Gemba, vom Kunden rückwärts: Prozessschritte, Zykluszeit, Rüstzeit, Verfügbarkeit, Personal, Bestände.", "Informationsfluss ergänzen: Wie erfährt welcher Schritt, was er produzieren soll?", "Zeitlinie zeichnen: Bearbeitungszeit vs. Liegezeit.", "Soll-Zustand entwerfen: Fluss, Pull, Supermärkte, kleinere Lose, Engpass entlasten.", "Maßnahmenplan mit Kaizen-Blitzen und Terminen."]],
  ["h", "Wichtige Kennzahlen"],
  ["tbl", ["Kennzahl", "Bedeutung"], [
    ["Kundentakt", "Wie oft der Kunde ein Teil braucht – das Tempo, nach dem sich alles richtet"], ["Zykluszeit", "Zeit, die ein Schritt für ein Teil braucht"],
    ["Durchlaufzeit", "Zeit vom Rohstoff bis zum Versand"], ["Wertschöpfungsanteil", "Bearbeitungszeit ÷ Durchlaufzeit"]]],
  ["ex", "Beispiel Folienveredelung", "Blasfolie → Druck → Kaschierung → Längsschneiden → Konfektion. Vor Druck und Kaschierung liegen die meisten Rollen. Druck und Konfektion liegen über dem Kundentakt. Soll-Zustand: Supermarkt nach der Blasfolie, SMED am Drucker, FIFO-Bahn zur Kaschierung, Linienabgleich in der Konfektion."],
  ["tip", "Den Ist-Zustand immer vor Ort aufnehmen, mit Bleistift und Stoppuhr – nicht aus dem ERP-System."],
  ["h", "Typische Fehler"],
  ["ul", ["Wertstrom am Schreibtisch statt am Gemba.", "Zu viele Produkte auf einmal.", "Schöner Soll-Zustand, aber kein Maßnahmenplan.", "Informationsfluss vergessen."]],
  ["h", "Typische Maßnahmen im Soll-Zustand"],
  ["ul", ["Fluss: Schritte direkt verbinden, wo möglich.", "Supermarkt und Kanban: Der Kunde (nächster Schritt) holt, der Lieferant füllt nach.", "FIFO-Bahn mit Maximalmenge zwischen zwei Schritten.", "Kleinere Lose durch kürzeres Rüsten (SMED).", "Nur ein Schritt wird geplant (Schrittmacher), der Rest folgt."]],
  ["h", "Checkliste"],
  ["check", ["Produktfamilie und Kundentakt sind klar.", "Ist-Zustand wurde vor Ort aufgenommen.", "Bestände zwischen den Schritten sind gezählt.", "Soll-Zustand und Maßnahmenplan mit Terminen liegen vor.", "Fortschritt wird regelmäßig geprüft."]]
  ] },

/* =================================================================== SMED */
{ id: "smed", title: "SMED – Rüstzeit reduzieren", cat: "Fluss & Produktivität", mins: 8, rel: ["s5", "standard", "oee"],
  lead: "SMED (Single Minute Exchange of Die) ist eine Methode, um Rüstzeiten systematisch zu verkürzen. Kürzeres Rüsten erlaubt kleinere Lose, weniger Bestand und mehr Flexibilität für den Kunden.",
  b: [
  ["h", "Grundidee: intern und extern trennen"],
  ["p", "Interne Tätigkeiten können nur bei stehender Maschine gemacht werden. Externe Tätigkeiten gehen auch, während die Maschine läuft – etwa Material holen, Werkzeug vorbereiten, Farbe anmischen. In der Praxis wird viel Externes während des Stillstands gemacht. Genau dort liegt der erste große Hebel."],
  ["h", "Die Schritte"],
  ["ol", ["Rüstvorgang filmen – vom letzten Gutteil bis zum ersten Gutteil.", "Video mit dem Team analysieren: jede Tätigkeit mit Zeit auflisten.", "Intern und extern trennen: Was kann vor dem Stopp vorbereitet werden?", "Internes in Externes umwandeln: Vorrüsten, Voreinstellen, Vorwärmen.", "Interne Tätigkeiten verkürzen: Schnellspanner, feste Anschläge, parallele Arbeit zu zweit, keine Suchzeiten.", "Externe Tätigkeiten optimieren: Rüstwagen, Checkliste, Bereitstellung.", "Neuen Ablauf standardisieren und trainieren."]],
  ["fig", "smed"],
  ["ex", "Beispiel Druckmaschine", "Die Videoanalyse zeigt: Ein großer Teil des Rüstens ist Suchen und Holen – Werkzeug, Klischees, Farben. Maßnahmen: Klischees und Farben werden vor dem Stopp bereitgestellt, ein Rüstwagen mit Schattenbrett, eine Rüst-Checkliste mit fester Reihenfolge, Selbstfreigabe der Farbe durch geschulte Drucker. Ergebnis: deutlich kürzer und in allen Schichten gleich."],
  ["tip", "5S kommt vor SMED. Wer Werkzeug suchen muss, kann nicht schnell rüsten."],
  ["h", "Typische Fehler"],
  ["ul", ["Technische Umbauten zuerst – dabei bringt die Organisation oft mehr und kostet weniger.", "Kein Video, nur Erinnerung.", "Neuer Ablauf nicht standardisiert – jede Schicht rüstet wieder anders."]],
  ["h", "Werkzeuge"],
  ["ul", ["Videoanalyse mit Tätigkeitsliste und Zeiten.", "Spaghetti-Diagramm: Laufwege beim Rüsten einzeichnen.", "Rüstwagen mit Schattenbrett.", "Rüst-Checkliste: Was muss vor dem Stopp bereitliegen?", "Vorrüstplatz für Werkzeuge und Formate."]],
  ["h", "Checkliste"],
  ["check", ["Rüsten wurde gefilmt und mit dem Team analysiert.", "Externe Tätigkeiten passieren vor dem Stopp.", "Kein Suchen während des Rüstens.", "Neuer Ablauf ist als Standard dokumentiert und geschult.", "Rüstzeiten werden gemessen und verfolgt."]]
  ] },

/* =================================================================== OEE & TPM */
{ id: "oee", title: "OEE und TPM", cat: "Fluss & Produktivität", mins: 8, rel: ["kpi", "smed", "pareto"],
  lead: "Die OEE (Gesamtanlageneffektivität) zeigt, wie viel von der möglichen Leistung einer Anlage tatsächlich als Gutteil herauskommt. TPM (Total Productive Maintenance) ist das Programm, um die Verluste dahinter systematisch abzubauen.",
  b: [
  ["h", "Die Formel"],
  ["p", "OEE = Verfügbarkeit × Leistung × Qualität"],
  ["fig", "oee"],
  ["tbl", ["Faktor", "Berechnung", "Verluste"], [
    ["Verfügbarkeit", "Laufzeit ÷ geplante Produktionszeit", "Störungen, Rüsten, Materialmangel"],
    ["Leistung", "(Ist-Menge × Ideal-Zykluszeit) ÷ Laufzeit", "Kurzstillstände, reduzierte Geschwindigkeit"],
    ["Qualität", "Gutmenge ÷ Gesamtmenge", "Ausschuss, Anfahrverluste, Nacharbeit"]]],
  ["p", "Die sechs großen Verluste sind: Ausfälle, Rüsten und Einstellen, Kurzstillstände, reduzierte Geschwindigkeit, Anlaufverluste und Qualitätsverluste. Wer sie erfasst, sieht mit einem Pareto, wo der größte Hebel liegt."],
  ["ex", "Beispiel Blasfolienanlage", "Eine Schicht mit geplanter Zeit von 450 Minuten: Ausfall Heizband 35 Minuten, Farbwechsel 50 Minuten, Folienriss mehrmals. Die Verfügbarkeit liegt damit deutlich unter dem Ziel. Das Stillstands-Pareto zeigt: Farbwechsel ist das größte Thema (→ SMED), der Folienriss das zweitgrößte (→ 5-Why, Wartungsplan)."],
  ["h", "TPM in sieben Säulen (kurz)"],
  ["ul", ["Autonome Instandhaltung: Bediener reinigen, inspizieren, schmieren – sie kennen ihre Anlage am besten.", "Geplante Instandhaltung: vorbeugend statt reagierend.", "Gezielte Verbesserung: die größten Verluste mit Teams abbauen.", "Qualitätsinstandhaltung: Zustände sichern, die Fehler verhindern.", "Anlaufmanagement für neue Anlagen.", "Schulung und Qualifikation.", "TPM in Verwaltung und Sicherheit."]],
  ["warn", "OEE ist kein Wert zum Vergleichen verschiedener Anlagen oder Werke – die Definitionen unterscheiden sich zu stark. Sie ist ein Werkzeug, um die eigenen Verluste zu sehen."],
  ["tip", "Wichtiger als die exakte OEE-Zahl ist eine saubere Erfassung der Stillstandsgründe. Ohne sie weiß man nicht, wo man anfangen soll."],
  ["h", "Einführung der OEE-Messung"],
  ["ol", ["Pilotanlage wählen, meist den Engpass.", "Geplante Produktionszeit und Ideal-Zykluszeit festlegen.", "Stillstandsgründe als feste Liste definieren (nicht mehr als 10–15).", "Erfassen – möglichst automatisch aus der Maschine, Gründe durch das Team.", "Täglich in der Teamrunde: OEE der letzten Schicht und größter Verlust.", "Wöchentlich: Pareto der Verluste, Thema für die nächste Verbesserung wählen."]],
  ["h", "Typische Fehler"],
  ["ul", ["Die Ideal-Zykluszeit zu niedrig ansetzen – die OEE sieht dann besser aus, als sie ist.", "„Sonstiges“ als größter Stillstandsgrund.", "Nur die OEE-Zahl berichten, ohne Verluste zu analysieren.", "Bediener nicht einbeziehen – autonome Instandhaltung fehlt."]],
  ["h", "Checkliste"],
  ["check", ["Definition der OEE ist schriftlich festgelegt.", "Stillstandsgründe werden sauber erfasst.", "Verlust-Pareto wird regelmäßig besprochen.", "Aus dem größten Verlust entsteht eine Maßnahme.", "Bediener reinigen und inspizieren ihre Anlage selbst."]]
  ] },

/* =================================================================== Standardarbeit & Visual Management */
{ id: "standard", title: "Standardarbeit & Visuelles Management", cat: "Arbeitsplatz & Standard", mins: 7, rel: ["s5", "smed", "shopfloor"],
  lead: "Ein Standard ist die derzeit beste bekannte Art, eine Arbeit zu machen. Er ist nicht das Ende der Verbesserung, sondern ihr Startpunkt: Ohne Standard kann man nicht erkennen, was eine Abweichung ist.",
  b: [
  ["h", "Was gehört in einen Standard?"],
  ["ul", ["Arbeitsschritte in der richtigen Reihenfolge.", "Wichtige Punkte: Qualität, Sicherheit, Tricks („worauf achten“).", "Zeiten, wo sie wichtig sind (z. B. Taktzeit).", "Bilder statt Text – am besten Fotos vom echten Arbeitsplatz."]],
  ["h", "Gute Standards entstehen so"],
  ["ol", ["Mit den Mitarbeitern erarbeiten, die die Arbeit täglich machen.", "Die beste aktuelle Methode festhalten – oft gibt es zwischen Schichten große Unterschiede.", "Kurz, bildhaft, am Ort der Arbeit aushängen.", "Schulen: zeigen, selbst machen lassen, korrigieren.", "Regelmäßig prüfen und verbessern – jede Verbesserung ändert den Standard."]],
  ["h", "Visuelles Management"],
  ["p", "Visuelles Management bedeutet, dass der Zustand eines Bereichs ohne Fragen erkennbar ist: Bodenmarkierungen zeigen, wo was hingehört; Schattenbretter zeigen, welches Werkzeug fehlt; Boards zeigen, ob das Ziel erreicht ist; Andon-Lampen zeigen, wo Hilfe gebraucht wird."],
  ["tip", "Faustregel: Ein Bereich ist gut visualisiert, wenn ein Fremder nach wenigen Sekunden sagen kann, ob alles normal läuft."],
  ["ex", "Beispiel Packplatz Konfektion", "Jede Schicht hat anders gepackt; Etikettierfehler waren die Folge. Gemeinsam mit dem Team entstand eine Packanweisung mit Fotos, der Etikettendrucker kam in Greifweite. Seitdem packen alle Schichten gleich – und Verbesserungsideen werden direkt in die Anweisung übernommen."],
  ["warn", "Ein Standard, der im Büro abgelegt ist, ist kein Standard. Er muss am Ort der Arbeit sein und genutzt werden."],
  ["h", "Die drei Elemente der Standardarbeit"],
  ["tbl", ["Element", "Bedeutung", "Beispiel"], [["Taktzeit", "Das Tempo, das der Kunde vorgibt", "Rollen pro Schicht laut Kundenbedarf"], ["Arbeitsfolge", "Die Reihenfolge der Schritte", "Rüst-Checkliste Druckmaschine"], ["Standard-Bestand", "Material, das für einen ruhigen Fluss nötig ist", "max. Rollen im Supermarkt vor dem Schneider"]]],
  ["h", "Werkzeuge für Visuelles Management"],
  ["ul", ["Bodenmarkierung: Farben für Wege, Abstellflächen, Gefahrenbereiche.", "Schattenbrett und Beschriftung.", "Min/Max-Markierungen an Regalen und Puffern.", "Andon: Lampe oder Signal, wenn Hilfe gebraucht wird.", "Shopfloor-Board mit Kennzahlen, Maßnahmen und Ideen.", "Foto-Standards am Arbeitsplatz."]],
  ["h", "Typische Fehler"],
  ["ul", ["Lange Textanweisungen, die niemand liest.", "Standards ohne die Mitarbeiter geschrieben.", "Standard wird nicht angepasst, wenn sich der Prozess ändert.", "Markierungen, die verblassen und nicht erneuert werden."]],
  ["h", "Checkliste"],
  ["check", ["Für wichtige Tätigkeiten gibt es einen bildhaften Standard am Platz.", "Alle Schichten arbeiten nach demselben Standard.", "Abweichungen vom Normalzustand sind in Sekunden erkennbar.", "Verbesserungen führen zu einem aktualisierten Standard."]]
  ] },

/* =================================================================== Zielmanagement */
{ id: "hoshin", title: "Zielmanagement & Zielkaskade (Hoshin Kanri)", cat: "Führung & Kommunikation", mins: 9, rel: ["kpi", "shopfloor"],
  lead: "Zielmanagement sorgt dafür, dass die Werksziele bis an die Maschine ankommen – und dass jedes Team weiß, welchen Beitrag es leistet. Werksziele kommen von oben, Teamziele werden gemeinsam erarbeitet: top-down und bottom-up zugleich.",
  b: [
  ["h", "Warum eine Zielkaskade?"],
  ["p", "Oft gibt es Werksziele, die nur der Führungskreis kennt. Teams arbeiten hart, aber nicht unbedingt an dem, was für das Werk am wichtigsten ist. Eine Zielkaskade übersetzt jedes Werksziel Ebene für Ebene in Ziele, die die jeweilige Ebene beeinflussen kann."],
  ["fig", "kaskade"],
  ["h", "Vorgehen"],
  ["ol", ["Werksziele klären: wenige (3–5), messbar, mit Termin. Beispiel: Ausschuss senken, Liefertreue erhöhen.", "Je Ziel eine Kennzahl festlegen und einen Steckbrief schreiben.", "Herunterbrechen: Welche Abteilung, welche Linie beeinflusst diese Kennzahl wie stark? Daraus Abteilungs- und Linienziele ableiten.", "Catchball: Ziele werden nicht nur verteilt, sondern mit der nächsten Ebene besprochen. Die Teams sagen, was realistisch ist und was sie dafür brauchen.", "Maßnahmen je Ziel: Was tun wir, um das Ziel zu erreichen?", "Sichtbar machen: Am Team-Board steht „Unser Ziel → zahlt ein auf Werksziel …“.", "Monatlich verfolgen mit dem Bowling-Chart; bei Abweichung Gegenmaßnahmen."]],
  ["h", "Das Bowling-Chart"],
  ["p", "Eine Tabelle mit einer Zeile je Ziel und den Monaten als Spalten. Für jeden Monat stehen Ziel und Ist; die Zelle ist erreicht (✓) oder nicht erreicht (✕). So sieht man auf einen Blick, wo es dauerhaft hakt – und dort braucht es eine Analyse (z. B. A3)."],
  ["tbl", ["Ziel", "Jan", "Feb", "Mär", "Apr"], [
    ["Ausschussquote ≤ Ziel", "✓", "✕", "✕", "✓"], ["Liefertreue ≥ 80 %", "✓", "✓", "✕", "✓"], ["Unfälle = 0", "✓", "✓", "✓", "✓"]]],
  ["p", "Die Werte in dieser Tabelle sind nur ein Beispiel für den Aufbau."],
  ["h", "Workshop „Ziele mit dem Team“"],
  ["ol", ["Werksziele erklären: Warum sind sie wichtig – für Kunden, Arbeitsplätze, Sicherheit?", "Fragen: Wo beeinflusst unsere Linie diese Ziele?", "Gemeinsam 2–3 Teamziele formulieren, messbar.", "Maßnahmenideen sammeln – das Team kennt die Hebel.", "Abgleich mit der Führung: Passt die Summe der Teamziele zum Werksziel?"]],
  ["tip", "Ein Teamziel ist gut, wenn das Team es mit eigenen Maßnahmen erreichen kann – und wenn jeder im Team es in einem Satz erklären kann."],
  ["warn", "Ziele nur verteilen, ohne Catchball, führt zu Widerstand. Ziele nur bottom-up sammeln, ohne Werksbezug, führt zu Aktivität ohne Wirkung."]
  ] },

/* =================================================================== KVP */
{ id: "kaizen", title: "KVP & Ideenmanagement", cat: "Kultur", mins: 6, rel: ["gemba", "pdca", "muda"],
  lead: "KVP – der kontinuierliche Verbesserungsprozess – heißt: jeden Tag ein bisschen besser. Nicht durch große Projekte, sondern durch viele kleine Verbesserungen von den Menschen, die die Arbeit machen.",
  b: [
  ["h", "Prinzipien"],
  ["ul", ["Jeder kann verbessern – und jeder ist dafür verantwortlich.", "Kleine Schritte schnell umsetzen statt große Lösungen lange planen.", "Probleme sind Schätze: Sie zeigen, wo es besser werden kann.", "Fakten statt Meinung – am Gemba.", "Standard → Verbesserung → neuer Standard."]],
  ["h", "Vom Hinweis zur umgesetzten Idee"],
  ["ol", ["Idee erfassen – einfach: Karte am Board, App oder im Gemba-Walk.", "Schnell bewerten: innerhalb weniger Tage, mit Nutzen und Aufwand.", "Umsetzen – am besten durch oder mit dem Ideengeber.", "Wirkung prüfen und Standard anpassen.", "Rückmeldung und Anerkennung: Der Ideengeber erfährt, was aus seiner Idee wurde."]],
  ["tip", "Die Rückmeldung ist der wichtigste Schritt. Ideen, auf die nie eine Antwort kommt, sind die letzten Ideen."],
  ["h", "Nutzen-Aufwand-Matrix"],
  ["tbl", ["", "geringer Aufwand", "hoher Aufwand"], [["hoher Nutzen", "Quick Win – sofort machen", "Projekt – planen (A3)"], ["geringer Nutzen", "Kleinigkeit – nebenbei", "Später prüfen"]]],
  ["ex", "Beispiel", "Ein Maschinenführer schlägt einen Kernvorrat direkt an der Blasfolienanlage vor. Nutzen hoch, Aufwand gering: ein Quick Win. Nach einer Woche steht ein kleines Regal mit Kanban-Karte, die Laufwege fallen weg. Am Board steht sein Name neben der umgesetzten Idee."],
  ["h", "KVP im Alltag verankern"],
  ["ol", ["Feste Zeit: z. B. 15 Minuten pro Woche im Team nur für Verbesserungen.", "Ideen-Bereich am Shopfloor-Board: neu – in Arbeit – umgesetzt.", "Führung fragt im Gemba-Walk aktiv nach Ideen.", "Kleine Budgets und Befugnisse: Das Team darf Kleinigkeiten selbst umsetzen.", "Erfolge sichtbar machen: Vorher/Nachher-Fotos, Name des Ideengebers."]],
  ["h", "Kaizen-Workshop"],
  ["p", "Für größere Themen eignet sich ein Kaizen-Workshop: drei bis fünf Tage, ein klar abgegrenztes Thema, ein Team aus dem Bereich plus Unterstützung aus Technik und Planung. Tag 1 verstehen (Gemba, Daten), Tag 2 Ursachen und Ideen, Tag 3 und 4 umsetzen und testen, Tag 5 Standard und Präsentation."],
  ["h", "Typische Fehler"],
  ["ul", ["Ideen werden gesammelt, aber nicht bewertet oder beantwortet.", "Nur große Projekte zählen – kleine Verbesserungen werden übersehen.", "Prämien als einzige Motivation statt Anerkennung und Wirkung.", "Verbesserungen ohne neuen Standard – die alte Arbeitsweise kehrt zurück."]],
  ["h", "Checkliste"],
  ["check", ["Ideen lassen sich einfach erfassen.", "Jede Idee wird innerhalb weniger Tage bewertet.", "Der Ideengeber bekommt immer eine Rückmeldung.", "Umgesetzte Ideen ändern den Standard.", "Erfolge werden sichtbar gemacht."]]
  ] }
]);
