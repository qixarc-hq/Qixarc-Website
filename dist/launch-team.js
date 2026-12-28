(() => {
  const company = window.QixarcCompany;
  const cache = window.QixarcPublicContent;
  const widgets = document.querySelectorAll('[data-scaler-launch]');
  const labels = document.querySelectorAll('[data-scaler-status]');
  const grids = document.querySelectorAll('[data-team-grid]');
  const dateFormat = new Intl.DateTimeFormat('en-IN', { dateStyle: 'long', timeZone: 'Asia/Kolkata' });
  let schedule = widgets.length ? company.launch(widgets[0].dataset) : null;

  function countdown(milliseconds) {
    let seconds = Math.max(0, Math.ceil(milliseconds / 1000));
    return [[86400, 'd'], [3600, 'h'], [60, 'm'], [1, 's']].map(([unit, label]) => {
      const amount = Math.floor(seconds / unit);
      seconds %= unit;
      return String(amount).padStart(2, '0') + label;
    }).join(' ');
  }

  function updateLaunch() {
    if (!schedule) return;
    const now = Date.now();
    const current = company.stage(schedule, now);
    for (const label of document.querySelectorAll('[data-scaler-status]')) {
      if (label.textContent !== current.status) label.textContent = current.status;
    }
    for (const widget of widgets) {
      const stage = widget.querySelector('[data-launch-stage]');
      const clock = widget.querySelector('[data-launch-clock]');
      const date = widget.querySelector('[data-full-date]');
      if (stage.textContent !== current.label) stage.textContent = current.label;
      clock.hidden = current.target === null;
      if (current.target !== null) clock.textContent = countdown(current.target - now);
      date.parentElement.hidden = current.target !== schedule.early;
      if (!date.parentElement.hidden) {
        date.dateTime = new Date(schedule.full).toISOString();
        date.textContent = dateFormat.format(schedule.full);
      }
    }
  }

  let serlowVersion = '';
  let checkingSerlow = false;

  async function refreshSerlowVersion() {
    if (document.hidden || checkingSerlow || !document.querySelector('[data-serlow-version]')) return;
    checkingSerlow = true;
    try {
      const response = await fetch('https://serlow-app.vercel.app/', {
        credentials: 'omit',
        cache: 'no-cache',
        signal: AbortSignal.timeout(5000),
      });
      if (!response.ok) return;
      const html = await response.text();
      const metadata = html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi);
      for (const [, source] of metadata) {
        let release;
        try { release = JSON.parse(source); } catch { continue; }
        if (release?.['@type'] !== 'SoftwareApplication' || release.name !== 'Serlow') continue;
        const version = release.softwareVersion;
        if (typeof version !== 'string' || !/^\d{1,6}\.\d{1,6}\.\d{1,6}$/.test(version)) return;
        serlowVersion = ' v' + version;
        showSerlowVersion();
        return;
      }
    } catch {
      // Keep the official beta link usable while the version is unavailable.
    } finally {
      checkingSerlow = false;
    }
  }

  function showSerlowVersion() {
    if (serlowVersion) document.querySelectorAll('[data-serlow-version]').forEach(label => {
      label.textContent = serlowVersion;
    });
  }
  const hasCatalogue = document.querySelector('[data-products-catalogue]');
  if (hasCatalogue || document.querySelector('[data-serlow-version]')) {
    if (!hasCatalogue) refreshSerlowVersion();
    document.addEventListener('visibilitychange', refreshSerlowVersion);
    setInterval(refreshSerlowVersion, 5 * 60 * 1000);
  }

  const showRoster = [...grids].map(window.QixarcTeamCards?.mount || (() => () => {}));
  const cachedTeam = grids.length ? company.team(cache.read('team')) : null;
  if (cachedTeam) showRoster.forEach(show => show(cachedTeam));
  if (labels.length || widgets.length) {
    updateLaunch();
    setInterval(updateLaunch, 250);
    if (!schedule) company.defaults().then(data => { schedule ??= company.launch(data.launch); updateLaunch(); }).catch(error => cache.report('Launch defaults unavailable', error));
  }
  window.addEventListener('qixarc-products-rendered', () => {
    updateLaunch();
    if (serlowVersion) showSerlowVersion();
    else refreshSerlowVersion();
  });

  company.read().then(rows => {
    schedule = company.launch(rows.launch?.payload) || schedule;
    updateLaunch();
    if (!showRoster.length) return;
    const people = company.team(rows.team?.payload);
    if (!people) throw new Error('Team record missing or invalid');
    cache.write('team', people);
    showRoster.forEach(show => show(people));
  }).catch(error => cache.report('Live website settings unavailable', error));
})();
