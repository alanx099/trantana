(() => {
  const catalog = document.querySelector('#catalog');
  const orderEmail = 'info@trantana.com';
  const orderSubject = 'Narudžba sa Trantana Local';
  const orderDialog = document.querySelector('#order-dialog');
  const orderSelection = orderDialog.querySelector('.order-selection');
  const orderMessagePreview = orderDialog.querySelector('.order-message-preview');
  const orderEmailLink = orderDialog.querySelector('.order-email');
  const orderInstagramLink = orderDialog.querySelector('.order-instagram');
  const orderStatus = orderDialog.querySelector('.order-status');
  const orderSizeButtons = [...orderDialog.querySelectorAll('[data-size]')];
  const track = (eventName, parameters) => window.TrantanaAnalytics?.track(eventName, parameters);
  let activeArtwork = null;
  let activeArtworkTitle = 'X';
  let activeOrderSize = 'X';
  const themeToggle = document.querySelector('.theme-toggle');
  const themeIcon = themeToggle.querySelector('.theme-icon');
  const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
  const regionDialog = document.querySelector('#region-dialog');
  const regionDismissKey = 'trantana-region-notice-dismissed';
  const visitorCountryKey = 'trantana-visitor-country';

  const savedTheme = () => {
    try {
      return localStorage.getItem('trantana-theme');
    } catch {
      return null;
    }
  };

  const applyTheme = (theme, persist = false) => {
    const isDark = theme === 'dark';
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    themeIcon.textContent = isDark ? '☀' : '☾';
    themeToggle.setAttribute('aria-label', isDark ? 'Uključi svijetli način' : 'Uključi tamni način');
    themeToggle.title = themeToggle.getAttribute('aria-label');
    document.querySelector('meta[name="theme-color"]').content = isDark ? '#1d100e' : '#ffc8bb';
    if (persist) {
      try {
        localStorage.setItem('trantana-theme', theme);
      } catch {}
    }
  };

  applyTheme(document.documentElement.dataset.theme || (systemTheme.matches ? 'dark' : 'light'));
  themeToggle.addEventListener('click', () => {
    applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark', true);
  });
  systemTheme.addEventListener('change', (event) => {
    if (!savedTheme()) applyTheme(event.matches ? 'dark' : 'light');
  });

  const sessionValue = (key) => {
    try {
      return sessionStorage.getItem(key);
    } catch {
      return null;
    }
  };

  const setSessionValue = (key, value) => {
    try {
      sessionStorage.setItem(key, value);
    } catch {}
  };

  const fetchWithTimeout = (url, timeout = 4000) => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), timeout);
    return fetch(url, { cache: 'no-store', signal: controller.signal })
      .finally(() => window.clearTimeout(timer));
  };

  const visitorCountry = async () => {
    const cachedCountry = sessionValue(visitorCountryKey);
    if (cachedCountry) return cachedCountry;

    try {
      const traceResponse = await fetchWithTimeout('/cdn-cgi/trace', 2500);
      if (traceResponse.ok) {
        const trace = await traceResponse.text();
        const country = trace.match(/^loc=([A-Z]{2})$/m)?.[1];
        if (country) {
          setSessionValue(visitorCountryKey, country);
          return country;
        }
      }
    } catch {}

    try {
      const countryResponse = await fetchWithTimeout('https://api.country.is/');
      if (!countryResponse.ok) return null;
      const country = (await countryResponse.json()).country?.toUpperCase();
      if (/^[A-Z]{2}$/.test(country)) {
        setSessionValue(visitorCountryKey, country);
        return country;
      }
    } catch {}

    return null;
  };

  const dismissRegionDialog = () => {
    setSessionValue(regionDismissKey, 'true');
    if (regionDialog.open) regionDialog.close();
  };

  regionDialog.querySelector('.region-dialog-close').addEventListener('click', dismissRegionDialog);
  regionDialog.querySelector('.region-stay').addEventListener('click', dismissRegionDialog);
  regionDialog.addEventListener('cancel', () => setSessionValue(regionDismissKey, 'true'));
  regionDialog.addEventListener('close', () => {
    document.body.classList.remove('region-dialog-open');
    setSessionValue(regionDismissKey, 'true');
  });

  const openRegionDialog = () => {
    if (sessionValue(regionDismissKey) || regionDialog.open) return;
    if (orderDialog.open) {
      orderDialog.addEventListener('close', openRegionDialog, { once: true });
      return;
    }
    regionDialog.showModal();
    document.body.classList.add('region-dialog-open');
  };

  if (!sessionValue(regionDismissKey)) {
    visitorCountry().then((country) => {
      if (country && country !== 'HR') openRegionDialog();
    });
  }

  const copyToClipboard = (value) => {
    if (navigator.clipboard?.writeText) {
      return navigator.clipboard.writeText(value).then(() => true).catch(() => false);
    }

    const input = document.createElement('textarea');
    input.value = value;
    input.setAttribute('readonly', '');
    input.style.position = 'fixed';
    input.style.opacity = '0';
    document.body.append(input);
    input.select();
    const copied = document.execCommand('copy');
    input.remove();
    return Promise.resolve(copied);
  };

  const orderMessage = (artworkTitle = 'X', size = 'X') =>
    `Poštovani, želim naručiti rad „${artworkTitle}” u veličini ${size}.`;

  const updateOrderMessage = () => {
    const message = orderMessage(activeArtworkTitle, activeOrderSize);
    orderMessagePreview.textContent = message;
    orderEmailLink.href = `mailto:${orderEmail}?subject=${encodeURIComponent(orderSubject)}&body=${encodeURIComponent(message)}`;
    orderInstagramLink.dataset.message = message;
  };

  const analyticsItem = (artwork, size) => {
    if (!artwork) return null;
    const item = {
      item_id: artwork.id,
      item_name: artwork.title,
      item_category: artwork.collection
    };
    if (size && size !== 'X') item.item_variant = size;
    return item;
  };

  const activeOrderParameters = (method) => {
    const parameters = {};
    const item = analyticsItem(activeArtwork, activeOrderSize);
    if (item) parameters.items = [item];
    if (method) parameters.method = method;
    return parameters;
  };

  const openOrderDialog = (artwork) => {
    activeArtwork = artwork || null;
    activeArtworkTitle = artwork?.title || 'X';
    activeOrderSize = 'X';
    orderSelection.textContent = artwork
      ? `Odabrani rad: ${artwork.title}`
      : 'Naziv rada upišite umjesto prve oznake X.';
    orderSizeButtons.forEach((button) => button.setAttribute('aria-pressed', 'false'));
    updateOrderMessage();
    orderStatus.textContent = '';

    if (!orderDialog.open) orderDialog.showModal();
    document.body.classList.add('order-dialog-open');
    track('begin_checkout', activeOrderParameters());
  };

  orderDialog.querySelector('.order-dialog-close').addEventListener('click', () => orderDialog.close());
  orderDialog.addEventListener('click', (event) => {
    if (event.target === orderDialog) orderDialog.close();
  });
  orderDialog.addEventListener('close', () => document.body.classList.remove('order-dialog-open'));
  orderSizeButtons.forEach((button) => {
    button.addEventListener('click', () => {
      activeOrderSize = button.dataset.size;
      orderSizeButtons.forEach((item) => {
        item.setAttribute('aria-pressed', String(item === button));
      });
      updateOrderMessage();
      orderStatus.textContent = `Odabrana veličina: ${button.textContent}.`;
      track('select_order_size', activeOrderParameters());
    });
  });
  orderEmailLink.addEventListener('click', () => {
    orderStatus.textContent = 'Otvaramo pripremljenu e-poštu…';
    track('generate_lead', activeOrderParameters('email'));
  });
  orderInstagramLink.addEventListener('click', () => {
    track('generate_lead', activeOrderParameters('instagram'));
    copyToClipboard(orderInstagramLink.dataset.message).then((copied) => {
      orderStatus.textContent = copied
        ? 'Poruka je kopirana. Zalijepite je u Instagram razgovor.'
        : 'Tekst nije moguće automatski kopirati. Kopirajte ga iznad prije slanja.';
    });
  });

  const prettify = (value) => value
    .replace(/_/g, ' ')
    .replace(/ S Crtom$/i, '')
    .replace(/ Bez Crte$/i, '')
    .replace(/^90' /, "90's ");

  const createArtwork = (artwork, collectionTitle, index) => {
    const article = document.createElement('article');
    article.className = 'artwork';
    const button = document.createElement('button');
    button.className = 'artwork-image';
    button.type = 'button';
    button.setAttribute('aria-label', `Otvori veliki prikaz: ${artwork.title}`);

    const image = document.createElement('img');
    image.src = artwork.smallImage;
    image.alt = `Ilustracija ${artwork.title}, kolekcija ${collectionTitle}`;
    image.width = artwork.width || 782;
    image.height = artwork.height || 1000;
    image.loading = index < 4 ? 'eager' : 'lazy';
    image.decoding = 'async';
    button.append(image);

    button.addEventListener('click', () => {
      track('select_item', {
        item_list_name: collectionTitle,
        items: [analyticsItem(artwork)]
      });
      window.TrentanaLightbox.open(artwork._lightboxIndex);
    });

    const meta = document.createElement('div');
    meta.className = 'artwork-meta';
    meta.innerHTML = `
      <div class="artwork-title-row">
        <h4 class="artwork-title">${artwork.title}</h4>
      </div>
      <p class="artwork-tags">${collectionTitle}${artwork.limitedEdition ? ' · <span class="limited">Limited edition</span>' : ''}</p>
    `;

    const inquiry = document.createElement('button');
    inquiry.className = 'inquiry-link';
    inquiry.type = 'button';
    inquiry.textContent = `Naruči „${artwork.title}” →`;
    inquiry.addEventListener('click', () => openOrderDialog(artwork));
    meta.append(inquiry);
    article.append(button, meta);
    return article;
  };

  const render = (data) => {
    catalog.replaceChildren();
    const allArtworks = data.collections.flatMap((collection) =>
      collection.artworks.map((artwork) => ({ ...artwork, collection: collection.title }))
    );
    allArtworks.forEach((artwork, index) => { artwork._lightboxIndex = index; });
    window.TrentanaLightbox.init(allArtworks);

    data.collections.forEach((collection, collectionIndex) => {
      const section = document.createElement('section');
      section.className = 'collection';
      section.id = collection.id;

      const header = document.createElement('div');
      header.className = 'collection-header';
      const heading = document.createElement('div');
      heading.innerHTML = `<span class="collection-index">${String(collectionIndex + 1).padStart(2, '0')}</span><h3>${collection.title}</h3>`;
      header.append(heading);
      if (collection.keywords?.length || collection.description) {
        const copy = document.createElement('div');
        copy.className = 'collection-copy';

        if (collection.keywords?.length) {
          const keywords = document.createElement('p');
          keywords.className = 'collection-keywords';
          keywords.textContent = collection.keywords.join(' · ');
          copy.append(keywords);
        }

        if (collection.description) {
          const description = document.createElement('p');
          const descriptionId = `${collection.id}-description`;
          description.id = descriptionId;
          description.className = 'collection-description is-collapsed';
          description.textContent = collection.description;
          copy.append(description);

          const readMore = document.createElement('button');
          readMore.className = 'collection-read-more';
          readMore.type = 'button';
          readMore.hidden = true;
          readMore.setAttribute('aria-controls', descriptionId);
          readMore.setAttribute('aria-expanded', 'false');
          readMore.setAttribute('aria-label', `Pročitaj više o kolekciji ${collection.title}`);
          readMore.innerHTML = 'Pročitaj više <span aria-hidden="true">↓</span>';
          readMore.addEventListener('click', () => {
            const isExpanded = readMore.getAttribute('aria-expanded') === 'true';
            description.classList.toggle('is-collapsed', isExpanded);
            readMore.setAttribute('aria-expanded', String(!isExpanded));
            readMore.setAttribute(
              'aria-label',
              `${isExpanded ? 'Pročitaj više o' : 'Prikaži manje teksta o'} kolekciji ${collection.title}`
            );
            readMore.innerHTML = isExpanded
              ? 'Pročitaj više <span aria-hidden="true">↓</span>'
              : 'Prikaži manje <span aria-hidden="true">↑</span>';
          });
          copy.append(readMore);

          requestAnimationFrame(() => {
            readMore.hidden = description.scrollHeight <= description.clientHeight;
          });
        }

        header.append(copy);
      }

      const grid = document.createElement('div');
      grid.className = 'artwork-grid';
      collection.artworks.forEach((sourceArtwork, index) => {
        const artwork = allArtworks.find((item) => item.id === sourceArtwork.id);
        grid.append(createArtwork(artwork, collection.title, index));
      });
      section.append(header, grid);
      catalog.append(section);
    });

    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -5% 0px' });
    document.querySelectorAll('.artwork').forEach((card) => observer.observe(card));
  };

  fetch('data/artworks.json?v=20260731-1')
    .then((response) => {
      if (!response.ok) throw new Error('Katalog nije dostupan.');
      return response.json();
    })
    .then(render)
    .catch(() => {
      catalog.innerHTML = '<p class="catalog-status">Katalog trenutačno nije moguće učitati. Pokušajte ponovno uskoro.</p>';
    });

  const menuButton = document.querySelector('.menu-toggle');
  const navigation = document.querySelector('#main-nav');
  const collectionDropdown = document.querySelector('.nav-dropdown');
  const collectionToggle = document.querySelector('.nav-dropdown-toggle');

  const closeCollectionMenu = () => {
    collectionDropdown.classList.remove('is-open');
    collectionToggle.setAttribute('aria-expanded', 'false');
  };

  collectionToggle.addEventListener('click', (event) => {
    event.stopPropagation();
    const open = collectionToggle.getAttribute('aria-expanded') === 'true';
    collectionDropdown.classList.toggle('is-open', !open);
    collectionToggle.setAttribute('aria-expanded', String(!open));
  });

  menuButton.addEventListener('click', () => {
    const open = menuButton.getAttribute('aria-expanded') === 'true';
    menuButton.setAttribute('aria-expanded', String(!open));
    menuButton.setAttribute('aria-label', open ? 'Otvori izbornik' : 'Zatvori izbornik');
    navigation.classList.toggle('is-open', !open);
  });
  navigation.addEventListener('click', (event) => {
    if (!event.target.closest('a')) return;
    closeCollectionMenu();
    navigation.classList.remove('is-open');
    menuButton.setAttribute('aria-expanded', 'false');
  });
  document.addEventListener('click', (event) => {
    if (!collectionDropdown.contains(event.target)) closeCollectionMenu();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeCollectionMenu();
  });

  window.addEventListener('scroll', () =>
    document.querySelector('.site-header').classList.toggle('is-scrolled', window.scrollY > 4),
    { passive: true }
  );
  document.querySelectorAll('[data-order]').forEach((button) => {
    button.addEventListener('click', () => openOrderDialog());
  });
  document.querySelector('#year').textContent = new Date().getFullYear();
})();
