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
  if force_cast and u['id']=='w4' and not any(v.get('action')=='guild-grace' and v.get('actor')=='w4' for v in e['events']):
   info=p.evaluate("window.__normisOutpostQA.battleInfo()");ts=info['targets'].get('guild-grace',[])
   if ts:act='guild-grace';target='w3' if 'w3' in ts else 'w2' if 'w2' in ts else ts[0]
  # In patrol, tank deliberately moves then waits one turn to demonstrate actual injury.
  if expose and b['round']<=2 and u['id']=='w2' and u['moved'] and not u['actions']:act='guard'
  if act=='move' and hint.get('path'):
   c=hint['path'][-1];p.locator('[data-battle-act=move]').click();x,y=p.evaluate("c=>window.__normisOutpostQA.battlePoint(c.q,c.r)",c);p.mouse.click(x,y)
  elif target and p.locator('[data-battle-act='+act+']').count():
   btn=p.locator('[data-battle-act='+act+']')
   if btn.is_enabled():
    btn.click();t=next(x for x in b['units'] if x['id']==target);x,y=p.evaluate("c=>window.__normisOutpostQA.battlePoint(c.q,c.r)",t);p.mouse.click(x,y)
   else:p.locator('[data-battle-act=end]').click()
  elif act=='guard' and p.locator('[data-battle-act=guard]').is_enabled():p.locator('[data-battle-act=guard]').click()
  else:p.locator('[data-battle-act=end]').click()
  p.wait_for_function("old=>window.__normisOutpostQA.snapshot().expedition.seq>old",arg=e['seq'],timeout=6000);n+=1
  if act=='guild-grace':p.wait_for_timeout(250);shot(p,label+'-actual-light-cast')
 else:raise Exception('fight did not resolve')
 wait_ready(p);e=snap(p)['expedition'];b=e['battle'];assert b['result'] in ['victory','defeat','draw'];shot(p,label+'-result');result['battles'].append({'kind':e['kind'],'result':b['result'],'round':b['round'],'actions':e['seq'],'manualActions':n,'firstDamage':firstDamage,'units':[{'id':u['id'],'hp':u['hp'],'maxHp':u['maxHp'],'spellSpent':u.get('spellSpent')} for u in b['units']]})
 if force_cast:
  casts=[v for v in e['events'] if v.get('action')=='guild-grace' and v.get('actor')=='w4'];assert casts,'No actual guild cast';assert sum(casts[0]['spellSpentAfter'])==sum(casts[0]['spellSpentBefore'])+1;result['actualCast']=casts[0];result['checks']['real_guild_cast_in_bandit_battle']=True
 p.locator('#battleReturn').click();p.wait_for_function("window.__normisOutpostQA.snapshot().expedition===null");p.wait_for_function("window.__normisOutpostQA.snapshot().workers.every(w=>w.phase!=='toReturn')",timeout=15000)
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
 else:row.locator('.lesson-select').select_option('')
 offer=p.evaluate("([id,bid,spell])=>window.__normisOutpostQA.trainingOffer(id,bid,spell)",[id,b['id'],spell]);assert offer['ok'],offer
 before=snap(p)['resources'];row.locator('.action').click();t=worker(p,id)['training'];assert t,worker(p,id);assert t['startMs'] is None or t['finishMs']-t['startMs']==offer['duration']
 for k,v in t['cost'].items():assert snap(p)['resources'][k]<=before[k]-v
 p.wait_for_function("id=>window.__normisOutpostQA.snapshot().workers.find(w=>w.id===id).phase==='training'",arg=id,timeout=15000);shot(p,'training-'+(spell or 'light-skill'),True)
 t=worker(p,id)['training'];assert t['finishMs']-t['startMs']==offer['duration'];p.wait_for_timeout(750);p.clock.set_system_time(datetime.datetime.fromtimestamp((t['finishMs']+1000)/1000,tz=datetime.timezone.utc));p.reload(wait_until='domcontentloaded');p.wait_for_function("window.__normisOutpostQA");assert not worker(p,id)['training'];return offer
def wait_resources(p,cost,timeout=140000):
 p.wait_for_function("cost=>Object.entries(cost).every(([k,v])=>window.__normisOutpostQA.snapshot().resources[k]>=v)",arg=cost,timeout=timeout)
