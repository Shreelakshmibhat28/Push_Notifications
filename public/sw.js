self.addEventListener('install', (event) => {
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil(self.clients.claim());
});

self.addEventListener("push", (event) => {
  if (!event.data) {
    console.log("No data in push");
    return;
  }

  const data = event.data.json();
  console.log(data);

  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.message,
    })
  );
});

