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

def set_time(p,ms):p.clock.set_system_time(datetime.datetime.fromtimestamp((ms+1000)/1000,tz=datetime.timezone.utc));p.wait_for_timeout(300)
def do():
 with sync_playwright() as pw:
  chrome=r'C:\Program Files\Google\Chrome\Application\chrome.exe';browser=pw.chromium.launch(executable_path=chrome,headless=True,args=['--no-proxy-server','--disable-background-networking']);c=browser.new_context(viewport={'width':1440,'height':900},device_scale_factor=1);p=c.new_page();resume=os.environ.get('NORMIS_QA_RESUME');legacy=json.loads(Path(resume).read_text(encoding='utf8')) if resume else json.loads(Path(r'C:\Users\Sviat\Normis-Outpost-M7-FinalQA\qa-result.json').read_text(encoding='utf8'))['final'];p.clock.install(time=datetime.datetime.fromtimestamp(max(legacy['wallMs'],time.time()*1000)/1000,tz=datetime.timezone.utc));p.add_init_script("if(!localStorage.getItem('normis.outpost.m1.v1'))localStorage.setItem('normis.outpost.m1.v1',"+json.dumps(json.dumps(legacy,ensure_ascii=False))+")");init(p);s=snap(p);assert s['version']==8;assert s['resources']==legacy['resources'];assert s['workers']==legacy['workers'];assert s['quest']==legacy['quest'];result['checks']['exact_m7_migration']=True;assert s['pvp']['rating']==100 and s['pvp']['honor']==0;assert len(p.evaluate('window.__normisOutpostQA.guardRoster()'))==2;result['checks']['initial_rating_guard_roster']=True
  for id in ['w3','w4']:
   if p.locator('#worker-'+id+' select').is_enabled():assign(p,id,'idle');p.wait_for_function("id=>!window.__normisOutpostQA.snapshot().workers.find(w=>w.id===id).cargo",arg=id,timeout=25000)
  for id in ['hero-kisa','w3']:
   w=worker(p,id)
   if w['combat']['hp']<w['combat']['maxHp'] or any(w['combat']['spellSpent']):rest(p,get(p,'camp'),id,'long')
  p.locator('#questTarget').select_option('raid');assert p.locator('#raidMatchRow').is_visible();opts=p.locator('#raidMatch option').all_text_contents();assert len(opts)==3 and all('Бот:' in x for x in opts);shot(p,'01-bot-match',True);result['checks']['explicit_rating_matchmaking']=True
  before=snap(p)['resources'];select_squad(p,['hero-sviat','hero-kisa','w3']);b=fight(p,'02-player-raid');assert b['result']=='victory';s=snap(p);r=s['pvp']['reports'][0];assert r['kind']=='raid' and r['outcome']=='victory' and r['delta']>0 and r['actions']>0;assert s['pvp']['rating']==r['ratingAfter'];assert s['pvp']['pendingFate']['eventId']==r['id'];assert s['resources']=={k:before[k]+r['transfer'][k] for k in before};assert p.locator('#fatePanel').is_visible();shot(p,'03-loot-and-fate',True);checkpoint(p,'stage-raid-won');result['checks']['real_raid_victory_bounded_loot']=True
  p.locator('[data-fate=spare]').click();s=snap(p);assert s['pvp']['honor']==1 and s['pvp']['pendingFate'] is None and s['pvp']['reports'][0]['fate']=='spare';assert p.locator('#fatePanel').is_hidden();p.reload(wait_until='domcontentloaded');p.wait_for_function('window.__normisOutpostQA&&window.__normisOutpostQA.assetFail()===0');assert snap(p)['pvp']['honor']==1 and len(snap(p)['pvp']['reports'])==1;result['checks']['honor_choice_once_reload']=True;checkpoint(p,'stage-spared')
  # Test-only wall time advance to real scheduler deadline, not a production trigger button.
  due=snap(p)['pvp']['nextRaidMs'];set_time(p,due);p.wait_for_function('window.__normisOutpostQA.snapshot().pvp.incoming!==null');warning=snap(p)['pvp']['incoming'];assert warning['dueMs']>snap(p)['wallMs'];assert snap(p)['expedition'] is None;shot(p,'04-incoming-warning',True);result['checks']['scheduled_warning']=True
  old=snap(p);set_time(p,warning['dueMs']);p.wait_for_function("window.__normisOutpostQA.snapshot().expedition?.kind==='defense'");e=snap(p)['expedition'];assert e['selected']==['w2','w1'] or set(e['selected'])=={'w1','w2'};assert e['battle']['factions'][0]['controller']=='ai';assert all(p.locator('[data-battle-act]').nth(i).is_disabled() for i in range(p.locator('[data-battle-act]').count()));p.wait_for_function("window.__normisOutpostQA.snapshot().expedition.seq>=3");shot(p,'05-ai-guard-battle');checkpoint(p,'stage-active-defense');p.reload(wait_until='domcontentloaded');p.wait_for_function('window.__normisOutpostQA&&window.__normisOutpostQA.assetFail()===0');assert snap(p)['expedition']['raid']['eventId']==warning['eventId'];p.wait_for_function("window.__normisOutpostQA.snapshot().expedition===null",timeout=120000);s=snap(p);r=s['pvp']['reports'][0];assert r['kind']=='defense' and r['actions']>0 and r['id']==warning['eventId'];assert s['pvp']['rating']==r['ratingAfter'];hist=next(v for v in s['quest']['history'] if v['kind']=='defense');assert all(worker(p,w['id'])['combat']['hp']==w['hp'] and worker(p,w['id'])['combat']['spellSpent']==w['spellSpent'] for w in hist['wounds']);shot(p,'06-defense-report',True);result['checks']['automatic_actual_defense_resume']=True;result['defense']=r;checkpoint(p,'stage-defended')
  for g in p.evaluate('window.__normisOutpostQA.guardRoster()'):p.locator('[data-guard-person='+g['id']+'] button').click()
  assert not p.evaluate('window.__normisOutpostQA.guardRoster()');before=snap(p);set_time(p,before['pvp']['nextRaidMs']);p.wait_for_function('window.__normisOutpostQA.snapshot().pvp.incoming!==null');warning=snap(p)['pvp']['incoming'];set_time(p,warning['dueMs']);p.wait_for_function("window.__normisOutpostQA.snapshot().pvp.reports[0]?.id==='"+warning['eventId']+"'");s=snap(p);r=s['pvp']['reports'][0];assert r['kind']=='defense' and r['outcome']=='defeat' and r['actions']==0 and r['delta']<0;assert s['expedition'] is None;assert s['resources']=={k:before['resources'][k]+r['transfer'][k] for k in before['resources']};assert all(v<=0 for v in r['transfer'].values());result['checks']['undefended_loss_no_fake_battle']=True;result['undefended']=r;shot(p,'07-undefended-report',True);p.wait_for_function('navigator.serviceWorker.controller!==null');result['cache']=p.evaluate("async()=>{const k=await caches.keys();return (await(await caches.open(k.find(x=>x.includes('normis-outpost-m8')))).keys()).length}");c.set_offline(True);p.reload(wait_until='domcontentloaded');p.wait_for_function('window.__normisOutpostQA&&window.__normisOutpostQA.assetFail()===0');f=snap(p);assert f['pvp']==s['pvp'] and f['resources']==s['resources'];assert f['expedition'] is None;result['checks']['cold_offline_no_duplicate']=True;result['final']=f;shot(p,'08-offline',True);c.set_offline(False);browser.close()
try:do()
except Exception as e:result['failure']=str(e);traceback.print_exc()
finally:
 (Q/'qa-result.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf8');print(json.dumps({k:v for k,v in result.items() if k not in ['final','actionLogs']},ensure_ascii=False),flush=True)
 if 'failure' in result:sys.exit(1)
