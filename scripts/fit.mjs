// Titoli larghi quanto la pagina. La larghezza di ogni testo in Big Shoulders 800 si calcola qui, dalle
// misure del font: cambiando una parola in index.html (o la sua traduzione) il titolo resta a filo dei margini.
import {readFileSync} from 'node:fs';

const font = JSON.parse(readFileSync(new URL('./big-shoulders-800.json', import.meta.url), 'utf8'));
const SPACING = -.01; // letter-spacing dei titoli, in em

// ratio: larghezza del disegno delle lettere, in em. offset: vuoto a sinistra della prima lettera.
// advance: spazio che il browser riserva al testo, serve a site.js per correggere eventuali arrotondamenti.
export function fit(text, spacing = SPACING){
  const chars = [...text.trim().replace(/\s+/g, ' ')];
  const width = chars.reduce((sum, char, i) => sum + (font.adv[char] ?? font.adv.n) + (font.kern[char + (chars[i + 1] ?? '')] ?? 0), 0);
  const left = font.left[chars[0]] ?? 0, right = font.right[chars.at(-1)] ?? 0;
  return {ratio: (width - left - right) / font.em + spacing * (chars.length - 1), offset: left / font.em, advance: width / font.em + spacing * chars.length};
}

const plain = html => html.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#39;|&rsquo;/g, '’').replace(/&quot;/g, '"');
export const fitStyle = (text, spacing) => {const {ratio, offset, advance} = fit(plain(text), spacing); return `--r:${ratio.toFixed(4)};--l:${offset.toFixed(4)};--w:${advance.toFixed(4)}`;};

// Aggiorna le misure dentro una pagina: data-fit per i testi, data-fit-number per le cifre (senza spaziatura).
// Prima le singole righe (span), poi il titolo intero che le contiene.
export function applyFit(html){
  const update = (tags, attribute, spacing) => source => source.replace(new RegExp(`<(${tags})([^>]*?) ${attribute}(?=[ >])(?: style="[^"]*")?([^>]*)>([\\s\\S]*?)</\\1>`, 'g'), (_, tag, before, after, content) => `<${tag}${before} ${attribute} style="${fitStyle(content, spacing)}"${after}>${content}</${tag}>`);
  return [update('span', 'data-fit'), update('h1|h2|h3|p', 'data-fit'), update('p|dd', 'data-fit-number', 0)].reduce((page, step) => step(page), html);
}
