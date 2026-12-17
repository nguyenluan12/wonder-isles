/**
 * Sinh mã service worker lúc build (xem plugin trong vite.config.ts):
 * lưu sẵn mọi file của bản build để chơi offline; trang luôn trả về index.html đã lưu khi mất mạng.
 */
export function cacheVersion(files: string[]): string {
  let h = 0x811c9dc5;
  for (const ch of [...files].sort().join("|")) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36);
}

export function buildServiceWorker(files: string[], version: string): string {
  const precache = ["./", ...files.filter((f) => f !== "index.html" && f !== "sw.js").map((f) => `./${f}`)];
  return `// Sinh tự động khi build — đừng sửa tay.
const CACHE = "qdtt-${version}";
const PRECACHE = ${JSON.stringify(precache)};

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("qdtt-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  if (req.mode === "navigate") {
    event.respondWith(fetch(req).catch(() => caches.match("./", { ignoreVary: true })));
    return;
  }
  event.respondWith(
    caches.match(req, { ignoreVary: true }).then((hit) => {
      if (hit) return hit;
      return fetch(req).then((res) => {
        // Lưu thêm font và tài nguyên tải sau để lần sau chơi offline vẫn đủ.
        if (res.ok && (req.url.startsWith(self.location.origin) || req.url.includes("fonts.g"))) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      });
    }),
  );
});
`;
}
