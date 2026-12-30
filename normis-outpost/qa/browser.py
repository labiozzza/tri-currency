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
def fight(p,label,expose=False,force_cast=False):
 wait_ready(p);shot(p,label+'-start');firstDamage=None;n=0
 for i in range(150):
  wait_ready(p);st=snap(p);e=st['expedition'];b=e['battle'];u=next((u for u in b['units'] if u['id']==b['turns'][b['cursor']]),None)
  if b['phase']=='done':break
  assert u and u['side']==0
  if any(x['side']==0 and x['hp']<x['maxHp'] for x in b['units']) and firstDamage is None:
   firstDamage=[(x['id'],x['hp'],x['maxHp']) for x in b['units'] if x['side']==0];shot(p,label+'-damage')
  hint=p.evaluate("window.__normisOutpostQA.battleHint()");act=hint['action'];target=hint.get('target')
  if force_cast=='dark' and u['id']=='w1' and not any(v.get('action')=='guild-dread' and v.get('actor')=='w1' for v in e['events']):
   info=p.evaluate("window.__normisOutpostQA.battleInfo()");ts=info['targets'].get('guild-dread',[])
   if ts:act='guild-dread';target=ts[0]
  if force_cast=='light' and u['id']=='w4' and not any(v.get('action')=='guild-grace' and v.get('actor')=='w4' for v in e['events']):
   info=p.evaluate("window.__normisOutpostQA.battleInfo()");ts=info['targets'].get('guild-grace',[])
   if ts:act='guild-grace';target='w3' if 'w3' in ts else 'w2' if 'w2' in ts else ts[0]
  # In patrol, tank deliberately moves then waits one turn to demonstrate actual injury.
  if expose and b['round']<=2 and u['id']=='w2' and u['moved'] and not u['actions']:act='guard'
  if act=='move' and hint.get('path'):
   c=hint['path'][-1];p.locator('[data-battle-act=move]').click();x,y=p.evaluate("c=>window.__normisOutpostQA.battlePoint(c.q,c.r)",c);p.mouse.click(x,y)
  elif act=='raise' and p.locator('[data-battle-act=raise]').is_enabled():p.locator('[data-battle-act=raise]').click()
  elif target and not isinstance(target,list) and p.locator('[data-battle-act='+act+']').count():
   btn=p.locator('[data-battle-act='+act+']')
   if btn.is_enabled():
    btn.click();t=next(x for x in b['units'] if x['id']==target);x,y=p.evaluate("c=>window.__normisOutpostQA.battlePoint(c.q,c.r)",t);p.mouse.click(x,y)
   else:p.locator('[data-battle-act=end]').click()
  elif act=='guard' and p.locator('[data-battle-act=guard]').is_enabled():p.locator('[data-battle-act=guard]').click()
  else:p.locator('[data-battle-act=end]').click()
  p.wait_for_function("old=>window.__normisOutpostQA.snapshot().expedition.seq>old",arg=e['seq'],timeout=6000);n+=1
  if act in ['guild-grace','guild-dread','raise'] or u['id'].startswith('hero-') and act in ['move','guard','melee','bless','curse','heal','frailty']:p.wait_for_timeout(250);shot(p,label+'-'+u['id']+'-actual-'+act)
 else:raise Exception('fight did not resolve')
 wait_ready(p);e=snap(p)['expedition'];b=e['battle'];assert b['result'] in ['victory','defeat','draw'];shot(p,label+'-result');result['battles'].append({'kind':e['kind'],'result':b['result'],'round':b['round'],'actions':e['seq'],'manualActions':n,'firstDamage':firstDamage,'units':[{'id':u['id'],'hp':u['hp'],'maxHp':u['maxHp'],'spellSpent':u.get('spellSpent')} for u in b['units']]})
 if force_cast=='light':
  casts=[v for v in e['events'] if v.get('action')=='guild-grace' and v.get('actor')=='w4'];assert casts,'No actual guild cast';assert sum(casts[0]['spellSpentAfter'])==sum(casts[0]['spellSpentBefore'])+1;result['actualCast']=casts[0];result['checks']['real_guild_cast_in_bandit_battle']=True
 result.setdefault('actionLogs',{})[label]=e['events'];p.locator('#battleReturn').click();p.wait_for_function("window.__normisOutpostQA.snapshot().expedition===null");p.wait_for_function("window.__normisOutpostQA.snapshot().workers.every(w=>w.phase!=='toReturn')",timeout=15000)
 return b
