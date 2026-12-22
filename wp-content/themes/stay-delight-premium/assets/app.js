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
  $$('.sd-form[data-kind=enquiry], .sd-form[data-kind=booking]').forEach(f => ['checkin', 'checkout', 'guests'].forEach(k => { if (qs.get(k) && f.elements[k]) f.elements[k].value = qs.get(k); }));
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
    if (form.dataset.kind === 'booking') { const a = +d.adults; if (!Number.isInteger(a) || a < 1) errs.adults = 'Enter the number of adults.'; }
    if (form.dataset.kind === 'enquiry' || form.dataset.kind === 'booking') {
      if (!d.checkin) errs.checkin = 'Choose a check-in date.'; else if (d.checkin < today) errs.checkin = "Check-in can't be in the past.";
      if (!d.checkout) errs.checkout = 'Choose a check-out date.'; else if (d.checkin && d.checkout <= d.checkin) errs.checkout = 'Check-out must be after check-in.';
      const g = +d.guests; if (form.dataset.kind === 'enquiry' && (!Number.isInteger(g) || g < 1 || g > 50)) errs.guests = 'Enter the number of guests (1–50).';
    }
    $$('.field', form).forEach(f => { const inp = $('[name]', f), m = errs[inp.name] || ''; f.dataset.invalid = !!m; $('.err', f).textContent = m; inp.setAttribute('aria-invalid', !!m); });
    const first = Object.keys(errs)[0]; if (first) return form.elements[first].focus();
    const lines = form.dataset.kind === 'subscribe'
      ? ["Hello StayDelight, please send me your latest offers.", '', `My number: ${d.phone.trim()}`]
      : form.dataset.kind === 'booking'
      ? ["Hello StayDelight, I'd like to check availability and book.", '', `Villa: ${d.villa}`, `Check-in: ${d.checkin}`, `Check-out: ${d.checkout}`, `Adults: ${d.adults}`, `Children: ${d.children || 0}`, `Meals: ${d.meal}`, `Name: ${d.name.trim()}`, `Phone: ${d.phone.trim()}`, `Email: ${d.email.trim()}`, (d.message || '').trim() ? `Special request: ${d.message.trim()}` : '']
      : form.dataset.kind === 'enquiry'
      ? ["Hello StayDelight, I'd like to enquire about a stay.", '', `Villa: ${d.villa}`, `Check-in: ${d.checkin}`, `Check-out: ${d.checkout}`, `Guests: ${d.guests}`, `Name: ${d.name.trim()}`, `Phone: ${d.phone.trim()}`, `Email: ${d.email.trim()}`, d.message.trim() ? `Message: ${d.message.trim()}` : '']
      : form.dataset.kind === 'workcation'
      ? ["Hello StayDelight, I'd like a quote for a Workcation.", '', `Company: ${(d.company || '').trim()}`, `Contact person: ${d.name.trim()}`, `Phone: ${d.phone.trim()}`, `Email: ${d.email.trim()}`, `Team size: ${d.teamsize}`, `Preferred dates: ${(d.dates || '').trim()}`, (d.requirements || '').trim() ? `Requirements: ${d.requirements.trim()}` : '']
      : ["Hello StayDelight, I'd like to list my property.", '', `Name: ${d.name.trim()}`, `Phone: ${d.phone.trim()}`, `Email: ${d.email.trim()}`, `Location: ${d.location.trim()}`, `Property details: ${d.details.trim()}`];
    const body = lines.filter((l, i, a) => l !== '' || (a[i - 1] !== '' && i < a.length - 1)).join('\n');
    const num = (SD.whatsapp || '').replace(/\D/g, '');
    const wa = (num ? `https://wa.me/${num}?text=` : 'https://wa.me/?text=') + encodeURIComponent(body);
    const mail = SD.email ? ` or <a href="mailto:${SD.email}?subject=${encodeURIComponent('Enquiry')}&body=${encodeURIComponent(body)}">email it to us</a>` : '';
    const ok = $('.form-ok', form); ok.hidden = false;
    if (form.dataset.kind === 'booking') ok.innerHTML = `<p>Thank you! We have received your request. Our team will contact you within 30 minutes with availability and the final price.</p><p>To send it now, <a href="${wa}" target="_blank" rel="noopener">tap here to open WhatsApp</a>${mail}.</p>`;
    else if (form.dataset.kind === 'subscribe') ok.innerHTML = `<p>Thank you! <a href="${wa}" target="_blank" rel="noopener">Tap here to confirm on WhatsApp</a>.</p>`;
    else ok.innerHTML = `<p>Thank you — your ${form.dataset.kind === 'enquiry' ? 'enquiry' : 'details'} ${form.dataset.kind === 'enquiry' ? 'is' : 'are'} ready in WhatsApp. Press send there and we'll reply personally.</p><p>If WhatsApp didn't open, <a href="${wa}" target="_blank" rel="noopener">tap here to send it</a>${mail}.</p>`;
    window.open(wa, '_blank', 'noopener');
  }));

  /* gallery lightbox */
  const g = $('[data-gallery]'); if (!g) return;
  const allBtns = $$('button[data-full]', g); if (!allBtns.length) return;
  let items = allBtns, i = 0, box;
  const tabs = $$('[data-tab]');
  tabs.forEach(t => t.addEventListener('click', () => {
    tabs.forEach(x => x.setAttribute('aria-pressed', x === t ? 'true' : 'false'));
    allBtns.forEach(b => { b.hidden = t.dataset.tab !== 'all' && b.dataset.cat !== t.dataset.tab; });
    items = allBtns.filter(b => !b.hidden);
  }));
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
  allBtns.forEach(b => b.addEventListener('click', () => open(items.indexOf(b))));
  const all = $('[data-gallery-open]'); if (all) all.addEventListener('click', () => open(0));
})();

