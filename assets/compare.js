// Confronto tra due immagini. Il cursore è un vero input: funziona da tastiera, col dito e trascinando;
// con il mouse basta passarci sopra.
import {calm, mouse} from './site.js';

for(const box of document.querySelectorAll('[data-compare]')){
  const input = box.querySelector('input');
  let value = 50, frame, target = 50, speed = .2;
  const draw = () => {box.style.setProperty('--x', `${value}%`);};
  const step = () => {
    value += (target - value) * speed;
    if(Math.abs(target - value) < .05) value = target;
    draw();
    frame = value === target ? null : requestAnimationFrame(step);
  };
  const go = (to, pace = .2) => {
    target = Math.min(100, Math.max(0, to)); speed = pace; input.value = target;
    if(calm){value = target; draw();} else frame ??= requestAnimationFrame(step);
  };
  input.addEventListener('input', () => go(Number(input.value), .35));
  if(mouse) box.addEventListener('pointermove', event => {
    if(event.pointerType !== 'mouse') return;
    const {left, width} = box.getBoundingClientRect();
    go((event.clientX - left) / width * 100);
  });
  // La prima volta che entra nello schermo la testina attraversa l'immagine e si ferma a metà.
  if(!calm && 'IntersectionObserver' in window){
    value = 94; draw();
    const start = () => {if(target === 50) go(50, .045);}, wipe = box.closest('.will-cut');
    if(wipe) wipe.addEventListener('cut', start, {once: true});
    else{
      const watcher = new IntersectionObserver(([entry]) => {if(entry.isIntersecting){watcher.disconnect(); start();}}, {threshold: .45});
      watcher.observe(box);
    }
  }
}
