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
  addEventListener('keydown', e => {
    if (drawer.dataset.open !== 'true') return;
    if (e.key === 'Escape') { setMenu(false); burger.focus(); }
    if (e.key === 'Tab') { const l = $$('a', drawer), z = l[l.length - 1], at = document.activeElement; if (e.shiftKey && at === burger) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && at === z) { e.preventDefault(); burger.focus(); } else if (!e.shiftKey && at === burger) { e.preventDefault(); l[0].focus(); } else if (e.shiftKey && at === l[0]) { e.preventDefault(); burger.focus(); } }
  });
  drawer.addEventListener('click', e => { if (e.target === drawer || e.target.closest('a')) setMenu(false); });

  /* reveal */
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12, rootMargin: '0px 0px -6% 0px' });
  $$('.reveal').forEach(el => io.observe(el));

  /* forms → validate → WhatsApp */
  const now = new Date(), today = [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-');
  $$('input[type=date]').forEach(i => i.min = today);
  const qs = new URLSearchParams(location.search);
  $$('.sd-form[data-kind=enquiry], .sd-form[data-kind=booking]').forEach(f => ['checkin', 'checkout', 'guests'].forEach(k => { if (qs.get(k) && f.elements[k]) f.elements[k].value = qs.get(k); }));
  /* the booking form asks for adults and children, so the hero's guest count goes into adults */
  $$('.sd-form[data-kind=booking]').forEach(f => {
    if (/^\d{1,2}$/.test(qs.get('guests') || '')) f.elements.adults.value = qs.get('guests');
    /* an offer chosen on the Offers page: show its terms above the calendar and check the dates against it */
    const o = (SD.offers || []).find(x => x.title === qs.get('offer')); if (!o) return;
    const n = document.createElement('div'); n.className = 'offer-note'; n.setAttribute('role', 'status');
    n.innerHTML = '<b></b><span></span><em></em>';
    n.children[0].textContent = `${o.title}: ${o.offer}`; n.children[1].textContent = `Valid ${o.valid}. ${o.terms}`;
    const cal = $('.book-cal'); cal ? cal.before(n) : f.prepend(n);
    const status = () => {
      const a = f.elements.checkin.value, z = f.elements.checkout.value; let ok = null;
      if (a && z && z > a) {
        let nights = 0; ok = true;
        for (let x = new Date(a + 'T00:00:00'), e = new Date(z + 'T00:00:00'); x < e; x.setDate(x.getDate() + 1), nights++) {
          const k = [x.getFullYear(), String(x.getMonth() + 1).padStart(2, '0'), String(x.getDate()).padStart(2, '0')].join('-');
          if (k < o.from || k > o.to || !o.days.map(Number).includes(x.getDay())) ok = false;
        }
        if (nights < +o.nights) ok = false;
      }
      n.dataset.ok = ok === null ? '' : ok;
      n.children[2].textContent = ok === null ? 'Pick your dates to see if they fit this offer.' : ok ? 'Your dates fit this offer. The calendar estimate is before the discount; our team will confirm your final price.' : `Your dates are outside this offer. It needs ${o.nights} nights, ${o.valid}. You can still enquire at the regular rate.`;
      f.dataset.offer = ok === false ? `${o.title} (my dates are outside this offer)` : o.title;
    };
    f.dataset.offerFrom = o.from; ['change', 'sd-recheck'].forEach(t => f.addEventListener(t, status)); status();
  });
  /* check-out can never be on or before check-in */
  $$('.sd-form').forEach(f => { const a = f.elements.checkin, b = f.elements.checkout; if (a && b) a.addEventListener('change', () => { b.min = a.value || today; if (b.value && b.value <= a.value) b.value = ''; }); });
  const sbIn = $('.searchbar [name=checkin]'), sbOut = $('.searchbar [name=checkout]');
  if (sbIn && sbOut) sbIn.addEventListener('change', () => { sbOut.min = sbIn.value || today; if (sbOut.value && sbOut.value <= sbIn.value) sbOut.value = ''; });
  const V = {
    name: v => v.trim().length < 2 ? 'Please enter your full name.' : '',
    phone: v => /^\d{8,15}$/.test(v.replace(/[\s()+-]/g, '')) ? '' : 'Please enter a valid phone number.',
    email: v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : 'Please enter a valid email address.',
    location: v => v.trim().length < 2 ? "Please add the property's location." : '',
    details: v => v.trim().length < 10 ? 'Please tell us a little about the property.' : '',
  };
  /* the WhatsApp text: greeting, then every detail that has been filled in */
  const message = (form, d) => {
    const v = k => (d[k] || '').trim(), kind = form.dataset.kind;
    const stay = [['Villa', v('villa')], ['Check-in', fmtDate(v('checkin'))], ['Check-out', fmtDate(v('checkout'))]], who = [['Phone', v('phone')], ['Email', v('email')]];
    const [hello, rows] = {
      subscribe: ['Hello StayDelight, please send me your latest offers.', [['My number', v('phone')]]],
      booking: ["Hello StayDelight, I'd like to check availability and book.", [['Offer', form.dataset.offer], ...stay, ['Adults', v('adults')], ['Children', v('children') || '0'], ['Meals', v('meal')], ['Name', v('name')], ...who, ['Special request', v('message')]]],
      enquiry: ["Hello StayDelight, I'd like to enquire about a stay.", [...stay, ['Guests', v('guests')], ['Name', v('name')], ...who, ['Message', v('message')]]],
      workcation: ["Hello StayDelight, I'd like a quote for a Workcation.", [['Company', v('company')], ['Contact person', v('name')], ...who, ['Team size', v('teamsize')], ['Preferred dates', v('dates')], ['Requirements', v('requirements')]]],
      owner: ["Hello StayDelight, I'd like to list my property.", [['Name', v('name')], ...who, ['Location', v('location')], ['Property details', v('details')]]],
    }[kind];
    return [hello, '', ...rows.filter(r => r[1]).map(r => r.join(': '))].join('\n');
  };
  const waUrl = body => { const n = (SD.whatsapp || '').replace(/\D/g, ''); return `https://wa.me/${n}?text=` + encodeURIComponent(body); };
  $$('.sd-form').forEach(form => {
    /* an error goes away as soon as the guest edits that field */
    ['input', 'change'].forEach(t => form.addEventListener(t, e => { const f = e.target.closest('.field'); if (!f || f.dataset.invalid !== 'true') return; f.dataset.invalid = false; $('.err', f).textContent = ''; e.target.setAttribute('aria-invalid', 'false'); }));
    /* "Book on WhatsApp" takes along whatever has been filled in so far */
    const quick = $('[data-wa-quick]', form); if (quick) quick.addEventListener('click', () => { quick.href = waUrl(message(form, Object.fromEntries(new FormData(form)))); });
  });
  /* larger groups than the villa hosts: tell them early, but let them enquire */
  $$('.searchbar, .sd-form[data-kind=enquiry], .sd-form[data-kind=booking]').forEach(f => {
    const els = ['guests', 'adults', 'children'].map(k => f.elements[k]).filter(Boolean); if (!els.length) return;
    const p = document.createElement('p'); p.className = 'group-note'; p.setAttribute('role', 'status'); p.hidden = true;
    /* last in the grid for the enquiry form: its layout rules count the fields by position */
    f.classList.contains('searchbar') ? f.after(p) : f.dataset.kind === 'enquiry' ? $('.form-grid', f).append(p) : els[els.length - 1].closest('.field').after(p);
    const inc = +SD.extra.included, fee = +SD.extra.charge, max = +SD.extra.max;
    const chk = () => {
      /* only adults are charged; the 20-guest limit counts everyone */
      const n = els.reduce((t, e) => t + (+e.value || 0), 0), kids = f.elements.children ? +f.elements.children.value || 0 : 0, over = Math.min(n - kids, max) - inc;
      p.hidden = over <= 0 && n <= max;
      p.textContent = [over > 0 ? `The villa rate covers ${inc} adults. Each extra adult is ₹${fee.toLocaleString('en-IN')} per night (${over} extra). No extra guest charge for children.` : '', n > max ? `The villa hosts at most ${max} guests.` : ''].filter(Boolean).join(' ');
    }; els.forEach(e => e.addEventListener('input', chk)); chk();
  });
  $$('.sd-form').forEach(form => form.addEventListener('submit', e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(form)), errs = {};
    const mailOptional = ['enquiry', 'booking'].includes(form.dataset.kind) && !(d.email || '').trim();
    Object.keys(V).forEach(k => { if (k in d && !(k === 'email' && mailOptional)) { const m = V[k](d[k]); if (m) errs[k] = m; } });
    if (form.dataset.kind === 'booking') { const a = +d.adults; if (!Number.isInteger(a) || a < 1) errs.adults = 'Enter the number of adults.'; else if (a + (+d.children || 0) > +SD.extra.max) errs.adults = `The villa hosts at most ${SD.extra.max} guests in total.`; }
    if (form.dataset.kind === 'enquiry' || form.dataset.kind === 'booking') {
      if (!d.checkin) errs.checkin = 'Choose a check-in date.'; else if (d.checkin < today) errs.checkin = "Check-in can't be in the past.";
      if (!d.checkout) errs.checkout = 'Choose a check-out date.'; else if (d.checkin && d.checkout <= d.checkin) errs.checkout = 'Check-out must be after check-in.';
      const g = +d.guests; if (form.dataset.kind === 'enquiry' && (!Number.isInteger(g) || g < 1 || g > +SD.extra.max)) errs.guests = `Enter the number of guests (1 to ${SD.extra.max}).`;
    }
    $$('.field', form).forEach(f => { const inp = $('[name]', f), m = errs[inp.name] || ''; f.dataset.invalid = !!m; $('.err', f).textContent = m; inp.setAttribute('aria-invalid', !!m); });
    const first = Object.keys(errs)[0]; if (first) return form.elements[first].focus();
    const body = message(form, d);
    const wa = waUrl(body);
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
    const box1 = t.closest('.gvilla') || document;
    $$('[data-tab]', box1).forEach(x => x.setAttribute('aria-pressed', x === t ? 'true' : 'false'));
    $$('button[data-full]', box1).forEach(b => { b.hidden = t.dataset.tab !== 'all' && b.dataset.cat !== t.dataset.tab; });
  }));
  let back = null;
  const trap = (e, root) => { if (e.key !== 'Tab') return; const f = $$('button', root); if (!f.length) return; const a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } };
  const show = n => { i = (n + items.length) % items.length; $('img', box).src = items[i].dataset.full; $('img', box).alt = items[i].dataset.alt; $('.lb-n', box).textContent = `${i + 1} / ${items.length}`; $$('.lightbox__thumb', box).forEach((t, k) => { t.classList.toggle('is-on', k === i); if (k === i) t.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); }); };
  const close = () => { box && box.remove(); box = null; document.body.style.overflow = ''; removeEventListener('keydown', key); if (back) back.focus(); };
  const key = e => { trap(e, box); if (e.key === 'Escape') close(); if (e.key === 'ArrowRight') show(i + 1); if (e.key === 'ArrowLeft') show(i - 1); };
  const open = n => {
    box = document.createElement('div'); box.className = 'lightbox'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
    box.innerHTML = '<div class="lightbox__bar"><span class="lb-n"></span><button class="lightbox__btn" aria-label="Close viewer">✕</button></div><div class="lightbox__stage"><div class="photo"><img style="position:absolute;inset:0;width:100%;height:100%;object-fit:contain" alt=""></div><button class="lightbox__btn lightbox__arrow lightbox__arrow--prev" type="button" aria-label="Previous photo">‹</button><button class="lightbox__btn lightbox__arrow lightbox__arrow--next" type="button" aria-label="Next photo">›</button></div><div class="lightbox__strip" aria-label="All photographs"></div>';
    document.body.append(box); document.body.style.overflow = 'hidden'; addEventListener('keydown', key);
    $('.lightbox__bar button', box).onclick = close; $('.lightbox__arrow--prev', box).onclick = () => show(i - 1); $('.lightbox__arrow--next', box).onclick = () => show(i + 1);
    const strip = $('.lightbox__strip', box);
    items.forEach((b, k) => { const t = document.createElement('button'); t.type = 'button'; t.className = 'lightbox__thumb'; t.setAttribute('aria-label', 'Photo ' + (k + 1)); const im = document.createElement('img'); const th = $('img', b); im.src = th ? (th.currentSrc || th.src) : b.dataset.full; im.alt = ''; t.append(im); t.onclick = () => show(k); strip.append(t); });
    let sx = null; const stg = $('.lightbox__stage', box);
    stg.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
    stg.addEventListener('touchend', e => { if (sx === null) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 40) show(i + (dx < 0 ? 1 : -1)); sx = null; });
    show(n); $('.lightbox__bar button', box).focus();
  };
  allBtns.forEach(b => b.addEventListener('click', () => { back = b; const pv = b.closest('.gvilla'); if (pv) items = $$('button[data-full]', pv).filter(x => !x.hidden); open(items.indexOf(b)); }));
  /* "View all photos": every photo at once in a grid; tap one to open it large */
  const openGrid = () => {
    const gb = document.createElement('div'); gb.className = 'lightbox lightbox--grid'; gb.setAttribute('role', 'dialog'); gb.setAttribute('aria-modal', 'true'); gb.setAttribute('aria-label', 'All photographs');
    gb.innerHTML = '<div class="lightbox__bar"><span>All photos · ' + items.length + '</span><button class="lightbox__btn" aria-label="Close">✕</button></div><div class="lbgrid"></div>';
    const gk = e => { trap(e, gb); if (e.key === 'Escape') { gx(); all.focus(); } };
    const gx = () => { gb.remove(); document.body.style.overflow = ''; removeEventListener('keydown', gk); };
    const grid = $('.lbgrid', gb);
    items.forEach((b, k) => { const t = document.createElement('button'); t.type = 'button'; t.className = 'lbgrid__i'; t.setAttribute('aria-label', b.dataset.alt || 'Photo ' + (k + 1)); const src = $('img', b); const im = document.createElement('img'); im.src = src ? (src.currentSrc || src.src) : b.dataset.full; im.alt = b.dataset.alt || ''; im.loading = 'lazy'; t.append(im); t.onclick = () => { gx(); back = all; open(k); }; grid.append(t); });
    $('.lightbox__bar button', gb).onclick = () => { gx(); all.focus(); };
    document.body.append(gb); document.body.style.overflow = 'hidden'; addEventListener('keydown', gk); $('.lightbox__bar button', gb).focus();
  };
  const all = $('[data-gallery-open]'); if (all) all.addEventListener('click', openGrid);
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
  const fill = () => { document.querySelectorAll('.sd-form').forEach(f => { if (f.elements.checkin) f.elements.checkin.value = start ? key(start) : ''; if (f.elements.checkout) { f.elements.checkout.min = start ? key(start) : key(today); f.elements.checkout.value = end ? key(end) : ''; } f.dispatchEvent(new Event('sd-recheck')); }); };
  const gf = document.querySelector('.sd-form[data-kind=booking], .sd-form[data-kind=enquiry]');
  /* only adults count towards the extra charge; forms with a single guests box treat everyone as adults */
  const guests = () => gf ? ['guests', 'adults'].reduce((t, k) => t + (gf.elements[k] ? +gf.elements[k].value || 0 : 0), 0) : 0;
  const summary = () => {
    if (!start) { sum.textContent = 'Pick your check-in and check-out dates.'; return; }
    if (!end) { sum.textContent = 'Now pick your check-out date.'; return; }
    const n = Math.round((end - start) / 864e5); let t = `${n} night${n > 1 ? 's' : ''}: ${start.toDateString().slice(4, 10)} to ${end.toDateString().slice(4, 10)}.`;
    if (hasRates) { let tot = 0; for (let d = new Date(start); d < end; d.setDate(d.getDate() + 1)) tot += rateFor(d); const g = guests(), over = Math.max(0, Math.min(g, +SD.extra.max) - SD.extra.included), add = over * SD.extra.charge * n; tot += add; t += ` Estimated ${inr(tot)}. Pay 50% advance (${inr(tot / 2)}) to confirm. ` + (add ? `Includes ${inr(add)} for ${over} extra adult${over > 1 ? 's' : ''}.` : `This is for up to ${SD.extra.included} adults; each extra adult is ${inr(+SD.extra.charge)} per night.`); }
    else t += ' Our team will confirm availability and the final price.';
    sum.textContent = t;
  };
  const say = d => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'long' });
  const pick = d => {
    let hit = null; const hadFocus = months.contains(document.activeElement);
    if (!start || end || d <= start) { start = d; end = null; }
    else { let bad = false; for (let x = new Date(start); x < d; x.setDate(x.getDate() + 1)) { if (blocked.has(key(x))) { bad = true; hit = hit || new Date(x); } } if (bad) { start = d; end = null; } else end = d; }
    fill(); summary(); render();
    if (hit) sum.textContent = `${say(hit)} is already booked, so your stay can't run across it. We've started again from ${say(start)}. Now pick your check-out date.`;
    if (hadFocus) { const b = months.querySelector(`[data-k="${key(d)}"]`); if (b) b.focus({ preventScroll: true }); }
  };
  const month = (y, m) => {
    const first = new Date(y, m, 1), last = new Date(y, m + 1, 0), wrap = document.createElement('div'); wrap.className = 'cal__m';
    wrap.innerHTML = `<h4>${first.toLocaleString('en-IN', { month: 'long', year: 'numeric' })}</h4><div class="cal__g">${['S', 'M', 'T', 'W', 'T', 'F', 'S'].map(x => `<span class="cal__h">${x}</span>`).join('')}</div>`;
    const g = wrap.querySelector('.cal__g'); for (let i = 0; i < first.getDay(); i++) g.append(document.createElement('span'));
    for (let day = 1; day <= last.getDate(); day++) {
      const d = new Date(y, m, day), k = key(d), b = document.createElement('button'); b.type = 'button'; b.innerHTML = `<span>${day}</span>`; b.className = 'cal__d'; b.dataset.k = k;
      const freeNights = start && !end && d > start && (() => { for (let x = new Date(start); x < d; x.setDate(x.getDate() + 1)) if (blocked.has(key(x))) return false; return true; })();
      const off = d < today || (blocked.has(k) && !freeNights); if (off) { b.disabled = true; b.classList.add(blocked.has(k) ? 'is-booked' : 'is-past'); } else if (blocked.has(k)) b.classList.add('is-booked-out');
      if (start && key(d) === key(start)) b.classList.add('is-start'); if (end && key(d) === key(end)) b.classList.add('is-end');
      if (start && end && d > start && d < end) b.classList.add('is-in');
      const full = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
      b.setAttribute('aria-label', full + (blocked.has(k) ? ', booked' : off ? ', not available' : hasRates ? `, ${inr(rateFor(d))} per night` : ', available'));
      /* nightly price: the date's own price, or the weekday/weekend rate */
      if (!off && !blocked.has(k) && hasRates) { const s = document.createElement('small'); s.textContent = '₹' + (rateFor(d) / 1000).toFixed(1).replace('.0', '') + 'k'; b.append(s); }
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
  if (gf) gf.addEventListener('input', e => { if (['guests', 'adults', 'children'].includes(e.target.name) && end) summary(); });
  /* keep the calendar in step with dates typed in the form or carried over from the home page */
  const parse = v => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ''); return m ? new Date(+m[1], m[2] - 1, +m[3]) : null; };
  const free = (a, z) => { for (let x = new Date(a); x < z; x.setDate(x.getDate() + 1)) if (blocked.has(key(x))) return false; return true; };
  const fromForm = f => { const a = parse(f.elements.checkin.value), z = parse(f.elements.checkout.value); if (!a || a < today || blocked.has(key(a))) { start = end = null; } else { start = a; end = z && z > a && free(a, z) ? z : null; view = new Date(a.getFullYear(), a.getMonth(), 1); } summary(); render(); };
  document.querySelectorAll('.sd-form').forEach(f => { if (!f.elements.checkin || !f.elements.checkout) return; ['checkin', 'checkout'].forEach(n => f.elements[n].addEventListener('change', () => fromForm(f))); if (f.elements.checkin.value) fromForm(f); else if (f.dataset.offerFrom) { const o = parse(f.dataset.offerFrom); if (o > today) view = new Date(o.getFullYear(), o.getMonth(), 1); } });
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

