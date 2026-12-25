const $ = (q, el = document) => el.querySelector(q);
const $$ = (q, el = document) => [...el.querySelectorAll(q)];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const between = (v, a, b) => Math.max(a, Math.min(b, v));
const OUT = 'cubic-bezier(.23, 1, .32, 1)';
const BOTH = 'cubic-bezier(.77, 0, .175, 1)';

const cushion = (name, cloth, tag = 'span') => {
  const el = document.createElement(tag);
  if (tag === 'button') el.type = 'button';
  el.className = 'cushion';
  el.innerHTML = `<span class="body"><img src="/img/cushions/${cloth}.webp" alt="" width="360" height="324" draggable="false"><b></b></span>`;
  $('b', el).textContent = name;
  el.style.setProperty('--k', Math.min(0.17, 1.25 / name.length));
  return el;
};

/** Runs once, the first time something is well in view. */
const onSight = (el, run) => {
  const eye = new IntersectionObserver(([e]) => { if (e.isIntersecting) { eye.disconnect(); run(); } }, { threshold: 0.45 });
  eye.observe(el);
};

/* ---------- A room where cushions fall, bounce, bump into each other and settle ---------- */

const GRAVITY = 3200;

const makeRoom = (stage, { closed = false, onMess = () => {} } = {}) => {
  const bodies = [];
  const sofa = { q: 0, vq: 0, art: $$('.sofa-back, .sofa-front', stage) };
  let place, frame = 0, last = 0, spare = 0, width = innerWidth;

  const measure = () => {
    const back = sofa.art[0], w = back.offsetWidth, x = back.offsetLeft, y = back.offsetTop, left = stage.getBoundingClientRect().left;
    place = { w, seat: y + w * 0.5075, arms: y + w * 0.27, from: x + w * 0.31, to: x + w * 0.69, floor: stage.offsetHeight, left: closed ? 0 : -left, right: closed ? stage.offsetWidth : document.documentElement.clientWidth - left };
  };
  const measureBody = (b) => {
    b.w = b.el.offsetWidth; b.h = b.el.offsetHeight; b.r = b.w * 0.36;
    b.hx = b.el.offsetLeft + b.w / 2; b.hy = b.el.offsetTop + b.h / 2;
    b.home = b.el.classList.contains('seat') ? 'seat' : 'floor';
  };
  const overSeat = (b) => b.x > place.from - b.w * 0.3 && b.x < place.to + b.w * 0.3;
  const layer = (b, on) => {
    if (b.on === on && b.drawn) return;
    b.on = on; b.drawn = true;
    b.el.style.zIndex = on === 'seat' ? '' : on === 'floor' ? 5 : 6;
    b.shade.style.zIndex = on === 'seat' ? 0 : 4;
  };
  const draw = () => {
    for (const b of bodies) {
      b.el.style.transform = `translate(${(b.x - b.hx).toFixed(1)}px, ${(b.y - b.hy).toFixed(1)}px) rotate(${b.a.toFixed(1)}deg)`;
      b.skin.style.transform = Math.abs(b.q) < 0.002 ? '' : `scale(${(1 + b.q * 0.6).toFixed(3)}, ${(1 - b.q).toFixed(3)})`;
      const ground = b.on === 'seat' || (!b.on && overSeat(b) && b.y < place.seat) ? place.seat : place.floor;
      b.shade.style.transform = `translate(${b.x.toFixed(1)}px, ${ground}px)`;
      b.shade.style.opacity = b.wait > 0 ? 0 : (0.34 * between(1 - (ground - b.y - b.h / 2) / (b.h * 2.4), 0, 1)).toFixed(2);
    }
    for (const art of sofa.art) art.style.transform = Math.abs(sofa.q) < 0.0008 ? '' : `scaleY(${(1 - sofa.q).toFixed(4)})`;
  };
  const feathers = (x, y, count) => {
    for (let i = 0; i < count; i++) {
      const f = document.createElement('i'), side = Math.random() * 2 - 1, up = 50 + Math.random() * 80, turn = Math.random() * 360;
      f.className = 'feather';
      stage.append(f);
      f.animate([
        { transform: `translate(${x + side * 20}px, ${y}px) rotate(${turn}deg)`, opacity: 1, easing: OUT },
        { transform: `translate(${x + side * 90}px, ${y - up}px) rotate(${turn + side * 120}deg)`, opacity: 1, offset: 0.3, easing: 'ease-in-out' },
        { transform: `translate(${x + side * 60}px, ${y - up * 0.5}px) rotate(${turn + side * 40}deg)`, opacity: 1, offset: 0.65, easing: 'ease-in-out' },
        { transform: `translate(${x + side * 120}px, ${y}px) rotate(${turn + side * 160}deg)`, opacity: 0 },
      ], { duration: 1300 + Math.random() * 700 }).onfinish = () => f.remove();
    }
  };
  const land = (b, y, on) => {
    const hit = b.vy;
    b.y = y - b.h / 2;
    layer(b, on);
    b.down = true;
    if (hit < 150) return void (b.vy = 0);
    b.vy = -hit * 0.32;
    b.vq += Math.min(hit, 1700) * 0.0055;
    if (hit > 1250) feathers(b.x, y - 10, 4);
    if (on !== 'seat' || hit < 420) return;
    sofa.vq += Math.min(hit, 1600) * 0.0009;
    // Whoever is already sitting there gets a little bounce out of it.
    for (const o of bodies) if (o !== b && o.on === 'seat' && !o.held && !o.trip && o.vy > -40) { o.vy -= hit * 0.13; o.vq -= 0.9; }
  };
  const step = (dt) => {
    for (const b of bodies) {
      if (b.wait > 0) { b.wait -= dt; if (b.wait <= 0) b.el.style.visibility = 'visible'; continue; }
      b.vq += (-420 * b.q - 13 * b.vq) * dt;
      b.q = between(b.q + b.vq * dt, -0.16, 0.34);
      if (b.held) {
        b.vx *= 0.9;
        b.va += ((between(b.vx * 0.02, -18, 18) - b.a) * 260 - b.va * 20) * dt;
        b.a += b.va * dt;
        continue;
      }
      const before = b.y + b.h / 2;
      b.vy += GRAVITY * dt; b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.trip) {
        b.trip -= dt;
        b.a += (0 - b.a) * Math.min(1, dt * 9);
        if (b.vy > 0) layer(b, b.home);
        if (b.trip > 0) continue;
        b.trip = 0; b.x = b.hx; b.y = b.hy - 1; b.vx = 0;
      }
      b.down = b.lean > 0;
      b.lean = 0;
      const half = b.w / 2;
      if (b.x < place.left + half) { b.x = place.left + half; b.vx = Math.abs(b.vx) * 0.5; b.vq -= 1; }
      if (b.x > place.right - half) { b.x = place.right - half; b.vx = -Math.abs(b.vx) * 0.5; b.vq -= 1; }
      const foot = b.y + b.h / 2;
      if (b.on === 'seat' && foot < place.arms && (b.x < place.from - b.w * 0.2 || b.x > place.to + b.w * 0.2)) layer(b, null);
      if (b.on === 'seat') {
        const edge = between(b.x, place.from, place.to);
        if (edge !== b.x) { b.x += (edge - b.x) * Math.min(1, 16 * dt); if ((b.x - edge) * b.vx > 0) b.vx *= -0.3; }
      }
      if (b.vy > 0 && foot >= place.seat && (b.on === 'seat' || (!b.on && before <= place.seat + 2 && overSeat(b)))) land(b, place.seat, 'seat');
      else if (b.on !== 'seat' && foot >= place.floor) land(b, place.floor, 'floor');
      if (b.down) {
        b.vx -= b.vx * Math.min(1, 7 * dt);
        b.a = ((b.a + 540) % 360) - 180;
        b.va += (-b.a * 190 - b.va * 15) * dt;
      }
      b.a += b.va * dt;
    }
    for (let i = 0; i < bodies.length; i++) for (let j = i + 1; j < bodies.length; j++) {
      const a = bodies[i], b = bodies[j];
      if (a.wait > 0 || b.wait > 0 || a.trip || b.trip || (a.on && b.on && a.on !== b.on)) continue;
      let x = b.x - a.x, y = b.y - a.y;
      const far = Math.hypot(x, y) || 1, deep = a.r + b.r - far;
      if (deep <= 0) continue;
      x /= far; y /= far;
      const ma = a.held ? 0 : b.held ? 1 : 0.5, mb = 1 - ma;
      a.x -= x * deep * ma; a.y -= y * deep * ma; b.x += x * deep * mb; b.y += y * deep * mb;
      const speed = (b.vx - a.vx) * x + (b.vy - a.vy) * y;
      if (y > 0.4) a.lean = 1; else if (y < -0.4) b.lean = 1;
      if (speed >= 0) continue;
      const push = -speed * (speed < -160 ? 1.3 : 1);
      if (!a.held) { a.vx -= x * push * ma; a.vy -= y * push * ma; }
      if (!b.held) { b.vx += x * push * mb; b.vy += y * push * mb; }
      if (speed < -260) { a.vq += -speed * 0.0016; b.vq += -speed * 0.0016; }
    }
    sofa.vq += (-520 * sofa.q - 16 * sofa.vq) * dt;
    sofa.q += sofa.vq * dt;
  };
  const resting = () => Math.abs(sofa.vq) < 0.002 && bodies.every((b) => !b.held && !b.trip && !(b.wait > 0) && b.down && Math.hypot(b.vx, b.vy) < 34 && Math.abs(b.a) < 0.7 && Math.abs(b.va) < 6 && Math.abs(b.q) < 0.005 && Math.abs(b.vq) < 0.08);
  let quiet = 0;
  const tick = (now) => {
    spare = Math.min(spare + (now - last) / 1000, 0.05);
    last = now;
    for (; spare > 1 / 120; spare -= 1 / 120) step(1 / 120);
    quiet = resting() ? quiet + 1 : 0;
    if (quiet < 12) { draw(); frame = requestAnimationFrame(tick); return; }
    frame = 0;
    for (const b of bodies) { b.vx = b.vy = b.va = b.q = b.vq = b.a = 0; if (Math.hypot(b.x - b.hx, b.y - b.hy) < 3) { b.x = b.hx; b.y = b.hy; } }
    draw();
    onMess(bodies.some((b) => Math.hypot(b.x - b.hx, b.y - b.hy) > b.w * 0.3));
  };
  const wake = () => { quiet = 0; if (!frame) { last = performance.now(); spare = 0; frame = requestAnimationFrame(tick); } };

  const add = (el, { drop = null, spin = 0 } = {}) => {
    const shade = document.createElement('i');
    shade.className = 'shade';
    stage.prepend(shade);
    const b = { el, shade, skin: $('.body', el), a: 0, va: 0, vx: 0, vy: 0, q: 0, vq: 0, trip: 0, lean: 0, down: true, wait: 0, held: false };
    measure(); measureBody(b);
    b.x = b.hx; b.y = b.hy;
    layer(b, b.home);
    bodies.push(b);
    if (drop !== null && !calm.matches) {
      layer(b, b.home);
      // From just above the top of the screen, or of the phone it's drawn in.
      const edge = closed ? stage.closest('.phone').getBoundingClientRect().top : 0;
      b.y = Math.max(b.hy - 900, edge - stage.getBoundingClientRect().top - b.h);
      b.va = spin; b.wait = Math.max(drop, 0.001); b.down = false;
      el.style.visibility = 'hidden';
      wake();
    } else el.style.visibility = 'visible';
    draw();
    return b;
  };
  const remove = (b) => {
    bodies.splice(bodies.indexOf(b), 1);
    b.shade.remove();
    b.el.style.pointerEvents = 'none';
    b.el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: calm.matches ? 1 : 160, fill: 'forwards' }).onfinish = () => b.el.remove();
    if (!calm.matches) wake();
  };
  const hop = (b, high = 560) => { if (calm.matches || !b.down) return; b.vy = -high; b.va = (Math.random() - 0.5) * 140; b.vq -= 2; wake(); };
  const tidy = () => {
    measure();
    bodies.forEach((b, i) => {
      if (Math.hypot(b.x - b.hx, b.y - b.hy) < 3) return;
      if (calm.matches) { b.x = b.hx; b.y = b.hy; layer(b, b.home); return; }
      const time = 0.56 + i * 0.05;
      b.trip = time; b.va = 0; b.vx = (b.hx - b.x) / time; b.vy = (b.hy - b.y) / time - (GRAVITY * time) / 2;
      layer(b, null);
    });
    calm.matches ? draw() : wake();
    onMess(false);
  };
  /** Lets you pick a cushion up. On touch, moving up or down still scrolls the page. */
  const grab = (b, onLift) => {
    let from = null, trail = [];
    const { el } = b;
    el.addEventListener('pointerdown', (e) => {
      b.moved = false;
      if (e.button !== 0 || calm.matches || b.trip) return;
      from = { x: e.clientX, y: e.clientY, bx: b.x, by: b.y };
      trail = [];
      el.setPointerCapture(e.pointerId);
      b.vq += 1.6; wake();
    });
    el.addEventListener('pointermove', (e) => {
      if (!from) return;
      const x = e.clientX - from.x, y = e.clientY - from.y;
      if (!b.moved) {
        if (Math.hypot(x, y) < 6) return;
        b.moved = true; b.held = true; b.vq -= 3; b.vx = b.vy = 0;
        measure(); layer(b, null); onLift();
      }
      const nx = between(from.bx + x, place.left + b.w * 0.3, place.right - b.w * 0.3), ny = Math.min(from.by + y, place.floor - b.h / 2);
      trail.push({ t: e.timeStamp, x: nx, y: ny });
      while (trail.length > 2 && e.timeStamp - trail[0].t > 90) trail.shift();
      const f = trail[0], ms = Math.max(e.timeStamp - f.t, 8) / 1000;
      b.vx = between((nx - f.x) / ms, -2600, 2600); b.vy = between((ny - f.y) / ms, -2600, 2600);
      b.x = nx; b.y = ny;
      wake();
    });
    const drop = (e) => {
      if (!from) return;
      from = null;
      if (!b.held) return;
      b.held = false;
      if (!trail.length || e.timeStamp - trail[trail.length - 1].t > 90) b.vx = b.vy = 0;
      b.va += between(b.vx * 0.25, -500, 500);
      // Let go just below the seat and it still counts as put down on the sofa.
      const foot = b.y + b.h / 2;
      if (overSeat(b) && foot > place.seat && foot < place.seat + b.h * 0.45 && Math.abs(b.vy) < 500) { b.y = place.seat - b.h / 2 - 1; layer(b, 'seat'); }
      wake();
    };
    el.addEventListener('pointerup', drop);
    el.addEventListener('pointercancel', drop);
  };
  addEventListener('resize', () => {
    if (width === innerWidth) return;
    width = innerWidth;
    measure();
    for (const b of bodies) { measureBody(b); Object.assign(b, { x: b.hx, y: b.hy, vx: 0, vy: 0, a: 0, va: 0, q: 0, trip: 0, wait: 0 }); b.el.style.visibility = 'visible'; layer(b, b.home); }
    draw(); onMess(false);
  });
  return { bodies, add, remove, hop, tidy, grab };
};

