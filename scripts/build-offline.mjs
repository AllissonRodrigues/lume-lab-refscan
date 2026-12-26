import {readdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
async function walk(dir){const out=[];for(const e of await readdir(dir,{withFileTypes:true})){const p=dir+'/'+e.name; e.isDirectory()?out.push(...await walk(p)):out.push(p)}return out}
const paths=(await walk('dist')).filter(x=>!x.endsWith('/sw.js')).sort();
const hash=createHash('sha256');for(const path of paths)hash.update(await readFile(path))
const version=hash.digest('hex').slice(0,12);
const urls=paths.map(x=>'./'+x.slice(5));
await writeFile('dist/sw.js',`const prefix='lume-refscan-'+self.registration.scope+'-';
const key=prefix+'${version}';
const assets=${JSON.stringify(urls)};
self.addEventListener('install',event=>event.waitUntil((async()=>{const cache=await caches.open(key);await cache.addAll(assets);await self.skipWaiting()})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith(prefix)&&k!==key)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('fetch',event=>{const r=event.request;if(r.method!=='GET'||!r.url.startsWith(self.registration.scope))return;
event.respondWith((async()=>{const cache=await caches.open(key);if(r.mode==='navigate'){try{return await fetch(r)}catch{return await cache.match('./index.html')||Response.error()}}return await cache.match(r)||fetch(r)})())});`);
console.log('Offline cache:',version,paths.length,'assets');
