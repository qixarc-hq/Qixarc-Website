(() => {
  const table = 'qixarc_products';
  const bucket = 'qixarc-product-images';
  const select = 'slug,title,status,category,description,homepage_summary,features,progress,note_title,note,links,image,image_alt,image_width,image_height,catalogue_order,homepage_order,featured,published,revision';
  const reserved = new Set(['top', 'nav-links', 'main', 'year']);
  const validSlug = value => typeof value === 'string' && value.length <= 80 &&
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) && !reserved.has(value) && !value.startsWith('qbit-');
  const uploadKey = value => typeof value === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}\.webp$/.test(value);
  const imageUrl = value => {
    if (typeof value !== 'string') return '';
    if (/^\/assets\/[\w.-]+\.(?:png|webp|jpe?g)$/.test(value)) return value;
    const origin = window.QIXARC_SUPABASE?.url;
    return uploadKey(value) && origin ? origin + '/storage/v1/object/public/' + bucket + '/' + value : '';
  };
  function linkUrl(value) {
    if (typeof value !== 'string' || value.length > 2048 || /[\s\\]/.test(value)) return '';
    if (/^\/(?!\/)/.test(value)) return value;
    try {
      const url = new URL(value);
      if (['http:', 'https:'].includes(url.protocol) && !url.username && !url.password) return url.href;
    } catch {}
    return '';
  }
  const integer = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;
  const text = (value, min, max) => typeof value === 'string' && value.trim().length >= min && value.length <= max;
  function valid(row) {
    return row && validSlug(row.slug) && text(row.title, 1, 100) && text(row.status, 1, 80) &&
      text(row.category, 1, 100) && text(row.description, 1, 2500) && text(row.homepage_summary, 0, 180) &&
      text(row.progress, 0, 600) && text(row.note_title, 0, 100) && text(row.note, 0, 600) &&
      Array.isArray(row.features) && row.features.length <= 12 && row.features.every(feature => text(feature, 1, 240)) &&
      Array.isArray(row.links) && row.links.length <= 6 && row.links.every(link =>
        link && text(link.label, 1, 120) && linkUrl(link.url) && typeof link.primary === 'boolean') &&
      !!imageUrl(row.image) && text(row.image_alt, 1, 180) && integer(row.image_width, 1, 4096) &&
      integer(row.image_height, 1, 4096) && integer(row.catalogue_order, 0, 9999) &&
      integer(row.homepage_order, 0, 9999) && typeof row.featured === 'boolean' && typeof row.published === 'boolean';
  }
  async function read(db, publishedOnly = true) {
    if (!db) throw new Error('Database unavailable');
    const products = [];
    const pageSize = 200;
    const signal = AbortSignal.timeout(8000);
    let after = '';
    for (;;) {
      let query = db.from(table).select(select).order('slug').limit(pageSize);
      if (publishedOnly) query = query.eq('published', true);
      if (after) query = query.gt('slug', after);
      const { data, error } = await query.abortSignal(signal);
      if (error) throw error;
      if (!Array.isArray(data)) throw new Error('Product catalogue unavailable');
      if (!publishedOnly && !data.every(row => valid(row) && Number.isSafeInteger(row.revision))) {
        throw new Error('A product record contains invalid fields');
      }
      products.push(...(publishedOnly ? data.filter(row => valid(row) && row.published) : data));
      if (data.length < pageSize) return products;
      after = data.at(-1).slug;
    }
  }
  function order(rows, field) {
    return [...rows].sort((left, right) => left[field] - right[field] || left.slug.localeCompare(right.slug));
  }
  window.QixarcProducts = Object.freeze({ table, bucket, select, validSlug, imageUrl, linkUrl, valid, read, order });
})();