/* ---------- The living room ---------- */

{
  const stage = $('#living'), tidyUp = $('.tidy');
  const cushions = $$('button.cushion', stage);
  const show = (one) => cushions.forEach((c) => {
    c.setAttribute('aria-expanded', String(c === one));
    if (c !== one) return;
    // Keep the label on the screen when its cushion sits near the edge.
    const tag = $('.tag', c), at = c.getBoundingClientRect(), half = tag.offsetWidth / 2 + 10, middle = at.left + at.width / 2;
    tag.style.setProperty('--dx', `${Math.round(Math.max(0, half - middle) - Math.max(0, middle + half - document.documentElement.clientWidth))}px`);
  });
  const start = () => {
    const room = makeRoom(stage, { onMess: (mess) => { tidyUp.hidden = !mess; } });
    let touched = false;
    const drops = [[0, 60], [0.13, -50], [0.26, 50], [0.42, -90], [0.54, 90]];
    if (!calm.matches) show(null);
    cushions.forEach((el, i) => {
      if (!el.offsetWidth) return;
      const [drop, spin] = drops[i];
      const b = room.add(el, { drop, spin });
      room.grab(b, () => { touched = true; show(null); });
      el.addEventListener('click', () => {
        if (b.moved) return void (b.moved = false);
        touched = true;
        const open = el.getAttribute('aria-expanded') === 'true';
        show(open ? null : el);
        if (!open) room.hop(b, 480);
      });
    });
    tidyUp.addEventListener('click', () => { room.tidy(); cushions[0].focus({ preventScroll: true }); });
    if (calm.matches) return;
    setTimeout(() => touched || show(cushions[0]), 1500);
    // Two small hops hint that these can be played with. Then they sit still.
    [4200, 8200].forEach((t, i) => setTimeout(() => touched || scrollY > 300 || document.hidden || room.hop(room.bodies[2 - i], 380), t));
  };
  // Wait for the pictures, or empty name labels would fall first.
  Promise.race([Promise.allSettled($$('img', stage).map((i) => i.decode())), new Promise((r) => setTimeout(r, 1500))]).then(start);
  addEventListener('keydown', (e) => { if (e.key === 'Escape') show(null); });
}

