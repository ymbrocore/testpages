// Copyright 2026 Yandex LLC. All rights reserved.
'use strict';
(() => {
  const {byId, show, log, on} = MergeStand;
  const run = `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
  let reference;
  function fresh(path) {
    const url = new URL(path, location.href);
    url.searchParams.set('run', run);
    url.searchParams.set('request', `${Date.now()}-${Math.random().toString(16).slice(2, 6)}`);
    return url;
  }
  function timing(url) {
    const entry = performance.getEntriesByName(String(url), 'resource').at(-1);
    return {protocol: entry?.nextHopProtocol || 'не определён', transferSize: entry?.transferSize ?? null, workerStart: entry?.workerStart ?? null, h2Confirmed: entry?.nextHopProtocol === 'h2'};
  }
  async function digest(bytes) {
    return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), value => value.toString(16).padStart(2, '0')).join('');
  }
  async function checkFile(file) {
    if (!reference) throw new Error('Метаданные эталона ещё не загружены.');
    const bytes = await file.arrayBuffer();
    const sha256 = await digest(bytes);
    return {size: bytes.byteLength, sha256, matches: bytes.byteLength === reference.size && sha256 === reference.sha256};
  }
  on('probe-h2', async () => {
    const url = fresh('s8-probe.json');
    const response = await fetch(url, {cache: 'no-store'});
    const body = await response.text();
    const result = {url: String(url), status: response.status, body, ...timing(url)};
    show('result', result, result.h2Confirmed && response.ok ? 'ok' : 'warn');
    log('GET диагностика HTTP/2', result);
  });
  byId('h2-form').addEventListener('submit', async event => {
    event.preventDefault();
    try {
      const url = fresh('s8-form-response.json');
      const request = {run, message: byId('form-message').value};
      const response = await fetch(url, {method: 'POST', cache: 'no-store', body: new URLSearchParams(request)});
      const text = await response.text();
      let body;
      try { body = JSON.parse(text); } catch { body = text.slice(0, 500); }
      const matches = response.ok && body?.fixture === 'merge-s8-form-v1';
      const result = {url: String(url), method: 'POST', request, status: response.status, response: body, fixtureMatches: matches, ...timing(url)};
      show('result', result, matches && result.h2Confirmed ? 'ok' : 'warn');
      log('POST формы', result);
    } catch (error) { show('result', error.message, 'error'); log('Ошибка POST', error.message); }
  });
  on('fetch-file', async () => {
    const url = fresh('s8-reference.bin');
    const response = await fetch(url, {cache: 'no-store'});
    if (!response.ok) throw new Error(`Файл не получен: HTTP ${response.status}`);
    const check = await checkFile(await response.blob());
    const result = {url: String(url), ...check, ...timing(url)};
    show('result', result, check.matches && result.h2Confirmed ? 'ok' : 'warn');
    log('Сетевая сверка файла через fetch', result);
  });
  byId('download-file').addEventListener('click', event => { event.currentTarget.href = fresh('s8-reference.bin'); log('Запрошено обычное скачивание', {url: event.currentTarget.href, protocol: 'проверяется в DevTools или NetLog отдельно от fetch'}); });
  byId('saved-file').addEventListener('change', async event => {
    try {
      const file = event.target.files[0];
      if (!file) return;
      const check = await checkFile(file);
      show('file-result', {name: file.name, ...check}, check.matches ? 'ok' : 'error');
      log('Проверка сохранённого файла', check);
    } catch (error) { show('file-result', error.message, 'error'); }
  });
  fetch('s8-reference.json', {cache: 'no-store'}).then(response => { if (!response.ok) throw new Error('Метаданные эталона не получены.'); return response.json(); }).then(data => { reference = data; show('reference', data); }).catch(error => show('reference', error.message, 'error'));
})();
