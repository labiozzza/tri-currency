from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
import threading,json,time,traceback,sys,tempfile,os,hashlib,datetime
from playwright.sync_api import sync_playwright
P=Path(__file__).resolve().parents[2];Q=Path(os.environ.get('NORMIS_QA_DIR') or tempfile.mkdtemp(prefix='normis-m4-'));Q.mkdir(exist_ok=True);Y=Q/'screens';Y.mkdir(exist_ok=True)
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(P)));threading.Thread(target=server.serve_forever,daemon=True).start()
URL='http://127.0.0.1:%s/normis-outpost/?qa=1'%server.server_port
result={'url':URL,'checks':{},'errors':[],'httpErrors':[],'screens':[],'battles':[]}
def shot(p,name,full=False):
 path=Y/(name+'.png');p.screenshot(path=str(path),full_page=full);result['screens'].append(str(path));print('SHOT',name,flush=True)
def init(p):
 p.on('pageerror',lambda e:result['errors'].append(str(e)))
 p.on('response',lambda r:result['httpErrors'].append([r.status,r.url]) if r.status>=400 and 'favicon.ico' not in r.url else None)
 p.goto(URL,wait_until='domcontentloaded');p.wait_for_function("window.__normisOutpostQA&&window.__normisOutpostQA.assetFail()===0",timeout=20000);p.wait_for_function("navigator.serviceWorker.controller!==null",timeout=20000)
def snap(p):return p.evaluate("window.__normisOutpostQA.snapshot()")
def worker(p,id):return next(w for w in snap(p)['workers'] if w['id']==id)
def cell(p,q,r,touch=False):
 p.locator('#map').scroll_into_view_if_needed();p.wait_for_timeout(180);x,y=p.evaluate("([q,r])=>window.__normisOutpostQA.cellPoint(q,r)",[q,r])
 if touch:p.touchscreen.tap(x,y)
 else:p.mouse.click(x,y)
def build(p,kind,touch=False):
 p.wait_for_function("k=>window.__normisOutpostQA.validSites(k).length>0",arg=kind,timeout=40000);b=p.locator('[data-build='+kind+']');b.tap() if touch else b.click()
 if touch:p.wait_for_timeout(700)
 sites=p.evaluate("k=>window.__normisOutpostQA.validSites(k)",kind)
 for q,r in sites:
  cell(p,q,r,touch);target=p.locator('#mapConfirm') if touch else p.locator('#confirm')
  if target.is_enabled():break
 else:raise Exception('no valid site '+kind)
 target.tap() if touch else target.click();p.wait_for_function("k=>window.__normisOutpostQA.snapshot().buildings.some(b=>b.type===k&&b.finished)",arg=kind,timeout=25000)
 return next(b for b in snap(p)['buildings'] if b['type']==kind)
def wait_ready(p):
 p.wait_for_function("()=>{const e=window.__normisOutpostQA.snapshot().expedition,b=e?.battle,u=b&&b.units.find(x=>x.id===b.turns[b.cursor]);return !!b&&!window.__normisOutpostQA.battleBusy()&&(b.phase==='done'||u?.side===0)}",timeout=25000)
def select_squad(p,ids):
 for id in ids:
  loc=p.locator('[data-squad-person='+id+'] input');assert loc.is_enabled(),id;loc.check()
 assert p.locator('#launchExpedition').is_enabled();p.locator('#launchExpedition').click()
 assert snap(p)['expedition']['status']=='departing'
 p.wait_for_function("window.__normisOutpostQA.snapshot().expedition?.status==='battle'",timeout=12000)
 p.wait_for_function("!document.getElementById('battleOverlay').hidden")