/* ---------- Say it, check it, done ---------- */

{
  const NOTES = [
    { say: ['Dinner with Ana! ', ['She started at an architecture studio', 0], ' and she has ', ['her exam on Tuesday', 1], '. Oh, and ', ['Mihai got a beagle called Pixel', 2], '.'],
      keep: [['Ana', 'rose-stripe', [['job', '#A9C8F0', 'Job', 'Started at an architecture studio'], ['bell', '#FFD65C', 'Remind you · Tuesday', 'Ask how the exam went']]], ['Mihai', 'ink-gingham', [['paw', '#F59BAD', 'Pets', 'Pixel, a beagle']]]] },
    { say: ['Tom rang, ', ['he’s living in Lisbon now', 0], ', right by the river. Said the ', ['olive oil from the market', 1], ' there is the best thing ever. ', ['His birthday’s 28 December', 2], ', don’t forget!'],
      keep: [['Tom', 'sky-line', [['home', '#A9C8F0', 'Lives in', 'Lisbon, by the river'], ['gift', '#BDB0F2', 'Gift ideas', 'Olive oil from the market'], ['cake', '#A9C8F0', 'Birthday', '28 December']]]] },
    { say: ['Ran into Priya and ', ['her new baby, Mira', 0], '. ', ['Priya can’t have walnuts', 1], ', good to know. ', ['Coffee in a month', 2], ' when things calm down.'],
      keep: [['Priya', 'sky-zig', [['balloon', '#F59BAD', 'Children', 'Mira'], ['alert', '#92D3AF', 'Allergies', 'Walnuts'], ['bell', '#FFD65C', 'Remind you · in a month', 'Coffee with Priya']]]] },
  ];
  const COUNT = ['', 'one', 'both', 'all three'];
  const demo = $('.demo'), [say, list, saved] = $$('.screen', demo), steps = $$('.steps li');
  const paper = $('.paper', demo), groups = $('.groups', demo), keep = $('.keep', demo);
  const room = makeRoom($('.room', saved), { closed: true });
  let turn = 0;

  const go = (n, focus) => {
    [say, list, saved].forEach((s, i) => { s.inert = i !== n; });
    steps.forEach((s, i) => (i === n ? s.setAttribute('aria-current', 'step') : s.removeAttribute('aria-current')));
    if (focus) focus.focus({ preventScroll: true });
  };
  const write = (type) => {
    demo.classList.remove('sorting');
    paper.replaceChildren(...NOTES[turn].say.flatMap((part) => {
      const [text, to] = typeof part === 'string' ? [part] : part;
      return text.split(/(?<= )/).map((word) => { const s = document.createElement('span'); s.textContent = word; if (to !== undefined) s.dataset.to = to; return s; });
    }));
    if (type && !calm.matches) $$('span', paper).forEach((s, i) => s.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, delay: 120 + i * 34, fill: 'backwards' }));
  };
  const count = () => {
    const all = $$('input', groups).length, on = $$('input:checked', groups).length;
    keep.textContent = !on ? 'Keep just the note' : on === all ? `Keep ${COUNT[all]}` : `Keep ${on}`;
  };
  const sort = () => {
    groups.replaceChildren(...NOTES[turn].keep.map(([who, cloth, rows]) => {
      const g = document.createElement('div');
      g.className = 'group';
      g.innerHTML = `<p>${cushion(who, cloth).outerHTML}${who}</p>${rows.map(([icon, tone, kind, text]) => `<label class="keepit"><input type="checkbox" checked><span><small><i class="patch" style="--tone:${tone}"><svg><use href="#i-${icon}"/></svg></i>${kind}</small><em>${text}</em></span></label>`).join('')}`;
      return g;
    }));
    count();
    const still = calm.matches, box = demo.getBoundingClientRect();
    const words = $$('.keepit', groups).map((_, i) => $$(`[data-to="${i}"]`, paper).map((s) => [s.textContent, s.getBoundingClientRect()]));
    demo.classList.add('sorting');
    go(1, keep);
    if (still) return;
    $$('.group > p', groups).forEach((p) => p.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: 160, fill: 'backwards' }));
    // The words themselves travel from the note to their line on the list. The lowest goes first, so none cross.
    const lines = $$('.keepit', groups);
    let below = 0;
    lines.forEach((row, i) => {
      const to = $('em', row).getBoundingClientRect(), [, at] = words[i][0], delay = (lines.length - 1 - i) * 120, fly = document.createElement('p');
      fly.className = 'fly';
      fly.textContent = words[i].map(([t]) => t).join('').trim();
      demo.append(fly);
      const x0 = Math.min(at.left - box.left - 18, box.width - 34 - fly.offsetWidth), y0 = Math.max(at.top - box.top - 12, below);
      below = y0 + fly.offsetHeight + 5;
      const end = `translate(${to.left - box.left - 18}px, ${to.top - box.top - 14}px) scale(.96)`;
      fly.animate([
        { transform: `translate(${x0}px, ${y0 + 5}px)`, opacity: 0, easing: OUT },
        { transform: `translate(${x0}px, ${y0}px) rotate(${i % 2 ? 1 : -1}deg)`, opacity: 1, offset: 0.24, easing: BOTH },
        { transform: end, opacity: 1, offset: 0.86 },
        { transform: end, opacity: 0 },
      ], { duration: 760, delay, fill: 'both' }).onfinish = () => fly.remove();
      row.lastElementChild.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, delay: delay + 640, fill: 'backwards' });
      row.firstElementChild.animate([{ opacity: 0, transform: 'scale(.7)' }, { opacity: 1, transform: 'scale(1.12)', offset: 0.6 }, { opacity: 1, transform: 'none' }], { duration: 240, delay: delay + 660, easing: OUT, fill: 'backwards' });
    });
  };
  const done = () => {
    const who = $$('.group', groups).flatMap((g, i) => ($('input:checked', g) ? [NOTES[turn].keep[i]] : []));
    for (const b of [...room.bodies]) { room.bodies.splice(room.bodies.indexOf(b), 1); b.shade.remove(); b.el.remove(); }
    go(2, $('.again', saved));
    $('[role=status]', saved).textContent = who.length ? `You’ll remember this about ${who.map(([n]) => n).join(' and ')}.` : 'Your note is kept.';
    who.forEach(([name, cloth], i) => {
      const el = cushion(name, cloth);
      el.classList.add('seat');
      el.style.setProperty('--at', who.length === 1 ? 0 : i ? 0.13 : -0.13);
      $('.sofa-front', saved).before(el);
      room.add(el, { drop: 0.12 + i * 0.2, spin: i ? -70 : 70 });
    });
  };
  $('.go', demo).addEventListener('click', sort);
  groups.addEventListener('change', count);
  keep.addEventListener('click', done);
  $('.again', demo).addEventListener('click', () => { turn = (turn + 1) % NOTES.length; write(true); go(0, $('.go', demo)); });
  write(false);
  onSight(demo, () => { if (!say.inert) write(true); });
}

