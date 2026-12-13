/* Lion Fitness Club — скрипты (версия Claude) */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const body = document.body;
  if (/\.netlify\.app$/.test(location.hostname)) document.documentElement.classList.add('on-netlify');

  /* --- Шапка: фон при скролле --- */
  const header = $('#header');
  const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 20);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* --- Мобильное меню --- */
  const burger = $('#burger');
  const nav = $('#nav');
  const setMenu = (open) => {
    nav.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    body.classList.toggle('is-locked', open);
  };
  burger.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
  $$('a, button', nav).forEach((el) => el.addEventListener('click', () => setMenu(false)));
  window.addEventListener('resize', () => { if (window.innerWidth > 960) setMenu(false); });

  /* --- Подсветка активного пункта меню --- */
  const links = $$('.nav > a[href^="#"]');
  const spy = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      links.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === '#' + e.target.id));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  links.forEach((a) => { const s = $(a.getAttribute('href')); if (s) spy.observe(s); });

  /* --- Переключатель абонементов --- */
  $$('.switch__btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      $$('.switch__btn').forEach((b) => {
        const on = b === btn;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-selected', String(on));
      });
      $$('.plans').forEach((g) => { g.hidden = g.dataset.group !== btn.dataset.plan; });
    });
  });

  /* --- Модалки --- */
  let lastFocus = null;
  const openLayer = (el) => { lastFocus = document.activeElement; el.hidden = false; body.classList.add('is-locked'); };
  const closeLayer = (el) => {
    el.hidden = true;
    if (!$('.modal:not([hidden]), .lightbox:not([hidden])') && !nav.classList.contains('is-open')) body.classList.remove('is-locked');
    if (lastFocus) lastFocus.focus();
  };
  $$('.modal, .lightbox').forEach((layer) => {
    layer.addEventListener('click', (e) => { if (e.target === layer || e.target.closest('[data-close]')) closeLayer(layer); });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    $$('.modal:not([hidden]), .lightbox:not([hidden])').forEach(closeLayer);
    if (nav.classList.contains('is-open')) setMenu(false);
  });

  /* --- Заявка --- */
  const modal = $('#modal');
  const form = $('#form');
  const done = $('#form-done');
  const err = $('#form-error');
  const phone = form.elements.phone;

  $$('[data-book]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      $('#modal-plan').textContent = btn.dataset.book;
      $('#modal-price').textContent = btn.dataset.price || '';
      form.hidden = false; done.hidden = true; err.hidden = true;
      form.reset();
      $$('input', form).forEach((i) => i.classList.remove('is-invalid'));
      openLayer(modal);
      setTimeout(() => form.elements.name.focus(), 50);
    });
  });

  // Маска телефона +7 (XXX) XXX-XX-XX
  phone.addEventListener('input', () => {
    const v = phone.value;
    let d;
    if (v.startsWith('+7')) {
      d = v.slice(2).replace(/\D/g, '');            // уже есть +7 — берём только номер
    } else {
      d = v.replace(/\D/g, '');
      if (d.length === 11 || (d.length === 1 && /[78]/.test(d))) d = /[78]/.test(d[0]) ? d.slice(1) : d; // 8… / 7… — код страны
      else if (d.length > 10 && /[78]/.test(d[0])) d = d.slice(1);
    }
    d = d.slice(0, 10);
    if (!d) { phone.value = /\d/.test(v) ? '+7' : ''; return; }
    let out = '+7 (' + d.slice(0, 3);
    if (d.length > 3) out += ') ' + d.slice(3, 6);
    if (d.length > 6) out += '-' + d.slice(6, 8);
    if (d.length > 8) out += '-' + d.slice(8, 10);
    phone.value = out;
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = form.elements.name;
    const okName = name.value.trim().length >= 2;
    const okPhone = phone.value.replace(/\D/g, '').length === 11;
    name.classList.toggle('is-invalid', !okName);
    phone.classList.toggle('is-invalid', !okPhone);
    err.hidden = okName && okPhone;
    if (!err.hidden) return;

    sendLead({ plan: $('#modal-plan').textContent, name: name.value.trim(), phone: phone.value });
  });

  /* --- Отправка заявки: почта (Web3Forms) → WhatsApp → звонок --- */
  const cfg = window.SITE_CONFIG || {};
  const submitBtn = $('[type="submit"]', form);
  const showDone = (title, note) => {
    $('#done-title').textContent = title;
    $('#done-note').innerHTML = note;
    form.hidden = true;
    done.hidden = false;
  };
  const CALL = 'Позвоните нам: <a href="tel:+79501612251">+7 (950) 161-22-51</a>';

  async function sendLead(lead) {
    const text = `Заявка с сайта: ${lead.plan}\nИмя: ${lead.name}\nТелефон: ${lead.phone}`;
    if (cfg.web3formsKey) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Отправляем…';
      try {
        const r = await fetch('https://api.web3forms.com/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            access_key: cfg.web3formsKey,
            subject: `Заявка с сайта фитнес клуба LION: ${lead.plan}`,
            from_name: 'Сайт фитнес клуба LION',
            'Что выбрали': lead.plan, 'Имя': lead.name, 'Телефон': lead.phone,
          }),
        });
        const j = await r.json();
        if (!j.success) throw new Error(j.message);
        showDone('Спасибо! Заявка отправлена.', 'Администратор перезвонит в ближайшее время. Не хотите ждать? ' + CALL);
      } catch (e) {
        showDone('Не удалось отправить заявку.', 'Проверьте интернет или запишитесь по телефону. ' + CALL);
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Отправить заявку';
      }
    } else if (cfg.whatsapp) {
      window.open(`https://wa.me/${cfg.whatsapp}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
      showDone('Почти готово!', 'Отправьте сообщение в открывшемся WhatsApp — администратор ответит. Или ' + CALL.toLowerCase());
    } else {
      showDone('Запишитесь по телефону', 'Онлайн-заявки скоро заработают. ' + CALL + ' — запишем сразу.');
    }
  }

  /* --- Кнопки мессенджеров (показываются, если заполнены в config.js) --- */
  $$('[data-wa]').forEach((a) => {
    if (!cfg.whatsapp) return;
    a.href = `https://wa.me/${cfg.whatsapp}`; a.target = '_blank'; a.rel = 'noopener'; a.hidden = false;
  });
  $$('[data-tg]').forEach((a) => {
    if (!cfg.telegram) return;
    a.href = `https://t.me/${cfg.telegram}`; a.target = '_blank'; a.rel = 'noopener'; a.hidden = false;
  });

  /* --- Галерея --- */
  const lb = $('#lightbox');
  $$('.gallery__item').forEach((item) => {
    item.addEventListener('click', () => {
      const img = $('img', item);
      $('#lightbox-img').src = img.src;
      $('#lightbox-img').alt = img.alt;
      $('#lightbox-cap').textContent = item.dataset.caption || '';
      openLayer(lb);
    });
  });

  /* --- Появление блоков --- */
  const revealEls = $$('.section__head, .bento__card, .plan, .extra, .trainer, .gallery__item, .review-src, .faq details, .contacts > *');
  revealEls.forEach((el) => el.classList.add('reveal'));
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); } });
  }, { threshold: 0.12 });
  revealEls.forEach((el) => io.observe(el));

  /* --- Год в подвале --- */
  $$('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });
})();
