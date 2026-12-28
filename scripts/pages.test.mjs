import test from 'node:test';
import assert from 'node:assert/strict';
import {fit, applyFit} from './fit.mjs';
import {parseSize} from './images.mjs';
import {translate, translateHTML} from './i18n.mjs';
import {toEnglish} from './localize.mjs';
import {since, sui, firstSentence, clock} from './page.mjs';
import {photoRows} from './project-page.mjs';
import {joinShortWords} from './typography.mjs';
import {versionPage, versionScript} from './version.mjs';

test('la larghezza dei titoli segue il testo', () => {
  const short = fit('Zodiac'), long = fit('Zodiac Zodiac');
  assert.ok(short.ratio > 2 && short.ratio < 4);
  assert.ok(long.ratio > short.ratio * 2);
  assert.ok(fit('Zodiac', 0).ratio > short.ratio);
});
test('applyFit aggiorna le righe e il titolo che le contiene, senza toccare il resto', () => {
  const html = applyFit('<h1 class="t" data-fit><span data-fit>Uno</span> <span data-fit style="--r:9;--l:9">Due</span></h1><p data-fit-number>1.234</p><p>Altro</p>');
  assert.equal((html.match(/--r:/g) || []).length, 4);
  assert.doesNotMatch(html, /--r:9;/);
  assert.match(html, /<p>Altro<\/p>$/);
  assert.equal(applyFit(html), html);
});
test('dimensioni lette da PNG e WebP', () => {
  const png = Buffer.alloc(32); png.write('PNG', 1, 'latin1'); png.writeUInt32BE(640, 16); png.writeUInt32BE(360, 20);
  assert.deepEqual(parseSize(png), {width: 640, height: 360});
  const webp = Buffer.alloc(32); webp.write('RIFF', 0, 'latin1'); webp.write('WEBPVP8X', 8, 'latin1'); webp.writeUIntLE(1279, 24, 3); webp.writeUIntLE(719, 27, 3);
  assert.deepEqual(parseSize(webp), {width: 1280, height: 720});
  assert.equal(parseSize(Buffer.alloc(32)), null);
});
test('date con la preposizione giusta', () => {
  assert.match(since('dal', '2026-02-21T12:00:00Z'), /^dal <time datetime="2026-02-21">21 febbraio 2026<\/time>$/);
  assert.match(since('dal', '2026-03-08T12:00:00Z'), /^dall’<time[^>]*>8 marzo/);
  assert.match(since('al', '2026-04-11T12:00:00Z'), /^all’<time[^>]*>11 aprile/);
  assert.match(since('al', '2026-04-01T12:00:00Z'), /^al <time[^>]*>1° aprile/);
});
test('articolo giusto davanti al numero', () => {
  assert.deepEqual([8, 11, 89, 90, 100, 118, 800].map(sui), ['sugli 8', 'sugli 11', 'sugli 89', 'sui 90', 'sui 100', 'sui 118', 'sugli 800']);
});
test('le date e i numeri generati si traducono', () => {
  const missing = new Set();
  for(const text of ['21 dicembre 2026', '1° aprile 2027', 'Tutti i 46 lavori', 'views sui 90 video che ho montato per questi canali dall’', 'views sugli 89 video che ho montato per questi canali dal', '. Dati di YouTube, aggiornati all’', '2.123.144', 'Guarda da 1:24']) assert.notEqual(translate(text, missing), text);
  assert.deepEqual([...missing], []);
});
test('i titoli delle opere restano in lingua originale, i testi nuovi vengono segnalati', () => {
  const missing = new Set();
  const page = translateHTML('<p translate="no">Le città invisibili</p><p>Testo mai tradotto prima</p><a href="x" aria-label="Menu principale">Lavori</a>', missing);
  assert.match(page, /<p translate="no">Le città invisibili<\/p>/);
  assert.deepEqual([...missing], ['Testo mai tradotto prima']);
  assert.doesNotMatch(page, /Lavori/);
});
test('le pagine inglesi puntano ai file giusti e alla pagina italiana', () => {
  const page = toEnglish('<html lang="it"><a class="language" data-language href="../en/projects/x.html" hreflang="en" lang="en">English</a><img src="../img/a.webp" srcset="../img/w480/a.webp 480w, ../img/a.webp 960w" alt=""><a href="y.html" translate="no">Y</a></html>', 'projects/x.html', new Set());
  assert.match(page, /lang="en"/);
  assert.match(page, /src="\.\.\/\.\.\/img\/a\.webp"/);
  assert.match(page, /srcset="\.\.\/\.\.\/img\/w480\/a\.webp 480w, \.\.\/\.\.\/img\/a\.webp 960w"/);
  assert.match(page, /href="\.\.\/\.\.\/projects\/x\.html" hreflang="it" lang="it">Italiano/);
  assert.match(page, /href="y\.html"/);
});
test('prima frase e durata', () => {
  assert.equal(firstSentence('Spot di 11 secondi. Montato in Resolve.'), 'Spot di 11 secondi.');
  assert.equal(firstSentence('Fatto con Kling 2.6 e altro'), 'Fatto con Kling 2.6 e altro');
  assert.equal(firstSentence('Video per il canale Mr. Italy: dieci città. Voce e montaggio.'), 'Video per il canale Mr. Italy: dieci città.');
  assert.equal(clock(74.7), '1:15');
  assert.equal(clock(3723), '1:02:03');
});
test('le parole di una lettera restano con la successiva, tranne in codice, titoli e moduli', () => {
  const nb = '\u00a0';
  assert.equal(joinShortWords('<p>testi e color, i brand è a posto</p>'), `<p>testi e${nb}color, i${nb}brand è${nb}a${nb}posto</p>`);
  assert.equal(joinShortWords('<p>una casa <b>e</b> un video</p>'), '<p>una casa <b>e</b> un video</p>');
  for(const kept of ['<title>A e B</title>', '<script>a = b + c</script>', '<form><label>Ciao e a presto</label></form>', '<a data-title="A e B">Serie C</a>']) assert.equal(joinShortWords(kept), kept);
});
test('stile e script hanno la versione nell\'indirizzo, con un solo indirizzo per file', () => {
  const page = '<link rel="preload" href="../assets/fonts/geist.woff2"><link rel="stylesheet" href="../assets/site.css"><script src="/assets/home.js" type="module"></script><a href="projects/">Lavori</a>';
  assert.equal(versionPage(page, 'abc'), '<link rel="preload" href="../assets/fonts/geist.woff2"><link rel="stylesheet" href="../assets/site.css?v=abc"><script src="/assets/home.js?v=abc" type="module"></script><a href="projects/">Lavori</a>');
  assert.equal(versionScript("import {calm} from './site.js';\nimport './compare.js';\nconst a = './site.js';", 'abc'), "import {calm} from './site.js?v=abc';\nimport './compare.js?v=abc';\nconst a = './site.js';");
});
