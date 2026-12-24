module.exports = [
  {
    id: "sondermaschinen",
    title: "Sondermaschinenbau",
    summary: "Wir bauen Montage- und Prüfstationen und rüsten bestehende Anlagen für neue Bauteile um.",
    image: "profil.jpg", imageAlt: "Profil an einer Fertigungsanlage",
    description: "Wir entwickeln Sondermaschinen für Ihre Fertigungslinie. Wie die Maschine Teile zuführt, bearbeitet und weitergibt, richtet sich nach dem Werkstück und dem Takt der benachbarten Stationen.",
    detailImage: "fuehrung.jpg", detailAlt: "Führung und Pneumatik an einer Montagestation",
    example: "Umbau einer Montagestation",
    caption: "Ändert sich der Querschnitt eines Profils, passen oft die Anschläge nicht mehr. Wir prüfen im CAD, ob sich die Führung versetzen lässt und das Werkzeug die Montagestelle noch erreicht.",
    heading: "Von der Konstruktion bis zum Probelauf",
    delivery: [
      "Anhand Ihrer Musterteile legen wir Greifflächen und Spannpunkte fest. Aufnahmen und Greiferbacken fräsen wir in unserer Werkstatt in Riedering. Dort montieren wir die Baugruppen und prüfen den Ablauf.",
      "Bei Ihnen vor Ort schließen wir die Maschine an die Linie an. Wer das Sicherheitskonzept erstellt, die Nachweise erbringt und die Anlage freigibt, vereinbaren wir vorab."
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
    example: "Roboter an einer Prüfstation",
    caption: "Soll ein Roboter eine Prüfstation beschicken, muss der Greifer die Prüfflächen freilassen. Wir stimmen die Form der Greiferbacken und die Position der Sensoren auf das Bauteil ab.",
    heading: "Schaltschrank und Steuerung",
    delivery: [
      "Wir planen die Elektrotechnik, bauen den Schaltschrank und programmieren die Bewegungen des Roboters. Bei der Inbetriebnahme testen wir den Signalaustausch mit der Maschine.",
      "An der Prüfstation darf die Messung beispielsweise erst beginnen, wenn das Teil in der Aufnahme liegt und der Greifer zurückgefahren ist."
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
    description: "Wir werten Taktzeiten und Störmeldungen Ihrer Maschinen aus. Für die Instandhaltung entwickeln wir Suchfunktionen, die passende Stellen in Handbüchern und technischen Unterlagen finden.",
    detailImage: "daten.jpg", detailAlt: "Diagramme auf einem Notebook",
    example: "Wo verliert die Linie Zeit?",
    caption: "Verzögert sich jeder vierte Takt, fällt das im Schichtmittel kaum auf. Im zeitlichen Verlauf lässt sich prüfen, ob die Verzögerung etwa mit dem Wechsel einer vollen Kiste zusammenfällt.",
    heading: "Mit KI im Maschinenhandbuch suchen",
    delivery: [
      "Zu einer Störmeldung soll die Instandhaltung die Anleitung für den richtigen Maschinentyp finden. Mit Fragen aus dem Betrieb prüfen wir am Prototyp, ob die Antworten mit der Originaldokumentation übereinstimmen.",
      "Ihre IT legt mit uns fest, welche Unterlagen die Suche einbezieht und wer darauf zugreifen darf."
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
    image: "serienteile.jpg", imageAlt: "Vier Reihen gleicher Frästeile mit Bohrungen und seitlichen Aussparungen",
    description: "Auf zwei dreiachsigen Bearbeitungszentren fertigen wir Einzelteile und Kleinserien nach Ihrer Zeichnung. Wir bearbeiten Stahl, Edelstahl, Aluminium und technische Kunststoffe.",
    detailImage: "fraesen.jpg?v=bohren", detailAlt: "Bohrer im Eingriff am eingespannten Werkstück, zwei Düsen führen Kühlschmierstoff zu",
    example: "Bohrungen und Fräskonturen",
    caption: "Sind Bohrungen und Fräskonturen von derselben Seite zugänglich, können wir das Werkstück in einer Aufspannung bearbeiten. So entfällt das erneute Ausrichten zwischen den Arbeitsgängen.",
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