/* ---------- At the door ---------- */

{
  const FRIENDS = [
    ['Ana', 'rose-stripe', 'Dinner with Ana, tomorrow at 19:00', ['bell', 'Ask how the exam went'], ['heart', 'Loves anything with miso']],
    ['Mihai', 'ink-gingham', 'Climbing with Mihai, Saturday at 10:00', ['paw', 'Just got a beagle, Pixel'], ['home', 'Moved in with Irina']],
    ['Tom', 'sky-line', 'Tom’s birthday, Monday. Turning 35', ['gift', 'Gift idea: good olive oil'], ['home', 'Living in Lisbon now']],
  ];
  const doorway = $('.doorway'), inside = $('.inside'), card = $('.card'), bells = $$('.bells button');
  let timer = 0;
  const ring = (n) => {
    const [name, cloth, when, ...facts] = FRIENDS[n], bell = $('i', bells[n]);
    bells.forEach((b, i) => b.setAttribute('aria-pressed', String(i === n)));
    clearTimeout(timer);
    if (!calm.matches) bell.animate([0, -16, 13, -9, 6, 0].map((a) => ({ transform: `rotate(${a}deg)` })), { duration: 420 });
    const wasOpen = doorway.classList.contains('open');
    doorway.classList.remove('open');
    timer = setTimeout(() => {
      const c = cushion(name, cloth);
      inside.replaceChildren(c);
      doorway.classList.add('open');
      card.innerHTML = `<p class="when">${when}</p><ul>${facts.map(([icon, text]) => `<li><svg><use href="#i-${icon}"/></svg>${text}</li>`).join('')}</ul>`;
      if (calm.matches) return;
      c.animate([
        { transform: 'translateY(0) scale(1.12, .84)', easing: OUT }, { transform: 'translateY(-46px) rotate(-7deg) scale(.96, 1.05)', offset: 0.34, easing: 'cubic-bezier(.5, 0, .8, .6)' },
        { transform: 'translateY(0) scale(1.12, .84)', offset: 0.62, easing: OUT }, { transform: 'translateY(0) scale(.98, 1.03)', offset: 0.8 }, { transform: 'none' },
      ], { duration: 640, delay: 120 });
      card.animate([{ opacity: 0.2, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: OUT });
    }, wasOpen && !calm.matches ? 230 : 60);
  };
  bells.forEach((b, i) => b.addEventListener('click', () => ring(i)));
  onSight(doorway, () => { if (!bells.some((b) => b.getAttribute('aria-pressed') === 'true')) ring(0); });
}

/* ---------- Finding someone ---------- */

{
  // After the bar: other words that should find it too.
  const KEPT = {
    Ana: ['Loves anything with miso|food japanese', 'Started at an architecture studio|job work architect'], Mihai: ['Has a beagle, Pixel|dogs puppy pets animals', 'Can’t stand coriander|food hates dislikes'],
    Ioana: ['Loved the book fair|reading', 'Learning the cello|music instrument'], Tom: ['Two cats, Miso and Tofu|kitten pets animals', 'Moved to Lisbon|lives portugal', 'Likes good olive oil|food'],
    Ben: ['Baby due in April|kids children pregnant'], Yuki: ['Allergic to walnuts|allergy nuts food', 'Grows tomatoes on the balcony|garden plants'], Matei: ['Plays bass in a band|music instrument'],
    Sofia: ['Moving to Lisbon in spring|portugal'], Priya: ['Her daughter is called Mira|kids children'], Clara: ['Long runs with her labrador|dogs puppy pets animals running sport'],
    Hugo: ['Learning Romanian|language'], Noah: ['Has my tent|borrowed lent camping'], Elena: ['Runs a bakery|job work baker bread'], Irina: ['Night shifts at the hospital|job work nurse doctor'],
    Luca: ['Birthday on 3 May'], Zoe: ['Drives an old blue Skoda|cars'], Omar: ['Would love a beagle one day|dogs puppy pets animals'], Maya: ['Teaches maths|job work teacher school'],
    Felix: ['Climbs on Tuesdays|climbing sport', 'Adopted a poodle, Biscuit|dogs puppy pets animals'], Nadia: ['Oat milk, always|coffee drink'], Paul: ['Builds model trains|hobby'],
    Leila: ['Saving for a trip to Japan|travel holiday'], Oscar: ['Vegetarian since last year|food'], Vera: ['Anything for the garden|plants flowers gift'],
  };
  const many = $('.many'), input = $('#find'), found = $('.found'), shelf = $$('.shelf .cushion');
  const plain = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/’/g, "'");
  const look = () => {
    const words = plain(input.value).split(/\s+/).filter(Boolean), q = words.join(' ');
    many.classList.toggle('searching', !!q);
    const hits = !q ? [] : shelf.flatMap((c) => {
      const name = c.textContent.trim(), facts = KEPT[name].map((f) => f.split('|'));
      if (plain(name).includes(q)) return [[c, name, facts[0][0], 0]];
      const exact = facts.find(([line]) => plain(line).includes(q));
      const line = exact ?? facts.find(([text, also = '']) => words.every((w) => plain(text).includes(w) || also.split(' ').some((a) => a.startsWith(w))));
      return line ? [[c, name, line[0], exact ? 0 : 1]] : [];
    }).sort((a, b) => a[3] - b[3]);
    shelf.forEach((c) => c.classList.toggle('hit', hits.some(([h]) => h === c)));
    found.replaceChildren(...hits.slice(0, hits.length > 4 ? 3 : 4).map(([c, name, line]) => {
      const p = document.createElement('p');
      p.innerHTML = `<span class="cushion"><img src="${$('img', c).src}" alt="" width="360" height="324"></span><span><strong>${name}</strong><span>${line}</span></span>`;
      return p;
    }));
    if (q && !hits.length) { const p = document.createElement('p'); p.textContent = `Nothing about “${input.value.trim()}” yet.`; found.append(p); }
    if (hits.length > 4) { const p = document.createElement('p'); p.textContent = `and ${hits.length - 3} more`; found.append(p); }
  };
  input.addEventListener('input', look);
  $$('.chips button').forEach((b) => b.addEventListener('click', () => { input.value = b.textContent; look(); }));
}

