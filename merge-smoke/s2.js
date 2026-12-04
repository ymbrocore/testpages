// Copyright 2026 Yandex LLC. All rights reserved.
'use strict';
(() => {
  const {show, log, on} = MergeStand;
  const key = 'ymbrocore.merge-smoke.s2.value';
  function read() {
    const value = sessionStorage.getItem(key);
    show('result', {key, value, openerAbsent: window.opener === null}, value === null ? 'info' : 'ok');
    log('Чтение sessionStorage', {value, openerAbsent: window.opener === null});
  }
  on('write', () => { sessionStorage.setItem(key, 'TAB-A'); read(); });
  on('read', read);
  on('remove', () => { sessionStorage.removeItem(key); read(); });
  on('reload', () => location.reload());
  try { read(); } catch (error) { show('result', error.message, 'error'); }
})();
