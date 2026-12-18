// خدمة بسيطة عشان المنصة تتثبت كتطبيق على الموبايل. ما بتحفظش بيانات، كل الطلبات بتروح للنت زي ما هي.
self.addEventListener('install',e=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',()=>{});
