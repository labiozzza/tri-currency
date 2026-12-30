/* Normis: deterministic, save-atomic campaign artifact commerce. No network. */
export const MERCHANT_SCHEMA=1;
const freeze=Object.freeze;
export const TRADE_PRICES=freeze({
 runeRod:66,captainBlade:105,oathMail:96,pilgrimMantle:72,dawnDiadem:74,
 sentryHelm:83,focusRing:68,steadyRing:60,heartStone:92,morningStar:78
});
export const MERCHANTS=freeze({
 'capital-market':freeze({name:'Торговец Влас',title:'Лавка у городских ворот',portrait:'peasant-portrait.webp',minAct:2,
 stock:freeze(['runeRod','captainBlade','oathMail','pilgrimMantle','focusRing','steadyRing','heartStone'])})
});
export const sellPrice=key=>Object.hasOwn(TRADE_PRICES,key)?Math.floor(TRADE_PRICES[key]*.55):null;
const bad=(code,message)=>({ok:false,code,message});
const good=(extra={})=>({ok:true,...extra});
const LABELS={hp:'Здоровье',str:'Сила',dex:'Ловкость',def:'Броня',int:'Интеллект'};
const itemArt=freeze({roadBlade:'gear-00.webp',captainBlade:'gear-01.webp',runeRod:'gear-09.webp',oathMail:'gear-15.webp',morningStar:'gear-08.webp'});
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clone=x=>JSON.parse(JSON.stringify(x));
const validKey=(E,key)=>typeof key==='string'&&Object.hasOwn(TRADE_PRICES,key)&&!!E.ARTIFACTS?.[key]&&!E.ARTIFACTS[key].starter;
function validContext(state,E,id){
 const merchant=MERCHANTS[id],st=state?.story,bank=state?.artifactInventory;
 if(!merchant||!st||!st.heroId||st.act<merchant.minAct||st.finished||state.battle)return bad('unavailable','Торговля доступна только в мирной локации II акта.');
 if(!Number.isSafeInteger(st.gold)||st.gold<0)return bad('bad-gold','Не удалось проверить золото. Перезагрузите сохранение.');
 if(bank?.schema!==E.ARTIFACT_SCHEMA||!Array.isArray(bank.owned)||new Set(bank.owned).size!==bank.owned.length||bank.owned.some(k=>!Object.hasOwn(E.ARTIFACTS,k)))return bad('bad-inventory','Не удалось проверить общий сундук. Перезагрузите сохранение.');
 return good({merchant,st,bank})
}
function readTrade(state,E,id){
 const check=validContext(state,E,id);
 if(!check.ok)return check;
 const {merchant,st}=check,raw=st.trade;
 if(raw!==undefined&&(!raw||raw.schema!==MERCHANT_SCHEMA||!Number.isSafeInteger(raw.revision)||raw.revision<0||!raw.shops||typeof raw.shops!=='object'||Array.isArray(raw.shops)||!Array.isArray(raw.history)))return bad('bad-trade','Данные торговца неизвестного формата. Покупка не изменит сохранение.');
 const trade=raw?clone(raw):{schema:MERCHANT_SCHEMA,revision:0,shops:{},history:[]};
 if(!Object.hasOwn(trade.shops,id))trade.shops[id]={stock:[...merchant.stock]};
 const shop=trade.shops[id];
 if(!shop||!Array.isArray(shop.stock)||new Set(shop.stock).size!==shop.stock.length||shop.stock.some(k=>!validKey(E,k)))return bad('bad-stock','Не удалось проверить товары лавки.');
 return good({...check,trade,shop})
}
export function merchantOffer(state,E,id,kind,key){
 const ctx=readTrade(state,E,id);
 if(!ctx.ok)return ctx;
 if(!['buy','sell'].includes(kind)||typeof key!=='string'||!Object.hasOwn(E.ARTIFACTS,key))return bad('unknown-item','Нет такого предмета.');
 const {st,bank,shop}=ctx,item=E.ARTIFACTS[key],owned=bank.owned.includes(key),owner=E.artifactOwner(state,key);
 if(item.starter||!validKey(E,key))return bad('starter','Стартовое снаряжение нельзя продать.');
 const price=kind==='buy'?TRADE_PRICES[key]:sellPrice(key);
 if(kind==='buy'){
  if(owned)return bad('owned','Эта уникальная вещь уже у дружины.');
  if(!shop.stock.includes(key))return bad('sold-out','В лавке больше нет этого предмета.');
  if(st.gold<price)return bad('insufficient-gold','Не хватает '+(price-st.gold)+' золота.');
 }else{
  if(!owned)return bad('not-owned','Предмета нет в общем сундуке.');
  if(owner)return bad('equipped','Сначала снимите вещь с '+owner.name+'.');
  if(!Number.isSafeInteger(st.gold+price))return bad('bad-gold','Не удалось проверить итоговую сумму.');
 }
 return good({price,key,kind,revision:ctx.trade.revision})
}
export function merchantView(state,E,id){
 const ctx=readTrade(state,E,id);if(!ctx.ok)return ctx;
 const {merchant,shop,st,bank,trade}=ctx;
 const buyKeys=[...new Set([...merchant.stock,...shop.stock])];
 const row=(key,kind)=>{
  const item=E.ARTIFACTS[key],owner=E.artifactOwner(state,key),offer=merchantOffer(state,E,id,kind,key);
  return {key,name:item.name,slot:item.slot,bonus:{...item.bonus},starter:!!item.starter,icon:itemArt[key]||null,
   glyph:E.ARTIFACT_SLOTS[item.slot]?.icon||'◇',price:kind==='buy'?TRADE_PRICES[key]??null:sellPrice(key),
   owned:bank.owned.includes(key),owner:owner?.name||null,stock:shop.stock.includes(key)?1:0,
   available:offer.ok,reason:offer.ok?'':offer.message,code:offer.ok?'':offer.code}
 };
 return good({merchant,revision:trade.revision,gold:st.gold,buy:buyKeys.map(k=>row(k,'buy')),sell:bank.owned.map(k=>row(k,'sell')),history:trade.history.slice(-3)})
}
/** All validations rerun on each click. Mutations touch only three fields. */
export function applyMerchantTrade(state,E,id,kind,key){
 const ctx=readTrade(state,E,id);if(!ctx.ok)return ctx;
 const check=merchantOffer(state,E,id,kind,key);if(!check.ok)return check;
 const {st,bank,trade,shop}=ctx,{price}=check;
 if(trade.revision>=Number.MAX_SAFE_INTEGER)return bad('bad-trade','Журнал торговли переполнен.');
 const nextOwned=kind==='buy'?[...bank.owned,key]:bank.owned.filter(v=>v!==key);
 const nextGold=st.gold+(kind==='buy'?-price:price);
 shop.stock=kind==='buy'?shop.stock.filter(v=>v!==key):[...new Set([...shop.stock,key])];
 trade.revision++;
 trade.history=[...trade.history.slice(-29),{revision:trade.revision,merchant:id,kind,key,price}];
 // After completing every validation, commit the calculated state together.
 bank.owned=nextOwned;st.gold=nextGold;st.trade=trade;
 return good({key,kind,price,gold:nextGold,revision:trade.revision,message:(kind==='buy'?'Куплено: ':'Продано: ')+E.ARTIFACTS[key].name+' · '+(kind==='buy'?'−':'+')+price+' золота'})
}
/** Save is the existing synchronous compare-and-set story save callback. */
export function tradeTransaction(state,E,id,kind,key,save){
 if(typeof save!=='function')return bad('no-save','Сохранение недоступно.');
 const st=state?.story,bank=state?.artifactInventory,had=st&&Object.hasOwn(st,'trade');
 const snapshot={gold:st?.gold,trade:st?.trade,owned:bank?.owned};
 const result=applyMerchantTrade(state,E,id,kind,key);
 if(!result.ok)return result;
 try{if(save()===true)return result}catch{}
 st.gold=snapshot.gold;bank.owned=snapshot.owned;if(had)st.trade=snapshot.trade;else delete st.trade;
 return bad('save-failed','Не удалось сохранить операцию. Золото и предметы не изменены. Перезагрузите игру.')
}
function itemMarkup(r,kind,selected){
 const art=r.icon?'<img src="./assets/'+esc(r.icon)+'" alt="" draggable="false">':'<span aria-hidden="true">'+esc(r.glyph)+'</span>';
 const sub=r.starter?'Стартовый':r.owner?'Надето':kind==='buy'&&r.owned?'У дружины':kind==='buy'&&!r.stock?'Продано':r.price!==null?r.price+' з.':'—';
 return '<button type="button" class="merchant-item '+(selected?'selected ':'')+(!r.available?'unavailable ':'')+'" data-trade-item="'+esc(r.key)+'" data-trade-kind="'+kind+'" aria-pressed="'+!!selected+'" aria-label="'+esc(r.name+' · '+sub)+'"><span class="merchant-socket">'+art+'</span><b>'+esc(r.name)+'</b><small>'+esc(sub)+'</small></button>'
}
function bonusMarkup(r){return Object.entries(r.bonus).map(([k,v])=>'<span>'+esc(LABELS[k]||k)+' <b>+'+esc(v)+'</b></span>').join('')}
/** Mount on existing exploration without replacing scene or changing navigation. */
export function mountMerchant(panel,{state,E,merchantId='capital-market',save,onClose=()=>{}}={}){
 const initial=merchantView(state,E,merchantId);if(!initial.ok)return null;
 const dialog=document.createElement('dialog');dialog.className='normis-merchant';dialog.setAttribute('aria-labelledby','merchant-title');dialog.setAttribute('aria-modal','true');
 dialog.dataset.merchantId=merchantId;dialog.innerHTML='<section class="merchant-frame"><header class="merchant-header"><div class="merchant-identity"><img src="./assets/'+esc(initial.merchant.portrait)+'" alt="" draggable="false"><div><small>ТОРГОВАЯ ЛАВКА</small><h2 id="merchant-title">'+esc(initial.merchant.name)+'</h2><span>'+esc(initial.merchant.title)+'</span></div></div><div class="merchant-purse"><i aria-hidden="true">●</i> <strong id="merchant-gold"></strong><small>золота дружины</small></div><button type="button" class="merchant-exit" aria-label="Закрыть торговлю">✕</button></header><div class="merchant-trays"><section class="merchant-tray"><h3>Товары торговца</h3><div class="merchant-grid" id="merchant-stock"></div></section><section class="merchant-tray"><h3>Общий сундук</h3><div class="merchant-grid" id="merchant-chest"></div></section></div><div class="merchant-detail" id="merchant-detail"></div><footer class="merchant-footer"><p id="merchant-message" aria-live="polite"></p><button type="button" id="merchant-action" disabled>Выберите предмет</button></footer><small class="merchant-hint">Покупка необязательна. Уникальные вещи — в общем сундуке; экипируйте их в окне предводителя. Стартовые и надетые вещи не продаются.</small></section>';
 let selected=null,kind='buy',busy=false,disposed=false,message='Выберите товар или вещь из сундука.';
 const q=s=>dialog.querySelector(s);
 const previous=document.activeElement;
 function render(){
  if(disposed)return;const v=merchantView(state,E,merchantId);if(!v.ok){message=v.message;q('#merchant-message').textContent=message;q('#merchant-action').disabled=true;return}
  q('#merchant-gold').textContent=v.gold;
  q('#merchant-stock').innerHTML=v.buy.map(r=>itemMarkup(r,'buy',kind==='buy'&&r.key===selected)).join('');
  q('#merchant-chest').innerHTML=v.sell.map(r=>itemMarkup(r,'sell',kind==='sell'&&r.key===selected)).join('');
  const r=(kind==='buy'?v.buy:v.sell).find(r=>r.key===selected);
  q('#merchant-detail').innerHTML=r?'<div><h3>'+esc(r.name)+'</h3><p>'+esc(E.ARTIFACT_SLOTS[r.slot].label)+(r.owner?' · У '+esc(r.owner):'')+'</p></div><div class="merchant-bonuses">'+bonusMarkup(r)+'</div><div class="merchant-detail-price">'+(r.price!==null?(kind==='buy'?'Купить за ':'Продать за ')+r.price+' золота':'Не продаётся')+(r.available?'':'<small>'+esc(r.reason)+'</small>')+'</div>':'<p>Торговец показывает товары слева, ваши вещи — справа. Сравните бонусы прежде, чем тратить золото.</p>';
  const btn=q('#merchant-action');btn.disabled=busy||!r?.available;btn.textContent=r?(kind==='buy'?'Купить':'Продать')+(r.price!==null?' · '+r.price+' з.':''):'Выберите предмет';
  q('#merchant-message').textContent=message;
 }
 function choose(e){
  const b=e.target.closest('[data-trade-item]');if(!b||busy||disposed)return;
  selected=b.dataset.tradeItem;kind=b.dataset.tradeKind;message='';render();
  const focus=[...dialog.querySelectorAll('[data-trade-item]')].find(r=>r.dataset.tradeItem===selected&&r.dataset.tradeKind===kind);focus?.focus({preventScroll:true})
 }
 function dispose(notify=false){
  if(disposed)return;disposed=true;if(dialog.open)dialog.close();dialog.remove();
  if(previous?.isConnected&&typeof previous.focus==='function')previous.focus({preventScroll:true});if(notify)onClose()
 }
 dialog.addEventListener('click',choose);q('.merchant-exit').onclick=()=>dispose(true);
 dialog.addEventListener('cancel',e=>{e.preventDefault();dispose(true)});
 q('#merchant-action').onclick=()=>{
  if(busy||!selected||disposed)return;
  busy=true;q('#merchant-action').disabled=true;
  const result=tradeTransaction(state,E,merchantId,kind,selected,save);message=result.message;
  if(result.ok)selected=null;busy=false;render()
 };
 (panel||document.body).appendChild(dialog);render();dialog.showModal();q('.merchant-exit').focus();
 return {close:()=>dispose(true),dispose:()=>dispose(false),dialog}
}
