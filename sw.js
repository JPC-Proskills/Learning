/* =========================================================
   PROSKILLS · SERVICE WORKER (một cho toàn bộ ứng dụng)
   - Khi phát hành bản mới: đổi VERSION cho trùng APP_VER trong config.js.
   - PS1.3.34 (mở khóa học nhanh hơn):
     · Trang HTML: mạng trước, chờ tối đa 2 giây rồi mở bản đã lưu; mất mạng mở bản đã lưu.
     · Tệp có ?v= (js, css theo phiên bản): lấy bộ nhớ ngay, không chờ mạng (đổi phiên bản = địa chỉ mới).
     · Tệp khác (hình, phông, âm thanh): mở bản đã lưu ngay, đồng thời tải bản mới chạy ngầm cho lần sau.
   - Mọi tệp của module được lưu tự động sau lần mở đầu tiên có mạng.
   - PS1.3.58: thanh đáy chung (PA3) cho mọi khóa, ảnh đại diện Sổ tay ở trang chủ và Shin.
   - PS1.3.59: thanh đáy gọn theo thanh Shin (chữ 11px, ô chọn xám, icon nhà), bỏ vòng tiến độ, chấm lưu nhỏ, viền ảnh xanh nhạt.
   - PS1.3.60: thêm 12 gương mặt nét vẽ đen trắng vào ảnh đại diện.
   - PS1.3.61: vẽ lại 12 gương mặt (nét mảnh, bỏ má hồng, đa dạng mặt/mắt/biểu cảm, có kính đen).
   - PS1.3.62: mắt đơn giản cho 3 gương mặt nữ, đổi tóc Nam ngại ngùng.
   - PS1.3.64: Shin M.Claude.3.4.1 · Nối thẻ thói quen (routine/scripts/link.js, routine/styles/link.css), Bài 6.
   - PS1.3.65: Shin M.Claude.3.4.2 · Hình Bài 6, huy hiệu mở khóa, khớp nối, dòng Nối sau trong nhật ký PDF.
   - PS1.3.66: Shin M.Claude.3.4.3 · Check-in tối gom các thẻ cùng chuỗi thành một bước.
   - PS1.3.67: logo mới 2C4 (icon app, logo trang chủ, intro), chữ Proskills xanh lá.
   - PS1.3.68: chữ Proskills xanh tươi #3A9A44, 3 icon lối tắt vẽ lại tông xanh lá.
   - PS1.3.69: Shin M.Claude.3.4.4 · hình đại diện Shin Routine (routine/icon-*.png) vẽ lại bằng gà con Shin.
   - PS1.3.70: khối gợi ý Shin Routine trong CD01, CD02, TC01 hiện Shin của chính học viên (core.js PS.routineShin).
   - PS1.4.0: hồ sơ học tập gửi thầy cô (một tệp JSON cho mọi khóa), lõi ghi thời gian từng hoạt động.
   - PS1.4.1: TC01.2.0 · lễ tân mới, hỏi nghề trong phòng, Sàn tập theo Sổ GDTC (slide 5), ghi lại buổi tập, video trong app.
   - PS1.3.57: CD02 bản 5 đợt 2 (cờ ảnh đại diện, hình kế hoạch, popup thuyền nâng cấp, vẽ lại người).
   - PS1.3.56: CD02 bản 5 đợt 1 (Bến 4 tự chấm 3 yếu tố, dải màu 1–5, Bến 5 bốn ngã rẽ).
   - PS1.3.55: điều hướng chung trong khóa (core PS.nav), Học tiếp mở thẳng hoạt động (?go=).
   - PS1.3.54: trang chủ tải sẵn mọi khóa (core/pwa.js PS.warmAll); tệp ?v= mất mạng thì dùng bản cùng tên đã lưu.
   - Không bao giờ đụng tới bài làm (localStorage) của học viên.
   ========================================================= */
