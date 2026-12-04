// Copyright 2026 Yandex LLC. All rights reserved.
'use strict';
(() => {
  const {byId, show, log, on} = MergeStand;
  let moduleInstance;
  async function load() {
    byId('calculate').disabled = true;
    moduleInstance = null;
    const response = await fetch('square.wasm', {cache: 'no-store'});
    if (!response.ok) throw new Error(`Загрузка square.wasm: HTTP ${response.status}`);
    const bytes = await response.arrayBuffer();
    const result = await WebAssembly.instantiate(bytes, {});
    if (typeof result.instance.exports.square !== 'function') throw new Error('Экспорт square отсутствует.');
    moduleInstance = result.instance;
    byId('calculate').disabled = false;
    show('module-state', `Загружен настоящий square.wasm (${bytes.byteLength} байт). Экспорт square доступен.`, 'ok');
    log('Модуль Wasm загружен', {bytes: bytes.byteLength});
  }
  on('calculate', () => {
    const number = Number(byId('number').value);
    if (!Number.isInteger(number) || Math.abs(number) > 32767) throw new Error('Введите целое число от −32767 до 32767.');
    if (!moduleInstance) throw new Error('Модуль Wasm не загружен.');
    const value = moduleInstance.exports.square(number);
    show('result', {input: number, wasmResult: value, ...(number === 12 ? {expected: 144, matches: value === 144} : {})}, number === 12 && value !== 144 ? 'error' : 'ok');
    log('Вызов экспорта square', {input: number, result: value});
  });
  on('reload', () => location.reload());
  load().catch(error => { show('module-state', `${error.name}: ${error.message}`, 'error'); log('Ошибка Wasm', error.message); });
})();
