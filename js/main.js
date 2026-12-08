(function () {
  'use strict';

  /* ---------- Мобильное меню ---------- */
  var nav = document.querySelector('.nav');
  var toggle = document.querySelector('.nav__toggle');

  function setMenu(open) {
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    var label = toggle.querySelector('.sr-only');
    var tr = window.I18N ? window.I18N.t : function (k) { return k === 'menu.close' ? 'Закрыть меню' : 'Открыть меню'; };
    if (label) label.textContent = tr(open ? 'menu.close' : 'menu.open');
  }

  toggle.addEventListener('click', function () {
    setMenu(!nav.classList.contains('is-open'));
  });

  nav.querySelectorAll('.nav__links a').forEach(function (a) {
    a.addEventListener('click', function () { setMenu(false); });
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') setMenu(false);
  });

  document.addEventListener('click', function (e) {
    if (!nav.contains(e.target)) setMenu(false);
  });

  /* ---------- Логотип: на первый экран ----------
     Срабатывает всегда, в том числе на самом первом экране: раздел «Анимации»
     (в конце файла) ловит событие intro:replay, ставит страницу в начало и
     показывает вступление с маяком заново. Если того раздела нет — плавно наверх. */
  var logo = document.querySelector('[data-to-top]');
  if (logo) {
    logo.addEventListener('click', function (e) {
      e.preventDefault();
      setMenu(false);
      var replay = new CustomEvent('intro:replay', { cancelable: true });
      if (!document.dispatchEvent(replay)) return; // вступление перезапущено
      var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
    });
  }

  /* ---------- Закреплённое меню: уменьшаем при прокрутке ---------- */
  var SCROLL_AT = 40;
  var ticking = false;

  /* Заголовки «О нас», «Собрания», «Трансляция», «Служения», «Контакты», «Пожертвования» плавно исчезают,
     когда уходят вверх под меню. Прозрачность зависит от положения на экране. */
  var fadeTitles = [].slice.call(document.querySelectorAll(
    '#about .title--xl, #meetings .title--xl, #broadcast .title--xl, #ministries .title--xl, ' +
    '#contacts .title--xl, #donate .title--xl'));
  var FADE_FULL = 150; // выше этой линии (от верха окна) заголовок виден полностью
  var FADE_GONE = 70;  // на этой линии он уже исчез

  function updateFades() {
    fadeTitles.forEach(function (el) {
      var top = el.getBoundingClientRect().top;
      var o = Math.min(1, Math.max(0, (top - FADE_GONE) / (FADE_FULL - FADE_GONE)));
      el.style.opacity = o < 1 ? o.toFixed(2) : '';
    });
  }

  function updateNav() {
    nav.classList.toggle('is-scrolled', window.scrollY > SCROLL_AT);
    updateFades();
    ticking = false;
  }

  window.addEventListener('scroll', function () {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(updateNav);
    }
  }, { passive: true });
  window.addEventListener('resize', updateFades);
  updateNav();

  /* ---------- Фон «Наша история» ----------
     В макете тёмная полоса фона приходится на заголовок
     «Социальное служение - наш приоритет!». На узких экранах текст
     переносится по-другому, поэтому сдвигаем фон так, чтобы полоса
     оставалась под этим заголовком. */
  var history = document.querySelector('.history');
  var lead2 = document.querySelector('.history__lead2');
  var BAND_CENTER = 388; // центр заголовка от верха секции в макете, px

  function alignHistoryBg() {
    if (!history || !lead2) return;
    var center = lead2.offsetTop + lead2.offsetHeight / 2;
    var shift = Math.max(0, Math.round(center - BAND_CENTER));
    history.style.setProperty('--bg-shift', shift + 'px');
    /* чёткое фото должно заканчиваться выше заголовка «Собрания» */
    var bg = history.querySelector('.history__bg');
    var sharpH = Math.max(320, history.offsetHeight - (bg ? bg.offsetTop : 0) - 90);
    history.style.setProperty('--sharp-h', sharpH + 'px');
  }

  var raf = 0;
  function schedule() {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(alignHistoryBg);
  }

  window.addEventListener('resize', schedule);
  window.addEventListener('load', alignHistoryBg);
  /* при смене языка меняется высота текста — пересчитываем фон */
  document.addEventListener('langchange', function () {
    setMenu(nav.classList.contains('is-open'));
    schedule();
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(alignHistoryBg);
  alignHistoryBg();

  /* ---------- «Наша история»: сначала чёткое фото, потом размытие и текст ----------
     При каждом появлении раздела полсекунды видно чёткое фото церкви.
     Затем оно размывается, и проявляются заголовки и тексты. */
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var photo = history && history.querySelector('.history__bg-inner img');
  if (history && photo && !calm && 'IntersectionObserver' in window) {
    var sharp = document.createElement('img');
    sharp.className = 'history__sharp';
    sharp.alt = '';
    sharp.setAttribute('aria-hidden', 'true');
    sharp.src = photo.currentSrc || photo.src;
    history.querySelector('.history__bg').appendChild(sharp);
    history.classList.add('is-intro');

    /* Каждый раз, когда раздел снова появляется на экране (листаем вниз или вверх),
       сначала видно чёткое фото, через 0,5 с оно размывается и проявляется текст. */
    var introTimer = 0;
    var enter = new IntersectionObserver(function (entries) {
      var inView = entries.some(function (e) { return e.isIntersecting; });
      clearTimeout(introTimer);
      if (inView && history.classList.contains('is-intro')) {
        introTimer = setTimeout(function () { history.classList.remove('is-intro'); }, 500);
      }
    }, { rootMargin: '0px 0px -40% 0px' });
    enter.observe(history);

    /* когда раздел полностью ушёл с экрана — готовим следующий показ */
    var away = new IntersectionObserver(function (entries) {
      if (entries.some(function (e) { return e.isIntersecting; })) return;
      clearTimeout(introTimer);
      history.classList.add('is-intro');
    });
    away.observe(history);
  }

  /* ---------- Трансляция с YouTube: LIVE или последнее воскресное богослужение ----------
     Какое видео показывать, решает робот GitHub Actions (.github/workflows/youtube.yml):
     он проверяет канал через YouTube Data API и записывает результат в data/broadcast.json.
     Сайт только читает этот файл — без ключа и без расхода квоты — и перечитывает его
     раз в минуту, поэтому плеер сам переключится, когда начнётся или закончится эфир.
     Видео не запускается само: посетитель нажимает Play.
     Если файл недоступен, показывается видео из data-video-id, а если нет и его —
     картинка со ссылкой на канал. */
  var box = document.getElementById('yt-box');
  if (box) {
    var ytStatus = document.getElementById('yt-status');
    var srcUrl = box.getAttribute('data-src') || '';
    var fallbackVid = (box.getAttribute('data-video-id') || '').trim();
    var frame = null, shownVid = '', state = null, blocked = false;
    var isId = function (id) { return /^[\w-]{11}$/.test(id || ''); };

    var setFrameTitle = function () {
      if (frame) frame.title = window.I18N.t(state && state.live ? 'broadcast.playerLive' : 'broadcast.player');
    };

    var showVideo = function (id) {
      if (blocked || !isId(id) || id === shownVid) return; // то же видео — не перезагружаем плеер
      if (frame) frame.remove();
      frame = document.createElement('iframe');
      frame.src = 'https://www.youtube-nocookie.com/embed/' + id + '?rel=0';
      frame.allow = 'accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen';
      frame.allowFullscreen = true;
      frame.loading = 'lazy';
      frame.referrerPolicy = 'strict-origin-when-cross-origin';
      setFrameTitle();
      box.appendChild(frame);
      box.classList.add('has-video');
      shownVid = id;
    };

    /* подпись над видео: «Прямой эфир» или «Последняя трансляция · дата» */
    var renderStatus = function () {
      if (!ytStatus) return;
      var live = state && state.live, rec = state && state.latest;
      if (live && shownVid === live.videoId) {
        ytStatus.textContent = window.I18N.t('broadcast.live');
        ytStatus.className = 'broadcast__status is-live';
        ytStatus.hidden = false;
      } else if (rec && shownVid === rec.videoId) {
        var text = window.I18N.t('broadcast.recorded');
        var d = rec.startedAt ? new Date(rec.startedAt) : null;
        if (d && !isNaN(d)) {
          var locale = { ru: 'ru-RU', lv: 'lv-LV', en: 'en-GB' }[window.I18N.get()] || 'ru-RU';
          try {
            text += ' · ' + d.toLocaleDateString(locale, { day: 'numeric', month: 'long', timeZone: 'Europe/Riga' });
          } catch (e) { /* старый браузер — без даты */ }
        }
        ytStatus.textContent = text;
        ytStatus.className = 'broadcast__status';
        ytStatus.hidden = false;
      } else {
        ytStatus.hidden = true;
      }
    };

    var apply = function () {
      var live = state && state.live, rec = state && state.latest;
      var id = (live && isId(live.videoId)) ? live.videoId
        : (rec && isId(rec.videoId)) ? rec.videoId : fallbackVid;
      showVideo(id);
      setFrameTitle();
      renderStatus();
    };

    var load = function () {
      if (!srcUrl || !window.fetch) return;
      fetch(srcUrl + (srcUrl.indexOf('?') < 0 ? '?' : '&') + 't=' + Date.now(), { cache: 'no-store' })
        .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
        .then(function (data) { state = data; apply(); })
        .catch(function () { /* сеть или файл недоступны — остаётся то, что уже показано */ });
    };

    apply();   // сразу показываем запасное видео, пока читается файл
    load();

    /* перечитываем раз в минуту, пока вкладка открыта и видна */
    setInterval(function () { if (!document.hidden) load(); }, 60000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) load(); });
    document.addEventListener('langchange', function () { setFrameTitle(); renderStatus(); });

    /* если встраивание заблокировано (например, в окне предпросмотра), остаётся картинка со ссылкой */
    document.addEventListener('securitypolicyviolation', function (e) {
      if (/youtube/.test(e.blockedURI || '') && frame) {
        blocked = true;
        frame.remove();
        frame = null; shownVid = '';
        box.classList.remove('has-video');
        renderStatus();
      }
    });
  }

  /* ---------- Форма обратной связи ----------
     Если в data-endpoint указан адрес сервиса форм (например Formspree),
     сообщение уходит туда. Если адрес пустой, форма показывает подсказку. */
  var form = document.getElementById('contact-form');
  if (form) {
    var statusEl = form.querySelector('.cform__status');
    var btn = form.querySelector('.cform__btn');
    var lastKey = '';

    function say(key, kind) {
      lastKey = key;
      statusEl.textContent = window.I18N.t(key);
      statusEl.className = 'cform__status' + (kind ? ' is-' + kind : '');
    }
    document.addEventListener('langchange', function () {
      if (lastKey) statusEl.textContent = window.I18N.t(lastKey);
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (form.elements._gotcha && form.elements._gotcha.value) return; // бот

      var name = form.elements.name.value.trim();
      var email = form.elements.email.value.trim();
      var message = form.elements.message.value.trim();
      var okEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
      if (!name || !message || !okEmail) { say('form.invalid', 'error'); return; }

      var endpoint = (form.getAttribute('data-endpoint') || '').trim();
      if (!/^https:\/\//.test(endpoint) || !window.fetch) { say('form.demo', 'info'); return; }
      if (btn.disabled) return; // уже отправляем

      /* язык, на котором написано сообщение, — чтобы было видно в письме */
      var langField = form.elements._language;
      if (langField && window.I18N) langField.value = window.I18N.get();

      btn.disabled = true;
      form.setAttribute('aria-busy', 'true');
      say('form.sending', 'info');

      /* если сервер не ответил за 20 секунд — показываем ошибку */
      var ctrl = window.AbortController ? new AbortController() : null;
      var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 20000);

      fetch(endpoint, {
        method: 'POST',
        headers: { 'Accept': 'application/json' },
        body: new FormData(form),
        signal: ctrl ? ctrl.signal : undefined
      }).then(function (r) {
        /* Formspree отвечает JSON: { ok: true } или { errors: [...] } */
        return r.json().catch(function () { return {}; }).then(function (data) {
          if (!r.ok || (data && data.errors)) {
            var err = new Error('HTTP ' + r.status);
            err.details = data && data.errors;
            throw err;
          }
        });
      }).then(function () {
        form.reset();
        say('form.ok', 'ok');
      }).catch(function (err) {
        if (window.console && err) console.warn('Форма не отправлена:', err.message, err.details || '');
        say(navigator.onLine === false ? 'form.offline' : 'form.error', 'error');
      }).then(function () {
        clearTimeout(timer);
        btn.disabled = false;
        form.removeAttribute('aria-busy');
      });
    });
  }

  /* ---------- Пожертвования: кнопки «Скопировать реквизиты» ----------
     Копируются реквизиты только своей карточки, подписи — на текущем языке сайта:
       Маяк Надежды
       Получатель: …
       Банк: …
       IBAN: LV49HABA0551059126455   (без пробелов — из data-copy) */
  var donateStatus = document.getElementById('donate-status');
  var tr = function (k) { return window.I18N ? window.I18N.t(k) : k; };

  function cardText(card) {
    var lines = [card.querySelector('.req__name').textContent.trim()];
    card.querySelectorAll('.req__row').forEach(function (row) {
      var dd = row.querySelector('dd');
      lines.push(row.querySelector('dt').textContent.trim() + ': ' + (dd.getAttribute('data-copy') || dd.textContent.trim()));
    });
    return lines.join('\n');
  }

  // Запасной способ для старых браузеров и страниц без HTTPS
  function legacyCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;';
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, text.length);
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).catch(function () {
        if (!legacyCopy(text)) throw new Error('copy failed');
      });
    }
    return legacyCopy(text) ? Promise.resolve() : Promise.reject(new Error('copy failed'));
  }

  function selectDetails(card) {
    var sel = window.getSelection && window.getSelection();
    if (!sel) return;
    var range = document.createRange();
    range.selectNodeContents(card.querySelector('.req__list'));
    sel.removeAllRanges();
    sel.addRange(range);
  }

  document.querySelectorAll('.req__copy').forEach(function (btn) {
    var card = btn.closest('.req');
    var timer;
    btn.addEventListener('click', function () {
      copyText(cardText(card)).then(function () {
        document.querySelectorAll('.req__copy.is-copied').forEach(function (b) { if (b !== btn) b.classList.remove('is-copied'); });
        btn.classList.add('is-copied');
        if (donateStatus) donateStatus.textContent = tr('donate.copied');
        clearTimeout(timer);
        timer = setTimeout(function () {
          btn.classList.remove('is-copied');
          if (donateStatus) donateStatus.textContent = '';
        }, 2200);
      }).catch(function () {
        // Не получилось — выделяем реквизиты, чтобы их можно было скопировать вручную
        selectDetails(card);
        if (donateStatus) donateStatus.textContent = tr('donate.copyFail');
        window.alert(tr('donate.copyFail'));
      });
    });
  });
})();

