/* "Tell me when it's out": a card with one field. Without this file, the buttons are links that start an email. */
{
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const OUT = 'cubic-bezier(.23, 1, .32, 1)';
  const card = document.createElement('dialog');
  card.className = 'join';
  card.setAttribute('aria-labelledby', 'join-title');
  card.innerHTML = `
    <form novalidate>
      <h2 id="join-title">Want to know when it’s out?</h2>
      <p>Leave your email and we’ll write once, when Pallow is on Google Play.</p>
      <label for="join-email">Your email</label>
      <div><input id="join-email" name="email" type="email" autocomplete="email" autocapitalize="off" spellcheck="false" enterkeyhint="send" maxlength="254" placeholder="you@example.com" aria-describedby="join-problem"><button type="submit" class="btn">Tell me</button></div>
      <p class="problem" id="join-problem" role="alert"></p>
      <p class="small">We use it for that one message, then delete it. <a href="/privacy">Privacy policy</a></p>
    </form>
    <div class="joined" hidden>
      <span class="cushion" aria-hidden="true"><span class="body"><img src="/img/cushions/mint-dot.webp" alt="" width="360" height="324"><b>You</b></span></span>
      <h2 tabindex="-1">We saved you a seat</h2>
      <p>We’ll write to <strong></strong> when Pallow is on Google Play.</p>
      <button type="button" class="btn">Done</button>
    </div>
    <button type="button" class="shut" aria-label="Close"><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M6 6L18 18M18 6L6 18" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"/></svg></button>`;
  document.body.append(card);
  const $ = (q) => card.querySelector(q);
  const form = $('form'), input = $('input'), send = $('form .btn'), problem = $('.problem'), joined = $('.joined');
  let closing = null;

  const complain = (text) => {
    problem.textContent = text;
    input.toggleAttribute('aria-invalid', !!text);
  };
  const open = () => {
    closing?.cancel();
    closing = null;
    form.hidden = false;
    joined.hidden = true;
    complain('');
    if (!card.open) card.showModal();
    input.focus();
    if (!calm.matches) card.animate([{ opacity: 0, transform: 'translateY(14px) scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: OUT });
  };
  const shut = () => {
    if (closing) return;
    if (calm.matches) return card.close();
    closing = card.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.97)' }], { duration: 140, easing: OUT, fill: 'forwards' });
    closing.onfinish = () => { card.close(); closing?.cancel(); closing = null; };
  };
  const drop = () => {
    const body = $('.joined .body');
    if (calm.matches) return;
    body.animate([
      { transform: 'translateY(-260px) rotate(-24deg)', easing: 'cubic-bezier(.5, 0, .9, .6)' },
      { transform: 'translateY(0) rotate(4deg) scale(1.16, .78)', offset: 0.5, easing: 'ease-out' },
      { transform: 'translateY(-16px) rotate(-3deg) scale(.97, 1.04)', offset: 0.68, easing: 'ease-in' },
      { transform: 'translateY(0) rotate(0deg) scale(1.05, .94)', offset: 0.85, easing: 'ease-out' },
      { transform: 'none' },
    ], { duration: 620 });
    for (const side of [-1, 1, -0.45, 0.5]) {
      const f = document.createElement('i');
      f.className = 'feather';
      $('.joined .cushion').append(f);
      f.animate([
        { transform: `translate(${50 + side * 20}px, 60px) rotate(${side * 90}deg)`, opacity: 1, easing: OUT },
        { transform: `translate(${50 + side * 82}px, ${8 + Math.abs(side) * 16}px) rotate(${side * 190}deg)`, opacity: 1, offset: 0.35, easing: 'ease-in-out' },
        { transform: `translate(${50 + side * 64}px, 84px) rotate(${side * 130}deg)`, opacity: 0 },
      ], { duration: 1300, delay: 300, fill: 'both' }).onfinish = () => f.remove();
    }
  };

  document.querySelectorAll('[data-join]').forEach((b) => {
    b.setAttribute('role', 'button');
    b.setAttribute('aria-haspopup', 'dialog');
    b.addEventListener('click', (e) => { e.preventDefault(); open(); });
    b.addEventListener('keydown', (e) => { if (e.key === ' ') { e.preventDefault(); open(); } });
  });
  $('.shut').addEventListener('click', shut);
  $('.joined .btn').addEventListener('click', shut);
  card.addEventListener('cancel', (e) => { e.preventDefault(); shut(); });
  // Pressing beside the card closes it. Letting go there after selecting text inside doesn't.
  card.addEventListener('pointerdown', (e) => { if (e.target === card) shut(); });
  input.addEventListener('input', () => complain(''));

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (send.disabled) return;
    const email = input.value.trim();
    if (!email || !input.validity.valid || !/\.[^.]{2,}$/.test(email)) {
      complain(email ? 'That doesn’t look like an email address.' : 'Type your email first.');
      return input.focus();
    }
    send.disabled = true;
    const status = await fetch('/api/join', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email }), signal: AbortSignal.timeout(12000) }).then((r) => r.status, () => 0);
    send.disabled = false;
    if (status !== 204) {
      complain(status === 429 ? 'Too many tries just now. Wait a minute, then try again.' : status === 400 ? 'That doesn’t look like an email address.' : 'That didn’t go through. Try again, or write to hello@pallow.app.');
      return input.focus();
    }
    $('.joined strong').textContent = email;
    form.hidden = true;
    joined.hidden = false;
    $('.joined h2').focus();
    drop();
  });
}