'use strict';
const VERSION = 'PS1.4.13';
const BASE = new URL(self.registration.scope);
const PREFIX = 'proskills-' + encodeURIComponent(BASE.pathname) + '-';
const SHELL = PREFIX + 'shell-' + VERSION + '-lich2';
const RUNTIME = PREFIX + 'runtime';
const CORE = [
  './', 'index.html', 'offline.html', 'config.js', 'manifest.webmanifest',
  'core/core.js', 'core/core.css', 'core/pwa.js', 'core/shin.js',
  'hub/hub.js', 'hub/lich.js', 'hub/avatar.js', 'hub/hub.css', 'hub/streak.js', 'hub/search.js',
  'config.js?v=' + VERSION, 'core/core.js?v=' + VERSION, 'hub/hub.js?v=' + VERSION, 'hub/hub.css?v=' + VERSION,
  'hub/streak.js?v=' + VERSION, 'hub/search.js?v=' + VERSION,
  'hub/lich.js?v=PS1.4.2-lich2', 'lich-hoc/weeks.js?v=' + VERSION, 'lich-hoc/student.js?v=' + VERSION,
  'lich-hoc/student.css?v=' + VERSION,
  'oden/index.html', 'oden/oden.css?v=' + VERSION, 'oden/oden.js?v=' + VERSION, 'oden/pdf.js?v=' + VERSION,
  'icons/logo.svg', 'icons/app-192.png', 'icons/app-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png',
  'routine/index.html', 'routine/proskills.js?v=' + VERSION
];
/* Shin Routine (routine/): tải sẵn chạy ngầm khi cài service worker, để đóng dấu được cả khi mất mạng.
   Bộ nhớ riêng theo phiên bản Shin: chỉ tải lại khi đổi ROUTINE_VER (trùng APP_VER trong routine/scripts/core.js
   và các ?v= trong routine/index.html). Thêm/bớt tệp trong routine/ thì sửa danh sách này. */
const ROUTINE_VER = 'M.Claude.3.4.4';
const ROUTINE = PREFIX + 'routine-' + ROUTINE_VER;
const ROUTINE_FILES = [
  "assets/breathing/exhale.mp3",
  "assets/breathing/hills.svg",
  "assets/breathing/hold.mp3",
  "assets/breathing/inhale.mp3",
  "assets/breathing/night.svg",
  "assets/breathing/river.svg",
  "assets/fonts/bvp-latin-400.woff2",
  "assets/fonts/bvp-latin-500.woff2",
  "assets/fonts/bvp-latin-600.woff2",
  "assets/fonts/bvp-latin-700.woff2",
  "assets/fonts/bvp-latin-ext-400.woff2",
  "assets/fonts/bvp-latin-ext-500.woff2",
  "assets/fonts/bvp-latin-ext-600.woff2",
  "assets/fonts/bvp-latin-ext-700.woff2",
  "assets/fonts/bvp-vietnamese-400.woff2",
  "assets/fonts/bvp-vietnamese-500.woff2",
  "assets/fonts/bvp-vietnamese-600.woff2",
  "assets/fonts/bvp-vietnamese-700.woff2",
  "assets/fonts/dancing-script-regular.ttf",
  "assets/fonts/material-symbols-0.woff2",
  "assets/fonts/noto-sans-jp-0.woff2",
  "assets/fonts/nunito-latin-ext.woff2",
  "assets/fonts/nunito-latin.woff2",
  "assets/fonts/nunito-vietnamese.woff2",
  "assets/fonts/roboto-flex-latin-ext.woff2",
  "assets/fonts/roboto-flex-latin.woff2",
  "assets/fonts/roboto-flex-vietnamese.woff2",
  "assets/game/habit-game.css",
  "assets/game/habit-game.js",
  "assets/game/matter-0.19.0.min.js",
  "assets/touch/circle-check.svg",
  "assets/touch/circle-minus.svg",
  "boot.js",
  "design-game.css",
  "design-system.css",
  "styles/link.css",
  "design-system.js",
  "habit-game.html",
  "icon-192.png",
  "icon-512.png",
  "scripts/core.js",
  "scripts/extensions.js",
  "scripts/habits.js",
  "scripts/how-visual.js",
  "scripts/interaction.js",
  "scripts/interface.js",
  "scripts/rules-v2.js",
  "scripts/link.js",
  "styles/base.css",
  "styles/components.css",
  "styles/extensions.css",
  "styles/fonts39.css",
  "styles/habits.css"
].map(p => 'routine/' + p + (/\.(?:js|css)$/.test(p) ? '?v=' + ROUTINE_VER : ''));
const abs = p => new URL(p, BASE).href;