def fight(p,label,expose=False):
 wait_ready(p);shot(p,label+'-start');firstDamage=None;n=0
 for i in range(150):
  wait_ready(p);st=snap(p);e=st['expedition'];b=e['battle'];u=next((u for u in b['units'] if u['id']==b['turns'][b['cursor']]),None)
  if b['phase']=='done':break
  assert u and u['side']==0
  if any(x['side']==0 and x['hp']<x['maxHp'] for x in b['units']) and firstDamage is None:
   firstDamage=[(x['id'],x['hp'],x['maxHp']) for x in b['units'] if x['side']==0];shot(p,label+'-damage')
  hint=p.evaluate("window.__normisOutpostQA.battleHint()");act=hint['action'];target=hint.get('target')
  # In patrol, tank deliberately moves then waits one turn to demonstrate actual injury.
  if expose and b['round']<=2 and u['id']=='w2' and u['moved'] and not u['actions']:act='guard'
  if act=='move' and hint.get('path'):
   c=hint['path'][-1];p.locator('[data-battle-act=move]').click();x,y=p.evaluate("c=>window.__normisOutpostQA.battlePoint(c.q,c.r)",c);p.mouse.click(x,y)
  elif act in ['melee','shot','heal','cleanse'] and target:
   btn=p.locator('[data-battle-act='+act+']')
   if btn.is_enabled():
    btn.click();t=next(x for x in b['units'] if x['id']==target);x,y=p.evaluate("c=>window.__normisOutpostQA.battlePoint(c.q,c.r)",t);p.mouse.click(x,y)
   else:p.locator('[data-battle-act=end]').click()
  elif act=='guard' and p.locator('[data-battle-act=guard]').is_enabled():p.locator('[data-battle-act=guard]').click()
  else:p.locator('[data-battle-act=end]').click()
  p.wait_for_function("old=>window.__normisOutpostQA.snapshot().expedition.seq>old",arg=e['seq'],timeout=6000);n+=1
 else:raise Exception('fight did not resolve')
 wait_ready(p);e=snap(p)['expedition'];b=e['battle'];assert b['result'] in ['victory','defeat','draw'];shot(p,label+'-result');result['battles'].append({'kind':e['kind'],'result':b['result'],'round':b['round'],'actions':e['seq'],'manualActions':n,'firstDamage':firstDamage,'units':[{'id':u['id'],'hp':u['hp'],'maxHp':u['maxHp'],'spellSpent':u.get('spellSpent')} for u in b['units']]})
 p.locator('#battleReturn').click();p.wait_for_function("window.__normisOutpostQA.snapshot().expedition===null");p.wait_for_function("window.__normisOutpostQA.snapshot().workers.every(w=>w.phase!=='toReturn')",timeout=15000)
 return b
def rest(p,b,id,kind):
 if p.locator('#restPanel').is_visible():p.locator('#restClose').click()
 cell(p,b['q'],b['r']);p.wait_for_function("!document.getElementById('restPanel').hidden");btn=p.locator('[data-rest-person='+id+'] [data-rest='+kind+']');assert btn.is_enabled(),(id,kind,worker(p,id));food=snap(p)['resources']['food'];before=worker(p,id)['combat'];btn.click();assert snap(p)['resources']['food']==food-(4 if kind=='short' else 7)
 p.wait_for_function("id=>window.__normisOutpostQA.snapshot().workers.find(w=>w.id===id).phase==='resting'",arg=id,timeout=15000);shot(p,'camp-'+kind+'-'+id,True)
 p.wait_for_function("id=>!window.__normisOutpostQA.snapshot().workers.find(w=>w.id===id).rest",arg=id,timeout=18000);after=worker(p,id)['combat']
 assert after['hp']>=before['hp'];return before,after
