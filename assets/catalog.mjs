export const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const disciplines = {motion:'Film & Motion', dimension:'3D & AR', systems:'Interattività', light:'Fotografia'};
// Una riga dell’indice dei lavori: titolo, contesto, disciplina e ruolo, come nei crediti.
export const realKind = kind => kind && kind !== 'Progetto selezionato' ? kind : '';
export function rowHTML(p, prefix = '') {
  const e=escapeHTML, src=p.thumb.startsWith('http')?p.thumb:prefix+p.thumb, kind=realKind(p.kind);
  return `<li class="work-row" data-disc="${e(p.disc)}"><a href="${prefix}projects/${e(p.slug)}.html" data-open="${e(p.slug)}" data-thumb="${e(src)}"><span class="work-thumb"><img src="${e(src)}" alt="" loading="lazy" width="320" height="200"></span><span class="work-title" translate="no">${e(p.title)}${kind?` <span class="work-kind">${e(kind)}</span>`:''}</span><span class="work-role">${e(p.meta)}</span><span class="work-year">${p.year?e(p.year):''}</span></a></li>`;
}
// Una scheda grande tra i lavori in evidenza: copertina, e se esiste la clip dell'apertura parte al passaggio del puntatore.
export function featureHTML(p, clip, prefix = '') {
  const e=escapeHTML, src=clip?prefix+clip.replace(/\.mp4$/,'.jpg'):p.thumb.startsWith('http')?p.thumb:prefix+p.thumb, kind=realKind(p.kind);
  return `<li class="feature" data-disc="${e(p.disc)}"><a href="${prefix}projects/${e(p.slug)}.html" data-open="${e(p.slug)}"><span class="feature-media"><img src="${e(src)}" alt="" loading="lazy" width="${clip?1920:p.thumbWidth||1280}" height="${clip?1080:p.thumbHeight||720}">${clip?`<video muted playsinline loop preload="none" data-src="${e(prefix+clip)}" aria-hidden="true"></video>`:''}</span><span class="feature-text"><span class="feature-title" translate="no">${e(p.title)}</span><span class="feature-meta">${[kind,p.meta,p.year].filter(Boolean).map(e).join(' · ')}</span></span></a></li>`;
}
