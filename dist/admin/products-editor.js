(() => {
  function createEditor({ db, authorize, isActive }) {
    const products = window.QixarcProducts;
    const panel = document.querySelector('#products-panel');
    const list = panel.querySelector('ul');
    const form = panel.querySelector('form');
    const fields = form.elements;
    const fieldset = form.querySelector('fieldset');
    const preview = form.querySelector('img');
    const feedback = panel.querySelector('[data-products-feedback]');
    const add = panel.querySelector('#new-product');
    const refresh = panel.querySelector('#refresh-products');
    const links = form.querySelector('[data-product-links]');
    const addLink = form.querySelector('#add-product-link');
    const textFields = ['title', 'status', 'category', 'description', 'homepage_summary', 'progress', 'note_title', 'note', 'image_alt'];
    const orderFields = ['catalogue_order', 'homepage_order'];
    const flagFields = ['published', 'featured'];
    let generation = 0, saving = false, base = null, previewUrl, pendingImage, dirty = false;
    const say = message => { if (isActive()) feedback.textContent = message; };

    function showImage(url, alt = '') {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      previewUrl = url.startsWith('blob:') ? url : '';
      preview.hidden = !url;
      preview.alt = alt;
      if (url) preview.src = url;
      else preview.removeAttribute('src');
    }
    function close() {
      base = null;
      dirty = false;
      pendingImage = null;
      form.reset();
      links.replaceChildren();
      form.hidden = true;
      showImage('');
    }
    function reset() {
      generation++;
      close();
      list.replaceChildren();
      feedback.textContent = '';
      add.disabled = true;
    }
    function appendLink(link = {}) {
      const row = panel.querySelector('template').content.firstElementChild.cloneNode(true);
      row.querySelector('[data-link-label]').value = link.label || '';
      row.querySelector('[data-link-url]').value = link.url || '';
      row.querySelector('[data-link-primary]').checked = link.primary || false;
      row.querySelector('button').addEventListener('click', () => {
        row.remove();
        dirty = true;
        addLink.disabled = false;
        addLink.focus();
      });
      links.append(row);
      addLink.disabled = links.children.length >= 6;
      return row;
    }
    function open(row) {
      if (saving || (dirty && !window.confirm('Discard unsaved product changes?'))) return;
      close();
      base = row || null;
      form.querySelector('h3').textContent = row ? 'Edit ' + row.title : 'Add product';
      fields.slug.value = row?.slug || '';
      fields.slug.readOnly = !!row;
      fields.logo.required = !row;
      textFields.forEach(key => { fields[key].value = row?.[key] || ''; });
      orderFields.forEach(key => { fields[key].value = row?.[key] ?? 100; });
      flagFields.forEach(key => { fields[key].checked = row?.[key] || false; });
      fields.features.value = row?.features.join('\n') || '';
      addLink.disabled = false;
      row?.links.forEach(appendLink);
      form.querySelector('[data-scaler-status-help]').hidden = row?.slug !== 'scaler-profile';
      showImage(row ? products.imageUrl(row.image) : '', row?.image_alt);
      form.hidden = false;
      fields.title.focus();
    }
    async function load({ keepMessage = false } = {}) {
      const ticket = ++generation;
      refresh.disabled = true;
      add.disabled = true;
      if (!keepMessage) say('Loading products.');
      try {
        const rows = await products.read(db, false);
        if (ticket !== generation || !isActive()) return;
        list.replaceChildren(...products.order(rows, 'catalogue_order').map(row => {
          const item = document.createElement('li');
          const title = document.createElement('span');
          title.textContent = row.title + (row.published ? ' · Published' : ' · Draft') +
            (row.featured ? ' · Homepage' : '');
          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'button outline';
          button.textContent = 'Edit';
          button.setAttribute('aria-label', 'Edit ' + row.title);
          button.addEventListener('click', () => open(row));
          item.append(title, button);
          return item;
        }));
        add.disabled = false;
        if (!keepMessage) say(rows.length ? '' : 'No products yet.');
      } catch (error) {
        if (ticket !== generation || !isActive()) return;
        const migrationMissing = ['PGRST205', '42P01'].includes(error?.code);
        say(migrationMissing ? 'The product catalogue database has not been set up yet.' : 'Could not refresh products. Please retry.');
      } finally {
        if (ticket === generation) refresh.disabled = false;
      }
    }
    async function prepareImage(file) {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 15 * 1024 * 1024) {
        throw new Error('Choose a JPG, PNG or WebP image no larger than 15 MB.');
      }
      const image = await createImageBitmap(file).catch(() => { throw new Error('The image could not be opened.'); });
      const scale = Math.min(1, 1440 / Math.max(image.width, image.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      try { canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height); }
      finally { image.close(); }
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/webp', .86));
      if (!blob || blob.type !== 'image/webp' || blob.size > 2097152) {
        throw new Error('The image could not be prepared. Choose a smaller file.');
      }
      return { image: crypto.randomUUID() + '.webp', image_width: canvas.width, image_height: canvas.height, blob };
    }

    form.addEventListener('input', event => {
      dirty = true;
      if (event.target === fields.slug) fields.slug.dataset.edited = 'true';
      if (event.target === fields.title && !base && !fields.slug.dataset.edited) {
        fields.slug.value = fields.title.value.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 80).replace(/^-|-$/g, '');
      }
    });
    fields.logo.addEventListener('change', () => {
      pendingImage = null;
      const file = fields.logo.files[0];
      showImage(file ? URL.createObjectURL(file) : products.imageUrl(base?.image), fields.image_alt.value);
    });
    add.addEventListener('click', () => { delete fields.slug.dataset.edited; open(); });
    addLink.addEventListener('click', () => {
      dirty = true;
      appendLink().querySelector('input').focus();
    });
    form.querySelector('#cancel-product').addEventListener('click', () => {
      close();
      add.focus();
    });
    refresh.addEventListener('click', () => {
      if (dirty && !window.confirm('Discard unsaved product changes and reload?')) return;
      close();
      load();
    });
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (saving || !isActive()) return;
      const original = base;
      const ticket = generation;
      const active = () => isActive() && ticket === generation;
      const file = fields.logo.files[0];
      const product = Object.fromEntries(textFields.map(key => [key, fields[key].value.trim()]));
      for (const key of orderFields) product[key] = fields[key].valueAsNumber;
      for (const key of flagFields) product[key] = fields[key].checked;
      product.slug = fields.slug.value.trim();
      if (!products.validSlug(product.slug)) {
        say('Enter an unused URL slug with lowercase letters, numbers and hyphens.');
        fields.slug.focus();
        return;
      }
      product.features = fields.features.value.split('\n').map(item => item.trim()).filter(Boolean);
      product.links = Array.from(links.children, row => ({
        label: row.querySelector('[data-link-label]').value.trim(),
        url: products.linkUrl(row.querySelector('[data-link-url]').value.trim()),
        primary: row.querySelector('[data-link-primary]').checked
      }));
      saving = fieldset.disabled = add.disabled = refresh.disabled = true;
      say('Saving product.');
      try {
        if (!await authorize({ preserveOnConnectionError: true }) || !active()) return;
        if (file && !pendingImage) pendingImage = await prepareImage(file);
        const image = (file ? pendingImage : original) || {};
        Object.assign(product, { image: image.image, image_width: image.image_width, image_height: image.image_height });
        if (!products.valid(product)) throw new Error('Check the required fields, feature length and link URLs. Links can use https:// or a path such as /contact/.');
        if (!active()) return;
        if (file && !pendingImage.uploaded) {
          const { error } = await db.storage.from(products.bucket).upload(image.image, image.blob, {
            contentType: 'image/webp', cacheControl: '31536000', upsert: false
          });
          if (error) throw new Error('Could not upload the image. Choose the file again or retry.');
          image.uploaded = true;
        }
        if (!active()) return;
        const { slug, ...details } = product;
        const table = db.from(products.table);
        const query = original
          ? table.update(details).eq('slug', slug).eq('revision', original.revision)
          : table.insert(product);
        const { data, error } = await query.select('slug,revision').abortSignal(AbortSignal.timeout(10000)).maybeSingle();
        if (!active()) return;
        if (error?.code === '23505') throw new Error('This URL slug already exists. Pick another slug or edit the existing product.');
        if (error) throw new Error('The save could not be verified. Your edits are still here. Check the saved record before retrying.');
        if (!data) throw new Error('Another session updated this product. Copy your edits, then refresh and reopen the product.');
        close();
        say(product.published ? 'Product published.' : 'Product saved as a draft.');
        await load({ keepMessage: true });
      } catch (error) {
        if (active()) say(error.message || 'Could not save the product. Please retry.');
      } finally {
        saving = fieldset.disabled = false;
        if (active()) add.disabled = refresh.disabled = false;
      }
    });
    return { load, reset, hasDraft: () => dirty, isSaving: () => saving };
  }
  window.QixarcProductsEditor = Object.freeze({ createEditor });
})();
