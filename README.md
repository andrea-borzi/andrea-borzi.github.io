# Andrea Borzì, video editor e motion designer

Portfolio statico, senza dipendenze. Serve solo Node.js 22.

## Anteprima e verifiche

```sh
node scripts/build.mjs          # rigenera le pagine e la cartella _site
node scripts/check.mjs          # collegamenti, immagini, titoli, lingue
node --test scripts/*.test.mjs
node scripts/serve.mjs          # http://127.0.0.1:4173, finché resta aperto
```

## Dove modificare

- `index.html`: testi e struttura della homepage. Le parti tra commenti come `<!-- lavori-scelti -->` e `<!-- /lavori-scelti -->` le riscrive la build: si cambiano i dati, non quelle righe.
- `data/portfolio.json`: i lavori curati a mano, lo showreel, l'apertura, le serie di foto e i post Instagram.
- `data/channels.json`: i canali YouTube che monto. Per aggiungerne uno basta un blocco con `slug`, `name` e `channelId` (inizia con `UC`).
- `data/videos.txt`: video singoli, uno per riga: `link | categoria | ruolo | titolo` (categorie: video, 3d, web, foto; ruolo e titolo facoltativi). Si può modificare anche dal sito di GitHub: al salvataggio il workflow legge titolo e copertina da YouTube e pubblica la scheda. Cancellare la riga toglie il video.
- `assets/site.css`: tutto l'aspetto del sito. Colori, caratteri e misure stanno nelle prime righe.
- `scripts/i18n.mjs`: le traduzioni inglesi. La build elenca i testi che ne sono privi.
- `scripts/privacy-content.mjs`: l'informativa nelle due lingue. Aggiornare anche la data.

Nella cartella `_site` la build aggiunge a stile e script una versione (`site.css?v=3f9a1c2b`), così dopo una pubblicazione nessun browser usa lo stile vecchio con le pagine nuove.

Generati, da non modificare a mano: `projects/`, `en/`, `privacy.html`, `404.html`, `sitemap.xml`, `data/channels/`, `data/videos.json`, `data/youtube-stats.json`, `img/youtube/`.

### Campi di un lavoro in `data/portfolio.json`

| Campo | A cosa serve |
| --- | --- |
| `title`, `slug`, `meta`, `kind`, `year`, `description` | Titolo, indirizzo della pagina, che cos'è, contesto (Tesi, Accademia, Collaborazione), anno, testo. La prima frase della descrizione è quella che compare in homepage. |
| `disc` | Categoria nell'elenco dei lavori: `motion`, `dimension`, `systems`, `light`. |
| `act`, `arg` | Cosa mostra la pagina: `video` (ID YouTube), `photo` (serie di foto), `shorts` (post Instagram), `link` (un sito), `single` (una sola immagine). |
| `thumb` | Copertina. Se esiste `img/lavori/<slug>/copertina.webp`, viene usata quella. |
| `featured` | `true` lo mette tra i lavori scelti della homepage. |
| `role` | Ruolo, solo se confermato. |
| `duration`, `stills`, `start` | Durata in secondi, secondi dei fotogrammi mostrati nella pagina, secondo da cui parte il video. I fotogrammi sono `img/lavori/<slug>/01.webp` e seguenti, nello stesso ordine. |
| `compare` | Coppie di immagini da confrontare con la testina, per esempio prima e dopo il color. |

Nello stesso file, `reel` è l'apertura della homepage: lavoro, durata in millisecondi e punto da tenere al centro (`focus`, in percentuale). Le clip sono `img/reel/<ID>.mp4`, con la versione leggera per telefono `<ID>-s.mp4`.

### Campi di un canale in `data/channels.json`

`since` (per esempio `2026-01`) importa solo i video da quella data, `exclude` nasconde degli ID ovunque, `notOnHome` li toglie solo dalla homepage. Ogni canale importa tutti i video pubblicati, perché li monto tutti: se una collaborazione cambia, usare questi campi.

### Immagini

