// cache เปลือกแอปให้เปิดได้ตอนออฟไลน์ (แผนที่ดาวเทียมต้องต่อเน็ต) — เปลี่ยนเลขเวอร์ชัน C ทุกครั้งที่แก้ไฟล์
const C = 'pws-estimate-1.3';
const FILES = ['./', './index.html', './style.css', './app.js', './data.js', './room.js', './view3d.js', './manifest.json', './icon.svg',
  'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css', 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js', 'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(FILES)).catch(() => {})); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || /arcgisonline|nominatim/.test(e.request.url)) return;   // แผนที่/ค้นหา ผ่านตรง
  e.respondWith(fetch(e.request).catch(() => caches.match(e.request)));
});
