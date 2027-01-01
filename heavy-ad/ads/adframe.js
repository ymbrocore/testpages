// Copyright 2027 Yandex LLC. All rights reserved.
window.createHeavyAdFrame = function(host) {
  const frame = document.createElement('iframe');
  frame.name = 'qa111200_heavy_ad_frame';
  frame.title = 'Тестовый рекламный фрейм с ограниченной нагрузкой';
  frame.src = 'ads/advertisement.html?run=' + Date.now();
  host.append(frame);
  return frame;
};
