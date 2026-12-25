// الموقع بلا عامل خدمة. من سجّل القديم يصله هذا الملف، فيمحو ما حفظه ويزيل نفسه. لا يُحذف: متصفح لا يجده يُبقي القديم.
addEventListener('install', () => skipWaiting());
addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) await caches.delete(name);
    await registration.unregister();
  })());
});
