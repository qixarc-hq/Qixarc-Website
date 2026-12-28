(() => {
  const home = document.querySelector('[data-products-home]');
  const catalogue = document.querySelector('[data-products-catalogue]');
  if (!home && !catalogue) return;
  const products = window.QixarcProducts;
  const launch = catalogue?.querySelector('[data-scaler-launch]');
  const el = (tag, text = '', className = '') => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  };
  function mark(product) {
    const img = el('img', '', product.slug === 'scaler-profile' ? '' : 'supplied-product-logo');
    img.src = products.imageUrl(product.image);
    img.alt = product.image_alt;
    img.width = product.image_width;
    img.height = product.image_height;
    img.loading = 'lazy';
    img.decoding = 'async';
    return img;
  }
  function badge(product, className) {
    const label = el('span', product.status, className);
    if (product.slug === 'scaler-profile') label.setAttribute('data-scaler-status', '');
    return label;
  }
  function homeCard(product) {
    const card = el('a', '', 'home-product-card');
    card.href = '/products/#' + product.slug;
    const art = el('div', '', 'home-product-art product-image-panel art-' + product.slug);
    art.append(mark(product));
    const info = el('div', '', 'home-product-info');
    const title = el('h3', product.title + ' ');
    const arrow = el('span', '↗');
    arrow.setAttribute('aria-hidden', 'true');
    title.append(arrow);
    info.append(badge(product, 'section-label'), title, el('p', product.homepage_summary || product.category));
    card.append(art, info);
    return card;
  }
  function catalogueCard(product, index) {
    const card = el('article', '', 'catalogue-product wrap');
    card.id = product.slug;
    const art = el('div', '', 'catalogue-art product-image-panel art-' + product.slug);
    art.append(mark(product), el('span', String(index + 1).padStart(2, '0') + ' / QIXARC', 'catalogue-number'));
    const copy = el('div', '', 'catalogue-copy');
    copy.append(badge(product, 'status-chip'), el('h2', product.title), el('span', product.category, 'section-label'),
      el('p', product.description));
    if (product.features.length) {
      const features = el('ul');
      features.append(...product.features.map(feature => el('li', feature)));
      copy.append(features);
    }
    if (product.note) {
      const note = el('p', '', 'product-privacy');
      if (product.note_title) note.append(el('strong', product.note_title), ' ');
      note.append(product.note);
      copy.append(note);
    }
    if (product.progress) copy.append(el('p', product.progress, 'product-progress'));
    if (product.slug === 'scaler-profile' && launch) copy.append(launch);
    if (product.links.length) {
      const actions = el('div', '', 'product-actions');
      product.links.forEach(link => {
        const action = el('a', '', link.primary ? 'button dark' : 'text-link');
        action.href = products.linkUrl(link.url);
        const release = product.slug === 'serlow' && action.href === 'https://serlow-app.vercel.app/' &&
          /^(.*)( v\d{1,6}\.\d{1,6}\.\d{1,6})$/.exec(link.label);
        if (release) {
          const version = el('span', release[2]);
          version.setAttribute('data-serlow-version', '');
          action.append(release[1], version, ' ↗');
        } else {
          action.textContent = link.label + ' ↗';
        }
        if (!link.url.startsWith('/')) {
          action.target = '_blank';
          action.rel = 'noopener noreferrer';
        }
        actions.append(action);
      });
      copy.append(actions);
    }
    card.append(art, copy);
    return card;
  }
  function render(rows) {
    if (home) {
      const featured = products.order(rows.filter(product => product.featured), 'homepage_order');
      home.closest('section').hidden = !featured.length;
      home.replaceChildren(...featured.map(homeCard));
    }
    if (catalogue) {
      const ordered = products.order(rows, 'catalogue_order');
      const nav = el('nav', '', 'wrap catalogue-index');
      nav.setAttribute('aria-label', 'Product index');
      ordered.forEach(product => {
        const link = el('a', product.title + ' ↘');
        link.href = '#' + product.slug;
        nav.append(link);
      });
      catalogue.replaceChildren(...(ordered.length
        ? [nav, ...ordered.map(catalogueCard)]
        : [el('p', 'New products will appear here when published.', 'wrap detail-section')]));
      const slug = location.hash.slice(1);
      if (products.validSlug(slug)) document.getElementById(slug)?.scrollIntoView();
    }
    window.dispatchEvent(new Event('qixarc-products-rendered'));
  }
  products.read(window.qixarcDB).then(render).catch(error => {
    window.QixarcPublicContent?.report('Live products unavailable', error);
  });
})();