/* ---------- What leaves the phone ---------- */

{
  const toggle = $('.switch'), stays = $('.stays'), leaves = $('.leaves'), items = $$('li', leaves);
  toggle.addEventListener('click', () => {
    const on = toggle.getAttribute('aria-checked') !== 'true';
    toggle.setAttribute('aria-checked', String(on));
    const from = items.map((li) => li.getBoundingClientRect());
    (on ? leaves : stays).append(...items);
    $('.ledger .yes').hidden = !on;
    $('.ledger .no').hidden = on;
    if (calm.matches) return;
    items.forEach((li, i) => {
      const to = li.getBoundingClientRect();
      const paper = { backgroundColor: '#FFE9A8', boxShadow: '0 0 0 6px #FFE9A8', borderRadius: '4px' };
      li.animate([{ transform: `translate(${from[i].left - to.left}px, ${from[i].top - to.top}px)`, ...paper, easing: BOTH }, { transform: 'none', ...paper, offset: 0.7 }, { transform: 'none', borderRadius: '4px' }], { duration: 640, delay: (on ? i : items.length - 1 - i) * 45, fill: 'backwards' });
    });
    $$('.ledger > div:last-child > p').forEach((p) => p.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: 420, fill: 'backwards' }));
  });
}

/* ---------- Questions: opening one closes the last ---------- */