/* Hide the floating Book Now pill while the hero search card is on screen (it would cover it on phones) */
(function () {
  var targets = document.querySelectorAll('.hero .searchbar, main .sd-form, .staybox__btns');
  if (!targets.length || !('IntersectionObserver' in window)) return;
  var vis = new Set();
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { e.isIntersecting ? vis.add(e.target) : vis.delete(e.target); });
    document.body.classList.toggle('hero-search-in-view', vis.size > 0);
  }, { threshold: 0.1 });
  targets.forEach(function (t) { io.observe(t); });
})();

/* 2027-02-20 -> 20 Feb 2027, for the WhatsApp enquiry text */
function fmtDate(s) {
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
  if (!m) return s;
  return parseInt(m[3], 10) + ' ' + ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][parseInt(m[2], 10) - 1] + ' ' + m[1];
}

/* Videos: start (muted) when scrolled into view, pause when out of view */
(function () {
  var vids = document.querySelectorAll('.vid video');
  if (!vids.length || !('IntersectionObserver' in window)) return;
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (navigator.connection && navigator.connection.saveData) return;
  /* Homepage video: sound ON by default. Browsers only allow sound after the visitor has tapped or clicked
     somewhere on the page; until then it plays muted, and the sound switches on at their first tap or click. */
  var home = document.body.classList.contains('home');
  vids.forEach(function (v) { v.muted = !home; v.loop = true; v.setAttribute('playsinline', ''); v.preload = 'none'; });
  function startVid(v) {
    var p = v.play();
    if (p && p.catch) p.catch(function () { v.muted = true; var q = v.play(); if (q && q.catch) q.catch(function () {}); });
  }
  var vio = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      var v = e.target;
      if (e.isIntersecting) startVid(v); else v.pause();
    });
  }, { threshold: 0.45 });
  vids.forEach(function (v) { vio.observe(v); });
  if (home) {
    var unmute = function () { vids.forEach(function (v) { var was = !v.paused; v.muted = false; if (was && v.paused) { var p = v.play(); if (p && p.catch) p.catch(function () { v.muted = true; v.play(); }); } }); ['pointerdown', 'keydown', 'touchend'].forEach(function (t) { document.removeEventListener(t, unmute, true); }); };
    ['pointerdown', 'keydown', 'touchend'].forEach(function (t) { document.addEventListener(t, unmute, true); });
  }
})();

