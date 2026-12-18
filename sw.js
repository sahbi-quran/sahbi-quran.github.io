// خدمة بسيطة عشان المنصة تتثبت كتطبيق على الموبايل، وتعرض التنبيهات. ما بتحفظش بيانات، كل الطلبات بتروح للنت زي ما هي.
self.addEventListener('install',e=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',()=>{});
self.addEventListener('push',e=>{let d={};try{d=e.data?e.data.json():{}}catch(_){d={body:e.data?e.data.text():''}}
 e.waitUntil(self.registration.showNotification(d.title||'صاحبي القرآن',{body:d.body||'',icon:'icon-192.png',badge:'icon-192.png',lang:'ar',dir:'rtl',data:{url:d.url||'./'}}))});
self.addEventListener('notificationclick',e=>{e.notification.close();const u=(e.notification.data&&e.notification.data.url)||'./';
 e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{for(const c of cs)if(c.url.split('?')[0]===u&&'focus' in c)return c.focus();return self.clients.openWindow(u)}))});
