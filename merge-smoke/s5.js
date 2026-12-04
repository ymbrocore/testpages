// Copyright 2026 Yandex LLC. All rights reserved.
'use strict';
(() => {
  const {byId, show, log, on} = MergeStand;
  const canvas = byId('scene');
  const gl = canvas.getContext('webgl', {alpha: false});
  if (!gl) { show('result', 'Контекст WebGL не создан. Подмена через Canvas 2D отсутствует.', 'error'); return; }
  let program, angleLocation, aspectLocation;
  let angle = 0, frames = 0, paused = false, view = 0, lastTime = 0;
  function shader(type, source) {
    const item = gl.createShader(type);
    gl.shaderSource(item, source);
    gl.compileShader(item);
    if (!gl.getShaderParameter(item, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(item));
    return item;
  }
  function initialize() {
    program = gl.createProgram();
    gl.attachShader(program, shader(gl.VERTEX_SHADER, 'attribute vec2 position;attribute vec3 color;uniform float angle;uniform float aspect;varying vec3 vColor;void main(){float c=cos(angle),s=sin(angle);vec2 p=vec2(c*position.x-s*position.y,s*position.x+c*position.y);gl_Position=vec4(p.x/aspect,p.y,0.,1.);vColor=color;}'));
    gl.attachShader(program, shader(gl.FRAGMENT_SHADER, 'precision mediump float;varying vec3 vColor;void main(){gl_FragColor=vec4(vColor,1.);}'));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0,.68,1,.25,.25,-.6,-.38,.2,1,.45,.6,-.38,.3,.5,1]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, 'position');
    const color = gl.getAttribLocation(program, 'color');
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 20, 0);
    gl.enableVertexAttribArray(color);
    gl.vertexAttribPointer(color, 3, gl.FLOAT, false, 20, 8);
    angleLocation = gl.getUniformLocation(program, 'angle');
    aspectLocation = gl.getUniformLocation(program, 'aspect');
    show('result', 'Контекст WebGL создан. Цветной треугольник вращается; счётчик отражает вызовы отрисовки, изображение проверяется визуально.', 'ok');
  }
  function draw(time) {
    requestAnimationFrame(draw);
    if (gl.isContextLost()) return;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.round(canvas.clientWidth * ratio));
    const height = Math.max(1, Math.round(canvas.clientHeight * ratio));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width; canvas.height = height;
      log('Размер WebGL canvas', {width, height});
    }
    if (!paused && lastTime) angle += Math.min((time - lastTime) / 1000, .1);
    lastTime = time;
    gl.viewport(0, 0, width, height);
    gl.clearColor(view ? .18 : .04, .08, view ? .08 : .18, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(angleLocation, angle + view * Math.PI / 4);
    gl.uniform1f(aspectLocation, width / height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    frames++;
    byId('frames').textContent = String(frames);
    byId('angle').textContent = angle.toFixed(2);
    byId('size').textContent = `${width} × ${height}`;
  }
  on('view', () => { view = 1 - view; log('Изменён вид', view); });
  on('pause', () => { paused = !paused; byId('pause').textContent = paused ? 'Продолжить анимацию' : 'Приостановить анимацию'; log('Пауза анимации', paused); });
  canvas.addEventListener('webglcontextlost', event => { event.preventDefault(); show('result', 'Контекст WebGL потерян. Ожидается восстановление.', 'warn'); log('webglcontextlost'); });
  canvas.addEventListener('webglcontextrestored', () => { try { initialize(); log('webglcontextrestored'); } catch (error) { show('result', error.message, 'error'); } });
  document.addEventListener('visibilitychange', () => log('Видимость страницы', document.visibilityState));
  window.addEventListener('resize', () => log('Размер окна', {width: innerWidth, height: innerHeight}));
  try { initialize(); requestAnimationFrame(draw); } catch (error) { show('result', error.message, 'error'); }
})();