/* =====================================================================
   Анимации: луч маяка на первом экране и появление блоков при прокрутке.
   Оформление — в конце css/style.css (тот же раздел «Анимации»).
   Если анимации отключены (prefers-reduced-motion) или этот код не
   загрузился, всё содержимое видно сразу: скрывает блоки только он сам.
   ===================================================================== */
(function () {
  'use strict';

  var root = document.documentElement;
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hero = document.querySelector('.hero');
  var heroImg = hero && hero.querySelector('.hero__media img');
  var title = hero && hero.querySelector('.hero__title');

  var INTRO_MS = 2300;              // = задержка .hero__title и .nav в css: тогда они начинают проявляться
  var TURN_MS = 2600;               // = первый оборот луча (beam-right 2.6s)
  var LAMP_X = .4883, LAMP_Y = .26; // фонарь на assets/hero-nobeam.webp (2000×1493): x = 977, y = 388

  var t0 = performance.now();
  var titleAnim = title && title.getAnimations ? title.getAnimations()[0] : null;
  function elapsed() {
    return titleAnim && titleAnim.currentTime != null ? titleAnim.currentTime : performance.now() - t0;
  }

  /* ---------- Вступление: показывать или сразу пропустить ----------
     Пропускаем, если: пришли с другой страницы этого же сайта (смена языка, 404),
     открыли ссылку на раздел (#contacts) или страница уже прокручена. */
  var introPlaying = !calm;

  function sameSite() {
    try { return !!document.referrer && new URL(document.referrer).origin === location.origin; }
    catch (e) { return false; }
  }
  var navEntry = performance.getEntriesByType ? performance.getEntriesByType('navigation')[0] : null;
  var reload = navEntry && navEntry.type === 'reload';
  var skipAtStart = introPlaying && (location.hash.length > 1 || window.scrollY > 0 || (sameSite() && !reload));

  function endIntro(skip) {
    if (!introPlaying) return;
    introPlaying = false;
    clearTimeout(introTimer);
    INTERRUPT.forEach(function (t) { window.removeEventListener(t, interrupt, true); });
    /* если надпись уже начала проявляться — даём ей спокойно закончить */
    if (skip && elapsed() < INTRO_MS) root.classList.add('intro-skip');
  }

  /* посетитель начал пользоваться страницей — не заставляем его ждать */
  var INTERRUPT = ['wheel', 'touchmove', 'keydown', 'pointerdown', 'scroll'];
  function interrupt() { endIntro(true); }

  var introTimer = 0;
  if (skipAtStart) {
    root.classList.add('intro-skip');
    introPlaying = false;
  } else if (introPlaying) {
    introTimer = setTimeout(function () { endIntro(false); }, Math.max(0, INTRO_MS - elapsed()));
    INTERRUPT.forEach(function (t) { window.addEventListener(t, interrupt, { capture: true, passive: true }); });
  }

  /* ---------- Луч маяка ----------
     На первом экране стоит копия фото без нарисованного луча (assets/hero-nobeam.webp),
     весь свет даёт этот вращающийся луч. При уменьшенном движении он не вращается:
     стоит неподвижно вправо, как было на исходной фотографии (см. css). */
  if (hero && heroImg) {
    var beam = document.createElement('div');
    beam.className = 'hero__beam';
    beam.setAttribute('aria-hidden', 'true');
    beam.innerHTML = '<span class="hero__beam-arm"></span><span class="hero__beam-arm hero__beam-arm--left"></span>' +
      '<span class="hero__beam-glow"></span>';
    hero.insertBefore(beam, title);

    /* Сам луч: тёплый мягкий конус, ярче у фонаря и гаснет к концу.
       Рисуется один раз (512×460, несколько миллисекунд) и дальше только
       масштабируется видеокартой. */
    var paintBeam = function (arms) {
      var W = 512, H = 460, c = document.createElement('canvas');
      if (!c.getContext) return;
      c.width = W; c.height = H;
      var ctx = c.getContext('2d'), img = ctx.createImageData(W, H), d = img.data;
      var smooth = function (e0, e1, v) { v = Math.min(1, Math.max(0, (v - e0) / (e1 - e0))); return v * v * (3 - 2 * v); };
      for (var y = 0; y < H; y++) {
        for (var x = 0; x < W; x++) {
          var dx = x + .5, dy = y + .5 - H / 2, r = dx / W;
          /* вершина конуса чуть позади фонаря: у источника луч уже шириной с линзу */
          var ang = Math.atan2(dy, dx + W * .05);
          /* широкий мягкий поток света (~±12°) со слабым ядром; гаснет плавно, почти до конца */
          var cone = Math.exp(-Math.pow(ang / .2, 2)) + .3 * Math.exp(-Math.pow(ang / .07, 2));
          var along = smooth(0, .02, r) * Math.pow(1 - r, 1.05) * (1 - smooth(.72, 1, r));
          var i = (y * W + x) * 4;
          d[i] = 255; d[i + 1] = 238; d[i + 2] = 208;
          d[i + 3] = Math.min(255, Math.round(cone * along * .72 * 255));
        }
      }
      ctx.putImageData(img, 0, 0);
      try {
        var url = 'url(' + c.toDataURL('image/png') + ')';
        [].forEach.call(arms, function (arm) { arm.style.backgroundImage = url; });
      } catch (e) { /* без луча */ }
    };
    paintBeam(beam.querySelectorAll('.hero__beam-arm'));

    /* фото растянуто через object-fit: cover — пересчитываем, где фонарь на экране */
    var placeBeam = function () {
      var nw = heroImg.naturalWidth || 2000, nh = heroImg.naturalHeight || 1493;
      var hr = hero.getBoundingClientRect(), r = heroImg.getBoundingClientRect();
      if (!r.width || !r.height) return;
      var s = Math.max(r.width / nw, r.height / nh);
      var x = r.left - hr.left + (r.width - nw * s) / 2 + LAMP_X * nw * s;
      var y = r.top - hr.top + (r.height - nh * s) / 2 + LAMP_Y * nh * s;
      beam.style.setProperty('--lx', x.toFixed(1) + 'px');
      beam.style.setProperty('--ly', y.toFixed(1) + 'px');
      /* длина — почти на всю ширину сцены: свет доходит до краёв экрана */
      beam.style.setProperty('--bl', Math.round(Math.max(440, hr.width * .9)) + 'px');
      beam.style.setProperty('--gr', Math.round(Math.max(40, nw * s * .06)) + 'px');
    };
    placeBeam();

    var beamRaf = 0;
    window.addEventListener('resize', function () {
      cancelAnimationFrame(beamRaf);
      beamRaf = requestAnimationFrame(placeBeam);
    });

    /* луч идёт в такт с надписью; при пропуске вступления — сразу спокойное вращение */
    if (beam.getAnimations && !calm) {
      var at = skipAtStart ? TURN_MS : elapsed();
      beam.getAnimations({ subtree: true }).forEach(function (a) { a.currentTime = at; });
    }

    /* луч включается, когда загрузилось фото, — не светим на пустой фон */
    var lightUp = function () {
      placeBeam();
      requestAnimationFrame(function () { beam.classList.add('is-on'); });
    };
    if (heroImg.complete && heroImg.naturalWidth) lightUp();
    else heroImg.addEventListener('load', lightUp);

    /* первый экран ушёл из вида — луч стоит и не тратит батарею */
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        beam.classList.toggle('is-paused', !entries[entries.length - 1].isIntersecting);
      }).observe(hero);
    }
  }

  /* ---------- Логотип: первый экран и вступление заново ----------
     Без перезагрузки: страница мгновенно встаёт в начало, а надпись, меню,
     «О нас» (если виден под маяком) и луч начинают свои анимации с нуля.
     Язык не меняется — остаёмся на той же странице; #раздел из адреса убираем. */
  function restartAnimation(el) {
    if (!el) return;
    el.style.animation = 'none';
    void el.offsetWidth; // применить «без анимации», чтобы следующая пошла с начала
    el.style.animation = '';
  }

  document.addEventListener('intro:replay', function (e) {
    e.preventDefault();
    if (location.hash && history.replaceState) history.replaceState(null, '', location.pathname + location.search);
    root.style.scrollBehavior = 'auto'; // мгновенно, без долгой плавной прокрутки
    window.scrollTo(0, 0);
    root.style.scrollBehavior = '';
    if (calm) return; // уменьшенное движение: просто наверх, без вступления

    /* после нажатия мышью или пальцем фокус с логотипа снимаем, иначе меню
       осталось бы видимым (.nav:focus-within); с клавиатуры — оставляем */
    var act = document.activeElement;
    if (act && act !== document.body && act.closest && act.closest('.nav')) {
      try { if (!act.matches(':focus-visible')) act.blur(); } catch (err) { /* старый браузер */ }
    }

    endIntro(false);
    root.classList.remove('intro-skip');
    [title, document.querySelector('.nav'), document.querySelector('.about')].forEach(restartAnimation);
    if (beam) [].forEach.call(beam.children, restartAnimation);

    titleAnim = title && title.getAnimations ? title.getAnimations()[0] : null;
    t0 = performance.now();
    introPlaying = true;
    introTimer = setTimeout(function () { endIntro(false); }, INTRO_MS);
    /* собственную прокрутку наверх не считаем действием посетителя */
    setTimeout(function () {
      if (introPlaying) INTERRUPT.forEach(function (t) { window.addEventListener(t, interrupt, { capture: true, passive: true }); });
    }, 300);
  });

  /* ---------- Появление блоков при прокрутке ----------
     Только заметные смысловые блоки. «Наша история» уже появляется по-своему
     (чёткое фото → размытие → текст), её здесь нет. Заголовки разделов тоже
     не трогаем: они плавно уходят под меню (см. выше).
     Повторно: блок, который полностью ушёл за край экрана (вверх или вниз),
     незаметно прячется и снова проявляется, когда к нему вернулись. Прячем,
     как только блок целиком ушёл за край, а показываем, когда он вошёл в экран
     на 8% его высоты сверху или снизу, — между этими линиями запас, поэтому на
     границе ничего не мигает. Прятать сразу за краем важно для плашек «О нас»:
     они стоят прямо под первым экраном, и при возврате к маяку далеко не уходят. */
  /* «О нас» — обе плашки целиком (фото пасторов и описание церкви), каждая сама по себе */
  var TARGETS = '.pastors, .about__card, .wk, .shofar, .broadcast__media, .ministry, .contact, ' +
    '.contacts__map, .cform, .req, .donate__thanks';
  var SHOW_MS = 1400;  // первое появление: дольше самого долгого перехода (1,2 с)
  var AGAIN_MS = 900;  // повторное (быстрее, см. .rv--again в css)

  function show(el, delay) {
    if (!el.classList.contains('rv') || el.classList.contains('is-in')) return;
    clearTimeout(el._rvTimer);
    el.style.setProperty('--rv-d', (delay || 0) + 's');
    el.classList.add('is-in');
    /* доехал — снимаем классы: дальше у блока его обычные стили и ховеры */
    el._rvTimer = setTimeout(function () {
      el.classList.remove('rv', 'rv--again', 'is-in');
      el.style.removeProperty('--rv-d');
      el.style.removeProperty('--rv-y');
    }, (delay || 0) * 1000 + (el.classList.contains('rv--again') ? AGAIN_MS : SHOW_MS));
  }

  /* блок за экраном: мгновенно (без перехода) возвращаем в исходное положение.
     Ушёл вверх — при возврате выйдет сверху, ушёл вниз — снизу */
  function hide(el, above) {
    clearTimeout(el._rvTimer);
    el.classList.add('rv-snap');
    el.classList.remove('is-in');
    el.classList.add('rv', 'rv--again');
    el.style.setProperty('--rv-y', above ? '-28px' : '28px');
    el.style.removeProperty('--rv-d');
    void el.offsetWidth; // применить без перехода
    el.classList.remove('rv-snap');
  }

  if (calm || !('IntersectionObserver' in window)) return;

  var io = new IntersectionObserver(function (entries) {
    var shown = entries.filter(function (e) { return e.isIntersecting; })
      .sort(function (a, b) { return a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left; });
    /* несколько карточек сразу — лёгкой волной, не дольше полсекунды */
    shown.forEach(function (e, i) { show(e.target, Math.min(i, 5) * .12); });
  }, { rootMargin: '-8% 0px -8% 0px' });

  /* «ушёл совсем»: целиком за верхним или нижним краем экрана */
  var away = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) return;
      var r = e.boundingClientRect;
      if (!r.width && !r.height) return; // скрыт (display: none) — не трогаем
      hide(e.target, r.bottom <= 0);
    });
  });

  var vh = window.innerHeight;
  [].forEach.call(document.querySelectorAll(TARGETS), function (el) {
    var r = el.getBoundingClientRect();
    /* виден с первого экрана — сейчас не трогаем. «О нас» под маяком на телефонах и
       высоких экранах (вместе с плашками) ждёт конца вступления средствами CSS (см. .about в css):
       скрипт приходит уже после первой отрисовки, и блок успевал мелькнуть
       и заметно погаснуть. Повторно он появляется как все, когда уйдёт за экран */
    if (!(r.top < vh && r.bottom > 0)) el.classList.add('rv');
    io.observe(el);
    away.observe(el);
  });
})();