/* hide the floating WhatsApp button while the footer is on screen */
(function () { var f = document.querySelector('.footer'), b = document.querySelector('.wa-fab'); if (!f || !b || !('IntersectionObserver' in window)) return; new IntersectionObserver(function (e) { b.style.opacity = e[0].isIntersecting ? '0' : ''; b.style.pointerEvents = e[0].isIntersecting ? 'none' : ''; }).observe(f); })();

/* availability + rates calendar */
(function () {
  const root = document.querySelector('[data-cal]'); if (!root) return;
  const cfg = JSON.parse(root.dataset.cal), R = cfg.rates || {}, blocked = new Set(cfg.blocked || []), peak = new Set(R.peak_dates || []);
  const pad = n => String(n).padStart(2, '0'), key = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  let view = new Date(today.getFullYear(), today.getMonth(), 1), start = null, end = null;
  const months = root.querySelector('.cal__months'), title = root.querySelector('.cal__title'), sum = root.querySelector('.cal__sum');
  const hasRates = R.weekday > 0 || R.weekend > 0 || R.peak > 0;
  const byDate = R.by_date || {}; const rateFor = d => { const k = key(d), w = d.getDay(); if (byDate[k]) return byDate[k]; if (peak.has(k) && R.peak) return R.peak; return (w === 5 || w === 6) ? (R.weekend || R.weekday) : (R.weekday || R.weekend); };
  const inr = n => '₹' + Math.round(n).toLocaleString('en-IN');
  const fill = () => { document.querySelectorAll('.sd-form').forEach(f => { if (f.elements.checkin) f.elements.checkin.value = start ? key(start) : ''; if (f.elements.checkout) f.elements.checkout.value = end ? key(end) : ''; }); };
  const summary = () => {
    if (!start) { sum.textContent = 'Pick your check-in and check-out dates.'; return; }
    if (!end) { sum.textContent = 'Now pick your check-out date.'; return; }
    const n = Math.round((end - start) / 864e5); let t = `${n} night${n > 1 ? 's' : ''}: ${start.toDateString().slice(4, 10)} to ${end.toDateString().slice(4, 10)}.`;
    if (hasRates) { let tot = 0; for (let d = new Date(start); d < end; d.setDate(d.getDate() + 1)) tot += rateFor(d); t += ` Estimated ${inr(tot)}. Pay 50% advance (${inr(tot / 2)}) to confirm.`; }
    else t += ' Our team will confirm availability and the final price.';
    sum.textContent = t;
  };
  const pick = d => {
    if (!start || end || d <= start) { start = d; end = null; }
    else { let bad = false; for (let x = new Date(start); x < d; x.setDate(x.getDate() + 1)) { if (blocked.has(key(x))) bad = true; } if (bad) { start = d; end = null; } else end = d; }
    fill(); summary(); render();
  };
  const month = (y, m) => {
    const first = new Date(y, m, 1), last = new Date(y, m + 1, 0), wrap = document.createElement('div'); wrap.className = 'cal__m';
    wrap.innerHTML = `<h4>${first.toLocaleString('en-IN', { month: 'long', year: 'numeric' })}</h4><div class="cal__g">${['S', 'M', 'T', 'W', 'T', 'F', 'S'].map(x => `<span class="cal__h">${x}</span>`).join('')}</div>`;
    const g = wrap.querySelector('.cal__g'); for (let i = 0; i < first.getDay(); i++) g.append(document.createElement('span'));
    for (let day = 1; day <= last.getDate(); day++) {
      const d = new Date(y, m, day), k = key(d), b = document.createElement('button'); b.type = 'button'; b.textContent = day; b.className = 'cal__d';
      const freeNights = start && !end && d > start && (() => { for (let x = new Date(start); x < d; x.setDate(x.getDate() + 1)) if (blocked.has(key(x))) return false; return true; })();
      const off = d < today || (blocked.has(k) && !freeNights); if (off) { b.disabled = true; b.classList.add(blocked.has(k) ? 'is-booked' : 'is-past'); } else if (blocked.has(k)) b.classList.add('is-booked-out');
      if (start && key(d) === key(start)) b.classList.add('is-start'); if (end && key(d) === key(end)) b.classList.add('is-end');
      if (start && end && d > start && d < end) b.classList.add('is-in');
      if (!off && hasRates) b.title = inr(rateFor(d)) + ' per night';
      b.addEventListener('click', () => pick(d)); g.append(b);
    }
    return wrap;
  };
  function render() {
    months.innerHTML = ''; const a = new Date(view), b = new Date(view.getFullYear(), view.getMonth() + 1, 1);
    months.append(month(a.getFullYear(), a.getMonth())); months.append(month(b.getFullYear(), b.getMonth()));
    title.textContent = hasRates ? 'Dates and rates' : 'Availability';
    root.querySelector('[data-cal-prev]').disabled = view <= new Date(today.getFullYear(), today.getMonth(), 1);
  }
  root.querySelector('[data-cal-prev]').addEventListener('click', () => { view = new Date(view.getFullYear(), view.getMonth() - 1, 1); render(); });
  root.querySelector('[data-cal-next]').addEventListener('click', () => { view = new Date(view.getFullYear(), view.getMonth() + 1, 1); render(); });
  render();
  /* Live booked dates: availability.json is refreshed every 5 minutes from the Airbnb calendar, and this page re-checks it every minute. If it can't be read, the dates built into the page are used. */
  const refreshBooked = () => fetch('/availability.json?t=' + Date.now(), { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(j => {
    if (!j || !Array.isArray(j.blocked)) return;
    const next = new Set(j.blocked); if (next.size === blocked.size && [...next].every(k => blocked.has(k))) return;
    blocked.clear(); j.blocked.forEach(k => blocked.add(k));
    if (start && end) { for (let x = new Date(start); x < end; x.setDate(x.getDate() + 1)) if (blocked.has(key(x))) { start = end = null; fill(); summary(); break; } }
    render();
  }).catch(() => {});
  refreshBooked(); setInterval(refreshBooked, 60000);
})();
