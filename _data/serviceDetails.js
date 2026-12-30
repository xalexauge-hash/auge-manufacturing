module.exports = [
  {
    id: "sondermaschinen",
    contact: "alexander",
    capabilities: [
      ["Entwicklung und Konstruktion", "Aus Ihren Bauteildaten und dem vorgesehenen Ablauf entstehen das Anlagenlayout, die CAD-Modelle und die Fertigungszeichnungen."],
      ["Montage- und Prüftechnik", "Wir konstruieren Stationen zum Fügen und Prüfen von Bauteilen. Die Werkstückaufnahme richten wir nach den Montageflächen und Prüfmerkmalen aus."],
      ["Förder- und Handhabungstechnik", "Wir planen, wie Teile zwischen den Stationen transportiert, ausgerichtet und übergeben werden."],
      ["Vorrichtungs- und Betriebsmittelbau", "Für Ihre Werkstücke konstruieren und fertigen wir Aufnahmen, Anschläge und Montagehilfen."],
      ["Maschinenumbau und Retrofit", "Bei einem Produktwechsel prüfen wir, welche Baugruppen weiterverwendet werden können. Mechanik und Steuerung passen wir an den neuen Ablauf an."],
      ["Prototypenbau", "Vor dem Bau der Maschine erproben wir einzelne Funktionen mit Musterteilen, etwa das Greifen oder Einlegen eines Bauteils."]
    ],
    title: "Sondermaschinenbau",
    summary: "Wir bauen Montage- und Prüfstationen und rüsten bestehende Anlagen für neue Bauteile um.",
    image: "profil.jpg", imageAlt: "Profil an einer Fertigungsanlage",
    description: "Wir entwickeln Sondermaschinen für Ihre Fertigungslinie. Wie die Maschine Teile zuführt, bearbeitet und weitergibt, richtet sich nach dem Werkstück und dem Takt der benachbarten Stationen.",
    detailImage: "fuehrung.jpg", detailAlt: "Führung und Pneumatik an einer Montagestation",
    heading: "Vom Musterteil bis zur Inbetriebnahme",
    delivery: [
      "Anhand Ihrer Musterteile legen wir Greifpunkte und Einbaulage fest. Wir konstruieren die Station und stimmen die Übergaben mit Ihnen ab. In Riedering fertigen wir Aufnahmen und Greiferbacken, montieren die Baugruppen und testen den Ablauf mit Ihren Musterteilen. Bei der Inbetriebnahme vor Ort prüfen wir das Zusammenspiel mit den Nachbarstationen.",
      "Unsere Partnerfirmen erstellen das Sicherheitskonzept für Ihre Anlage. Wer die Nachweise erbringt und die Anlage freigibt, vereinbaren wir vorab mit Ihnen."
    ],
    request: "Angaben zur Maschine",
    inputs: [
      "Werkstücke, Zeichnungen oder CAD-Daten für die einzelnen Varianten",
      "Heutiger Ablauf, geplante Änderung und gewünschter Durchsatz",
      "Aufstellfläche und Anschlüsse an bestehende Anlagen",
      "Platz für Bedienung, Montage und Wartung"
    ]
  },
  {
    id: "steuerungstechnik",
    contact: "alexander",
    capabilities: [
      ["Roboterintegration", "Wir legen die Position des Roboters fest und stimmen seine Reichweite, die Werkzeugwege und die Übergabepunkte mit den Nachbarstationen ab."],
      ["SPS-Programmierung", "Wir programmieren die Betriebsarten und Schrittfolgen der Maschine sowie den Signalaustausch mit Robotern und Antrieben."],
      ["Greiferentwicklung", "Form, Gewicht und Oberfläche des Werkstücks bestimmen, wo der Greifer ansetzen kann. Die passenden Greiferbacken fertigen wir in Riedering."],
      ["Schaltschrankbau", "Wir planen die elektrischen Komponenten, bauen den Schaltschrank auf und verdrahten die Steuerung."],
      ["Herstellerunabhängige Robotik", "Wenn Sie in der Fertigung bereits einen Roboterhersteller einsetzen, können wir uns bei der neuen Zelle an Ihrem Werksstandard orientieren."],
      ["Inbetriebnahme und Anlagenoptimierung", "Wir testen die Bewegungen mit Ihren Werkstücken und stimmen die einzelnen Stationen im gemeinsamen Takt aufeinander ab."]
    ],
    title: "Automatisierung & Robotik",
    summary: "Wir programmieren Steuerungen und integrieren Roboter in Ihre Anlage. Das mobile Inbetriebnahmesystem (MIBS) ist eine Sonderanfertigung für den Einsatz vor Ort.",
    image: "mibs.jpg", imageAlt: "Offener MIBS-Koffer mit Bedienelementen, Hauptschalter und Anschlüssen",
    project: "Mobiles Inbetriebnahmesystem",
    projectCode: "MIBS",
    seoTitle: "SPS-Programmierung, Robotik und Inbetriebnahme bei Rosenheim",
    description: "Wir programmieren SPS-Steuerungen, integrieren Roboter und nehmen Ihre Anlage vor Ort in Betrieb. Für Ihr Werkstück entwickeln wir den Greifer und fräsen die Greiferbacken in Riedering.",
    meta: "AUGÉ Manufacturing bei Rosenheim programmiert SPS-Steuerungen, integriert Roboter und nimmt Anlagen vor Ort in Betrieb. Greiferbacken fertigen wir selbst.",
    projectBrief: "Ein Kunde benötigte eine tragbare Steuerung für die Inbetriebnahme vor Ort. Wir bauten sie zusammen mit den Bedienelementen und Anschlüssen in einen Koffer ein.",
    specification: "Auf Kundenwunsch legten wir das MIBS für den Betrieb mit 230/400 V AC bzw. 48 V DC aus.",
    detailImage: "roboter.jpg", detailAlt: "Roboter in einer Fertigungslinie in Schramberg",
    heading: "Herstellerunabhängige Robotik",
    delivery: [
      "Ob FAIRINO, Stäubli oder ein anderer Hersteller – wir integrieren den Roboter Ihrer Wahl in Ihre Anlage.",
      "Wir planen die Elektrotechnik, bauen den Schaltschrank und programmieren den Roboter. Bei der Inbetriebnahme prüfen wir den Signalaustausch mit der Maschinensteuerung."
    ],
    request: "Unterlagen zur Steuerung",
    inputs: [
      "Ablauf, Betriebsarten und Taktzeit",
      "Schaltpläne, Hardwarelisten und vorhandene Programme",
      "Angaben zu Robotern, Antrieben, Sensoren und Schnittstellen",
      "Zeitfenster und Bedingungen vor Ort für Einbau, Tests und Inbetriebnahme"
    ]
  },
  {
    id: "digitalisierung-ki",
    contact: "alexander",
    capabilities: [
      ["Prozessdatenerfassung", "Wir erfassen, wann die Steuerung einen Befehl ausgibt und wann der zugehörige Sensor antwortet."],
      ["KI-gestützte Prozessanalyse", "Wir vergleichen die Signalfolgen aus vielen Maschinenzyklen. Dabei berücksichtigen wir, welche Werkstückvariante die Anlage gerade bearbeitet."],
      ["Anomalieerkennung", "Die KI untersucht, welche Zyklen vom üblichen Ablauf abweichen. Anhand der Signale lässt sich der betroffene Arbeitsschritt eingrenzen."],
      ["Frühzeitige Verschleißerkennung", "Wir untersuchen, ob sich die Bewegungszeiten einzelner Komponenten bei gleicher Belastung über längere Zeit verändern."],
      ["Taktzeitanalyse", "Wir zerlegen den Gesamttakt in Bearbeitungs-, Transport- und Wartezeiten und ermitteln, an welcher Station Zeit verloren geht."]
    ],
    title: "Digitalisierung & KI",
    summary: "Wir werten Maschinendaten mit KI aus, um Zeitverluste in der Fertigung und frühe Anzeichen von Verschleiß zu erkennen.",
    image: "steuerung.jpg", imageAlt: "Bedienpanel mit Prozesswerten an einer Maschine",
    description: "Wir werten das Prozessabbild Ihrer Anlage mit KI aus. Die Ein- und Ausgangssignale der Steuerung zeigen uns, wie lange einzelne Arbeitsschritte dauern und wo Wartezeiten entstehen.",
    detailImage: "daten.jpg", detailAlt: "Diagramme auf einem Notebook",
    example: "Wo verliert die Linie Zeit?",
    caption: "Verzögert sich jeder vierte Takt, fällt das im Schichtmittel kaum auf. Im zeitlichen Verlauf lässt sich prüfen, ob die Verzögerung etwa mit dem Wechsel einer vollen Kiste zusammenfällt.",
    heading: "Anwendungsbeispiel – Verschleiß früh erkennen",
    delivery: [
      "Je länger die Anlage läuft, desto mehr Maschinenzyklen kann die KI vergleichen. So lassen sich schleichende Veränderungen leichter von den üblichen Schwankungen im Betrieb unterscheiden.",
      "Bei einem Zylinder messen wir die Zeit zwischen dem Schaltbefehl und der Rückmeldung des Endlagensensors. Nimmt diese Zeit unter gleichen Bedingungen über Wochen zu, kann das auf Verschleiß hindeuten."
    ],
    request: "Angaben zur Prozessauswertung",
    inputs: [
      "Anlage und betroffener Arbeitsschritt",
      "Steuerung und verfügbare Schnittstellen",
      "Taktzeiten und bisherige Auffälligkeiten",
      "Vorhandene Signalaufzeichnungen oder Störmeldungen"
    ]
  },
  {
    id: "cnc",
    contact: "alexander",
    title: "CNC-Fertigung",
    capabilities: [
      ["Einzelteilfertigung", "Wir fräsen einzelne Bauteile wie Adapterplatten, Greiferbacken und Werkstückaufnahmen."],
      ["Prototypenfertigung", "Für Montage- oder Funktionsversuche fertigen wir erste Muster. Änderungen können wir direkt ins CAD-Modell übernehmen."],
      ["Kleinserien", "Wir fertigen wiederkehrende Bauteile nach dem vereinbarten Zeichnungsstand und prüfen die festgelegten Maße."],
      ["Expressfertigung", "Bei eiligen Aufträgen prüfen wir anhand von Werkstoff, Stückzahl und Maschinenbelegung, welcher Liefertermin möglich ist."],
      ["Fertigung nach Kundenzeichnung", "Ihre Zeichnung legt die Maße, Toleranzen und Oberflächen fest. Für die Fräsprogrammierung können Sie uns zusätzlich ein STEP-Modell übermitteln."]
    ],
    summary: "Wir fräsen Einzelteile, Prototypen und Kleinserien nach Zeichnung. Bei Eilaufträgen prüfen wir eine Expressfertigung.",
    image: "serienteile.jpg", imageAlt: "Vier Reihen gleicher Frästeile mit Bohrungen und seitlichen Aussparungen",
    seoTitle: "CNC-Fräsen für Einzelteile und Kleinserien bei Rosenheim",
    meta: "AUGÉ fräst Einzelteile, Prototypen und Kleinserien in Riedering bei Rosenheim. Wir bearbeiten Stahl, Edelstahl, Aluminium und technische Kunststoffe.",
    description: "In Riedering bei Rosenheim fräsen wir auf zwei 3-Achs-CNC-Maschinen Einzelteile, Prototypen und Kleinserien nach Zeichnung. Wir bearbeiten Stahl, Edelstahl, Aluminium und technische Kunststoffe. Typische Frästeile sind Adapterplatten, Greiferbacken und Werkstückaufnahmen.",
    detailImage: "fraesen.jpg?v=bohren", detailAlt: "Bohrer im Eingriff am eingespannten Werkstück, zwei Düsen führen Kühlschmierstoff zu",
    heading: "Vom Prototyp zur Kleinserie",
    delivery: [
      "Mit einem Montagemuster prüfen Sie, ob das Teil in die Baugruppe passt. Änderungen übernehmen wir auf Wunsch ins CAD-Modell.",
      "Für die Kleinserie fertigen wir nach dem freigegebenen Zeichnungsstand. Welche Maße und Oberflächen wir prüfen, legen wir vorab mit Ihnen fest."
    ],
    request: "Anfrage für Frästeile",
    inputs: [
      "Zeichnung und CAD-Modell mit Versionsstand",
      "Werkstoff, Stückzahl und Wunschtermin",
      "Funktionsmaße, Toleranzen und Oberflächen",
      "Bei Prototypen auch Einsatzzweck, Belastung und zu prüfende Eigenschaften"
    ],
    formats: "Sie können bis zu 15 PDF- und STEP-Dateien (.step, .stp) mit insgesamt höchstens 8 MB anhängen. IGES-Dateien und größere Datenpakete senden Sie uns bitte per E-Mail. Bei Eilaufträgen prüfen wir, ob eine Expressfertigung möglich ist."
  }
];
