
const CACHE_NAME = "bandel-connect-v1";
const APP_PREFIX = new URL("./", self.registration.scope).pathname;

const APP_FILES = [
  "./",
  "./index.html",
  "./manifest.json"
];

// INSTALL
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_FILES))
      .catch((error) => {
        console.error("Cache installation error:", error);
      })
  );

  self.skipWaiting();
});

// ACTIVATE
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) =>
            key.startsWith("bandel-connect-") &&
            key !== CACHE_NAME
          )
          .map((key) => caches.delete(key))
      )
    )
  );

  self.clients.claim();
});

// OFFLINE SUPPORT
self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);

  if (
    request.method !== "GET" ||
    url.origin !== self.location.origin ||
    url.pathname.startsWith("/rest/") ||
    url.pathname.startsWith("/auth/") ||
    url.pathname.startsWith("/functions/")
  ) {
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => {
        return (
          await caches.match(request) ||
          await caches.match("./index.html") ||
          Response.error()
        );
      })
    );
    return;
  }

  event.respondWith(
    fetch(request).then((response) => {
      if (response.ok) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => {
          cache.put(request, copy);
        });
      }
      return response;
    }).catch(async () => {
      return (await caches.match(request)) || Response.error();
    })
  );
});

// PUSH NOTIFICATIONS
self.addEventListener("push", (event) => {
  let payload = {};

  try {
    payload = event.data ? event.data.json() : {};
  } catch (error) {
    payload = {
      body: event.data ? event.data.text() : ""
    };
  }

  const notification = payload.notification || payload;

  const title =
    notification.title ||
    payload.title ||
    "🌿 Bandel Connect";

  const body =
    notification.body ||
    payload.body ||
    "New update from Bandel Connect";

  const data = {
    ...payload.data,
    ...notification.data
  };

  const targetUrl =
    data.url ||
    payload.url ||
    notification.url ||
    "./";

  event.waitUntil(
    self.registration.showNotification(title, {
      body: body,
      data: {
        url: targetUrl
      },
      tag: data.tag || undefined,
      renotify: false,
      vibrate: [200, 100, 200]
    })
  );
});

// NOTIFICATION CLICK
self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  event.waitUntil((async () => {
    const rawUrl = event.notification.data?.url || "./";

    let targetUrl;

    try {
      targetUrl = new URL(rawUrl, self.registration.scope);

      if (
        targetUrl.origin !== self.location.origin ||
        !targetUrl.pathname.startsWith(APP_PREFIX)
      ) {
        targetUrl = new URL("./", self.registration.scope);
      }
    } catch (error) {
      targetUrl = new URL("./", self.registration.scope);
    }

    const windows = await self.clients.matchAll({
      type: "window",
      includeUncontrolled: true
    });

    for (const client of windows) {
      if ("focus" in client) {
        if ("navigate" in client) {
          await client.navigate(targetUrl.href);
        }

        return client.focus();
      }
    }

    return self.clients.openWindow(targetUrl.href);
  })());
});
