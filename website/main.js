// The cushions: press one to see what Pallow remembers, or pick it up and let it fall back.
const cushions = [...document.querySelectorAll('button.cushion')];
const calm = matchMedia('(prefers-reduced-motion: reduce)');

const show = (one) => cushions.forEach((c) => c.setAttribute('aria-expanded', String(c === one)));

for (const cushion of cushions) {
  let from = null;
  let moved = false;
  const at = (e) => [e.clientX - from.x, e.clientY - from.y];

  cushion.addEventListener('pointerdown', (e) => {
    moved = false;
    // A finger on a cushion may only want to scroll, so picking up is for the mouse.
    if (e.pointerType === 'touch' || e.button !== 0 || calm.matches) return;
    from = { x: e.clientX, y: e.clientY };
    cushion.setPointerCapture(e.pointerId);
  });
  cushion.addEventListener('pointermove', (e) => {
    if (!from) return;
    const [x, y] = at(e);
    if (!moved && Math.hypot(x, y) < 6) return;
    if (!moved) show(null);
    moved = true;
    cushion.style.zIndex = 5;
    cushion.style.transform = `translate(${x}px, ${y}px) rotate(${Math.max(-14, Math.min(14, x / 12))}deg)`;
  });
  const drop = (e) => {
    if (!from) return;
    const [x, y] = at(e);
    from = null;
    if (!moved) return;
    cushion.style.transform = '';
    const fall = cushion.animate(
      [
        { transform: `translate(${x}px, ${y}px)`, easing: 'cubic-bezier(.5, 0, .8, .6)' },
        { transform: 'none' },
      ],
      { duration: Math.min(480, 220 + Math.hypot(x, y) * 0.5) },
    );
    fall.onfinish = () => {
      cushion.style.zIndex = '';
      cushion.firstElementChild.animate(
        [{ transform: 'scale(1.12, .82)' }, { transform: 'scale(.97, 1.04)' }, { transform: 'none' }],
        { duration: 380, easing: 'ease-out' },
      );
    };
  };
  cushion.addEventListener('pointerup', drop);
  cushion.addEventListener('pointercancel', drop);
  cushion.addEventListener('click', () => {
    if (moved) return void (moved = false);
    show(cushion.getAttribute('aria-expanded') === 'true' ? null : cushion);
  });
}

addEventListener('keydown', (e) => {
  if (e.key === 'Escape') show(null);
});
