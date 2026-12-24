module.exports = [
  {
    id: "sondermaschinen",
    title: "Sondermaschinenbau",
    summary: "Wir bauen Montage- und Prüfstationen und rüsten bestehende Anlagen für neue Bauteile um.",
    image: "profil.jpg", imageAlt: "Profil an einer Fertigungsanlage",
    description: "Wir entwickeln Sondermaschinen für Ihre Fertigungslinie. Wie die Maschine Teile zuführt, bearbeitet und weitergibt, richtet sich nach dem Werkstück und dem Takt der benachbarten Stationen.",
    detailImage: "fuehrung.jpg", detailAlt: "Führung und Pneumatik an einer Montagestation",
    heading: "Von der Konstruktion bis zum Probelauf",
    delivery: [
      "In Riedering fertigen wir Aufnahmen und Greiferbacken, montieren die Baugruppen und testen den Ablauf mit Ihren Musterteilen. Vor Ort binden wir die Maschine in Ihre Fertigungslinie ein.",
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
    title: "Automatisierung & Robotik",
    summary: "Das mobile Inbetriebnahmesystem (MIBS) ist eine Sonderanfertigung. Wir haben es nach den Vorgaben eines Kunden entwickelt und gebaut.",
    image: "mibs.jpg", imageAlt: "Offener MIBS-Koffer mit Bedienelementen, Hauptschalter und Anschlüssen",
    project: "Mobiles Inbetriebnahmesystem",
    projectCode: "MIBS",
    description: "Ein Kunde benötigte eine tragbare Steuerung für die Inbetriebnahme vor Ort. Wir bauten sie zusammen mit den Bedienelementen und Anschlüssen in einen Koffer ein.",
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
    title: "Digitalisierung & KI",
    summary: "Wir werten Maschinendaten mit KI aus, um Zeitverluste in der Fertigung und frühe Anzeichen von Verschleiß zu erkennen.",
    image: "steuerung.jpg", imageAlt: "Bedienpanel mit Prozesswerten an einer Maschine",
    description: "Wir werten das Prozessabbild Ihrer Anlage mit KI aus. Die Ein- und Ausgangssignale der Steuerung zeigen uns, wie lange einzelne Arbeitsschritte dauern und wo Wartezeiten entstehen.",
    detailImage: "daten.jpg", detailAlt: "Diagramme auf einem Notebook",
    example: "Wo verliert die Linie Zeit?",
    caption: "Verzögert sich jeder vierte Takt, fällt das im Schichtmittel kaum auf. Im zeitlichen Verlauf lässt sich prüfen, ob die Verzögerung etwa mit dem Wechsel einer vollen Kiste zusammenfällt.",
    heading: "Verschleiß früh erkennen",
    delivery: [
      "Je länger die Anlage läuft, desto mehr Maschinenzyklen kann die KI vergleichen. So lassen sich schleichende Veränderungen leichter von den üblichen Schwankungen im Betrieb unterscheiden.",
      "Bei einem Zylinder messen wir zum Beispiel die Zeit zwischen dem Schaltbefehl und der Rückmeldung des Endlagensensors. Nimmt diese Zeit unter gleichen Bedingungen über Wochen zu, kann das auf Verschleiß hindeuten."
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
    title: "CNC-Fräsen",
    summary: "Wir fräsen Einzelteile, Prototypen und Kleinserien nach Zeichnung. Bei Eilaufträgen prüfen wir eine Expressfertigung.",
    image: "serienteile.jpg", imageAlt: "Vier Reihen gleicher Frästeile mit Bohrungen und seitlichen Aussparungen",
    description: "Auf zwei dreiachsigen Bearbeitungszentren fertigen wir Einzelteile und Kleinserien nach Ihrer Zeichnung. Wir bearbeiten Stahl, Edelstahl, Aluminium und technische Kunststoffe.",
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
    formats: "Das Formular nimmt PDF- und STEP-Dateien an. IGES-Dateien senden Sie uns bitte per E-Mail."
  }
];
