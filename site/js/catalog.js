(() => {
  const catalog = document.querySelector('#catalog');
  const instagramDmUrl = 'https://ig.me/m/trantanadeco';

  const copyToClipboard = (value) => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(value).catch(() => {});
      return;
    }

    const input = document.createElement('textarea');
    input.value = value;
    input.setAttribute('readonly', '');
    input.style.position = 'fixed';
    input.style.opacity = '0';
    document.body.append(input);
    input.select();
    document.execCommand('copy');
    input.remove();
  };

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

    button.addEventListener('click', () => window.TrentanaLightbox.open(artwork._lightboxIndex));

    const meta = document.createElement('div');
    meta.className = 'artwork-meta';
    meta.innerHTML = `
      <div class="artwork-title-row">
        <h4 class="artwork-title">${artwork.title}</h4>
      </div>
      <p class="artwork-tags">${collectionTitle}${artwork.limitedEdition ? ' · <span class="limited">Limited edition</span>' : ''}</p>
    `;

    const inquiry = document.createElement('a');
    inquiry.className = 'inquiry-link';
    inquiry.target = '_blank';
    inquiry.rel = 'noopener';
    inquiry.textContent = `Pošalji DM za „${artwork.title}” ↗`;
    inquiry.href = instagramDmUrl;
    inquiry.addEventListener('click', () => copyToClipboard(artwork.title));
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
      if (collection.description) {
        const description = document.createElement('p');
        description.textContent = collection.description;
        header.append(description);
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

  fetch('data/artworks.json')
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
  document.querySelectorAll('[data-instagram-dm]').forEach((link) => {
    link.href = instagramDmUrl;
    link.target = '_blank';
    link.rel = 'noopener';
  });
  document.querySelector('#year').textContent = new Date().getFullYear();
})();
