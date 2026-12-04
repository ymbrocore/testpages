// Copyright 2026 Yandex LLC. All rights reserved.
'use strict';
(() => {
  const {show, log, on} = MergeStand;
  const key = 'ymbrocore.merge-smoke.s1.value';
  function read() {
    const value = localStorage.getItem(key);
    show('result', {key, value, origin: location.origin}, value === null ? 'warn' : 'ok');
    log('Чтение localStorage', {key, value});
  }
  function write(value) {
    localStorage.setItem(key, value);
    read();
  }
  on('write-v1', () => write('v1'));
  on('write-v2', () => write('v2'));
  on('read', read);
  on('remove', () => { localStorage.removeItem(key); read(); });
  on('reload', () => location.reload());
  try { read(); } catch (error) { show('result', error.message, 'error'); }
})();
