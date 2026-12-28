// Versioni inglesi in /en/, privacy nelle due lingue e sitemap. La cartella en/ ripete la struttura del sito italiano.
import {readFile, writeFile, mkdir} from 'node:fs/promises';
import {translations, translateHTML} from './i18n.mjs';
import {applyFit} from './fit.mjs';
import {document, firstSentence, site} from './page.mjs';
import {sections, updated} from './privacy-content.mjs';

// Le schede in homepage mostrano solo la prima frase della descrizione: vale anche per la traduzione.
for(const [text, english] of Object.entries(translations)){const short = firstSentence(text); if(short !== text && !translations[short]) translations[short] = firstSentence(english);}

const asset = /^(?:\.\.\/)*(?:assets|img|data|favicon|apple-touch-icon|og-image|social-preview)/;
const public_ = path => path.replace(/(^|\/)index\.html$/, '$1');

// Da en/ si sale di una cartella in più per immagini, stili e script; i collegamenti tra pagine restano dentro en/.
function movePaths(html){
  const move = url => asset.test(url) ? `../${url}` : url;
  return html.replace(/\s(href|src|poster|srcset|data-(?!t-)[\w-]+)="([^"]*)"/g, (_, name, value) => ` ${name}="${name === 'srcset' ? value.split(/,\s*/).map(move).join(', ') : move(value)}"`);
}

export function toEnglish(html, path, missing){
  const depth = '../'.repeat(path.split('/').length - 1), italian = `${depth}../${public_(path)}`;
  let page = movePaths(translateHTML(html, missing)).replace('<html lang="it">', '<html lang="en">').replace('content="it_IT"', 'content="en_GB"');
  page = page.replace(/<a class="language"[^>]*>[^<]*<\/a>/g, `<a class="language" data-language href="${italian}" hreflang="it" lang="it">Italiano</a>`);
  page = page.replace(new RegExp(`((?:rel="canonical" href|property="og:url" content)=")${site.url.replace(/[.\/]/g, '\\$&')}`, 'g'), `$1${site.url}en/`).replace(/og-image\.jpg/g, 'og-image-en.jpg');
  return applyFit(page);
}

function privacyPage(english){
  const root = english ? '../' : '', language = english ? 1 : 0;
  const main = `<div class="wrap legal"><h1>${english ? 'Privacy and cookies' : 'Privacy e cookie'}</h1><p>${updated[language]}</p>${sections.map(s => `<section><h2>${s[language]}</h2><p>${s[language + 2]}</p></section>`).join('')}</div>`;
  const page = document({title: 'Privacy e cookie, Andrea Borzì', description: 'Come questo sito tratta i dati di chi lo visita: hosting, contatti, YouTube e Instagram.', page: 'privacy.html', root: '', bodyClass: 'legal-page', main: '<!-- testo -->'});
  return (english ? toEnglish(page, 'privacy.html') : page).replace('<!-- testo -->', () => main.replaceAll('href="img', `href="${root}img`));
}
translations['Privacy e cookie, Andrea Borzì'] = 'Privacy and cookies, Andrea Borzì';
translations['Come questo sito tratta i dati di chi lo visita: hosting, contatti, YouTube e Instagram.'] = 'How this site handles visitors’ data: hosting, contacts, YouTube and Instagram.';

export async function localize(paths, projects){
  const missing = new Set();
  await mkdir('en/projects', {recursive: true});
  for(const path of paths) await writeFile(`en/${path}`, toEnglish(await readFile(path, 'utf8'), path, missing));
  await writeFile('privacy.html', privacyPage(false));
  await writeFile('en/privacy.html', privacyPage(true));
  for(const {title} of projects) missing.delete(title);
  if(missing.size) console.warn(`Testi senza traduzione in scripts/i18n.mjs (${missing.size}):\n${[...missing].map(text => `  ${text}`).join('\n')}`);
  const urls = [...paths.map(public_), 'privacy.html'].flatMap(path => [path, `en/${path}`]);
  await writeFile('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(path => `  <url><loc>${site.url}${path}</loc></url>`).join('\n')}\n</urlset>\n`);
  console.log(`Versione inglese: ${paths.length + 1} pagine.`);
}
