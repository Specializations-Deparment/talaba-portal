// Final portal scope; no authenticated content caching.
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('push',e=>{let d={};try{d=e.data.json()}catch{}e.waitUntil(self.registration.showNotification(String(d.title||'Student Performance Portal'),{body:String(d.body||'Salam!'),icon:new URL('icon-192.png',self.registration.scope).href,tag:String(d.tag||'portal-reminder'),data:{url:self.registration.scope}}));});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil((async()=>{const url=self.registration.scope;for(const c of await self.clients.matchAll({type:'window',includeUncontrolled:true})){if(c.url.startsWith(url)){await c.focus();return;}}await self.clients.openWindow(url);})());});
