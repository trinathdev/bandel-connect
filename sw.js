
self.addEventListener("install", event => {
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(self.clients.claim());
});

/* PWA fetch handler */
self.addEventListener("fetch", event => {
  const request = event.request;

  if (request.method !== "GET") return;

  const url = new URL(request.url);

  if (url.origin !== self.location.origin) return;

  event.respondWith(fetch(request));
});

/* PUSH NOTIFICATIONS */
self.addEventListener("push", event => {
  let data = {};

  try {
    data = event.data ? event.data.json() : {};
  } catch (error) {
    data = {
      title: "Bandel Connect",
      body: event.data
        ? event.data.text()
        : "You have a new notification."
    };
  }

  const title = data.title || "Bandel Connect";

  const options = {
    body: data.body || "You have a new notification.",
    icon: "./icon-192.png",
    badge: "./icon-192.png",
    data: {
      url: data.url || "./"
    },
    vibrate: [200, 100, 200]
  };

  event.waitUntil(
    self.registration.showNotification(title, options)
  );
});

/* NOTIFICATION CLICK */
self.addEventListener("notificationclick", event => {
  event.notification.close();

  event.waitUntil((async () => {
    const scopeUrl = new URL(self.registration.scope);
    const rawUrl = event.notification.data?.url || "./";

    let targetUrl;

    try {
      targetUrl = new URL(rawUrl, scopeUrl);
    } catch (error) {
      targetUrl = scopeUrl;
    }

    if (
      targetUrl.origin !== scopeUrl.origin ||
      !targetUrl.pathname.startsWith(scopeUrl.pathname)
    ) {
      targetUrl = scopeUrl;
    }

    const windows = await self.clients.matchAll({
      type: "window",
      includeUncontrolled: true
    });

    for (const client of windows) {
      if (
        client.url.startsWith(scopeUrl.origin + scopeUrl.pathname) &&
        "navigate" in client
      ) {
        try {
          await client.navigate(targetUrl.href);
          return await client.focus();
        } catch (error) {
          // Open a new window if navigation fails.
        }
      }
    }

    return self.clients.openWindow(targetUrl.href);
  })());
});
