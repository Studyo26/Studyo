// Liest Text aus PPTX, TXT und MD im Browser. PDFs liest die KI direkt.
export const MAX_BYTES = 50 * 1024 * 1024;
export const ERLAUBT = ['.pdf', '.pptx', '.txt', '.md'];

export function endung(name) {
  const m = String(name).toLowerCase().match(/\.[a-z0-9]+$/);
  return m ? m[0] : '';
}

export function mimeFuer(name) {
  const e = endung(name);
  if (e === '.pdf') return 'application/pdf';
  if (e === '.pptx') return 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
  if (e === '.md') return 'text/markdown';
  return 'text/plain';
}

export async function textAus(file) {
  const e = endung(file.name);
  if (e === '.txt' || e === '.md') return await file.text();
  if (e === '.pptx') {
    const JSZip = (await import('jszip')).default;
    const zip = await JSZip.loadAsync(await file.arrayBuffer());
    const namen = Object.keys(zip.files)
      .filter((k) => /^ppt\/slides\/slide\d+\.xml$/.test(k))
      .sort((a, b) => parseInt(a.match(/\d+/)[0]) - parseInt(b.match(/\d+/)[0]));
    const teile = [];
    for (let i = 0; i < namen.length; i++) {
      const xml = await zip.files[namen[i]].async('string');
      const doc = new DOMParser().parseFromString(xml, 'application/xml');
      const t = Array.from(doc.getElementsByTagName('a:t'))
        .map((n) => n.textContent)
        .join(' ');
      teile.push('[Folie ' + (i + 1) + ']\n' + t);
    }
    return teile.join('\n');
  }
  return null; // PDF
}

export function groesse(bytes) {
  if (bytes > 1024 * 1024) return (bytes / 1024 / 1024).toFixed(1).replace('.', ',') + ' MB';
  return Math.max(1, Math.round(bytes / 1024)) + ' KB';
}
