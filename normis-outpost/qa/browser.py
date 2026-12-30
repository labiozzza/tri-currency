from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import threading,json,time,traceback,sys,tempfile,os,hashlib,datetime
from playwright.sync_api import sync_playwright
P=Path(__file__).resolve().parents[2]; Q=Path(os.environ.get('NORMIS_QA_DIR') or tempfile.mkdtemp(prefix='normis-m3-'));Q.mkdir(exist_ok=True);Y=Q/'screens';Y.mkdir(exist_ok=True)
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(P)));threading.Thread(target=server.serve_forever,daemon=True).start()
URL='http://127.0.0.1:%s/normis-outpost/?qa=1'%server.server_port
result={'url':URL,'checks':{},'errors':[],'httpErrors':[],'screens':[]}
def shot(p,name,full=False):
 path=Y/(name+'.png');p.screenshot(path=str(path),full_page=full);result['screens'].append(str(path));print('SHOT',name,flush=True)
def init(p):
 p.on('pageerror',lambda e:result['errors'].append(str(e)))
 p.on('response',lambda r:result['httpErrors'].append([r.status,r.url]) if r.status>=400 and 'favicon.ico' not in r.url else None)
 p.goto(URL,wait_until='domcontentloaded')
 p.wait_for_function("window.__normisOutpostQA&&window.__normisOutpostQA.assetFail()===0",timeout=20000)
 p.wait_for_function("navigator.serviceWorker.controller!==null",timeout=20000)
def snap(p):return p.evaluate("window.__normisOutpostQA.snapshot()")
def worker(p,id):return next(w for w in snap(p)['workers'] if w['id']==id)
def cell(p,q,r,touch=False):
 p.locator('#map').scroll_into_view_if_needed()
 p.wait_for_timeout(180)
 x,y=p.evaluate("([q,r])=>window.__normisOutpostQA.cellPoint(q,r)",[q,r])
 if touch:p.touchscreen.tap(x,y)
 else:p.mouse.click(x,y)
def build(p,kind,touch=False):
 p.wait_for_function("k=>window.__normisOutpostQA.validSites(k).length>0",arg=kind,timeout=40000)
 b=p.locator('[data-build='+kind+']')
 b.tap() if touch else b.click()
 if touch:p.wait_for_timeout(700)
 sites=p.evaluate("k=>window.__normisOutpostQA.validSites(k)",kind)
 for q,r in sites:
  cell(p,q,r,touch);target=p.locator('#mapConfirm') if touch else p.locator('#confirm')
  if target.is_enabled():break
 else:raise Exception('no valid visible cell '+kind)
 target.tap() if touch else target.click()
 p.wait_for_function("k=>window.__normisOutpostQA.snapshot().buildings.some(b=>b.type===k&&b.finished)",arg=kind,timeout=30000)
 return next(b for b in snap(p)['buildings'] if b['type']==kind)
def open_school(p,b,touch=False):
 if p.locator('#schoolPanel').is_visible():p.locator('#schoolClose').click()
 cell(p,b['q'],b['r'],touch);p.wait_for_function("!document.getElementById('schoolPanel').hidden",timeout=5000);p.wait_for_timeout(400)
def train(p,b,id):
 open_school(p,b)
 btn=p.locator('[data-person='+id+'] .action');assert btn.is_enabled()
 before=snap(p)['resources'];offer=p.evaluate("([id,bid])=>window.__normisOutpostQA.trainingOffer(id,bid)",[id,b['id']]);btn.click()
 s=snap(p);w=next(w for w in s['workers'] if w['id']==id);assert w['training'] and w['training']['startMs'] is None
 for k,v in offer['cost'].items():assert s['resources'][k]==before[k]-v
 return offer
def wait_phase(p,id,phase):
 p.wait_for_function("([id,phase])=>window.__normisOutpostQA.snapshot().workers.find(w=>w.id===id).phase===phase",arg=[id,phase],timeout=15000)
def animation_proof(p,id,kind):
 # Real-time, unaccelerated animation; compare close crops around the actual learner.
 p.locator('#map').scroll_into_view_if_needed();p.wait_for_timeout(300)
 x,y=p.evaluate("id=>window.__normisOutpostQA.workerPoint(id)",id)
 clip={'x':max(0,x-55),'y':max(0,y-90),'width':110,'height':105}
 hashes=set()
 for i in range(6):
  image=p.screenshot(clip=clip);hashes.add(hashlib.sha256(image).hexdigest());p.wait_for_timeout(255)
 assert len(hashes)>=3,(kind,len(hashes));result[kind+'DistinctFrames']=len(hashes)