def rest(p,b,id,kind):
 if p.locator('#restPanel').is_visible():p.locator('#restClose').click()
 cell(p,b['q'],b['r']);p.wait_for_function("!document.getElementById('restPanel').hidden");btn=p.locator('[data-rest-person='+id+'] [data-rest='+kind+']');assert btn.is_enabled(),(id,kind,worker(p,id));food=snap(p)['resources']['food'];before=worker(p,id)['combat'];btn.click();assert snap(p)['resources']['food']==food-(4 if kind=='short' else 7)
 p.wait_for_function("id=>window.__normisOutpostQA.snapshot().workers.find(w=>w.id===id).phase==='resting'",arg=id,timeout=15000);shot(p,'camp-'+kind+'-'+id,True)
 p.wait_for_function("id=>!window.__normisOutpostQA.snapshot().workers.find(w=>w.id===id).rest",arg=id,timeout=18000);after=worker(p,id)['combat']
 assert after['hp']>=before['hp'];return before,after
def open_school(p,b,touch=False):
 if p.locator('#schoolPanel').is_visible():p.locator('#schoolClose').click()
 cell(p,b['q'],b['r'],touch);p.wait_for_function("!document.getElementById('schoolPanel').hidden");p.wait_for_timeout(250)
def course(p,b,id,spell=None):
 open_school(p,b);row=p.locator('[data-person='+id+']')
 if spell:row.locator('.lesson-select').select_option(spell)
 elif row.locator('.lesson-select').is_visible():row.locator('.lesson-select').select_option('')
 offer=p.evaluate("([id,bid,spell])=>window.__normisOutpostQA.trainingOffer(id,bid,spell)",[id,b['id'],spell]);assert offer['ok'],offer
 before=snap(p)['resources'];row.locator('.action').click();t=worker(p,id)['training'];assert t,worker(p,id);assert t['startMs'] is None or t['finishMs']-t['startMs']==offer['duration']
 for k,v in t['cost'].items():assert snap(p)['resources'][k]<=before[k]-v
 p.wait_for_function("id=>window.__normisOutpostQA.snapshot().workers.find(w=>w.id===id).phase==='training'",arg=id,timeout=15000);shot(p,'training-'+(spell or 'light-skill'),True)
 t=worker(p,id)['training'];assert t['finishMs']-t['startMs']==offer['duration'];p.wait_for_timeout(750);p.clock.set_system_time(datetime.datetime.fromtimestamp((t['finishMs']+1000)/1000,tz=datetime.timezone.utc));p.reload(wait_until='domcontentloaded');p.wait_for_function("window.__normisOutpostQA");assert not worker(p,id)['training'];return offer
def wait_resources(p,cost,timeout=140000):
 p.wait_for_function("cost=>Object.entries(cost).every(([k,v])=>window.__normisOutpostQA.snapshot().resources[k]>=v)",arg=cost,timeout=timeout)

def assign(p,id,a):
 loc=p.locator('#worker-'+id+' select');loc.select_option(a)
def get(p,kind):return next(b for b in snap(p)['buildings'] if b['type']==kind)
def checkpoint(p,name):
 (Q/(name+'.json')).write_text(json.dumps(snap(p),ensure_ascii=False),encoding='utf8');print('CHECKPOINT',name,flush=True)

def altar(p,b,touch=False):
 if p.locator('#altarPanel').is_visible():p.locator('#altarClose').click()
 cell(p,b['q'],b['r'],touch);p.wait_for_function("!document.getElementById('altarPanel').hidden");p.wait_for_timeout(200)
def recruit(p,b):
 altar(p,b);o=p.evaluate("bid=>window.__normisOutpostQA.heroOffer(bid)",b['id']);assert o['ok'],o;before=snap(p)['resources'];p.locator('#recruitHero').click();id='hero-'+o['def']['heroId'];w=worker(p,id);assert w['immortal'] and w['assignment']=='idle';assert p.locator('#recruitHero').is_disabled();forbidden_before=snap(p)['resources'];
 for k,v in o['cost'].items():assert forbidden_before[k]<=before[k]-v,(k,before,forbidden_before)
 assert p.locator('#worker-'+id+' select').is_disabled();shot(p,'recruited-'+id,True);p.locator('#altarClose').click();return w
def guard(p,id,on=True):
 loc=p.locator('[data-guard-person='+id+'] button');assert loc.is_enabled();loc.click();assert bool(worker(p,id).get('guard'))==on
 if on:p.wait_for_function("id=>window.__normisOutpostQA.snapshot().workers.find(w=>w.id===id).phase==='guarding'",arg=id,timeout=15000)
