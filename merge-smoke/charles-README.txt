CHARLES MAP LOCAL — S3 / S8

Полная инструкция: https://ymbrocore.github.io/testpages/merge-smoke/instructions.html#charles

Распакуйте архив. В Tools > Map Local добавьте правила вручную.
Protocol: https
Host: ymbrocore.github.io
Port: 443
Query: пусто

Path -> Local Path (файл из этого архива):
/testpages/merge-smoke/service-worker.js -> sw-v1.js
Для обновления S3 замените Local Path того же правила на sw-v2.js.
/testpages/merge-smoke/s8-probe.json -> s8-probe-charles.json
/testpages/merge-smoke/s8-form-response.json -> s8-form-response.json
Необязательно: /testpages/merge-smoke/s8-reference.bin -> s8-reference.bin

Включите SSL Proxying для ymbrocore.github.io:443. Для наблюдения S7 — ws.postman-echo.com:443.
Стенд S7 подключается к wss://ws.postman-echo.com/raw; Map Local для WebSocket не нужен.
HTTP/2 проверяйте на клиентской стороне. HTTP/3 в набор не входит.
Импортируемого профиля Charles в архиве нет; готовые файлы выбираются через Local Path.
После проверки выключите правила и верните прежние настройки прокси Android.
