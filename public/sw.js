// Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0.
// Bumped so caches that hold the app page under /assets/index.js are dropped.
const VERSION = "v3";
const CACHE_NAME = `turtle-tracer-${VERSION}`;

// Build output has hashed names, so it is cached as it is fetched (see below).
const APP_STATIC_RESOURCES = [
  "/",
  "/favicon.ico",
  "/fields/centerstage.webp",
  "/fields/intothedeep.webp",
  "/fields/decode.webp",
  "/fields/biobuzz.webp",
  "/robot.png",
  "/fonts/Poppins-Regular.ttf",
  "/fonts/Poppins-SemiBold.ttf",
  "/fonts/Poppins-Light.ttf",
  "/fonts/Poppins-ExtraLight.ttf",
];

globalThis.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      try {
        // Waiting keeps the worker installing until the files are cached.
        await cache.addAll(APP_STATIC_RESOURCES);
      } catch (err) {
        // The app still works online if a file couldn't be cached.
        console.warn("Failed to cache app resources:", err);
      }
    })(),
  );
});

globalThis.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names.map((name) => {
          if (name !== CACHE_NAME) {
            return caches.delete(name);
          }
          return undefined;
        }),
      );
      await clients.claim();
    })(),
  );
});

globalThis.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;

  // Use a Network First, falling back to cache strategy
  // This ensures users always get the latest version if online,
  // while still being able to load the app when offline.
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);

      try {
        const networkResponse = await fetch(event.request);

        if (networkResponse?.ok) {
          event.waitUntil(
            cache
              .put(event.request, networkResponse.clone())
              .catch((err) => console.warn("Failed to update cache:", err)),
          );
        }
        return networkResponse;
      } catch {
        const cachedResponse = await cache.match(event.request);
        if (cachedResponse) {
          return cachedResponse;
        }

        // 3. If it's a navigation request and we're offline, return the cached index.html
        if (event.request.mode === "navigate") {
          const cachedIndex = await cache.match("/");
          if (cachedIndex) return cachedIndex;
        }

        return new Response("Offline and not found in cache", {
          status: 503,
          statusText: "Service Unavailable",
        });
      }
    })(),
  );
});
