/* 荡秋千 · 离线兜底（v0.9.4 · QA D10）
   整个游戏（画面 / 音效 / 关卡）都内联在 index.html 里，所以只要把这一页缓存住，
   第一次联网打开之后断网重开也能直接进游戏，不再掉到浏览器自己的白页。
   策略：页面走「先网络、失败读缓存」，保证有新版本时第一时间更新；其他同源资源先缓存。 */
var CACHE = 'swing-094-1';
var SHELL = ['./', './index.html'];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      return Promise.all(SHELL.map(function (u) {
        return c.add(u).catch(function () {});
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (ks) {
      return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== location.origin) return;

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(function (r) {
        var cl = r.clone();
        caches.open(CACHE).then(function (c) { c.put('./index.html', cl); });
        return r;
      }).catch(function () {
        return caches.match('./index.html').then(function (hit) {
          return hit || caches.match('./');
        });
      })
    );
    return;
  }

  e.respondWith(
    caches.match(req).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (r) {
        if (r && r.ok) {
          var cl = r.clone();
          caches.open(CACHE).then(function (c) { c.put(req, cl); });
        }
        return r;
      });
    })
  );
});