self.addEventListener('install', event => {
  event.waitUntil(Promise.all([
    caches.open(SHELL).then(cache =>
      Promise.all(CORE.map(p => cache.add(new Request(abs(p), { cache: 'reload' })).catch(() => null)))),
    warmRoutine()
  ]));
});
/* tải Shin Routine vào bộ nhớ riêng; tệp đã có thì bỏ qua, tệp lỗi thì để lần sau */
async function warmRoutine() {
  try {
    const cache = await caches.open(ROUTINE);
    await Promise.all(ROUTINE_FILES.map(async p => {
      const url = abs(p);
      if (await cache.match(url)) return;
      try { const r = await fetch(new Request(url, { cache: 'reload' })); if (r && r.ok) await cache.put(url, r); } catch (e) {}
    }));
  } catch (e) {}
}
async function routineReady() {
  try { const c = await caches.open(ROUTINE); const k = await c.keys(); return k.length >= ROUTINE_FILES.length; } catch (e) { return false; }
}
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== SHELL && k !== RUNTIME && k !== ROUTINE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('message', event => {
  const t = event.data && event.data.type;
  /* ACTIVATE_UPDATE: Proskills · SKIP_WAITING: nút "Cập nhật" trong Shin Routine */
  if (t === 'ACTIVATE_UPDATE' || t === 'SKIP_WAITING') event.waitUntil(self.skipWaiting());
  /* Shin Routine hỏi đã sẵn sàng mở khi mất mạng chưa */
  else if (t === 'GET_STATUS' && event.ports && event.ports[0]) {
    const port = event.ports[0];
    event.waitUntil(routineReady().then(ok => { if (!ok) warmRoutine(); port.postMessage({ coreReady: ok, version: VERSION }); }));
  }
});

async function trim(cache, max) {
  const keys = await cache.keys();
  if (keys.length > max) await Promise.all(keys.slice(0, keys.length - max).map(k => cache.delete(k)));
}
async function fromCache(request) {
  const exact = await caches.match(request);
  if (exact) return exact;
  return caches.match(request, { ignoreSearch: true });
}
async function offlinePage() {
  const r = await caches.match(abs('offline.html'));
  return r || new Response('Bạn đang mất mạng. Hãy kết nối lại để mở lần đầu.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
function networkFirst(event) {
  const request = event.request;
  const net = fetch(request).then(async response => {
    if (response && response.ok && response.type === 'basic') {
      try { const c = await caches.open(RUNTIME); await c.put(request, response.clone()); trim(c, 300); } catch (e) {}
    }
    return response;
  });
  event.waitUntil(net.then(() => undefined, () => undefined));
  return (async () => {
    const cached = await fromCache(request);
    if (!cached) {
      try { return await net; } catch (e) { return request.mode === 'navigate' ? offlinePage() : new Response('', { status: 503 }); }
    }
    let timer;
    const quick = net.then(r => (r && r.ok ? r : cached), () => cached);
    const slow = new Promise(resolve => { timer = setTimeout(() => resolve(cached), 2000); });
    return Promise.race([quick, slow]).finally(() => clearTimeout(timer));
  })();
}
/* tệp có ?v=: bộ nhớ trước (khớp đúng cả ?v=, không bỏ qua phần sau dấu ?) */
async function cacheFirst(event) {
  const request = event.request;
  const hit = await caches.match(request);
  if (hit) return hit;
  let r;
  /* PS1.3.54: mất mạng mà chưa có đúng ?v= → dùng bản đã lưu cùng tệp (khác ?v=, hoặc tải sẵn không có ?v=) */
  try { r = await fetch(request); } catch (e) { const old = await caches.match(request, { ignoreSearch: true }); if (old) return old; throw e; }
  if (r && r.ok && r.type === 'basic') {
    const copy = r.clone();
    event.waitUntil(caches.open(RUNTIME).then(c => c.put(request, copy).then(() => trim(c, 300))).catch(() => undefined));
  }
  return r;
}
/* hình, phông, âm thanh không có ?v=: mở bản đã lưu ngay, cập nhật chạy ngầm */
async function staleRevalidate(event) {
  const request = event.request;
  const hit = await fromCache(request);
  const net = fetch(request).then(async r => {
    if (r && r.ok && r.type === 'basic') { try { const c = await caches.open(RUNTIME); await c.put(request, r.clone()); } catch (e) {} }
    return r;
  });
  if (hit) { event.waitUntil(net.then(() => undefined, () => undefined)); return hit; }
  try { return await net; } catch (e) { return new Response('', { status: 503 }); }
}
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.headers.has('range')) return;
  const url = new URL(request.url);
  if (url.origin !== BASE.origin || !url.pathname.startsWith(BASE.pathname)) return;
  if (url.pathname.endsWith('/sw.js') || url.pathname.startsWith(BASE.pathname + 'lich-hoc/api/')) return;
  const page = request.mode === 'navigate' || /\.html?$/.test(url.pathname) || url.pathname.endsWith('/');
  if (page || url.pathname.endsWith('.webmanifest') || url.pathname.endsWith('/config.js')) event.respondWith(networkFirst(event));
  else if (/(^|&)v=/.test(url.search.slice(1))) event.respondWith(cacheFirst(event));
  else if (/\.(png|jpe?g|webp|gif|svg|woff2?|ttf|mp3|m4a|ogg|wav)$/i.test(url.pathname)) event.respondWith(staleRevalidate(event));
  else event.respondWith(networkFirst(event));
});