Le versioni piccole stanno accanto all'originale, in `w320`, `w480` e `w960`, con lo stesso nome: se ci sono, la pagina le propone al browser. `img/lavori/<slug>/scorri.webp` è la striscia di fotogrammi che scorre nell'elenco dei lavori, `anteprima.jpg` è l'immagine per la condivisione.

## Com'è fatta l'interfaccia

La testina rossa del logo A|B è l'unico gesto del sito: taglia da un lavoro all'altro in apertura, scopre le immagini, confronta prima e dopo, segna la voce attiva del menu, apre finestre e foto, accompagna il passaggio da una pagina all'altra. Nel CSS è il valore `--at`: immagine e lama leggono lo stesso numero.

I titoli a tutta larghezza (homepage, canali, totale delle views) hanno la misura calcolata da `scripts/fit.mjs` sui contorni del carattere, salvati in `scripts/big-shoulders-800.json`. Se si cambia carattere, quel file va rifatto.

Con "riduci movimento" attivo nel sistema il sito resta fermo e completo. Senza JavaScript si leggono e si aprono tutte le pagine.

## Visualizzazioni reali

1. Creare o scegliere un progetto in Google Cloud e abilitare **YouTube Data API v3**.
2. Creare una chiave API limitata a YouTube Data API v3, senza restrizione per referrer: le richieste partono da GitHub Actions.
3. Nel repository: **Settings → Secrets and variables → Actions → New repository secret**, nome `YOUTUBE_API_KEY`. Il valore va incollato solo lì.
4. **Settings → Pages → Build and deployment → Source → GitHub Actions**.
5. **Actions → Sync portfolio and publish → Run workflow**, poi controllare `updatedAt`, `videoCount`, `totalViews` e `complete: true` in `data/youtube-stats.json`.

Il totale comprende showreel, lavori con video (anche quelli di `videos.txt`) e tutti i video dei canali, contati una volta sola. Sono le views dei video su YouTube, non le visite al portfolio. In homepage la cifra grande riguarda solo i canali.

Con la chiave si legge l'archivio completo dei canali; senza chiave si usa il feed RSS, che copre circa gli ultimi 15 video, e le views mostrano un trattino. Una risposta parziale o un errore non sovrascrive i dati precedenti. I video mancanti compaiono nel log: controllare prima di toglierli dal catalogo.

Il workflow parte a ogni push e ogni giorno alle 06:17 UTC, con possibili ritardi. GitHub può sospendere i workflow programmati dopo un lungo periodo senza attività: si riattivano da Actions.

Documentazione: [YouTube videos.list](https://developers.google.com/youtube/v3/docs/videos/list), [configurazione API](https://developers.google.com/youtube/v3/getting-started), [GitHub Pages con Actions](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).

## Privacy

- Nessun cookie, nessun localStorage, nessun servizio di statistiche. Caratteri (licenza OFL) e miniature sono nel repository: durante la consultazione non parte nessuna richiesta ai fornitori.
- YouTube si carica quando chi visita avvia un video, tramite `youtube-nocookie.com`, senza un secondo avviso: è una scelta del titolare. Instagram chiede prima il consenso, che vale finché la pagina resta aperta. "Disattiva contenuti esterni", in fondo a ogni pagina, chiude tutto.
- Il modulo di contatto prepara un messaggio WhatsApp o un'email sul dispositivo di chi scrive: il sito non riceve e non conserva nulla.
- Se cambiano titolare, fornitori, statistiche, moduli o conservazione dei contatti, aggiornare l'informativa e verificare gli obblighi. Le scelte tecniche non sono una certificazione legale.

## Materiale che manca

Un ritratto, gli originali verticali di Urban Heroes (oggi c'è una sola immagine, presa da Instagram), originali più grandi di 360 Weekend, Mount Sinai, Girlfriend (480×360), Spot Levi's ed Editor's Life (640×480), e una descrizione per Silentropy e Trial. Finché non ci sono, il sito non li promette.