def do():
 with sync_playwright() as pw:
  chrome=os.environ.get('NORMIS_CHROME') or (r'C:\Program Files\Google\Chrome\Application\chrome.exe' if os.name=='nt' and Path(r'C:\Program Files\Google\Chrome\Application\chrome.exe').is_file() else None)
  browser=pw.chromium.launch(executable_path=chrome,headless=True,args=['--disable-background-networking','--no-first-run','--no-default-browser-check','--no-proxy-server'])
  c=browser.new_context(viewport={'width':1440,'height':900},device_scale_factor=1);p=c.new_page();p.clock.install(time=datetime.datetime.now(datetime.timezone.utc));init(p)
  assert snap(p)['version']==3;assert len(snap(p)['workers'])==4;result['checks']['initial_m3_art_and_roster']=True;assert p.locator('.future-schools p').count()==3 and p.locator('.future-schools button').count()==0;result['checks']['future_schools_locked']=True;shot(p,'01-initial')
  p.locator('[data-build=ristalishche]').click();cell(p,0,0);assert p.locator('#confirm').is_disabled();cell(p,-4,0);assert p.locator('#confirm').is_disabled();p.locator('#cancel').click();result['checks']['school_placement_collision']=True
  a=build(p,'ristalishche');b=build(p,'archeryrange');result['checks']['each_actual_school_built']=True;shot(p,'02-schools')
  offer=train(p,a,'w2');assert offer['duration']==300000;wait_phase(p,'w2','training');w=worker(p,'w2');assert w['training']['finishMs']-w['training']['startMs']==300000;assert w['skills']['melee']==0
  assert p.locator('#worker-w2 select').is_disabled();assert p.locator('[data-person=w3] .action').is_disabled();result['checks']['paid_once_skill_not_early_busy_school']=True
  shot(p,'03-melee-school',True);animation_proof(p,'w2','melee')
  train(p,b,'w3');wait_phase(p,'w3','training');animation_proof(p,'w3','ranged');shot(p,'04-ranged-school',True)
  result['checks']['two_real_action_loops']=True;assert worker(p,'w3')['skills']['ranged']==0
  old=snap(p);p.wait_for_timeout(750);p.reload(wait_until='domcontentloaded');p.wait_for_function("window.__normisOutpostQA")
  restored=snap(p);assert restored['workers'][1]['training']['finishMs']==old['workers'][1]['training']['finishMs'];assert restored['workers'][2]['training']['finishMs']==old['workers'][2]['training']['finishMs'];result['checks']['pending_training_reload']=True
  # Browser-clock test only; production application has no fast-forward controls.
  finish=max(w['training']['finishMs'] for w in restored['workers'] if w['training'])
  p.clock.set_system_time(datetime.datetime.fromtimestamp((finish+1000)/1000,tz=datetime.timezone.utc))
  c.set_offline(True);p.reload(wait_until='domcontentloaded');p.wait_for_function("window.__normisOutpostQA&&window.__normisOutpostQA.assetFail()===0")
  final=snap(p);assert final['workers'][1]['skills']['melee']==1 and final['workers'][2]['skills']['ranged']==1;assert not final['workers'][1]['training'] and not final['workers'][2]['training']
  assert final['resources']==restored['resources'];result['checks']['offline_wall_clock_completion_no_duplicate_cost']=True
  assert 'Мечник' in p.locator('#worker-w2 b').inner_text();assert 'Лучник' in p.locator('#worker-w3 b').inner_text();result['checks']['actual_class_names_and_art']=True;shot(p,'05-graduated',True)
  sw=p.evaluate("async()=>{const c=await caches.open('normis-outpost-m3-v1');return (await c.keys()).length}");assert sw==51,sw;result['cached_files']=sw
  open_school(p,a);before=snap(p)['resources'];off=p.evaluate("([id,bid])=>window.__normisOutpostQA.trainingOffer(id,bid)",['w2',a['id']]);assert off['duration']==3600000
  p.locator('[data-person=w2] .action').click();wait_phase(p,'w2','training');paid=snap(p)['resources'];p.locator('[data-person=w2] .action').click();assert worker(p,'w2')['training'];p.locator('[data-person=w2] .action').click();assert not worker(p,'w2')['training'];assert worker(p,'w2')['skills']['melee']==1;assert snap(p)['resources']==paid
  result['checks']['next_rank_one_hour_and_cancel_no_refund']=True;result['final']=final;c.close()
  m=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=1,is_mobile=True,has_touch=True);pg=m.new_page();init(pg);assert pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1");a=build(pg,'ristalishche',True);open_school(pg,a,True);assert pg.locator('[data-person=w2] .action').is_enabled();pg.locator('[data-person=w2] .action').tap();assert worker(pg,'w2')['training'];result['checks']['mobile_touch_contextual_enrollment']=True;shot(pg,'06-mobile',True);m.close()
  legacy=browser.new_context();pg=legacy.new_page();pg.goto(URL,wait_until='domcontentloaded');pg.wait_for_function('window.__normisOutpostQA');st=snap(pg);pg.close()
  v2={k:v for k,v in st.items() if k!='wallMs'};v2['version']=2;v2['resources']['wood']=67
  for w in v2['workers']:w.pop('skills',None);w.pop('training',None)
  pg=legacy.new_page();pg.add_init_script("localStorage.setItem('normis.outpost.m1.v1',"+json.dumps(json.dumps(v2,ensure_ascii=False))+")");pg.goto(URL,wait_until='domcontentloaded');pg.wait_for_function('window.__normisOutpostQA')
  upgraded=snap(pg);assert upgraded['version']==3 and upgraded['resources']['wood']==67 and all(sum(w['skills'].values())==0 for w in upgraded['workers']);result['checks']['browser_m2_migration']=True;legacy.close();browser.close()
  assert not result['errors'],result['errors'];assert not result['httpErrors'],result['httpErrors'];result['checks']['no_page_or_http_errors']=True
try:do()
except Exception as e:result['failure']=str(e);traceback.print_exc()
finally:
 result['complete']='failure' not in result;(Q/'qa-result.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf8');server.shutdown();print(json.dumps({'complete':result['complete'],'checks':result['checks'],'errors':result['errors'],'httpErrors':result['httpErrors'],'failure':result.get('failure')},ensure_ascii=False),flush=True)
if not result['complete']:sys.exit(1)