/* Reviews strip: keeps drifting sideways */
(function () {
  var strip = document.querySelector('.reviews');
  if (!strip || strip.children.length < 2) return;
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var kids = Array.prototype.slice.call(strip.children);
  kids.forEach(function (k) { var c = k.cloneNode(true); c.classList.add('is-clone', 'in'); c.setAttribute('aria-hidden', 'true'); strip.appendChild(c); });
  strip.style.scrollSnapType = 'none';
  var paused = false, resumeT, last = 0, pos = strip.scrollLeft;
  function hold() { paused = true; clearTimeout(resumeT); }
  function release(ms) { clearTimeout(resumeT); resumeT = setTimeout(function () { pos = strip.scrollLeft; paused = false; }, ms || 1800); }
  /* keeps moving under the mouse and while the page scrolls; waits only for a sideways swipe or keyboard focus */
  strip.addEventListener('focusin', function () { if (strip.matches(':focus-visible')) hold(); }); strip.addEventListener('focusout', function () { release(300); });
  var tx = 0, ty = 0;
  strip.addEventListener('touchstart', function (e) { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
  strip.addEventListener('touchmove', function (e) { if (Math.abs(e.touches[0].clientX - tx) > Math.abs(e.touches[0].clientY - ty)) hold(); }, { passive: true });
  ['touchend', 'touchcancel'].forEach(function (n) { strip.addEventListener(n, function () { if (paused) release(900); }, { passive: true }); });
  strip.addEventListener('wheel', function (e) { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { hold(); release(700); } }, { passive: true });
  var onscreen = true;
  if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { onscreen = e[0].isIntersecting; }).observe(strip);
  function step(t) {
    if (!last) last = t; var dt = Math.min(t - last, 64); last = t;
    if (!paused && onscreen && !document.hidden) {
      var half = strip.children[kids.length].offsetLeft - strip.children[0].offsetLeft;
      pos += 0.09 * dt;
      if (pos >= half) pos -= half;
      strip.scrollLeft = pos;
    }
    requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
})();

/* Booked dates in the hero search and every enquiry form: warn and stop if the stay includes a night that is already booked */
(function () {
  var blocked = new Set(window.SD_BLOCKED || []);
  var pad = function (n) { return String(n).padStart(2, '0'); };
  var key = function (x) { return x.getFullYear() + '-' + pad(x.getMonth() + 1) + '-' + pad(x.getDate()); };
  function clash(a, b) {
    if (!a || !b || b <= a) return false;
    for (var x = new Date(a + 'T00:00:00'), end = new Date(b + 'T00:00:00'); x < end; x.setDate(x.getDate() + 1)) if (blocked.has(key(x))) return true;
    return false;
  }
  fetch('/availability.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
    if (j && Array.isArray(j.blocked)) { blocked = new Set(j.blocked); document.querySelectorAll('.searchbar, .sd-form').forEach(function (f) { f.dispatchEvent(new Event('sd-recheck')); }); }
  }).catch(function () {});
  var today = key(new Date());
  document.querySelectorAll('.searchbar, .sd-form').forEach(function (f) {
    var i = f.querySelector('[name=checkin]'), o = f.querySelector('[name=checkout]');
    if (!i || !o) return;
    i.min = today; o.min = today;
    var msg = document.createElement('p');
    msg.className = 'sd-clash'; msg.setAttribute('role', 'alert'); msg.hidden = true;
    msg.innerHTML = 'Some of these nights are already booked. Please pick other dates, or <a href="' + (document.getElementById('calendar') ? '#calendar' : '/book-now/#calendar') + '">see the availability calendar</a>.';
    (f.classList.contains('searchbar') ? f.parentNode : f).insertBefore(msg, f.classList.contains('searchbar') ? f.nextSibling : f.firstChild);
    var check = function () { var bad = clash(i.value, o.value); msg.hidden = !bad; i.classList.toggle('is-clash', bad); o.classList.toggle('is-clash', bad); return bad; };
    i.addEventListener('change', check); o.addEventListener('change', check); f.addEventListener('sd-recheck', check);
    f.addEventListener('submit', function (e) { if (check()) { e.preventDefault(); e.stopImmediatePropagation(); msg.scrollIntoView({ block: 'center', behavior: 'smooth' }); } }, true);
  });
})();

/* Google Map: start loading soon after the page is ready, so it is there when the guest scrolls down */
window.addEventListener('load', function () { setTimeout(function () { document.querySelectorAll('.map iframe[loading=lazy]').forEach(function (f) { if (f.offsetWidth) f.loading = 'eager'; }); }, 600); });

/* Gallery: Send all photos / Send PDF / Send video.
   iPhone: every photo in one go. Android: Chrome takes about 10 files per share, so photos are joined into at most
   10 pictures (nothing cropped) and all sent in one go.
   Computers, or phones that cannot share files: opens WhatsApp with a link. */
(function () {
  var MAX = 10, NAMES = { photos: 'photos', pdf: 'brochure', video: 'video' };
  var IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  function canFiles() {
    try { return matchMedia('(pointer: coarse)').matches && !!navigator.canShare && navigator.canShare({ files: [new File(['x'], 'x.jpg', { type: 'image/jpeg' })] }); } catch (e) { return false; }
  }
  function picture(file) {
    return new Promise(function (ok, no) { var i = new Image(), u = URL.createObjectURL(file); i.onload = function () { ok(i); }; i.onerror = function () { no(new Error('picture')); }; i.src = u; });
  }
  /* Joins a few photos into one picture: two in a row, each row the full width, no cropping */
  function sheet(files, name) {
    return Promise.all(files.map(picture)).then(function (im) {
      var W = 1600, G = 12, rows = [], y = 0;
      for (var i = 0; i < im.length; i += 2) {
        var r = im.slice(i, i + 2), sum = r.reduce(function (s, p) { return s + p.naturalWidth / p.naturalHeight; }, 0);
        rows.push({ r: r, y: y, h: Math.round((W - G * (r.length - 1)) / sum) }); y += rows[rows.length - 1].h + G;
      }
      var c = document.createElement('canvas'), x = c.getContext('2d'); c.width = W; c.height = y - G;
      x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high';
      rows.forEach(function (o) { var l = 0; o.r.forEach(function (p) { var w = o.h * p.naturalWidth / p.naturalHeight; x.drawImage(p, l, o.y, w, o.h); l += w + G; URL.revokeObjectURL(p.src); }); });
      return new Promise(function (ok, no) { c.toBlob(function (b) { c.width = c.height = 0; b ? ok(new File([b], name, { type: 'image/jpeg' })) : no(new Error('sheet')); }, 'image/jpeg', 0.88); });
    });
  }
  document.querySelectorAll('[data-send]').forEach(function (btn) {
    var kind = btn.dataset.send, label = btn.querySelector('span'), villa = btn.closest('[data-villa]').dataset.villa, slug = villa.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    var urls = [].map.call(btn.nextElementSibling.querySelectorAll('a'), function (a) { return !IOS && a.dataset.small ? new URL(a.dataset.small, location.href).href : a.href; }), one = {}, loaded = 0, tell = null;
    function file(i) {
      if (one[i]) return one[i];
      one[i] = fetch(urls[i]).then(function (r) { if (!r.ok) throw new Error('file ' + r.status); return r.blob(); }).then(function (b) {
        var ext = kind === 'photos' ? 'jpg' : kind === 'pdf' ? 'pdf' : 'mp4', type = kind === 'photos' ? (b.type || 'image/jpeg') : kind === 'pdf' ? 'application/pdf' : 'video/mp4';
        return new File([b], slug + (kind === 'photos' ? '-' + (i + 1) : '-' + NAMES[kind]) + '.' + ext, { type: type });
      });
      one[i].then(function () { loaded++; if (tell) tell(); }, function () { delete one[i]; });
      return one[i];
    }
    function range(a, b) { var o = []; for (var i = a; i < Math.min(b, urls.length); i++) o.push(file(i)); return Promise.all(o); }
    function sheets() {
      var per = Math.ceil(urls.length / MAX), out = [], k = 0;
      function next() {
        if (k * per >= urls.length) return out;
        return range(k * per, (k + 1) * per).then(function (f) { return sheet(f, slug + '-photos-' + (k + 1) + '.jpg'); }).then(function (s) { out.push(s); k++; return next(); });
      }
      range(0, urls.length).catch(function () {});
      return Promise.resolve().then(next);
    }
    function link() {
      if (kind === 'folder') {
        window.open('https://wa.me/?text=' + encodeURIComponent(villa + ', Lonavala: all ' + btn.dataset.count + ' photos in one place. Tap to open:\n' + location.origin + location.pathname + '#' + btn.closest('[data-villa]').dataset.slug), '_blank', 'noopener'); return;
      }
      var u = kind === 'photos' ? location.origin + location.pathname + location.hash : urls[0];
      window.open('https://wa.me/?text=' + encodeURIComponent(villa + ', Lonavala: ' + NAMES[kind] + '\n' + u), '_blank', 'noopener');
    }
    /* mode: 'all' = every file at once, 'sheets' = joined pictures at once (also the fallback if a phone refuses 'all') */
    function wire(b, lab, mode) {
      var first = lab.textContent, busy = false, got = {}, ready = {}, refused = 0;
      function load() {
        var k = mode; if (got[k]) return got[k];
        got[k] = mode === 'sheets' ? sheets() : range(0, urls.length);
        got[k].then(function () { ready[k] = true; }, function () { delete got[k]; });
        return got[k];
      }
      b.addEventListener('click', function () {
        if (busy) return;
        if (kind === 'folder' || !canFiles()) { link(); return; }
        busy = true; b.setAttribute('aria-busy', 'true');
        if (!ready[mode]) {
          var goal = urls.length;
          tell = function () { lab.textContent = 'Getting ready' + (goal > 1 ? ' ' + Math.min(loaded, goal) + '/' + goal : '…'); }; tell();
        }
        load().then(function (part) {
          tell = null;
          return navigator.share({ files: part, title: villa }).then(function () {
            refused = 0; lab.textContent = 'Sent. Send again?';
          });
        }).catch(function (e) {
          var n = e && e.name; tell = null;
          if (n === 'AbortError') { lab.textContent = first; return; }
          if (n === 'NotAllowedError' && !refused++) { lab.textContent = 'Ready. Tap to send'; return; }
          refused = 0;
          if (mode === 'all' && urls.length > MAX && ready[mode]) { mode = 'sheets'; lab.textContent = 'Tap again to send all'; return; }
          lab.textContent = 'Could not send. Try again';
        }).then(function () { busy = false; b.removeAttribute('aria-busy'); });
      });
      return load;
    }
    var many = kind === 'photos' && urls.length > MAX, joined = many && !IOS;
    /* Android: also save every photo to the phone, so all of them can be picked in WhatsApp as separate photos */
    if (joined && /Android/.test(navigator.userAgent)) {
      var list = [].map.call(btn.nextElementSibling.querySelectorAll('a'), function (x) { return x.href; });
      var save = document.createElement('button'), tip = document.createElement('p'), saving = false;
      save.type = 'button'; save.className = 'sendalt'; save.textContent = 'Save all ' + list.length + ' photos to phone';
      tip.className = 'savetip'; tip.setAttribute('role', 'status'); tip.hidden = true;
      btn.closest('.sendbar').append(save, tip);
      save.addEventListener('click', function () {
        if (saving) return; saving = true; tip.hidden = false; tip.textContent = 'If your phone asks, tap Allow.';
        var i = 0;
        (function next() {
          if (i >= list.length) {
            saving = false; save.textContent = 'Save all ' + list.length + ' photos again';
            tip.textContent = 'When the downloads finish: open WhatsApp, tap attach, Gallery, Downloads, select all the photos and send.'; return;
          }
          var x = document.createElement('a'); x.href = list[i]; x.download = slug + '-' + ('0' + (i + 1)).slice(-2) + '.jpg'; document.body.appendChild(x); x.click(); x.remove();
          i++; save.textContent = 'Saving ' + i + '/' + list.length; setTimeout(next, 450);
        })();
      });
    }
    var ready = wire(btn, label, joined ? 'sheets' : 'all');
    /* Get the photos ready quietly once this villa's gallery is open, so a tap opens the share menu at once */
    if (kind === 'photos' && canFiles() && 'IntersectionObserver' in window && !(navigator.connection && navigator.connection.saveData)) {
      var io = new IntersectionObserver(function (e) { if (e[e.length - 1].isIntersecting) { io.disconnect(); setTimeout(function () { ready().catch(function () {}); }, 1200); } });
      io.observe(btn);
    }
  });
})();

/* Gallery: choose a villa first, then its photos. The villa is kept in the address, so Back and shared links work. */
(function () {
  var pick = document.querySelector('.gpick'), panels = [].slice.call(document.querySelectorAll('.gvilla'));
  if (!pick || !panels.length) return;
  function draw(move) {
    var h = decodeURIComponent(location.hash.slice(1)), on = null;
    panels.forEach(function (p) { var s = p.dataset.slug === h; p.hidden = !s; if (s) on = p; else p.querySelectorAll('video').forEach(function (v) { v.pause(); }); });
    pick.hidden = !!on;
    if (move || on) {
      var sec = document.querySelector('.gsection'), hd = document.querySelector('header');
      window.scrollTo({ top: Math.max(0, sec.getBoundingClientRect().top + scrollY - (hd ? hd.offsetHeight : 0)), behavior: 'instant' });
    }
    if (move) { var f = on ? on.querySelector('.sendbar h2') : pick.querySelector('.gcard'); if (f) f.focus({ preventScroll: true }); }
  }
  document.querySelectorAll('.gback').forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); history.pushState(null, '', location.pathname); draw(true); }); });
  addEventListener('hashchange', function () { draw(true); }); addEventListener('popstate', function () { draw(true); });
  draw(false);
})();

/* Phones: the Book Now bar steps aside when the footer's last line is on screen, so the footer needs no empty space */
(function () {
  var end = document.querySelector('.footer__base'); if (!end || !('IntersectionObserver' in window)) return;
  document.documentElement.classList.add('bar-steps');
  new IntersectionObserver(function (e) { document.body.classList.toggle('at-end', e[e.length - 1].isIntersecting); }).observe(end);
})();
