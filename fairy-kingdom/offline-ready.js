/* Verify the current installed application's own cache, not a different Safari window. */
(()=>{
 const sw=navigator.serviceWorker,standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
 const css=document.createElement('style');css.textContent='#offline-ready{min-width:32px;min-height:34px;border:1px solid currentColor;border-radius:8px;font:700 10px/1.1 system-ui;color:inherit;background:transparent;padding:4px;white-space:nowrap;cursor:pointer}#offline-ready[data-state=ready]{color:#388d76}#offline-ready-dialog{position:fixed;z-index:10000;inset:0;margin:auto;box-sizing:border-box;width:min(90vw,350px);height:fit-content;max-height:80vh;padding:18px;border:1px solid #719b88;border-radius:18px;background:#f8f4e8;color:#183428;box-shadow:0 12px 40px #0005;font:15px/1.4 system-ui;text-align:left;overflow:auto}#offline-ready-dialog::backdrop{background:#142a26a6}#offline-ready-dialog button{min-height:38px;cursor:pointer;padding:8px 10px;border:1px solid #719b88;border-radius:8px;background:#fff;color:#183428;font:700 13px system-ui;margin:4px}#offline-ready-dialog h2{font:700 20px/1.3 system-ui;margin:0 0 8px;color:#183428}#offline-ready-dialog p{margin:8px 0}#offline-ready-dialog small{display:block;color:#365f52}#offline-ready-dialog progress{width:100%}#offline-ready-dialog [hidden]{display:none!important}';document.head.append(css);
 const b=document.createElement('button');b.id='offline-ready';b.type='button';b.textContent='⤓ Офлайн';b.setAttribute('aria-label','Проверить готовность игры без интернета');
 const place=document.querySelector('.home-foot')||document.querySelector('main header')||document.querySelector('header');if(!place)return;place.append(b);
 let extra=null;const foot=document.querySelector('#build-info');if(foot){extra=b.cloneNode(true);extra.id='offline-ready-intro';extra.style.cssText='border:1px solid currentColor;border-radius:8px;padding:5px;font:700 12px system-ui';foot.append(extra)}
 const d=document.createElement('dialog');d.id='offline-ready-dialog';d.innerHTML='<h2>Игра без интернета</h2><p role="status" id="offline-current" aria-live="polite">Проверяем это окно…</p><progress max="100" hidden></progress><small id="offline-where"></small><p><button type="button" id="offline-refresh">Загрузить / проверить</button><button type="button" id="offline-reload" hidden>Открыть игру</button><button type="button" id="offline-close">Назад</button></p><small>Не удаляй игру или данные Safari: там сохранения.</small>';document.body.append(d);
 const st=d.querySelector('#offline-current'),prog=d.querySelector('progress'),refresh=d.querySelector('#offline-refresh'),reload=d.querySelector('#offline-reload');
 d.querySelector('#offline-where').textContent=standalone?'Проверяем игру с иконки «Домой». После готовности закрой её, включи авиарежим, открой ту же иконку и сделай один ход.':'Проверяем это окно браузера. Если играешь с иконки «Домой», открой её с интернетом и повтори проверку внутри игры: у приложения может быть отдельное хранилище.';
 let reg=null,busy=false,checking=null,readyController=null;
 const render=(text,kind,label,n=null)=>{st.textContent=text;b.dataset.state=kind;b.textContent=label;b.title=text;if(extra){extra.textContent=label;extra.title=text}prog.hidden=n===null;if(n!==null)prog.value=n};
 function probe(worker){return new Promise(resolve=>{if(!worker)return resolve(null);const ch=new MessageChannel();let done=false;const finish=value=>{if(done)return;done=true;clearTimeout(t);ch.port1.close();resolve(value)};const t=setTimeout(()=>finish(null),3500);ch.port1.onmessage=e=>finish(e.data);try{worker.postMessage({type:'OFFLINE_READY'},[ch.port2])}catch{finish(null)}})}
 async function innerCheck(){if(!sw||!window.isSecureContext||!('caches'in window)){render('Браузер не поддерживает офлайн-установку. Открой игру в обычном Safari или Chrome.','error','! Офлайн');return false}const worker=sw.controller,reply=await probe(worker);
  if(reply?.ready===true&&worker?.state==='activated'&&sw.controller===worker){readyController=worker;render('✓ Все '+reply.total+' игровых файлов загружены в этом приложении. Можно отключать интернет.','ready','✓ Офлайн',100);reload.hidden=false;return true}
  readyController=null;reload.hidden=true;if(reg?.installing){render('Загружаем игровые файлы. Оставь эту игру открытой с интернетом.','busy','⤓ Офлайн')}else render('Офлайн пока не подтверждён. Оставь интернет включённым и нажми «Загрузить / проверить».','warn','! Офлайн');return false
 }
 function check(){if(checking)return checking;checking=innerCheck().catch(()=>false).finally(()=>{checking=null});return checking}
 async function register(){if(!sw)return null;try{reg=await sw.register('./sw.js',{scope:'./',updateViaCache:'none'});reg.addEventListener('updatefound',()=>void check());return reg}catch(e){render('Офлайн не подтверждён: '+(e?.message||'нет соединения'),'error','! Офлайн');return null}}
 async function prepare(){if(busy||!sw)return;busy=true;refresh.disabled=true;render('Проверяем все игровые файлы…','busy','⤓ Офлайн');try{
  reg=reg||await register();
  if(reg&&!reg.installing)try{await Promise.race([reg.update(),new Promise(r=>setTimeout(r,8000))])}catch{}
  // An automatic online check and a user's button tap can overlap. Repair
  // every still-incomplete active cache periodically, not only once at entry.
  let lastRepair=-Infinity;
  for(let i=0;i<120;i++){
   const complete=await check();
   if(complete&&!reg?.installing&&!reg?.waiting)return;
   if(!navigator.onLine&&!reg?.installing)return;
   if(!complete&&navigator.onLine&&sw.controller?.state==='activated'&&!reg?.installing&&!reg?.waiting&&Date.now()-lastRepair>=5000){
    lastRepair=Date.now();try{sw.controller.postMessage({type:'OFFLINE_REPAIR'})}catch{}
   }
   await new Promise(r=>setTimeout(r,1000));
  }
  if(!(await check()))render('Загрузка ещё не подтверждена. Повтори при стабильном подключении.','warn','! Офлайн');
 }finally{busy=false;refresh.disabled=false}}
 const open=()=>{if(!d.open){try{d.showModal()}catch{d.show()}};void prepare()};b.onclick=open;if(extra)extra.onclick=open;refresh.onclick=prepare;reload.onclick=()=>{d.close();location.reload()};d.querySelector('#offline-close').onclick=()=>d.close();
 if(sw){sw.addEventListener('controllerchange',()=>void check());window.addEventListener('pageshow',()=>void check());window.addEventListener('online',()=>void prepare());window.addEventListener('offline',()=>void check());document.addEventListener('visibilitychange',()=>{if(!document.hidden)void check()});void register().then(()=>check());setInterval(()=>{if(!document.hidden&&(reg?.installing||!readyController))void check()},2200)}else void check();
})();
