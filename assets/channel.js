// Pagina di un canale: cerca tra i titoli, ordina per data o per visualizzazioni.
import './site.js';

const tiles = document.querySelector('#tiles'), search = document.querySelector('#video-search'), status = document.querySelector('#search-status');
if(tiles && search){
  const items = [...tiles.children], total = status.textContent;
  // Accenti e maiuscole non contano: "sicilia" trova "Sicília".
  const simple = text => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const names = new Map(items.map(item => [item, simple(item.dataset.name)]));
  search.addEventListener('input', () => {
    const words = simple(search.value).split(/\s+/).filter(Boolean);
    let found = 0;
    for(const item of items){item.hidden = !words.every(word => names.get(item).includes(word)); if(!item.hidden) found++;}
    status.textContent = !words.length ? total : !found ? status.dataset.tNone : found === 1 ? status.dataset.tOne : `${found} ${status.dataset.tMany}`;
  });
  const buttons = document.querySelectorAll('[data-sort]');
  buttons.forEach(button => button.addEventListener('click', () => {
    buttons.forEach(other => other.setAttribute('aria-pressed', String(other === button)));
    const by = button.dataset.sort;
    tiles.append(...items.sort((a, b) => by === 'count' ? b.dataset.count - a.dataset.count : a.dataset.date - b.dataset.date));
  }));
}