/* =====================================================================
   Переход к разделам: короткое мягкое затемнение вместо долгой прокрутки.
   Пункт меню (или любая ссылка #раздел внутри страницы) → страница чуть
   темнеет (~0,2 с) → мгновенно встаёт на раздел → затемнение уходит
   (~0,4 с), и раздел проявляется; блоки внутри появляются как обычно.
   Меню остаётся над затемнением — видно, что сайт не перезагружается.
   Адрес (#раздел), история «Назад/Вперёд» и смена языка с сохранением
   раздела работают как раньше: переход идёт через обычный location.hash.
   Не трогает: логотип (у него своё вступление), внешние ссылки, телефон,
   почту, клики с Cmd/Ctrl/Shift. При уменьшенном движении или без JS —
   обычный мгновенный переход браузера. Оформление — в конце css/style.css
   («Переход к разделам»); этот блок можно удалить целиком.
   ===================================================================== */
(function () {
  'use strict';

  var root = document.documentElement;
  var main = document.querySelector('main');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
  if (!main || !document.addEventListener) return;

  var DARKEN_MS = 200; // = transition .jump-veil.is-on в css
  var veil = document.createElement('div');
  veil.className = 'jump-veil';
  veil.setAttribute('aria-hidden', 'true');
  document.body.appendChild(veil);

  var pending = null; // куда идём: последнее нажатие побеждает
  var timer = 0;

  function sectionFor(a) {
    if (a.hasAttribute('data-to-top')) return null;
    var href = a.getAttribute('href') || '';
    if (href.length < 2 || href.charAt(0) !== '#') return null;
    var el;
    try { el = document.getElementById(decodeURIComponent(href.slice(1))); } catch (e) { return null; }
    return el && main.contains(el) ? el : null;
  }

  function jump() {
    timer = 0;
    var p = pending;
    pending = null;
    if (!p) return;
    /* на мгновение без плавной прокрутки: страница встаёт на место, пока она затемнена */
    root.style.scrollBehavior = 'auto';
    if (location.hash !== p.hash) location.hash = p.hash; // запись в истории, :target, фокус для клавиатуры — как у браузера
    /* браузер целится в блок с учётом его сдвига: «О нас» до первого появления
       ещё опущен анимацией (.rv), и страница вставала бы выше. Ставим точно
       по настоящему месту раздела, с тем же отступом под меню (scroll-padding-top) */
    var y = 0;
    for (var n = p.el; n; n = n.offsetParent) y += n.offsetTop;
    y -= parseFloat(getComputedStyle(root).scrollPaddingTop) || 0;
    window.scrollTo(0, Math.max(0, Math.min(y, root.scrollHeight - window.innerHeight)));
    requestAnimationFrame(function () {
      root.style.scrollBehavior = '';
      veil.classList.remove('is-on'); // раздел проявляется
    });
  }

  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (reduce && reduce.matches) return;
    var a = e.target.closest ? e.target.closest('a[href^="#"]') : null;
    var el = a && sectionFor(a);
    if (!el) return;
    e.preventDefault();
    pending = { el: el, hash: a.getAttribute('href') };
    /* уже темнеем — просто меняем цель, второй раз не запускаем */
    if (timer) return;
    veil.classList.add('is-on');
    timer = setTimeout(jump, DARKEN_MS);
  });

  /* логотип перезапускает вступление — затемнение, если было, убираем */
  document.addEventListener('intro:replay', function () {
    clearTimeout(timer);
    timer = 0;
    pending = null;
    veil.classList.remove('is-on');
  });
})();