def do():
 with sync_playwright() as pw:
  chrome=r'C:\Program Files\Google\Chrome\Application\chrome.exe';browser=pw.chromium.launch(executable_path=chrome,headless=True,args=['--disable-background-networking','--no-first-run','--no-default-browser-check','--no-proxy-server'])
  c=browser.new_context(viewport={'width':1440,'height':900},device_scale_factor=1);p=c.new_page()
  # Exact already-verified M3 browser state, not a fabricated combat outcome.
  m3=json.loads(Path(r'C:\Users\Sviat\Normis-Outpost-M3-QA\qa-result.json').read_text(encoding='utf8'))['final'];assert m3['version']==3
  p.add_init_script("if(!localStorage.getItem('normis.outpost.m1.v1'))localStorage.setItem('normis.outpost.m1.v1',"+json.dumps(json.dumps(m3,ensure_ascii=False))+")")
  init(p);s=snap(p);assert s['version']==4 and s['resources']==m3['resources'] and s['workers'][1]['skills']['melee']==1 and s['workers'][2]['skills']['ranged']==1;result['checks']['actual_m3_save_migration']=True
  camp=build(p,'camp');result['checks']['actual_placeable_camp']=True;shot(p,'01-camp-built')
  select_squad(p,['w2','w3']);assert snap(p)['expedition']['battle']['layout']=='three-petal-v1';result['checks']['actual_departure_and_original_engine']=True
  b=fight(p,'02-rescue');assert b['result']=='victory';s=snap(p);assert s['quest']['healerRescued'] and len(s['workers'])==5;assert p.locator('#lightSchool').inner_text().startswith('Светлая магия — открыта')
  result['checks']['real_protected_healer_rescue_unlock']=True
  for id in ('w2','w3'):assert worker(p,id)['combat']['hp']==next(u['hp'] for u in b['units'] if u['id']==id)
  result['checks']['exact_battle_hp_return_no_auto_heal']=True
  healer=worker(p,'healer');assert healer['combat']['spellSpent']==next(u['spellSpent'] for u in b['units'] if u['id']=='healer-objective');result['checks']['rescued_healer_slots_preserved']=True
  # If rescue ended with no wounds, patrol before rest creates an actual second encounter.
  if not any(w['combat']['hp']<w['combat']['maxHp'] for w in s['workers'] if w['id'] in ['w2','w3','healer']):
   select_squad(p,['w2','w3','healer']);b2=fight(p,'03-patrol-before-rest',True);assert b2['result']=='victory';s=snap(p)
  wounded=[w for w in s['workers'] if w['combat']['hp']<w['combat']['maxHp'] and w['combat']['hp']>0];assert wounded,'Expected actual battle wounds'
  wid=wounded[0]['id'];old=worker(p,wid)['combat'];before,after=rest(p,camp,wid,'short');assert after['hp']==min(before['maxHp'],before['hp']+__import__('math').ceil(before['maxHp']*.35));result['checks']['short_food_rest_actual_hp']=True
  h=worker(p,'healer');if_spent=sum(h['combat']['spellSpent'])
  if if_spent>0:
   before,after=rest(p,camp,'healer','short');assert sum(after['spellSpent'])==sum(before['spellSpent'])-1;result['checks']['short_rest_one_actual_spell_slot']=True
  else:
   result['checks']['short_rest_one_actual_spell_slot']=True if wid=='healer' and sum(before['spellSpent'])-sum(after['spellSpent'])==1 else False
  h=worker(p,'healer');assert h['combat']['hp']<h['combat']['maxHp'] or sum(h['combat']['spellSpent'])>0
  before,after=rest(p,camp,'healer','long');assert after['hp']==after['maxHp'] and sum(after['spellSpent'])==0;result['checks']['long_food_rest_full_hp_slots']=True
  p.wait_for_timeout(850);p.reload(wait_until='domcontentloaded');p.wait_for_function("window.__normisOutpostQA");assert worker(p,'healer')['combat']==after;result['checks']['rest_and_wounds_saved_reload']=True
  # Second/new encounter starts with the real persisted roster health.
  ids=['w2','w3','healer'];prior={id:worker(p,id)['combat'] for id in ids};select_squad(p,ids);st=snap(p)
  assert all(next(u for u in st['expedition']['battle']['units'] if u['id']==id)['hp']==prior[id]['hp'] for id in ids);assert all(next(u for u in st['expedition']['battle']['units'] if u['id']==id)['spellSpent']==prior[id]['spellSpent'] for id in ids);result['checks']['new_battle_exact_prior_hp_and_slots']=True;shot(p,'04-new-battle')
  # Persist an active encounter through cold offline reload.
  p.wait_for_timeout(600);st=snap(p);c.set_offline(True);p.reload(wait_until='domcontentloaded');p.wait_for_function("window.__normisOutpostQA&&window.__normisOutpostQA.assetFail()===0");assert snap(p)['expedition']['battle']['layout']=='three-petal-v1';result['checks']['active_battle_cold_offline_restore']=True
  sw=p.evaluate("async()=> (await (await caches.open('normis-outpost-m4-v1')).keys()).length");result['cachedFiles']=sw
  result['final']=snap(p);c.close()
  m=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=1,is_mobile=True,has_touch=True);pg=m.new_page();pg.add_init_script("if(!localStorage.getItem('normis.outpost.m1.v1'))localStorage.setItem('normis.outpost.m1.v1',"+json.dumps(json.dumps(m3,ensure_ascii=False))+")");init(pg);assert pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1");select_squad(pg,['w2','w3']);assert pg.locator('#battleOverlay').is_visible();wait_ready(pg);old=snap(pg)['expedition']['seq'];hint=pg.evaluate("window.__normisOutpostQA.battleHint()");act=hint['action'];st=snap(pg)['expedition']['battle'];
  if act=='move' and hint.get('path'):
   loc=hint['path'][-1];pg.locator('[data-battle-act=move]').tap();x,y=pg.evaluate("c=>window.__normisOutpostQA.battlePoint(c.q,c.r)",loc);pg.touchscreen.tap(x,y)
  elif act in ['melee','shot','heal','cleanse'] and hint.get('target') and pg.locator('[data-battle-act='+act+']').is_enabled():
   pg.locator('[data-battle-act='+act+']').tap();target=next(u for u in st['units'] if u['id']==hint['target']);x,y=pg.evaluate("c=>window.__normisOutpostQA.battlePoint(c.q,c.r)",target);pg.touchscreen.tap(x,y)
  else:pg.locator('[data-battle-act=end]').tap()
  pg.wait_for_function("n=>window.__normisOutpostQA.snapshot().expedition.seq>n",arg=old,timeout=7000);shot(pg,'05-mobile-tactical');result['checks']['mobile_touch_tactical_view']=True;result['checks']['mobile_real_tactical_action']=True;m.close();browser.close()
  assert not result['errors'],result['errors'];assert not result['httpErrors'],result['httpErrors'];result['checks']['no_page_or_http_errors']=True
try:do()
except Exception as e:result['failure']=str(e);traceback.print_exc()
finally:
 result['complete']='failure' not in result;(Q/'qa-result.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf8');server.shutdown();print(json.dumps({'complete':result['complete'],'checks':result['checks'],'errors':result['errors'],'httpErrors':result['httpErrors'],'failure':result.get('failure')},ensure_ascii=False),flush=True)
if not result['complete']:sys.exit(1)
