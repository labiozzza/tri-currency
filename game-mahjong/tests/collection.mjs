import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const base=process.env.MAHJONG_COLLECTION_URL || 'https://labiozzza.github.io/tri-currency/';
const apps=[['','#amount-0','/tri-currency/sw.js'],['bus-loop/','#app canvas','/bus-loop/sw.js'],
 ['2048/','.tile','/2048/sw.js'],['mahjong/','.tile','/mahjong/sw.js']];
const b=await chromium.launch({channel:'chrome'});try{
 const c=await b.newContext();const p=await c.newPage();
 async function go([sub,selector,sw],reload=false){
  const r=reload?await p.reload():await p.goto(base+sub);assert.equal(r.status(),200);
  await p.locator(selector).first().waitFor({timeout:30000});
  await p.waitForFunction(sw=>navigator.serviceWorker.controller?.scriptURL.endsWith(sw),sw,{timeout:30000});
  const title=await p.title();console.log(sub||'MoneyFlip',reload?'reload':'enter',title);
 }
 for(const a of apps)await go(a);
 const before=(await p.evaluate(()=>caches.keys())).sort();
 assert.equal(before.length,4,JSON.stringify(before));
 await c.setOffline(true);
 for(const a of [...apps].reverse()){await go(a);await go(a,true);}
 const after=(await p.evaluate(()=>caches.keys())).sort();assert.deepEqual(after,before);
 console.log('PASS four apps, distinct controllers and unchanged caches offline',after);
 await c.close();
}finally{await b.close();}
