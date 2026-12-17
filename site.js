'use strict';

(() => {
  const $ = id => document.getElementById(id);
  const root = document.documentElement;
  const pick = (fr, en) => (root.lang === 'fr' ? fr : en);
  const icon = name =>
    '<svg class="i" aria-hidden="true" viewBox="0 0 24 24"><use href="#i-' + name + '"/></svg>';

  const storageGet = key => {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  };

  const storageSet = (key, value) => {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // Ignore storage access errors in private browsing or restricted contexts.
    }
  };

  function applyLabel(el) {
    if (!el || !el.dataset.label) return;
    const parts = el.dataset.label.split('|');
    const text = pick(parts[0], parts[1] || parts[0]);
    el.setAttribute('aria-label', text);
    if (el.tagName !== 'SECTION' && el.tagName !== 'NAV') {
      el.title = text;
    }
  }

  function setLocalizedLabel(el, fr, en) {
    if (!el) return;
    el.dataset.label = fr + '|' + en;
    applyLabel(el);
  }

  const navLinks = $('navlinks');
  const menuBtn = $('menu');
  const langBtn = $('lang');
  const themeBtn = $('theme');

  function setMenu(open) {
    if (!navLinks || !menuBtn) return;
    navLinks.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
  }

  if (menuBtn && navLinks) {
    menuBtn.setAttribute('aria-controls', 'navlinks');
    menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn.addEventListener('click', () => {
      const opening = !navLinks.classList.contains('open');
      setMenu(opening);
      if (opening && navLinks.firstElementChild) {
        navLinks.firstElementChild.focus();
      }
    });
    document.addEventListener('click', event => {
      if (!event.target.closest('#menu') && !event.target.closest('#navlinks')) {
        setMenu(false);
      }
    });
  }

  function applyTheme(dark, persist = false) {
    root.dataset.theme = dark ? 'dark' : 'light';
    if (themeBtn) {
      themeBtn.innerHTML = icon(dark ? 'sun' : 'moon');
      if (dark) {
        setLocalizedLabel(themeBtn, 'Mode clair', 'Light mode');
      } else {
        setLocalizedLabel(themeBtn, 'Mode sombre', 'Dark mode');
      }
    }
    if (persist) {
      storageSet('diskdock-theme', dark ? 'dark' : 'light');
    }
  }

  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      applyTheme(root.dataset.theme !== 'dark', true);
    });
  }

  const skipLink = document.querySelector('.skip');
  if (skipLink) {
    skipLink.addEventListener('click', event => {
      const main = $('content');
      if (main) {
        event.preventDefault();
        main.focus();
      }
    });
  }

  const pageType = document.body.dataset.page || 'inner';

  function updateDocumentTitle() {
    const bodyTitleFr = document.body.dataset.titleFr;
    const bodyTitleEn = document.body.dataset.titleEn;
    if (pageType === 'home') {
      const activeView = document.querySelector('[data-view]:not([hidden])');
      if (activeView && activeView.dataset.view === 'appli') {
        document.title = 'DiskDock | ' + pick("L'app sur iPhone et iPad", 'DiskDock for iPhone and iPad');
        return;
      }
    }
    if (bodyTitleFr && bodyTitleEn) {
      document.title = pick(bodyTitleFr, bodyTitleEn);
    }
  }

  let onLanguageChanged = () => {};

  function applyLanguage(lang, persist = false) {
    const normalized = lang === 'en' ? 'en' : 'fr';
    root.lang = normalized;
    if (persist) {
      storageSet('diskdock-lang', normalized);
    }
    for (const el of document.querySelectorAll('[data-label]')) {
      applyLabel(el);
    }
    for (const img of document.querySelectorAll('img[data-alt]')) {
      const parts = img.dataset.alt.split('|');
      img.alt = pick(parts[0], parts[1] || parts[0]);
    }
    if (langBtn) {
      // Action label explicitly describes switching to the other language.
      setLocalizedLabel(langBtn, 'Switch to English', 'Passer en français');
    }
    const searchInput = $('search');
    if (searchInput) {
      searchInput.placeholder = searchInput.getAttribute('aria-label') || '';
    }
    updateDocumentTitle();
    onLanguageChanged();
  }

  if (langBtn) {
    langBtn.addEventListener('click', () => {
      applyLanguage(pick('en', 'fr'), true);
    });
  }

  function detectInitialLang() {
    try {
      const params = new URLSearchParams(window.location.search);
      const queryLang = params.get('lang');
      if (queryLang === 'en' || queryLang === 'fr') return queryLang;
    } catch {
      // Ignore malformed URLs.
    }
    const saved = storageGet('diskdock-lang');
    if (saved === 'en' || saved === 'fr') return saved;
    const browserLang = (navigator.language || '').toLowerCase();
    if (browserLang.startsWith('en')) return 'en';
    return 'fr';
  }

  function detectInitialTheme() {
    const saved = storageGet('diskdock-theme');
    if (saved === 'dark') return true;
    if (saved === 'light') return false;
    return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  }

  function openTargetDetailsFromHash() {
    const hash = window.location.hash.slice(1);
    if (!hash) return;
    const target = $(hash);
    if (target && target.tagName === 'DETAILS') {
      target.open = true;
      const summary = target.querySelector('summary');
      if (summary) summary.focus({ preventScroll: true });
      target.scrollIntoView();
    }
  }

  // Interactive demo & home page logic (runs only on index.html)
  if (pageType === 'home') {
    const thumbSrc = id => 'assets/photos/photo' + id + '-thumb.jpg';
    const fullSrc = id => 'assets/photos/photo' + id + '.jpg';
    const imageThumb = id =>
      '<img alt="" draggable="false" loading="lazy" decoding="async" src="' + thumbSrc(id) + '">';
    const imageFull = id =>
      '<img alt="" draggable="false" decoding="async" src="' + fullSrc(id) + '">';

    const samples = [
      ['work', 'root', 'folder', 'Projets', 'Projects'],
      ['trip', 'root', 'folder', 'Voyage à Kyoto', 'Kyoto trip'],
      ['pier', 'root', 'img', 'Ponton.jpg', 'Pier.jpg', '3.2', 0],
      ['book', 'root', 'pdf', 'Atlas.pdf', 'Atlas.pdf', '1.8', 3],
      ['tape', 'root', 'sound', 'Studio 04.m4a', 'Studio 04.m4a', '0:16'],
      ['flower', 'root', 'img', 'Dahlia.jpg', 'Dahlia.jpg', '2.1', 20],
      ['ideas', 'root', 'text', 'Idées.txt', 'Ideas.txt', '4'],
      ['sea', 'root', 'img', 'Rivage.jpg', 'Shore.jpg', '3.6', 19],
      ['water', 'work', 'img', 'Vague.jpg', 'Wave.jpg', '4.1', 11],
      ['ridge', 'work', 'img', 'Nuit.jpg', 'Night.jpg', '5.2', 6],
      ['lake', 'work', 'img', 'Lac Moraine.jpg', 'Moraine Lake.jpg', '4.7', 12],
      ['boat', 'work', 'img', 'Barque.jpg', 'Boat.jpg', '2.8', 17],
      ['tickets', 'trip', 'pdf', 'Billets.pdf', 'Tickets.pdf', '0.4', 14],
      ['hotel', 'trip', 'pdf', 'Réservation.pdf', 'Booking.pdf', '0.2', 9],
      ['pics', 'trip', 'folder', 'Photos', 'Photos'],
      ['kyoto', 'pics', 'img', 'Kyoto.jpg', 'Kyoto.jpg', '3.8', 14],
      ['sakura', 'pics', 'img', 'Sakura.jpg', 'Sakura.jpg', '2.7', 9],
      ['blue', 'work', 'img', 'Lagune.jpg', 'Lagoon.jpg', '2.9', 3]
    ];

    const initialFiles = () =>
      samples.map(([id, parent, type, fr, en, size, photo]) => ({
        id,
        parent,
        type,
        fr,
        en,
        size,
        photo,
        fav: ['book', 'kyoto'].includes(id),
        saved: id === 'tickets'
      }));

    let files = initialFiles();
    let recents = ['book', 'pier', 'tickets', 'tape', 'sea'];
    let folder = 'root';
    let query = '';
    let cover = 12;
    let asList = false;
    let serial = 0;

    const item = id => files.find(f => f.id === id);
    const nameOf = f => pick(f.fr, f.en);
    const children = id => files.filter(f => f.parent === id);
    const countOf = n =>
      n + pick(n === 1 ? ' élément' : ' éléments', n === 1 ? ' item' : ' items');

    function info(f) {
      if (f.type === 'folder') return countOf(children(f.id).length);
      if (f.type === 'sound') return f.size;
      if (f.type === 'text') return f.size + pick(' Ko', ' KB');
      return pick(f.size.replace('.', ',') + ' Mo', f.size + ' MB');
    }

    function artwork(f) {
      if (f.type === 'folder') {
        const stack =
          f.id === 'trip'
            ? '<img class="folderpic" alt="" loading="lazy" decoding="async" src="' +
              thumbSrc(9) +
              '"><img class="folderpic" alt="" loading="lazy" decoding="async" src="' +
              thumbSrc(14) +
              '">'
            : '';
        return '<svg viewBox="0 0 128 106" aria-hidden="true"><use href="#folder-art"/></svg>' + stack;
      }
      if (f.type === 'pdf') {
        const badgeName = { book: 'Atlas', hotel: 'Stay', tickets: 'Rail' }[f.id] || 'PDF';
        return '<span class="cover"><em>' + badgeName + '</em>' + imageThumb(f.photo) + '</span>';
      }
      if (f.type === 'sound') return '<span class="vinyl"><em></em></span>';
      if (f.type === 'text') return '<span class="memo"></span>';
      return imageThumb(f.photo);
    }

    const category = id => document.querySelector('[data-cat="' + id + '"]');
    const browser = document.querySelector('.explorer');
    const mobile = {
      get matches() {
        return !!getComputedStyle(browser).getPropertyValue('--compact').trim();
      }
    };
    const modal = $('dialog');
    const panel = $('panel');
    let toastTimer;

    function announce(message) {
      const note = document.querySelector('.notice');
      if (!note) return;
      note.textContent = message;
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {
        note.textContent = '';
      }, 2600);
    }

    function setViewMode() {
      $('box').classList.toggle('list', asList);
      $('grid').setAttribute('aria-pressed', String(!asList));
      $('list').setAttribute('aria-pressed', String(asList));
    }

    const normalize = text =>
      text
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim();

    function matches() {
      if (query) return files.filter(f => normalize(nameOf(f)).includes(normalize(query)));
      if (folder === 'recent') return recents.map(item).filter(Boolean);
      if (folder === 'offline') return files.filter(f => f.saved);
      if (folder === 'favorites') return files.filter(f => f.fav);
      if (folder === 'photos') return files.filter(f => f.type === 'img');
      if (folder === 'docs') return files.filter(f => ['text', 'pdf'].includes(f.type));
      if (folder === 'songs') return files.filter(f => f.type === 'sound');
      return children(folder);
    }

    function tile(f) {
      const node = document.createElement('button');
      node.type = 'button';
      node.className = 'tile';
      node.dataset.id = f.id;
      node.title = nameOf(f);
      if (f.type === 'folder') {
        node.setAttribute('aria-label', pick('Dossier ', 'Folder ') + nameOf(f) + ', ' + info(f));
      } else if (f.saved) {
        node.setAttribute(
          'aria-label',
          nameOf(f) + ', ' + info(f) + pick(', hors ligne', ', offline')
        );
      }
      const badge = f.saved ? '<span class="badge">' + icon('down') + '</span>' : '';
      node.innerHTML =
        '<span class="art" aria-hidden="true">' + artwork(f) + badge + '</span><b></b><small></small>';
      node.querySelector('b').textContent = nameOf(f);
      node.querySelector('small').textContent = info(f);
      node.addEventListener('click', () => openItem(f));

      if (f.type !== 'folder') {
        node.draggable = true;
        node.addEventListener('dragstart', event => {
          event.dataTransfer.setData('application/x-diskdock-sample', f.id);
        });
      } else {
        node.addEventListener('dragover', event => {
          if (!event.dataTransfer.types.includes('application/x-diskdock-sample')) return;
          event.preventDefault();
          node.classList.add('dragged-over');
        });
        node.addEventListener('dragleave', () => node.classList.remove('dragged-over'));
        node.addEventListener('drop', event => {
          event.preventDefault();
          node.classList.remove('dragged-over');
          const chosen = item(event.dataTransfer.getData('application/x-diskdock-sample'));
          if (chosen && chosen.type !== 'folder') move(chosen, f.id);
        });
      }
      return node;
    }

    function draw() {
      const view = matches();
      for (const entry of document.querySelectorAll('[data-cat]')) {
        if (entry.dataset.cat === folder && !query) {
          entry.setAttribute('aria-current', 'location');
        } else {
          entry.removeAttribute('aria-current');
        }
      }
      const activeFolder = item(folder);
      const catEl = category(folder);
      $('heading').textContent = query
        ? pick('Recherche', 'Search')
        : activeFolder
          ? nameOf(activeFolder)
          : catEl
            ? catEl.querySelector('[lang="' + root.lang + '"]').textContent
            : '';
      $('back').hidden = !activeFolder || !!query;
      $('create').hidden = !!query || (folder !== 'root' && !activeFolder);
      $('files').replaceChildren(...view.map(tile));
      if (!view.length) {
        const empty = document.createElement('p');
        empty.className = 'empty';
        empty.textContent = query
          ? pick('Aucun résultat', 'No results')
          : pick('Aucun élément', 'No items');
        $('files').append(empty);
      }
      $('count').textContent = countOf(view.length);
      $('box').scrollTop = 0;
      setViewMode();
    }

    function setBackground(id) {
      const current = document.querySelector('.landscape .active');
      if (current) current.classList.remove('active');
      const nextImg = $('photo' + id);
      if (nextImg) {
        if (!nextImg.getAttribute('src') && nextImg.dataset.src) {
          nextImg.setAttribute('src', nextImg.dataset.src);
        }
        nextImg.classList.add('active');
      }
      cover = id;
      const match = files.find(f => f.photo === id && f.type === 'img');
      if (match) $('wallname').textContent = nameOf(match);
    }

    function sidebar(show) {
      browser.classList.toggle('opened', mobile.matches && show);
      browser.classList.toggle('collapsed', !mobile.matches && !show);
      $('work').inert = mobile.matches && show;
      $('show').setAttribute('aria-expanded', String(show));
    }

    let wasCompact = mobile.matches;
    if (window.ResizeObserver) {
      const layoutObserver = new ResizeObserver(() => {
        if (mobile.matches !== wasCompact) {
          wasCompact = mobile.matches;
          sidebar(!wasCompact);
          setMenu(false);
        }
      });
      layoutObserver.observe($('show'));
      layoutObserver.observe(document.body);
    }

    $('show').addEventListener('click', () => {
      sidebar(true);
      $('hide').focus();
    });
    $('hide').addEventListener('click', () => {
      sidebar(false);
      $('show').focus();
    });
    browser.addEventListener('click', event => {
      if (mobile.matches && browser.classList.contains('opened') && event.target === browser) {
        sidebar(false);
      }
    });

    function setSearch(enabled) {
      $('find').hidden = !enabled;
      $('searchBtn').setAttribute('aria-expanded', String(enabled));
      if (enabled) {
        $('search').focus();
      } else {
        $('search').value = '';
        query = '';
      }
    }

    function go(id) {
      sidebar(!mobile.matches && !browser.classList.contains('collapsed'));
      setSearch(false);
      folder = id;
      draw();
      $('heading').focus({ preventScroll: true });
    }

    for (const button of document.querySelectorAll('[data-cat]')) {
      button.addEventListener('click', () => go(button.dataset.cat));
    }
    $('back').addEventListener('click', () => go(item(folder)?.parent || 'root'));
    $('searchBtn').addEventListener('click', () => {
      setSearch($('find').hidden);
      draw();
    });
    $('dismiss').addEventListener('click', () => {
      setSearch(false);
      draw();
      $('searchBtn').focus();
    });
    $('search').addEventListener('input', () => {
      query = $('search').value.trim();
      draw();
    });
    for (const id of ['grid', 'list']) {
      $(id).addEventListener('click', () => {
        asList = id === 'list';
        setViewMode();
        if (!$(id).offsetWidth) {
          $(asList ? 'grid' : 'list').focus();
        }
      });
    }

    function rotate(delta) {
      const sequence = [12, 11, 6, 0, 14, 9, 17, 20, 19, 3];
      const next = sequence[(sequence.indexOf(cover) + delta + sequence.length) % sequence.length];
      setBackground(next);
      const match = files.find(f => f.type === 'img' && f.photo === next);
      if (match) announce(nameOf(match));
    }
    $('next').addEventListener('click', () => rotate(1));
    $('previous').addEventListener('click', () => rotate(-1));
    $('wall').addEventListener('click', () => {
      const match = files.find(f => f.type === 'img' && f.photo === cover);
      if (match) openItem(match);
    });

    function showDialog(title) {
      $('modalName').textContent = title;
      panel.replaceChildren();
      if (!modal.open) modal.showModal();
      modal.scrollTop = 0;
      $('close').focus({ preventScroll: true });
    }

    function closeDialog() {
      const audio = panel.querySelector('audio');
      if (audio) audio.pause();
      modal.classList.remove('shot-zoom');
      if (modal.open) modal.close();
      panel.replaceChildren();
      if (document.activeElement === document.body) {
        $('heading').focus({ preventScroll: true });
      }
    }

    $('close').addEventListener('click', closeDialog);
    modal.addEventListener('cancel', event => {
      event.preventDefault();
      closeDialog();
    });
    modal.addEventListener('click', event => {
      const bounds = modal.getBoundingClientRect();
      if (
        event.target === modal &&
        (event.clientX < bounds.left ||
          event.clientX > bounds.right ||
          event.clientY < bounds.top ||
          event.clientY > bounds.bottom)
      ) {
        closeDialog();
      }
    });

    function para(text, cls = '') {
      const p = document.createElement('p');
      if (cls) p.className = cls;
      p.textContent = text;
      panel.append(p);
      return p;
    }

    function action(holder, symbol, title, fn, primary = false) {
      const button = document.createElement('button');
      button.type = 'button';
      if (symbol) button.innerHTML = icon(symbol);
      button.append(document.createTextNode(title));
      button.addEventListener('click', fn);
      if (primary) button.className = 'primary';
      holder.append(button);
      return button;
    }

    const presentFolder = to => (to === 'root' ? pick('Mes fichiers', 'My files') : nameOf(item(to)));

    function fullPath(to) {
      const names = [presentFolder(to)];
      let cursor = to;
      while (cursor !== 'root') {
        cursor = item(cursor).parent;
        names.unshift(presentFolder(cursor));
      }
      return names.join(' / ');
    }

    function move(f, dest) {
      const from = f.parent;
      f.parent = dest;
      closeDialog();
      go(dest);
      if (from !== dest) {
        announce(nameOf(f) + pick(' déplacé vers ', ' moved to ') + presentFolder(dest));
      }
    }

    function moveChoice(f) {
      showDialog(pick('Déplacer ', 'Move ') + nameOf(f));
      const lbl = document.createElement('label');
      lbl.htmlFor = 'destination';
      lbl.textContent = pick('Dossier de destination', 'Destination folder');
      const select = document.createElement('select');
      select.id = 'destination';
      for (const id of ['root', ...files.filter(a => a.type === 'folder').map(a => a.id)]) {
        if (id !== f.parent) select.add(new Option(fullPath(id), id));
      }
      panel.append(lbl, select);
      action(panel, 'move', pick('Déplacer ici', 'Move here'), () => move(f, select.value), true);
      select.focus();
    }

    function newFolder() {
      showDialog(pick('Nouveau dossier', 'New folder'));
      const form = document.createElement('form');
      form.innerHTML =
        '<label for="entry"></label><input id="entry" autocomplete="off" maxlength="60" required><p class="error" role="alert"></p><button class="primary" type="submit"></button>';
      form.querySelector('label').textContent = pick('Nom du dossier', 'Folder name');
      form.querySelector('button').textContent = pick('Créer', 'Create');
      panel.append(form);
      const field = $('entry');
      field.focus();
      form.addEventListener('submit', event => {
        event.preventDefault();
        const name = field.value.trim();
        const error = form.querySelector('p');
        if (!name || name.includes('/')) {
          error.textContent = pick(
            'Saisissez un nom sans barre oblique.',
            'Enter a name without a slash.'
          );
          return;
        }
        if (
          children(folder).some(
            f => normalize(name) === normalize(f.fr) || normalize(name) === normalize(f.en)
          )
        ) {
          error.textContent = pick('Ce nom est déjà utilisé.', 'That name is already in use.');
          return;
        }
        const id = 'created' + ++serial;
        files.unshift({ id, parent: folder, type: 'folder', fr: name, en: name });
        closeDialog();
        draw();
        if ($('files').firstElementChild) $('files').firstElementChild.focus();
        announce(pick('Dossier créé', 'Folder created'));
      });
    }

    $('create').addEventListener('click', newFolder);
    $('reset').addEventListener('click', () => {
      showDialog(pick('Réinitialiser la démo ?', 'Reset the demo?'));
      para(
        pick(
          "Les dossiers créés dans cette page disparaîtront. Les fichiers d'exemple retrouveront leur emplacement initial.",
          'Folders created on this page will disappear. Sample files will return to their original locations.'
        )
      );
      action(
        panel,
        'reset',
        pick('Réinitialiser', 'Reset'),
        () => {
          files = initialFiles();
          recents = ['book', 'pier', 'tickets', 'tape', 'sea'];
          asList = false;
          closeDialog();
          setBackground(12);
          sidebar(!mobile.matches);
          go('root');
          announce(pick('Démo réinitialisée', 'Demo reset'));
        },
        true
      );
    });

    // Synthesize a short instrumental excerpt locally in the browser (zero network request).
    let trackURL;
    function recording() {
      if (trackURL) return trackURL;
      const rate = 22050;
      const audio = new Int16Array(rate * 16);
      const chords = [
        [50, 57, 62, 65, 69, 76],
        [46, 53, 60, 62, 65, 69],
        [48, 55, 60, 64, 67, 74],
        [45, 52, 60, 62, 67, 69]
      ];
      const steps = [0, 2, 4, 3, 5, 4, 3, 2];
      for (let n = 0; n < 32; n++) {
        const pitch = chords[Math.floor(n / 8)][steps[n % 8]];
        const frequency = 440 * Math.pow(2, (pitch - 69) / 12);
        const start = (n * rate) / 2;
        for (let i = 0; i < rate * 3 && i + start < audio.length; i++) {
          const t = i / rate;
          const phase = t * frequency * 2 * Math.PI;
          const tail = Math.min(1, (audio.length - start - i) / rate);
          const volume = 8800 * Math.min(t * 60, 1) * Math.exp(-2.2 * t) * tail;
          audio[start + i] +=
            volume * (Math.sin(phase) + 0.19 * Math.sin(phase * 2.002) + 0.085 * Math.sin(phase * 3));
        }
      }
      const bytes = new DataView(new ArrayBuffer(44));
      const write = (offset, name) =>
        [...name].forEach((letter, idx) => bytes.setUint8(offset + idx, letter.charCodeAt(0)));
      write(0, 'RIFF');
      write(8, 'WAVEfmt ');
      write(36, 'data');
      const size = audio.byteLength;
      for (const [at, value] of [
        [4, 36 + size],
        [16, 16],
        [24, rate],
        [28, rate * 2],
        [40, size]
      ]) {
        bytes.setUint32(at, value, true);
      }
      for (const [at, value] of [
        [20, 1],
        [22, 1],
        [32, 2],
        [34, 16]
      ]) {
        bytes.setUint16(at, value, true);
      }
      trackURL = URL.createObjectURL(new Blob([bytes, audio], { type: 'audio/wav' }));
      return trackURL;
    }

    function pagePreview(f) {
      const copy = {
        book: [
          'Atlas',
          pick('Lacs des Dolomites', 'Lakes of the Dolomites'),
          pick(
            "Le premier bateau quitte le ponton. D'ici, on distingue encore le fond du lac.",
            'The first boat leaves the pier. From here, you can still see the bottom of the lake.'
          )
        ],
        hotel: [
          'Stay',
          pick('Réservation à Kyoto', 'Kyoto booking'),
          pick(
            'Deux nuits. Arrivée le 14 avril à partir de 15 h.',
            'Two nights. Check-in from 3 pm on 14 April.'
          )
        ],
        tickets: [
          'Rail',
          'Tokyo → Kyoto',
          pick('14 avril · Départ à 9 h 30 · Voiture 6', '14 April · Departs at 9:30 am · Car 6')
        ]
      };
      const [title, heading, line] = copy[f.id];
      panel.innerHTML =
        '<div class="print"><small>' +
        pick('Extrait de démonstration', 'Sample excerpt') +
        '</small><strong>' +
        title +
        ' / ' +
        heading +
        '</strong>' +
        imageFull(f.photo) +
        '<p>' +
        line +
        '</p></div>';
    }

    function preview(f) {
      if (f.type === 'img') {
        const descriptions = {
          0: [
            'Un chalet en bois au bord du lac de Braies.',
            'A wooden cabin on the shore of Lake Braies.'
          ],
          3: ['Une barque sur un lac turquoise.', 'A boat on a turquoise lake.'],
          6: [
            'La Voie lactée au-dessus des cimes enneigées.',
            'The Milky Way above snowy peaks.'
          ],
          9: ['Des branches de cerisier en fleurs.', 'Branches covered in cherry blossoms.'],
          11: ["Une vague bleue à hauteur d'eau.", 'A blue wave seen at water level.'],
          12: [
            'Les sommets au soleil couchant se reflètent dans le lac.',
            'Sunlit peaks reflected in a mountain lake.'
          ],
          14: [
            'La pagode de Kyoto au bout de la rue au crépuscule.',
            'A Kyoto pagoda at the end of the street at dusk.'
          ],
          17: [
            "L'avant d'une barque face aux montagnes.",
            'The bow of a boat facing the mountains.'
          ],
          19: [
            'Un village en bord de mer à la tombée du jour.',
            'A coastal village at dusk.'
          ],
          20: [
            'Une fleur aux pétales multicolores sur fond blanc.',
            'A flower with multicolored petals against a white background.'
          ]
        };
        panel.innerHTML = imageFull(f.photo);
        const img = panel.querySelector('img');
        if (img && descriptions[f.photo]) {
          img.alt = pick(...descriptions[f.photo]);
        }
      } else if (f.type === 'pdf') {
        pagePreview(f);
      } else if (f.type === 'text') {
        para(
          pick(
            'Samedi, passer chercher les tirages avant la fermeture du labo. Choisir deux photos pour le salon et imprimer le plan de Kyoto.',
            'Pick up the prints before the lab closes on Saturday. Choose two photos for the living room and print the Kyoto map.'
          ),
          'print'
        );
      } else if (f.type === 'sound') {
        panel.innerHTML = artwork(f);
        const player = document.createElement('audio');
        player.controls = true;
        player.src = recording();
        panel.append(player);
      }
    }

    function toggleButton(holder, f, key, symbol, off, on) {
      let button;
      const refresh = () => {
        button.innerHTML = icon(f[key] ? 'check' : symbol);
        button.append(document.createTextNode(f[key] ? on : off));
        button.setAttribute('aria-pressed', String(f[key]));
      };
      button = action(holder, symbol, off, () => {
        f[key] = !f[key];
        refresh();
        draw();
      });
      refresh();
    }

    function openItem(f) {
      if (f.type === 'folder') {
        go(f.id);
        return;
      }
      recents = [f.id, ...recents.filter(id => id !== f.id)];
      showDialog(nameOf(f));
      preview(f);
      para(fullPath(f.parent) + ' · ' + info(f), 'props');
      const buttons = document.createElement('div');
      buttons.className = 'buttons';
      panel.append(buttons);
      toggleButton(
        buttons,
        f,
        'fav',
        'star',
        pick('Ajouter aux favoris', 'Add to favorites'),
        pick('Dans les favoris', 'In favorites')
      );
      toggleButton(
        buttons,
        f,
        'saved',
        'down',
        pick('Garder hors ligne', 'Keep offline'),
        pick('Copie simulée', 'Simulated copy')
      );
      action(buttons, 'move', pick('Déplacer', 'Move'), () => moveChoice(f));
      action(buttons, 'folder', pick('Voir le dossier', 'Show folder'), () => {
        closeDialog();
        go(f.parent);
      });
      if (f.type === 'img') {
        action(
          panel,
          'img',
          pick('Utiliser en fond de démo', 'Use as demo background'),
          () => {
            closeDialog();
            setBackground(f.photo);
            announce(nameOf(f));
          },
          true
        );
      }
    }

    $('help').addEventListener('click', () => {
      showDialog(pick('Essayer DiskDock', 'Try DiskDock'));
      para(
        pick(
          'Ouvrez une photo pour la mettre en fond de démo. Faites glisser un fichier dans un dossier ou utilisez Déplacer dans son aperçu.',
          'Open a photo to set the demo background. Drag a file into a folder, or choose Move in the preview.'
        )
      );
      para(
        pick(
          "Cette démonstration web utilise uniquement des fichiers fictifs en mémoire. Elle ne lit aucun fichier sur votre appareil et n'effectue aucune connexion distante.",
          'This web demo uses sample files in memory only. It does not read anything on your device and makes no remote connections.'
        )
      );
      action(
        panel,
        'new',
        pick('Créer un dossier', 'Create a folder'),
        () => {
          closeDialog();
          go('root');
          newFolder();
        },
        true
      );
      const link = document.createElement('a');
      link.href = '#appli';
      link.textContent = pick("Découvrir l'app pour iPhone et iPad", 'Explore the iPhone and iPad app');
      link.addEventListener('click', () => closeDialog());
      panel.append(link);
    });

    const creditsBtn = $('credits');
    if (creditsBtn) {
      creditsBtn.addEventListener('click', () => {
        showDialog('Photos');
        para(
          pick(
            "Les photos d'exemple de cette démonstration proviennent d'Unsplash (licence Unsplash). Les liens ci-dessous ouvrent les sources originales en ligne.",
            'Sample photos in this demo come from Unsplash (Unsplash License). The links below open the original online sources.'
          )
        );
        const licenseLink = document.createElement('a');
        licenseLink.href = 'https://unsplash.com/license';
        licenseLink.textContent = pick('Consulter la licence Unsplash', 'View the Unsplash License');
        licenseLink.target = '_blank';
        licenseLink.rel = 'noreferrer';
        panel.append(licenseLink);

        const sources = {
          '0': '1470770841072-f978cf4d019e',
          '3': '1501785888041-af3ef285b470',
          '6': '1519681393784-d120267933ba',
          '9': '1462275646964-a0e3386b89fa',
          '11': '1518837695005-2083093ee35b',
          '12': '1493246507139-91e8fad9978e',
          '14': '1493976040374-85c8e12f0c0e',
          '17': '1476514525535-07fb3b4ae5f1',
          '19': '1499678329028-101435549a4e',
          '20': '1464820453369-31d2c0b651af'
        };
        for (const f of files.filter(itemEntry => itemEntry.type === 'img')) {
          const link = document.createElement('a');
          link.href = 'https://images.unsplash.com/photo-' + sources[String(f.photo)];
          link.textContent = nameOf(f);
          link.target = '_blank';
          link.rel = 'noreferrer';
          panel.append(link);
        }
      });
    }

    for (const shotBtn of document.querySelectorAll('.shot')) {
      shotBtn.addEventListener('click', () => {
        const img = shotBtn.querySelector('img');
        const card = shotBtn.closest('.shot-card');
        if (!img || !card) return;
        const titleEl = card.querySelector('figcaption strong [lang="' + root.lang + '"]');
        const descEl = card.querySelector('figcaption > span > [lang="' + root.lang + '"]');
        showDialog(titleEl ? titleEl.textContent : 'DiskDock');
        modal.classList.add('shot-zoom');
        const full = document.createElement('img');
        full.className = 'zoom-shot';
        full.src = img.getAttribute('src') || '';
        full.alt = img.alt || '';
        full.decoding = 'async';
        panel.append(full);
        if (descEl) para(descEl.textContent, 'props');
      });
    }

    const pages = [...document.querySelectorAll('[data-view]')];
    function routeHome(fromEvent) {
      const hash = window.location.hash.slice(1);
      if (hash === 'content') return;
      const target = hash === 'appli' ? 'appli' : 'accueil';
      const selected = pages.find(p => p.dataset.view === target) || pages[0];
      if (modal.open) closeDialog();
      setMenu(false);
      sidebar(!mobile.matches);
      for (const page of pages) {
        page.hidden = page !== selected;
      }
      const appLink = navLinks ? navLinks.querySelector('a[href="#appli"]') : null;
      if (appLink) {
        if (target === 'appli') appLink.setAttribute('aria-current', 'page');
        else appLink.removeAttribute('aria-current');
      }
      document.body.classList.toggle('home', selected.dataset.view === 'accueil');
      updateDocumentTitle();
      if (fromEvent) {
        const main = $('content');
        if (main) main.focus({ preventScroll: true });
      }
      window.scrollTo(0, 0);
    }

    document.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || modal.open) return;
      if (navLinks && navLinks.classList.contains('open')) {
        setMenu(false);
        if (menuBtn) menuBtn.focus();
      } else if (browser.classList.contains('opened')) {
        $('hide').click();
      } else if (!$('find').hidden) {
        $('dismiss').click();
      }
    });

    $('show').setAttribute('aria-controls', 'side');
    $('searchBtn').setAttribute('aria-controls', 'find');
    setSearch(false);

    onLanguageChanged = () => {
      draw();
      setBackground(cover);
    };

    window.addEventListener('hashchange', () => routeHome(true));
    applyTheme(detectInitialTheme(), false);
    applyLanguage(detectInitialLang(), false);
    routeHome(false);
  } else {
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && navLinks && navLinks.classList.contains('open')) {
        setMenu(false);
        if (menuBtn) menuBtn.focus();
      }
    });
    window.addEventListener('hashchange', openTargetDetailsFromHash);
    applyTheme(detectInitialTheme(), false);
    applyLanguage(detectInitialLang(), false);
    openTargetDetailsFromHash();
  }
})();
