// Copyright 2026 Yandex LLC. All rights reserved.
'use strict';
(() => {
  const {show, log, on} = MergeStand;
  const scope = new URL('s3.html', location.href).href;
  async function version(worker) {
    if (!worker) return null;
    return new Promise(resolve => {
      const channel = new MessageChannel();
      const timer = setTimeout(() => { channel.port1.close(); resolve({url: worker.scriptURL, state: worker.state, version: 'нет ответа'}); }, 3000);
      channel.port1.onmessage = event => {
        clearTimeout(timer);
        channel.port1.close();
        resolve({url: worker.scriptURL, state: worker.state, ...event.data});
      };
      worker.postMessage({type: 'VERSION'}, [channel.port2]);
    });
  }
  async function registration() {
    const item = await navigator.serviceWorker.getRegistration(scope);
    return item?.scope === scope ? item : null;
  }
  async function inspect() {
    const item = await registration();
    const [active, waiting, installing, controller] = await Promise.all([
      version(item?.active), version(item?.waiting), version(item?.installing), version(navigator.serviceWorker.controller),
    ]);
    const cachesForStand = (await caches.keys()).filter(name => name.startsWith('ymbrocore-merge-smoke-s3-'));
    const state = {scope, controller, active, waiting, installing, caches: cachesForStand};
    show('sw-state', state);
    return state;
  }
  function observe(item) {
    item.addEventListener('updatefound', () => {
      const worker = item.installing;
      log('Найден новый worker');
      worker?.addEventListener('statechange', () => {
        log('Состояние worker', worker.state);
        inspect().catch(error => log('Ошибка наблюдения', error.message));
      });
    });
    return item;
  }
  async function install(script) {
    observe(await navigator.serviceWorker.register(script, {scope, updateViaCache: 'none'}));
    show('result', 'Регистрация запрошена. Дождитесь active или waiting в состоянии worker; затем сверьте ресурсы.');
    log('Регистрация', {script, scope});
    await inspect();
  }
  async function probe() {
    if (!navigator.serviceWorker.controller) throw new Error('Страница ещё не управляется worker. Обновите состояние и дождитесь controller.');
    const nonce = Date.now();
    const [contentResponse, themeResponse] = await Promise.all([
      fetch(`sw-content.json?probe=${nonce}`, {cache: 'no-store'}),
      fetch(`sw-theme.css?probe=${nonce}`, {cache: 'no-store'}),
    ]);
    if (!contentResponse.ok || !themeResponse.ok) throw new Error('Ресурсы worker не получены.');
    const [content, theme, controller] = await Promise.all([contentResponse.json(), themeResponse.text(), version(navigator.serviceWorker.controller)]);
    const themeVersion = theme.match(/merge-theme:(v[12])/u)?.[1];
    const matches = controller?.version === content.version && content.version === themeVersion;
    document.getElementById('sw-theme-preview').textContent = `${content.title} · тема ${themeVersion}`;
    document.getElementById('sw-theme-preview').style.background = content.version === 'v2' ? '#d9ead3' : '#dce6fa';
    show('result', {controller: controller?.version, contentVersion: content.version, themeVersion, resource: content, versionsMatch: matches, networkReportedOnline: navigator.onLine}, matches ? 'ok' : 'error');
    log('Сверка ресурсов', {controller: controller?.version, content: content.version, theme: themeVersion, matches});
  }
  on('install-v1', () => install('sw-v1.js'));
  on('install-v2', () => install('sw-v2.js'));
  on('install-fixed', () => install('service-worker.js'));
  on('inspect-sw', inspect);
  on('update-sw', async () => {
    const item = await registration();
    if (!item) throw new Error('Сначала зарегистрируйте worker.');
    observe(item);
    await item.update();
    log('Проверка обновления запрошена');
    await inspect();
  });
  on('activate-sw', async () => {
    const item = await registration();
    if (!item?.waiting) throw new Error('Ожидающего worker нет. Сначала дождитесь waiting.');
    item.waiting.postMessage({type: 'ACTIVATE'});
    log('Отправлена команда активации');
  });
  on('probe-sw', probe);
  on('reset-sw', async () => {
    const item = await registration();
    if (item) await item.unregister();
    await Promise.all((await caches.keys()).filter(name => name.startsWith('ymbrocore-merge-smoke-s3-')).map(name => caches.delete(name)));
    show('result', 'Удалены только регистрация и кеши S3. Закройте все вкладки S3 и заново откройте страницу перед чистым прогоном.', 'warn');
    log('Сброс S3');
    await inspect();
  });
  if (!('serviceWorker' in navigator) || !isSecureContext) {
    show('result', 'Нужны Service Worker и защищённый контекст HTTPS.', 'error');
    return;
  }
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    log('Смена controller');
    inspect().catch(error => log('Ошибка наблюдения', error.message));
  });
  inspect().catch(error => show('result', error.message, 'error'));
})();
