module.exports = [
  {
    id: "sondermaschinen",
    title: "Sondermaschinenbau",
    summary: "Für neue Montagestationen planen wir den Materialfluss. Beim Retrofit passen wir die Mechanik Ihrer Anlage an neue Werkstücke an.",
    image: "profil.jpg", imageAlt: "Profil an einer Fertigungsanlage",
    description: "Beim Retrofit prüfen wir, welche Baugruppen der Maschine weiterarbeiten können. Dazu vergleichen wir die neuen Werkstücke, den Einbauraum und den geforderten Durchsatz mit der vorhandenen Anlage.",
    detailImage: "fuehrung.jpg", detailAlt: "Führung und Pneumatik an einer Montagestation",
    example: "Ein neues Profil für die Montagestation",
    caption: "Ändert sich der Querschnitt, muss die Führung das Profil weiterhin sicher halten. Im CAD prüfen wir, ob sich die Anschläge versetzen lassen und ob das Werkzeug an den Spannpunkten vorbeikommt.",
    heading: "Konstruktion und Montage",
    delivery: [
      "Für eine neue Sondermaschine entwerfen wir das Layout und legen den Materialfluss fest. Wir erstellen CAD-Modelle, Fertigungszeichnungen und Montageunterlagen. Die Baugruppen montieren und prüfen wir bei uns im Haus.",
      "Mit Ihnen und den Zulieferern klären wir die Anschlüsse zur Steuerung und zur Nachbaranlage. Wir vereinbaren, wer das Sicherheitskonzept erstellt, Nachweise erbringt und die Anlage freigibt.",
      "Auch nach der Übergabe passen wir Konstruktion und Ablauf an weitere Werkstückvarianten an."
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
    title: "Automatisierung & Robotik",
    summary: "Wir programmieren Maschinensteuerungen und integrieren Roboter, Greifer und Sensoren in die Fertigungslinie.",
    image: "cobot.jpg", imageAlt: "Kompakter Roboterarm mit Werkzeug an einer Arbeitsstation",
    description: "Ein Roboter soll ein Teil in die nächste Station einlegen. Erst wenn deren Steuerung die Aufnahme freigibt, darf er das Teil ablegen. Wir programmieren die Signalfolge und die Bewegungen des Roboters.",
    detailImage: "roboter.jpg", detailAlt: "Roboter in einer Fertigungslinie in Schramberg",
    example: "Vom Greifen bis zur Rückmeldung",
    caption: "Ein Sensor meldet zum Beispiel, dass der Greifer das Werkstück hält. Nach dem Ablegen zieht der Roboter den Greifer zurück. Sobald der Weg frei ist, erhält die nächste Station das Startsignal.",
    heading: "Schaltschrank und Inbetriebnahme",
    delivery: [
      "Wir beschreiben die Funktionen und Signale, planen die Hardware, bauen den Schaltschrank und installieren die Komponenten. Bei einem Umbau prüfen wir, welche Programme und Antriebe sich ändern müssen.",
      "Mit dem Anlagenbetreiber und den Lieferanten klären wir, wer die Sicherheitsfunktionen prüft, die Nachweise liefert und die Freigaben erteilt.",
      "Wir testen die Abläufe bei der Inbetriebnahme, übergeben die Betriebsunterlagen und passen die Software bei späteren Änderungen an."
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
    title: "Digitalisierung & KI",
    summary: "Wir werten Produktionsdaten aus und testen, ob KI die Suche in Ihren technischen Unterlagen erleichtert.",
    image: "steuerung.jpg", imageAlt: "Bedienpanel mit Prozesswerten an einer Maschine",
    description: "An den Taktzeiten lässt sich ablesen, wann eine Linie langsamer läuft und wie oft das vorkommt. Um die Ursache einzugrenzen, vergleichen wir die Abweichungen mit den Störmeldungen der Maschine.",
    detailImage: "daten.jpg", detailAlt: "Diagramme auf einem Notebook",
    example: "Taktzeiten im Verlauf",
    caption: "Eine einzelne Verzögerung kann im Schichtmittel untergehen. Wenn wir jeden Takt im Diagramm zeigen, erkennt das Produktionsteam, ob sich die Verzögerung in bestimmten Abständen wiederholt.",
    heading: "KI für die Suche in technischen Unterlagen",
    delivery: [
      "Wir entwickeln einen Prototyp und testen ihn mit Fragen aus Ihrem Betrieb. Gemeinsam vergleichen wir seine Antworten mit den Originalunterlagen und dokumentieren Fehler und Grenzen.",
      "Ihre Fachleute legen fest, welche Ergebnisse sie prüfen und welche Entscheidungen bei ihnen bleiben. Mit Ihrer IT klären wir Zugriffsrechte, Schnittstellen und Betrieb. Ändern sich die Daten, prüfen wir die Ergebnisse erneut.",
      "Für die Anlagenplanung erstellen wir außerdem digitale Modelle, an denen sich Aufbau und Funktionen vor der Montage besprechen lassen."
    ],
    request: "Angaben zum Softwareprojekt",
    inputs: [
      "Aufgabe, Nutzer und erwartetes Ergebnis",
      "Beispieldaten oder verfügbare Quellen",
      "Vorhandene Software und Schnittstellen",
      "Vorgaben zu Datennutzung, Zugriff und Betrieb"
    ]
  },
  {
    id: "cnc",
    title: "CNC-Fräsen",
    summary: "Wir fräsen Einzelteile, Prototypen und Kleinserien nach Zeichnung. Bei Eilaufträgen prüfen wir eine Expressfertigung.",
    image: "fraesteile.png", imageAlt: "Aluminiumteile auf einer technischen Zeichnung",
    description: "Wir fräsen Stahl, Edelstahl, Aluminium und technische Kunststoffe auf drei Achsen. Ob wir Ihren Expresstermin einhalten können, prüfen wir vor der Bestellung anhand von Geometrie, Stückzahl, Materialverfügbarkeit und Maschinenbelegung.",
    detailImage: "fraesen.jpg", detailAlt: "Fräswerkzeug und Kühlmitteldüse am Werkstück",
    example: "Aufspannung und Werkzeugzugang",
    caption: "Beim Fräsen einer Tasche muss Platz für das Werkzeug und die Kühlmittelzufuhr bleiben. Wir prüfen an der Zeichnung, an welchen Flächen wir das Werkstück dafür spannen können.",
    heading: "Vom Prototyp zur Kleinserie",
    delivery: [
      "Ein Montagemuster zeigt, ob das Teil in den Bauraum passt. Für einen Funktionstest wählen wir den Werkstoff nach der zu erwartenden Belastung.",
      "Vor der Fertigung legen wir mit Ihnen fest, welcher Zeichnungsstand gilt und welche Maße, Toleranzen und Oberflächen wir prüfen. Zeigt der Test Änderungsbedarf, überarbeiten wir auf Wunsch das CAD-Modell. Für die nächste Serie verwenden wir den von Ihnen freigegebenen Stand."
    ],
    request: "Anfrage für Frästeile",
    inputs: [
      "Zeichnung und CAD-Modell mit Versionsstand",
      "Werkstoff, Stückzahl und Wunschtermin",
      "Funktionsmaße, Toleranzen und Oberflächen",
      "Bei Prototypen auch Einsatzzweck, Belastung und zu prüfende Eigenschaften"
    ],
    formats: "Das Formular nimmt PDF- und STEP-Dateien an. IGES-Dateien senden Sie uns bitte per E-Mail."
  }
];
