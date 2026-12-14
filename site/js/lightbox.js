window.TrentanaLightbox = (() => {
  const root = document.querySelector('#lightbox');
  const image = root.querySelector('.lightbox-image');
  const loader = root.querySelector('.loader');
  const title = root.querySelector('.lightbox-title');
  const counter = root.querySelector('.lightbox-counter');
  let artworks = [];
  let current = 0;
  let trigger = null;
  let requestId = 0;

  const trackArtworkView = (artwork) => {
    window.TrantanaAnalytics?.track('view_item', {
      items: [{
        item_id: artwork.id,
        item_name: artwork.title,
        item_category: artwork.collection
      }]
    });
  };

  const show = (index) => {
    current = (index + artworks.length) % artworks.length;
    const artwork = artworks[current];
    const thisRequest = ++requestId;
    image.classList.remove('is-loaded');
    image.removeAttribute('src');
    loader.hidden = false;
    title.textContent = `${artwork.title} · ${artwork.id}`;
    counter.textContent = `${current + 1} / ${artworks.length}`;
    trackArtworkView(artwork);

    const largeImage = new Image();
    largeImage.onload = () => {
      if (thisRequest !== requestId) return;
      image.src = artwork.originalImage;
      image.alt = `Ilustracija ${artwork.title}, veliki prikaz`;
      loader.hidden = true;
      requestAnimationFrame(() => image.classList.add('is-loaded'));
    };
    largeImage.onerror = () => {
      if (thisRequest !== requestId) return;
      loader.hidden = true;
      title.textContent = 'Sliku nije moguće učitati.';
    };
    largeImage.src = artwork.originalImage;
  };

  const open = (index) => {
    trigger = document.activeElement;
    root.classList.add('is-open');
    root.setAttribute('aria-hidden', 'false');
    document.body.classList.add('lightbox-open');
    show(index);
    root.querySelector('.lightbox-close').focus();
  };

  const close = () => {
    requestId++;
    root.classList.remove('is-open');
    root.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('lightbox-open');
    image.removeAttribute('src');
    trigger?.focus();
  };

  const handleKey = (event) => {
    if (!root.classList.contains('is-open')) return;
    if (event.key === 'Escape') close();
    if (event.key === 'ArrowLeft') show(current - 1);
    if (event.key === 'ArrowRight') show(current + 1);
    if (event.key === 'Tab') {
      const buttons = [...root.querySelectorAll('button')];
      const first = buttons[0];
      const last = buttons[buttons.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault(); last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault(); first.focus();
      }
    }
  };

  root.querySelector('.lightbox-close').addEventListener('click', close);
  root.querySelector('.lightbox-prev').addEventListener('click', () => show(current - 1));
  root.querySelector('.lightbox-next').addEventListener('click', () => show(current + 1));
  root.addEventListener('click', (event) => { if (event.target === root) close(); });
  document.addEventListener('keydown', handleKey);

  return {
    init(items) { artworks = items; },
    open
  };
})();
