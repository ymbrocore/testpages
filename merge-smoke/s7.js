// Copyright 2026 Yandex LLC. All rights reserved.
'use strict';
(() => {
  const {byId, show, log, on} = MergeStand;
  const endpoint = 'wss://ws.postman-echo.com/raw';
  const run = `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
  const sent = new Map();
  let socket, connection = 0, heartbeatTimer, lastReply = 0, timedOut = false;
  function state(text, kind = 'info') { show('connection-state', {endpoint, connection, state: text, run}, kind); }
  function connect() {
    if (socket && [WebSocket.CONNECTING, WebSocket.OPEN].includes(socket.readyState) && !timedOut) throw new Error('Соединение уже открыто или устанавливается.');
    clearInterval(heartbeatTimer);
    if (socket) socket.close(1000, 'manual reconnect');
    const current = new WebSocket(endpoint);
    socket = current;
    const currentConnection = ++connection;
    timedOut = false;
    state('CONNECTING');
    log('Создание соединения', {connection: currentConnection});
    current.addEventListener('open', () => {
      if (current !== socket) return;
      lastReply = Date.now();
      state('OPEN', 'ok');
      log('open', {connection: currentConnection});
      heartbeatTimer = setInterval(() => {
        if (current !== socket || current.readyState !== WebSocket.OPEN) return;
        if (Date.now() - lastReply > 15000) {
          timedOut = true;
          state('Нет echo более 15 секунд. Таймаут стенда; close ещё может не прийти.', 'warn');
          log('Таймаут heartbeat стенда', {connection: currentConnection, readyState: current.readyState});
          clearInterval(heartbeatTimer);
          return;
        }
        current.send(JSON.stringify({type: 'heartbeat', run, connection: currentConnection, time: Date.now()}));
      }, 5000);
    });
    current.addEventListener('message', event => {
      if (current !== socket) { log('Ответ прежнего соединения', {connection: currentConnection}); return; }
      lastReply = Date.now();
      if (timedOut) { timedOut = false; state('OPEN: ответы возобновились', 'ok'); }
      let payload;
      try { payload = JSON.parse(event.data); } catch { log('Неожиданный ответ', String(event.data)); return; }
      if (payload.type === 'heartbeat') return;
      const key = `${currentConnection}:${payload.id}`;
      const item = sent.get(key);
      if (!item || event.data !== item.payload) { show('result', {unexpectedEcho: event.data, connection: currentConnection}, 'error'); log('Неожиданное echo', event.data); return; }
      item.received++;
      show('result', {id: payload.id, connection: currentConnection, sent: 1, received: item.received, echoMatches: true}, item.received === 1 ? 'ok' : 'error');
      log('Получено echo', {id: payload.id, connection: currentConnection, count: item.received});
    });
    current.addEventListener('error', () => { if (current === socket) state('Ошибка соединения; подробности доступны в close и Charles.', 'error'); log('error', {connection: currentConnection}); });
    current.addEventListener('close', event => {
      log('close', {connection: currentConnection, code: event.code, wasClean: event.wasClean, reason: event.reason});
      if (current !== socket) return;
      clearInterval(heartbeatTimer);
      state(`CLOSED, code=${event.code}`, 'warn');
    });
  }
  on('connect', connect);
  on('reconnect', () => { timedOut = true; connect(); });
  on('disconnect', () => { clearInterval(heartbeatTimer); socket?.close(1000, 'manual close'); });
  on('send', () => {
    if (!socket || socket.readyState !== WebSocket.OPEN || timedOut) throw new Error('Сначала установите рабочее соединение.');
    const id = byId('message-id').value.trim();
    if (!id) throw new Error('Введите номер сообщения.');
    const key = `${connection}:${id}`;
    if (sent.has(key)) throw new Error('Этот номер уже отправлен в текущем соединении. Введите новый номер.');
    const payload = JSON.stringify({type: 'message', run, connection, id, text: 'merge-smoke'});
    sent.set(key, {payload, received: 0});
    socket.send(payload);
    show('result', {id, connection, sent: 1, received: 0});
    log('Отправлено сообщение', {id, connection});
  });
  window.addEventListener('offline', () => log('Браузер сообщил offline'));
  window.addEventListener('online', () => log('Браузер сообщил online'));
  state('Не подключено');
})();
