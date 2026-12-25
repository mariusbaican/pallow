/* The bar at the top. It scrolls away with the page, then comes back as soon as you scroll up. */
{
  const bar = document.querySelector('.top'), main = document.querySelector('main'), btn = bar.querySelector('.btn');
  let start = 0, end = 0, last = scrollY, turned = last, jumping = 0;

  const measure = () => {
    end = main.offsetTop;
    start = end - bar.offsetHeight;
    bar.style.setProperty('--btn', `${btn.offsetWidth}px`);
  };
  const settle = () => { jumping = 0; last = turned = scrollY; };

  const move = () => {
    // Phones let the page bounce past its ends. That isn't someone scrolling up.
    const y = Math.max(0, Math.min(scrollY, document.documentElement.scrollHeight - innerHeight));
    const following = bar.classList.contains('follow');
    if (!following && y >= end) {
      // It's out of sight at this point, so it takes its new place without being seen.
      bar.style.transition = 'none';
      bar.classList.add('follow', 'away');
      bar.offsetHeight;
      bar.style.transition = '';
    } else if (following && y <= start) {
      bar.classList.remove('follow', 'away');
    }
    if (jumping) {
      clearTimeout(jumping);
      jumping = setTimeout(settle, 140);
    } else {
      if ((y < last) !== (last < turned)) turned = last;
      if (y - turned > 6) bar.classList.toggle('away', bar.classList.contains('follow'));
      if (turned - y > 14) bar.classList.remove('away');
    }
    last = y;
  };

  // A link to a part of this page can scroll up too, and the bar would cover the heading it goes to.
  addEventListener('click', (e) => {
    if (!e.target.closest?.('a[href^="#"]')) return;
    clearTimeout(jumping);
    jumping = setTimeout(settle, 500);
    if (bar.classList.contains('follow')) bar.classList.add('away');
  });
  addEventListener('scroll', move, { passive: true });
  new ResizeObserver(measure).observe(document.body);
  measure();
  move();
}
