// Prompts für die Claude-API (nur serverseitig verwendet)

const REGELN =
  'Antworte ausschließlich mit einem JSON-Objekt, ohne Erklärtext und ohne Markdown. Alle Texte auf Deutsch. ' +
  'Erfinde nichts, was nicht im Dokument steht. "ort" nennt die Stelle (Seite oder Folie, z. B. "Seite 3" oder "Folie 2"; ' +
  'nutze Marker wie [Seite n] oder [Folie n], sonst die Überschrift). "zitat" ist wörtlich aus dem Dokument und höchstens 25 Wörter lang.\n';

function dokumentTeil(text) {
  return text ? '\n\nDOKUMENT:\n' + text.slice(0, 80000) : '\n\nDas Dokument ist als PDF angehängt.';
}

export function promptAnalyse({ name, text, faecher }) {
  return (
    'Du bist die Lern-KI von Studyo. Werte NUR das folgende Studiendokument aus (Dateiname: ' + name + ').\n' +
    REGELN +
    'Form: {"fach":string,"titel":string,"themen":[{"id":"t1","titel":string,"kurz":string,"minuten":number,' +
    '"quelle":{"ort":string,"zitat":string},"karte":{"frage":string,"antwort":string}}],' +
    '"zusammenhaenge":[{"von":"t1","nach":"t2","beziehung":string}]}\n' +
    'Regeln: "fach": wähle bevorzugt exakt eines dieser Fächer: ' + (faecher.join(' | ') || '(noch keine)') +
    '. Nur wenn keines inhaltlich passt, nenne einen kurzen neuen Fachnamen. "titel": Titel des Dokuments. ' +
    '"themen": 3 bis 6 Themen, je nachdem wie viel das Dokument hergibt, ids t1, t2 usw. "kurz": 1 bis 2 Sätze. ' +
    '"minuten": geschätzte Lernzeit 20 bis 90. "karte": eine Verständnisfrage und eine knappe Antwort, die das Dokument belegt. ' +
    '"zusammenhaenge": 3 bis 6 sinnvolle Verbindungen zwischen den Themen, "beziehung" in einem Satz.' +
    dokumentTeil(text)
  );
}

export function promptSzenarien({ name, text, themen }) {
  return (
    'Du bist die Lern-KI von Studyo. Erzeuge aus dem Dokument Entscheidungssituationen (Rollenspiel-Szenarien), ' +
    'mit denen Studierende das Gelernte anwenden. Alles muss sich aus dem Dokument begründen lassen (Dateiname: ' + name + ').\n' +
    REGELN +
    'Form: {"szenarien":[{"themaId":"t1","lernziel":string,"titel":string,"deine_rolle":string,' +
    '"gegenueber":{"rolle":string,"kuerzel":string},"frage":string,' +
    '"optionen":[{"text":string,"gut":boolean,"titel":string,"feedback":string}],"quelle":{"ort":string,"zitat":string}}]}\n' +
    'Regeln: bis zu 3 Szenarien zu verschiedenen Themen, nur so viele, wie das Dokument hergibt. "lernziel": höchstens 4 Wörter. ' +
    '"gegenueber": realistische Rolle aus dem Fachgebiet (z. B. Product Owner, Teamleitung, Kundschaft) mit Kürzel aus 2 Buchstaben. ' +
    '"frage": ein kurzer, realistischer Satz, den das Gegenüber sagt. Genau 2 Optionen: eine fachlich gute (gut=true) und eine riskante (gut=false), in zufälliger Reihenfolge. ' +
    '"titel": Ergebnis in einem kurzen Satz. "feedback": 1 bis 2 Sätze, beginnend mit einer Reaktion des Gegenübers in „…“ und dann der Begründung aus dem Dokument. ' +
    '"quelle" belegt, warum die gute Option gut ist. Themen: ' +
    JSON.stringify(themen.map((t) => ({ id: t.id, titel: t.titel }))) +
    dokumentTeil(text)
  );
}

export function promptBewertung({ szenario, antwort }) {
  const gut = (szenario.optionen || []).find((o) => o.gut);
  return (
    'Du bewertest die Antwort einer studierenden Person in einem Lernszenario. Beurteile ausschließlich anhand des Quellzitats und der guten Reaktion.\n' +
    'Szenario: ' + szenario.titel + '. ' + (szenario.gegenueber?.rolle || 'Gegenüber') + ' sagt: „' + szenario.frage + '“\n' +
    'Belegte Aussage (' + (szenario.quelle?.ort || '') + '): „' + (szenario.quelle?.zitat || '') + '“\n' +
    'Fachlich gute Reaktion laut Dokument: ' + (gut ? gut.text : '') + '\n\n' +
    'Antwort der Person: „' + antwort + '“\n\n' +
    'Antworte ausschließlich mit JSON: {"urteil":"gut"|"vertretbar"|"riskant","titel":string,"feedback":string}. ' +
    '"titel": ein kurzer Satz als Ergebnis. "feedback": 2 Sätze auf Deutsch mit Reaktion des Gegenübers in „…“ und Begründung aus dem Zitat. Erfinde keine Fakten.'
  );
}

export function promptZusammenhang({ a, b, beziehung, antwort }) {
  return (
    'Eine studierende Person soll erklären, wie zwei Themen zusammenhängen.\n' +
    'Thema A: ' + a + '\nThema B: ' + b + '\nRichtiger Zusammenhang laut Dokument: ' + beziehung + '\n\n' +
    'Erklärung der Person: „' + antwort + '“\n\n' +
    'Antworte ausschließlich mit JSON: {"urteil":"gut"|"vertretbar"|"riskant","titel":string,"feedback":string}. ' +
    '"feedback": 2 Sätze auf Deutsch, was stimmt und was fehlt. Bewerte nur anhand des angegebenen Zusammenhangs.'
  );
}

export function promptVerknuepfen({ themen }) {
  return (
    'Verknüpfe Themen aus verschiedenen Fächern, aber nur wenn der Zusammenhang inhaltlich klar aus den Beschreibungen folgt. ' +
    'Themen: ' + JSON.stringify(themen) + '\n' +
    'Antworte ausschließlich mit JSON: {"links":[{"von":id,"nach":id,"beziehung":string}]} mit höchstens 6 Verbindungen ' +
    'zwischen Themen verschiedener Fächer, "beziehung" ein Satz auf Deutsch. Gibt es keine klaren Verbindungen, liefere eine leere Liste.'
  );
}
