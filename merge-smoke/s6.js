// Copyright 2026 Yandex LLC. All rights reserved.
'use strict';
(() => {
  const {byId, show, log, on} = MergeStand;
  let camera, microphone, audioContext, analyser, geoWatch;
  let cameraFrames = 0, cameraGeneration = 0;
  function trackEvents(stream, name) {
    for (const track of stream.getTracks()) {
      for (const event of ['ended', 'mute', 'unmute']) track.addEventListener(event, () => {
        log(`${name}: ${event}`, {readyState: track.readyState, muted: track.muted});
        show(`${name}-state`, {event, readyState: track.readyState, muted: track.muted, time: new Date().toISOString()}, event === 'ended' ? 'warn' : 'info');
      });
    }
  }
  async function requestCamera() {
    camera?.getTracks().forEach(track => track.stop());
    camera = null;
    byId('camera-video').srcObject = null;
    const generation = ++cameraGeneration;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({video: true, audio: false});
      camera = stream;
      cameraFrames = 0;
      trackEvents(stream, 'camera');
      const video = byId('camera-video');
      video.srcObject = stream;
      await video.play();
      show('camera-state', {access: 'получен', readyState: stream.getVideoTracks()[0].readyState, time: new Date().toISOString()}, 'ok');
      log('Запрос камеры разрешён');
      if (video.requestVideoFrameCallback) {
        const frame = () => {
          if (generation !== cameraGeneration || !camera) return;
          cameraFrames++;
          byId('camera-frames').textContent = `Получено кадров: ${cameraFrames}. Последний кадр: ${new Date().toLocaleTimeString()}`;
          video.requestVideoFrameCallback(frame);
        };
        video.requestVideoFrameCallback(frame);
      } else byId('camera-frames').textContent = 'Счётчик кадров недоступен. Проверьте живое изображение движением руки.';
    } catch (error) {
      show('camera-state', {access: 'не получен', error: error.name, message: error.message, time: new Date().toISOString()}, 'error');
      log('Запрос камеры отклонён', error.name);
    }
  }
  async function requestMicrophone() {
    microphone?.getTracks().forEach(track => track.stop());
    microphone = null;
    if (audioContext) await audioContext.close();
    audioContext = null;
    analyser = null;
    byId('audio-level').value = 0;
    try {
      microphone = await navigator.mediaDevices.getUserMedia({audio: true, video: false});
      trackEvents(microphone, 'microphone');
      audioContext = new AudioContext();
      await audioContext.resume();
      analyser = audioContext.createAnalyser();
      analyser.fftSize = 256;
      audioContext.createMediaStreamSource(microphone).connect(analyser);
      show('microphone-state', {access: 'получен', readyState: microphone.getAudioTracks()[0].readyState, time: new Date().toISOString()}, 'ok');
      log('Запрос микрофона разрешён');
    } catch (error) {
      show('microphone-state', {access: 'не получен', error: error.name, message: error.message, time: new Date().toISOString()}, 'error');
      log('Запрос микрофона отклонён', error.name);
    }
  }
  function requestLocation() {
    if (geoWatch !== undefined) navigator.geolocation.clearWatch(geoWatch);
    show('geo-state', 'Ожидание нового результата геолокации…');
    geoWatch = navigator.geolocation.watchPosition(position => {
      const data = {access: 'получен', latitude: position.coords.latitude, longitude: position.coords.longitude, accuracyMeters: position.coords.accuracy, positionTime: new Date(position.timestamp).toISOString(), receivedTime: new Date().toISOString()};
      show('geo-state', data, 'ok');
      log('Получена геопозиция', {positionTime: data.positionTime, receivedTime: data.receivedTime});
    }, error => {
      show('geo-state', {access: 'не получен', code: error.code, message: error.message, time: new Date().toISOString()}, 'error');
      log('Ошибка геолокации', {code: error.code, message: error.message});
    }, {maximumAge: 0, timeout: 20000, enableHighAccuracy: true});
    log('Запрошена геолокация', {maximumAge: 0, timeoutMs: 20000});
  }
  on('camera', requestCamera);
  on('microphone', requestMicrophone);
  on('geolocation', requestLocation);
  on('stop-media', async () => {
    cameraGeneration++;
    camera?.getTracks().forEach(track => track.stop());
    microphone?.getTracks().forEach(track => track.stop());
    camera = null; microphone = null; analyser = null;
    byId('camera-video').srcObject = null;
    if (audioContext) await audioContext.close();
    audioContext = null;
    if (geoWatch !== undefined) navigator.geolocation.clearWatch(geoWatch);
    geoWatch = undefined;
    byId('audio-level').value = 0;
    show('result', 'Доступ остановлен кнопкой стенда. Это действие не является отзывом разрешения Android.');
    log('Доступ остановлен пользователем');
  });
  setInterval(() => {
    if (!analyser) return;
    const data = new Uint8Array(analyser.fftSize);
    analyser.getByteTimeDomainData(data);
    const rms = Math.sqrt(data.reduce((sum, item) => sum + ((item - 128) / 128) ** 2, 0) / data.length);
    byId('audio-level').value = Math.min(1, rms * 5);
  }, 100);
  document.addEventListener('visibilitychange', () => log('Видимость страницы', document.visibilityState));
})();
