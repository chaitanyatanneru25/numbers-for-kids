// Keeps a copy of the app on the device, so it opens without the internet
// and without the Python program running.
const CACHE = 'maths-app-{{ version }}';
const FILES = {{ files | tojson }};
const PATIENCE = 4000; // Milliseconds to wait for a slow network before using the copy

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE)
            .then(cache => cache.addAll(FILES.map(file => new Request(file, { cache: 'reload' }))))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then(names => Promise.all(names
                .filter(name => name.startsWith('maths-app-') && name !== CACHE)
                .map(name => caches.delete(name))))
            .then(() => self.clients.claim())
    );
});

// Newest version first, and the saved copy when there is no answer
async function answer(request) {
    const cache = await caches.open(CACHE);
    const saved = await cache.match(request, { ignoreSearch: true })
        || (request.mode === 'navigate' ? await cache.match('./') : undefined);
    const fresh = fetch(request, { cache: 'no-cache' });
    if (!saved) return fresh;

    const tooSlow = new Promise(resolve => setTimeout(resolve, PATIENCE));
    const response = await Promise.race([fresh.catch(() => undefined), tooSlow]);
    return response && response.ok ? response : saved;
}

const ours = new Set(FILES.map(file => new URL(file, self.registration.scope).pathname));

self.addEventListener('fetch', (event) => {
    if (event.request.method === 'GET' && ours.has(new URL(event.request.url).pathname)) {
        event.respondWith(answer(event.request));
    }
});