def do():
 with sync_playwright() as pw:
  chrome=r'C:\Program Files\Google\Chrome\Application\chrome.exe';browser=pw.chromium.launch(executable_path=chrome,headless=True,args=['--no-proxy-server','--disable-background-networking']);c=browser.new_context(viewport={'width':1440,'height':900},device_scale_factor=1);p=c.new_page();p.clock.install(time=datetime.datetime.now(datetime.timezone.utc));resume=os.environ.get('NORMIS_QA_RESUME');legacy=json.loads(Path(resume).read_text(encoding='utf8')) if resume else json.loads(Path(r'C:\Users\Sviat\Normis-Outpost-M6-CastQA\qa-result.json').read_text(encoding='utf8'))['final'];p.add_init_script("if(!localStorage.getItem('normis.outpost.m1.v1'))localStorage.setItem('normis.outpost.m1.v1',"+json.dumps(json.dumps(legacy,ensure_ascii=False))+")");init(p);s=snap(p);assert s['version']==7;assert s['resources']==legacy['resources'];assert s['quest']==legacy['quest'];assert s['workers']==legacy['workers'];result['checks']['exact_m6_migration']=True
  for id,a in [('w1','auto'),('w2','wood'),('w3','food'),('w4','ore')]:assign(p,id,a)
  for kind,cost in [('altar-sviat',{'wood':7,'metal':4,'ore':1}),('altar-kisa',{'wood':7,'metal':2,'ore':2})]:
   if not any(b['type']==kind for b in snap(p)['buildings']):wait_resources(p,cost);b=build(p,kind);shot(p,'built-'+kind,True);checkpoint(p,'stage-'+kind)
   else:b=get(p,kind)
   hero='hero-'+kind.split('-')[1];
   if not any(w['id']==hero for w in snap(p)['workers']):recruit(p,b);checkpoint(p,'stage-'+hero)
  assert len([w for w in snap(p)['workers'] if w.get('heroId')])==2;result['checks']['actual_paid_unique_heroes']=True
  # Actual guard service, mutually exclusive with training, resources and expedition.
  for id in ['w1','w2']:
   assign(p,id,'idle');p.wait_for_function("id=>!window.__normisOutpostQA.snapshot().workers.find(w=>w.id===id).cargo",arg=id,timeout=25000)
  guard(p,'hero-sviat');guard(p,'w1');guard(p,'w2');g=p.evaluate('window.__normisOutpostQA.guardRoster()');assert len(g)==3 and all(x['ready'] for x in g);assert p.locator('[data-squad-person=hero-sviat] input').is_disabled();assert p.locator('[data-squad-person=w1] input').is_disabled();assert p.locator('#worker-w1 select').is_disabled();assert not p.evaluate("bid=>window.__normisOutpostQA.trainingOffer('w1',bid).ok",get(p,'dark-school')['id']);shot(p,'03-guards',True);result['checks']['actual_guard_posts_exclusive']=True;checkpoint(p,'stage-guards')
  p.reload(wait_until='domcontentloaded');p.wait_for_function('window.__normisOutpostQA&&window.__normisOutpostQA.assetFail()===0');assert p.evaluate('window.__normisOutpostQA.guardRoster().every(x=>x.ready)');assert p.locator('[data-squad-person=hero-sviat] input').is_disabled();result['checks']['guard_and_heroes_reload']=True
  guard(p,'hero-sviat',False);assert p.locator('[data-squad-person=hero-sviat] input').is_enabled();assign(p,'w3','idle');p.wait_for_function("!window.__normisOutpostQA.snapshot().workers.find(w=>w.id==='w3').cargo",timeout=25000);p.locator('#questTarget').select_option('patrol');select_squad(p,['hero-sviat','hero-kisa','w3']);s=snap(p);b=s['expedition']['battle'];assert b['leaderId']=='hero-sviat';assert all(any(u['id']==id and u['immortal'] for u in b['units']) for id in ['hero-sviat','hero-kisa']);assert not any(u['id'] in ['w1','w2'] for u in b['units']);result['checks']['real_unique_hero_expedition']=True;shot(p,'04-heroes-battle-start');b=fight(p,'04-heroes-battle');assert b['result']=='victory';assert len(p.evaluate('window.__normisOutpostQA.guardRoster()'))==2;assert all(worker(p,id)['combat']['hp']==next(u['hp'] for u in b['units'] if u['id']==id) for id in ['hero-sviat','hero-kisa']);result['checks']['hero_battle_return_and_guards_retained']=True;assert len({(worker(p,id)['q'],worker(p,id)['r']) for id in ['hero-sviat','hero-kisa','w3']})==3;result['checks']['distinct_return_positions']=True
  p.wait_for_function('navigator.serviceWorker.controller!==null');result['cache']=p.evaluate("async()=>{const k=await caches.keys();return (await (await caches.open(k.find(x=>x.includes('normis-outpost-m7')))).keys()).length}");c.set_offline(True);p.reload(wait_until='domcontentloaded');p.wait_for_function('window.__normisOutpostQA&&window.__normisOutpostQA.assetFail()===0');assert len(p.evaluate('window.__normisOutpostQA.guardRoster()'))==2;assert worker(p,'hero-sviat')['heroId']=='sviat' and worker(p,'hero-kisa')['heroId']=='kisa';result['checks']['cold_offline']=True;result['final']=snap(p);shot(p,'05-offline',True);c.set_offline(False);browser.close()
try:do()
except Exception as e:result['failure']=str(e);traceback.print_exc()
finally:
 (Q/'qa-result.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf8');print(json.dumps({k:v for k,v in result.items() if k not in ['final','actionLogs']},ensure_ascii=False),flush=True)
 if 'failure' in result:sys.exit(1)