{
  const asks = $$('.questions details'), moves = new Map();
  let current = null;
  const turn = (d, open) => {
    const p = $('p', d), from = d.offsetHeight, seen = d.open ? getComputedStyle(p).opacity : 0;
    moves.get(d)?.forEach((m) => m.cancel());
    d.open = open;
    const to = d.offsetHeight;
    if (calm.matches || from === to) return void d.classList.remove('moving', 'closing');
    // The answer has to stay in the page until it has folded away.
    d.open = true;
    d.classList.add('moving');
    d.classList.toggle('closing', !open);
    const how = { duration: 280, easing: OUT, fill: 'forwards' };
    const fold = d.animate([{ height: `${from}px` }, { height: `${to}px` }], how);
    const text = p.animate([{ opacity: seen }, { opacity: open ? 1 : 0 }], how);
    moves.set(d, [fold, text]);
    fold.onfinish = () => {
      d.open = open;
      d.classList.remove('moving', 'closing');
      fold.cancel();
      text.cancel();
      moves.delete(d);
    };
  };
  const ask = (d) => {
    const last = current;
    current = d === last ? null : d;
    if (last) turn(last, false);
    if (current) turn(current, true);
  };
  asks.forEach((d) => {
    // Without this file the browser keeps one open by itself, but it closes the last one with a jump.
    d.removeAttribute('name');
    $('summary', d).addEventListener('click', (e) => { e.preventDefault(); ask(d); });
    // The browser opens one by itself when you search the page for a word in it.
    d.addEventListener('toggle', () => { if (d.open && d !== current && !d.classList.contains('closing')) ask(d); });
  });
}