def do():
 with sync_playwright() as pw:
  chrome=r'C:\Program Files\Google\Chrome\Application\chrome.exe';browser=pw.chromium.launch(executable_path=chrome,headless=True,args=['--no-proxy-server','--disable-background-networking'])
  c=browser.new_context(viewport={'width':1440,'height':900},device_scale_factor=1);p=c.new_page();p.clock.install(time=datetime.datetime.now(datetime.timezone.utc))
  resume=os.environ.get('NORMIS_QA_RESUME');legacy=json.loads(Path(resume).read_text(encoding='utf8')) if resume else json.loads(Path(r'C:\Users\Sviat\Normis-Outpost-M4-QA\qa-result.json').read_text(encoding='utf8'))['final'];assert legacy['version']==(5 if resume else 4)
  p.add_init_script("if(!localStorage.getItem('normis.outpost.m1.v1'))localStorage.setItem('normis.outpost.m1.v1',"+json.dumps(json.dumps(legacy,ensure_ascii=False))+")")
  if resume:
   init(p);s=snap(p);assert s['version']==5 and s['workers'][3]['guildSpells']==['guild-grace'];assert s['workers'][3]['skills']['support']==1;assert s['resources']==legacy['resources'];result['checks']['exact_trained_browser_checkpoint_restored']=True
   school=next(b for b in s['buildings'] if b['type']=='light-school');camp=next(b for b in s['buildings'] if b['type']=='camp')
  else:
   init(p);s=snap(p);assert s['version']==5 and s['quest']['healerRescued'] and not s['quest']['banditDisclosed'];assert s['expedition']['battle']['layout']=='three-petal-v1';assert s['resources']==legacy['resources'];result['checks']['exact_m4_active_battle_migration']=True
   old=legacy['workers'][2]['combat'];assert s['workers'][2]['combat']==old
   fight(p,'01-migrated-patrol');s=snap(p);assert s['quest']['healerRescued'];assert not s['quest']['banditDisclosed'];assert not s['quest']['banditsDefeated']
   assert p.locator('[data-build=rogue-school]').is_disabled();assert p.locator('[data-build=light-school]').is_enabled();result['checks']['light_only_unlocked_after_actual_rescue']=True
   # Existing M4 test save spent its initial wood; recover real hand-gathered wood, not injected funds.
   wait_resources(p,{'wood':12,'metal':2});farm=build(p,'farm')
   # Ensure a healthy worker gathers food from the actual farm.
   for wid in ['w2','w3','w4']:
    w=worker(p,wid)
    if w['combat']['hp']>0:
     p.locator('#worker-'+wid+' select').select_option('food');break
   wait_resources(p,{'wood':10,'metal':2});school=build(p,'light-school');result['checks']['real_gathering_and_light_school_built']=True;shot(p,'02-light-school');(Q/'stage-light-school.json').write_text(json.dumps(snap(p),ensure_ascii=False),encoding='utf8')
   # Heal wounded trainees if necessary using real camp.
   camp=next(b for b in snap(p)['buildings'] if b['type']=='camp')
   w=worker(p,'w4');assert not w['training'];p.locator('#worker-w4 select').select_option('idle');p.wait_for_function("window.__normisOutpostQA.snapshot().workers.find(w=>w.id==='w4').cargo===0",timeout=20000)
   wait_resources(p,{'wood':2,'food':4,'ore':1});course(p,school,'w4');w=worker(p,'w4');assert w['skills']['support']==1;assert p.locator('#worker-w4 b').inner_text().find('Целитель')>=0;result['checks']['timed_actual_light_skill_and_class']=True
   wait_resources(p,{'wood':1,'food':3,'ore':1});course(p,school,'w4','guild-grace');w=worker(p,'w4');assert w['guildSpells']==['guild-grace'] and sum(w['skills'].values())==1;result['checks']['timed_canonical_light_spell_no_extra_level']=True;(Q/'stage-light-trained.json').write_text(json.dumps(snap(p),ensure_ascii=False),encoding='utf8')
   open_school(p,school);p.locator('[data-person=w4] .lesson-select').select_option('guild-sanctuary');assert p.locator('[data-person=w4] .action').is_disabled();p.locator('#schoolClose').click();result['checks']['spell_rank_cap_enforced']=True
  # Stop troop work after delivering existing cargo, then rest any wounded.
  for wid in ['w2','w3','w4']:
   if worker(p,wid)['combat']['hp']>0:
    p.locator('#worker-'+wid+' select').select_option('idle')
  p.wait_for_function("window.__normisOutpostQA.snapshot().workers.filter(w=>['w2','w3','w4'].includes(w.id)).every(w=>!w.cargo)",timeout=25000)
  for wid in ['w2','w3','w4']:
   w=worker(p,wid)
   if w['combat']['hp']<w['combat']['maxHp'] or any(w['combat']['spellSpent']):
    # Keep a separate peasant collecting food while fighters are offline from production.
    if worker(p,'w1')['combat']['hp']>0:p.locator('#worker-w1 select').select_option('food')
    wait_resources(p,{'food':7});rest(p,camp,wid,'long')
  if p.locator('#restPanel').is_visible():p.locator('#restClose').click()
  p.locator('#talkHealer').click();assert p.locator('#questDialogue').is_visible();p.locator('#dialogueClose').click();assert not snap(p)['quest']['banditDisclosed'];p.locator('#talkHealer').click();p.locator('#dialogueAsk').click();assert snap(p)['quest']['banditDisclosed'];assert not snap(p)['quest']['banditsDefeated'];assert p.locator('[data-build=rogue-school]').is_disabled();shot(p,'03-healer-dialogue');p.locator('#dialogueClose').click();result['checks']['contextual_dialogue_gates_bandits']=True
  p.locator('#questTarget').select_option('bandits');select_squad(p,['w2','w3','w4']);assert snap(p)['expedition']['kind']=='bandits';assert len([u for u in snap(p)['expedition']['battle']['units'] if u['side']==1])==3
  b=fight(p,'04-bandits',force_cast=True);assert b['result']=='victory';s=snap(p);assert s['quest']['banditsDefeated'];assert p.locator('[data-build=rogue-school]').is_enabled();result['checks']['real_bandit_victory_only_unlocks_rogue']=True
  for id in ['w2','w3','w4']:assert worker(p,id)['combat']['hp']==next(u['hp'] for u in b['units'] if u['id']==id)
  assert worker(p,'w4')['combat']['spellSpent']==next(u['spellSpent'] for u in b['units'] if u['id']=='w4');result['checks']['battle_hp_spell_slots_preserved']=True
  p.locator('#talkPrisoner').click();p.locator('#dialogueAsk').click();assert snap(p)['quest']['necroDisclosed'];assert p.locator('[data-build=dark-school]').count()==0;shot(p,'05-prisoner-dialogue');result['checks']['necromancer_clue_only_dark_locked']=True
  p.wait_for_timeout(750);c.set_offline(True);p.reload(wait_until='domcontentloaded');p.wait_for_function("window.__normisOutpostQA&&window.__normisOutpostQA.assetFail()===0");final=snap(p);assert final['quest']['necroDisclosed'] and final['quest']['banditsDefeated'] and final['workers'][3]['guildSpells']==['guild-grace'];result['checks']['offline_m5_quest_skill_restore']=True;result['cachedFiles']=p.evaluate("async()=> (await (await caches.open('normis-outpost-m5-v1')).keys()).length");result['final']=final;c.close()
  m=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=1,is_mobile=True,has_touch=True);pg=m.new_page();pg.add_init_script("if(!localStorage.getItem('normis.outpost.m1.v1'))localStorage.setItem('normis.outpost.m1.v1',"+json.dumps(json.dumps(final,ensure_ascii=False))+")");init(pg);assert pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1");open_school(pg,school,True);assert pg.locator('[data-person=w4]').is_visible();pg.locator('[data-person=w4] .lesson-select').select_option('guild-grace');assert pg.locator('[data-person=w4] .action').is_disabled();shot(pg,'06-mobile-school',True);result['checks']['mobile_light_school_touch']=True;m.close();browser.close()
  assert not result['errors'],result['errors'];assert not result['httpErrors'],result['httpErrors'];result['checks']['no_page_or_http_errors']=True
try:do()
except Exception as e:result['failure']=str(e);traceback.print_exc()
finally:
 result['complete']='failure' not in result;(Q/'qa-result.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf8');server.shutdown();print(json.dumps({'complete':result['complete'],'checks':result['checks'],'errors':result['errors'],'httpErrors':result['httpErrors'],'failure':result.get('failure')},ensure_ascii=False),flush=True)
if not result['complete']:sys.exit(1)
