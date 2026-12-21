(function () {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* header: solid on scroll over hero, mobile drawer */
  const header = $('.header'), drawer = $('.drawer'), burger = $('.burger');
  const home = document.body.dataset.home === '1';
  const onScroll = () => { if (home && header.dataset.open !== 'true') header.dataset.solid = scrollY > 24 ? 'true' : 'false'; };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  function setMenu(open) {
    header.dataset.open = open; drawer.dataset.open = open; drawer.setAttribute('aria-hidden', !open);
    burger.setAttribute('aria-expanded', open); burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    $$('a', drawer).forEach(a => a.tabIndex = open ? 0 : -1);
    document.body.style.overflow = open ? 'hidden' : ''; onScroll();
  }
  burger.addEventListener('click', () => setMenu(drawer.dataset.open !== 'true'));
  addEventListener('keydown', e => e.key === 'Escape' && setMenu(false));
  drawer.addEventListener('click', e => { if (e.target === drawer || e.target.closest('a')) setMenu(false); });

  /* reveal */
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12, rootMargin: '0px 0px -6% 0px' });
  $$('.reveal').forEach(el => io.observe(el));

  /* forms → validate → WhatsApp */
  const today = new Date().toISOString().slice(0, 10);
  $$('input[type=date]').forEach(i => i.min = today);
  const qs = new URLSearchParams(location.search);
  $$('.sd-form[data-kind=enquiry]').forEach(f => ['checkin', 'checkout', 'guests'].forEach(k => { if (qs.get(k) && f.elements[k]) f.elements[k].value = qs.get(k); }));
  const sbIn = $('.searchbar [name=checkin]'), sbOut = $('.searchbar [name=checkout]');
  if (sbIn && sbOut) sbIn.addEventListener('change', () => { sbOut.min = sbIn.value || today; if (sbOut.value && sbOut.value <= sbIn.value) sbOut.value = ''; });
  const V = {
    name: v => v.trim().length < 2 ? 'Please enter your full name.' : '',
    phone: v => /^\d{8,15}$/.test(v.replace(/[\s()+-]/g, '')) ? '' : 'Please enter a valid phone number.',
    email: v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : 'Please enter a valid email address.',
    location: v => v.trim().length < 2 ? "Please add the property's location." : '',
    details: v => v.trim().length < 10 ? 'Please tell us a little about the property.' : '',
  };
  $$('.sd-form').forEach(form => form.addEventListener('submit', e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(form)), errs = {};
    Object.keys(V).forEach(k => { if (k in d) { const m = V[k](d[k]); if (m) errs[k] = m; } });
    if (form.dataset.kind === 'enquiry') {
      if (!d.checkin) errs.checkin = 'Choose a check-in date.'; else if (d.checkin < today) errs.checkin = "Check-in can't be in the past.";
      if (!d.checkout) errs.checkout = 'Choose a check-out date.'; else if (d.checkin && d.checkout <= d.checkin) errs.checkout = 'Check-out must be after check-in.';
      const g = +d.guests; if (!Number.isInteger(g) || g < 1 || g > 50) errs.guests = 'Enter the number of guests (1–50).';
    }
    $$('.field', form).forEach(f => { const inp = $('[name]', f), m = errs[inp.name] || ''; f.dataset.invalid = !!m; $('.err', f).textContent = m; inp.setAttribute('aria-invalid', !!m); });
    const first = Object.keys(errs)[0]; if (first) return form.elements[first].focus();
    const lines = form.dataset.kind === 'enquiry'
      ? ["Hello StayDelight, I'd like to enquire about a stay.", '', `Villa: ${d.villa}`, `Check-in: ${d.checkin}`, `Check-out: ${d.checkout}`, `Guests: ${d.guests}`, `Name: ${d.name.trim()}`, `Phone: ${d.phone.trim()}`, `Email: ${d.email.trim()}`, d.message.trim() ? `Message: ${d.message.trim()}` : '']
      : ["Hello StayDelight, I'd like to list my property.", '', `Name: ${d.name.trim()}`, `Phone: ${d.phone.trim()}`, `Email: ${d.email.trim()}`, `Location: ${d.location.trim()}`, `Property details: ${d.details.trim()}`];
    const body = lines.filter((l, i, a) => l !== '' || (a[i - 1] !== '' && i < a.length - 1)).join('\n');
    const num = (SD.whatsapp || '').replace(/\D/g, '');
    const wa = (num ? `https://wa.me/${num}?text=` : 'https://wa.me/?text=') + encodeURIComponent(body);
    const mail = SD.email ? ` or <a href="mailto:${SD.email}?subject=${encodeURIComponent('Enquiry')}&body=${encodeURIComponent(body)}">email it to us</a>` : '';
    const ok = $('.form-ok', form); ok.hidden = false;
    ok.innerHTML = `<p>Thank you — your ${form.dataset.kind === 'enquiry' ? 'enquiry' : 'details'} ${form.dataset.kind === 'enquiry' ? 'is' : 'are'} ready in WhatsApp. Press send there and we'll reply personally.</p><p>If WhatsApp didn't open, <a href="${wa}" target="_blank" rel="noopener">tap here to send it</a>${mail}.</p>`;
    window.open(wa, '_blank', 'noopener');
  }));

  /* gallery lightbox */
  const g = $('[data-gallery]'); if (!g) return;
  const items = $$('button[data-full]', g); if (!items.length) return;
  let i = 0, box;
  const show = n => { i = (n + items.length) % items.length; $('img', box).src = items[i].dataset.full; $('img', box).alt = items[i].dataset.alt; $('.lb-n', box).textContent = `${i + 1} / ${items.length}`; $$('.lightbox__thumb', box).forEach((t, k) => { t.classList.toggle('is-on', k === i); if (k === i) t.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); }); };
  const close = () => { box && box.remove(); box = null; document.body.style.overflow = ''; removeEventListener('keydown', key); };
  const key = e => { if (e.key === 'Escape') close(); if (e.key === 'ArrowRight') show(i + 1); if (e.key === 'ArrowLeft') show(i - 1); };
  const open = n => {
    box = document.createElement('div'); box.className = 'lightbox'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
    box.innerHTML = '<div class="lightbox__bar"><span class="lb-n"></span><button class="lightbox__btn" aria-label="Close viewer">✕</button></div><div class="lightbox__stage"><div class="photo"><img style="position:absolute;inset:0;width:100%;height:100%;object-fit:contain" alt=""></div></div><div class="lightbox__strip" aria-label="All photographs"></div>';
    document.body.append(box); document.body.style.overflow = 'hidden'; addEventListener('keydown', key);
    $('.lightbox__bar button', box).onclick = close;
    const strip = $('.lightbox__strip', box);
    items.forEach((b, k) => { const t = document.createElement('button'); t.type = 'button'; t.className = 'lightbox__thumb'; t.setAttribute('aria-label', 'Photo ' + (k + 1)); const im = document.createElement('img'); im.src = b.dataset.full; im.alt = ''; t.append(im); t.onclick = () => show(k); strip.append(t); });
    let sx = null; const stg = $('.lightbox__stage', box);
    stg.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
    stg.addEventListener('touchend', e => { if (sx === null) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 40) show(i + (dx < 0 ? 1 : -1)); sx = null; });
    show(n);
  };
  items.forEach((b, n) => b.addEventListener('click', () => open(n)));
  const all = $('[data-gallery-open]'); if (all) all.addEventListener('click', () => open(0));
})();

/* hide the floating WhatsApp button while the footer is on screen */
(function () { var f = document.querySelector('.footer'), b = document.querySelector('.wa-fab'); if (!f || !b || !('IntersectionObserver' in window)) return; new IntersectionObserver(function (e) { b.style.opacity = e[0].isIntersecting ? '0' : ''; b.style.pointerEvents = e[0].isIntersecting ? 'none' : ''; }).observe(f); })();
