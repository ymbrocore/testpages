// Copyright 2026 Yandex LLC. All rights reserved.
'use strict';
window.MergeStand = (() => {
  const entries = [];
  const byId = id => document.getElementById(id);
  function show(id, value, kind = 'info') {
    const element = byId(id);
    if (!element) return;
    element.textContent = typeof value === 'string' ? value : JSON.stringify(value, null, 2);
    element.dataset.kind = kind;
  }
  function log(event, detail) {
    const entry = {time: new Date().toISOString(), event, ...(detail === undefined ? {} : {detail})};
    entries.push(entry);
    if (entries.length > 200) entries.shift();
    const element = byId('log');
    if (element) element.textContent = entries.map(row => JSON.stringify(row)).join('\n');
  }
  function on(id, action) {
    byId(id)?.addEventListener('click', async event => {
      try { await action(event); } catch (error) {
        show('result', `${error.name}: ${error.message}`, 'error');
        log('Ошибка', {name: error.name, message: error.message});
      }
    });
  }
  on('save-log', () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify({page: location.href, userAgent: navigator.userAgent, entries}, null, 2)], {type: 'application/json'}));
    const link = document.createElement('a');
    link.href = url;
    link.download = `merge-${document.body.dataset.scenario || 'stand'}-log.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  if (byId('environment')) byId('environment').textContent = `${location.origin} · ${isSecureContext ? 'защищённый контекст' : 'контекст без HTTPS'} · ${navigator.userAgent}`;
  return {byId, show, log, on, entries};
})();