/* ---------- The evening ---------- */

{
  const night = $('.night'), stage = $('#evening'), form = $('.seat-for'), input = $('#friend'), lamp = $('.lamp');
  const CLOTHS = ['rose-stripe', 'mint-dot', 'butter-flower', 'sky-check', 'coral-stripe', 'ink-diag', 'rose-scallop', 'sky-zig', 'butter-dot', 'mint-gingham'];
  const room = makeRoom(stage);
  let next = 0;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = input.value.trim();
    if (!name) return input.focus();
    if (room.bodies.length === 3) room.remove(room.bodies[0]);
    const free = [0, -0.19, 0.19].find((at) => !room.bodies.some((b) => b.at === at));
    const el = cushion(name, CLOTHS[next++ % CLOTHS.length], 'button');
    el.classList.add('seat');
    el.style.setProperty('--at', free);
    $('.sofa-front', stage).before(el);
    const b = room.add(el, { drop: 0.05, spin: free < 0 ? 60 : -60 });
    b.at = free;
    room.grab(b, () => {});
    el.addEventListener('click', () => { if (b.moved) return void (b.moved = false); room.hop(b); });
    $('[role=status]', form).textContent = `${name} has a seat. The name stays on this page.`;
    input.value = '';
  });
  lamp.addEventListener('click', () => {
    const on = night.classList.toggle('lit');
    lamp.setAttribute('aria-pressed', String(on));
    if (!calm.matches) $('.cord', lamp).animate([{ transform: 'none' }, { transform: 'translateY(12px)', offset: 0.35, easing: OUT }, { transform: 'none' }], { duration: 320 });
  });
}
