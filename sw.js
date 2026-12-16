const CACHE_NAME = "waste-app-v1";
const FILES_TO_CACHE = [
    "/",
    "/index.html",
    "/styles.css",
    "/app.js",
    "/manifest.json"
];

// Установка: сохраняем все файлы в кэш
self.addEventListener("install", (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            console.log("📦 Кэшируем файлы приложения");
            return cache.addAll(FILES_TO_CACHE);
        })
    );
});

// Активация: удаляем старые версии кэша
self.addEventListener("activate", (event) => {
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames.map((name) => {
                    if (name !== CACHE_NAME) {
                        console.log("🗑 Удаляем старый кэш:", name);
                        return caches.delete(name);
                    }
                })
            );
        })
    );
});

// Перехват запросов: если есть интернет — берём из сети, если нет — из кэша
self.addEventListener("fetch", (event) => {
    event.respondWith(
        caches.match(event.request).then((response) => {
            return response || fetch(event.request);
        })
    );
});