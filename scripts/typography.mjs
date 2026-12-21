// Rifinitura dei testi pubblicati: una parola di una sola lettera ("e", "i", "a") non resta mai da sola in fondo alla riga.
// Agisce solo sui file in _site, così index.html e i dati restano facili da modificare.
const untouched = new Set(['script', 'style', 'title', 'form', 'textarea', 'template']);
const single = /(?<=^|[\s\u00a0(«“"’])(\p{L}) (?=\S)/gu;

export function joinShortWords(html){
  let inside = null;
  return html.split(/(<!--[\s\S]*?-->|<[^>]+>)/).map((part, i) => {
    if(i % 2 === 0) return inside ? part : part.replace(single, '$1\u00a0');
    const [, closing, name] = part.match(/^<(\/?)([a-z][\w-]*)/i) ?? [];
    if(name && untouched.has(name)) inside = closing ? (inside === name ? null : inside) : inside ?? name;
    return part;
  }).join('');
}
