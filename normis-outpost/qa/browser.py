from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
import threading, json, time, traceback,sys,tempfile,os
from playwright.sync_api import sync_playwright
P=Path(__file__).resolve().parents[2];Q=Path(os.environ.get('NORMIS_QA_DIR') or tempfile.mkdtemp(prefix='normis-m2-'));Q.mkdir(exist_ok=True);Y=Q/'screens';Y.mkdir(exist_ok=True)
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(P)));threading.Thread(target=server.serve_forever,daemon=True).start()
URL='http://127.0.0.1:%s/normis-outpost/?qa=1'%server.server_port
result={'url':URL,'checks':{},'errors':[],'httpErrors':[],'screens':[],'phases':{}}
def shot(p,name,full=False):
 path=Y/(name+'.png');p.screenshot(path=str(path),full_page=full);result['screens'].append(str(path));print('SHOT',name,flush=True)
def init(p):
 p.on('pageerror',lambda e:result['errors'].append(str(e)))
 p.on('response',lambda r: result['httpErrors'].append([r.status,r.url]) if r.status>=400 and 'favicon.ico' not in r.url else None)
 p.goto(URL,wait_until='domcontentloaded')
 p.wait_for_function("window.__normisOutpostQA&&window.__normisOutpostQA.assetFail()===0",timeout=15000)
 p.wait_for_function("navigator.serviceWorker.controller!==null",timeout=15000)
def snapshot(p):return p.evaluate("window.__normisOutpostQA.snapshot()")
def click_cell(p,q,r,touch=False):
 x,y=p.evaluate("([q,r])=>window.__normisOutpostQA.cellPoint(q,r)",[q,r])
 if touch:p.touchscreen.tap(x,y)
 else:p.mouse.click(x,y)
def phase(p,id,ph,timeout=40000):
 p.wait_for_function("([id,ph])=>window.__normisOutpostQA.snapshot().workers.find(w=>w.id===id).phase===ph",arg=[id,ph],timeout=timeout)
 result['phases'].setdefault(id,[]).append(ph)
def delivered(p,k,timeout=50000):
 p.wait_for_function("k=>window.__normisOutpostQA.snapshot().delivered[k]>0",arg=k,timeout=timeout)
def build(p,kind,touch=False):
 p.wait_for_function("k=>window.__normisOutpostQA.validSites(k).length>0",arg=kind,timeout=80000)
 b=p.locator('[data-build='+kind+']')
 b.tap() if touch else b.click()
 if touch:p.wait_for_timeout(700)
 sites=p.evaluate("k=>window.__normisOutpostQA.validSites(k)",kind)
 for q,r in sites:
  click_cell(p,q,r,touch)
  target=p.locator('#mapConfirm') if touch else p.locator('#confirm')
  if target.is_enabled():break
 else:raise Exception('no valid visible cell '+kind)
 target.tap() if touch else target.click()
 p.wait_for_function("k=>window.__normisOutpostQA.snapshot().buildings.some(b=>b.type===k)",arg=kind)
def do():
 with sync_playwright() as pw:
  chrome=os.environ.get('NORMIS_CHROME') or (r'C:\Program Files\Google\Chrome\Application\chrome.exe' if os.name=='nt' and Path(r'C:\Program Files\Google\Chrome\Application\chrome.exe').is_file() else None)
  browser=pw.chromium.launch(executable_path=chrome,headless=True,args=['--disable-background-networking','--no-first-run','--no-default-browser-check','--no-proxy-server'])
  c=browser.new_context(viewport={'width':1440,'height':900},device_scale_factor=1);p=c.new_page();init(p)
  assert len(snapshot(p)['workers'])==4;assert snapshot(p)['resources']=={'wood':45,'food':30,'metal':18,'ore':2};result['checks']['initial_four_workers_and_assets']=True
  shot(p,'01-map')
  p.locator('[data-build=sawmill]').click();click_cell(p,0,0);assert p.locator('#confirm').is_disabled();click_cell(p,-4,0);assert p.locator('#confirm').is_disabled();result['checks']['blocked_occupied_and_forest']=True
  p.locator('#cancel').click()
  build(p,'sawmill');phase(p,'w1','build');p.wait_for_timeout(1500);progress=snapshot(p)['buildings'][-1]['progress'];assert 0<progress<1;shot(p,'02-construction')
  p.reload(wait_until='domcontentloaded');p.wait_for_function('window.__normisOutpostQA');assert snapshot(p)['buildings'][-1]['progress']>0;result['checks']['reload_mid_construction']=True
  phase(p,'w1','chop');shot(p,'03-chop')
  phase(p,'w1','toMill');assert snapshot(p)['resources']['wood']==25 and snapshot(p)['workers'][0]['cargo']==5
  delivered(p,'wood');assert snapshot(p)['resources']['wood']==30;result['checks']['wood_deposited']=True
  build(p,'farm');phase(p,'w2','harvest');shot(p,'04-farm-harvest')
  delivered(p,'food');result['checks']['food_deposited']=True
  build(p,'metalmine');phase(p,'w3','gather');shot(p,'05-iron-miner')
  phase(p,'w3','toMine');phase(p,'w3','sortOre');delivered(p,'metal');result['checks']['metal_deposited']=True
  build(p,'oremine');phase(p,'w4','gather');shot(p,'06-crystal-miner')
  phase(p,'w4','toMine');phase(p,'w4','sortOre');delivered(p,'ore');result['checks']['ore_deposited']=True
  before=snapshot(p);assert all(before['delivered'][k]>0 for k in ['wood','food','metal','ore'])
  shot(p,'07-working-settlement',True)
  assert p.locator('#worker-w2 select').input_value()=='food';p.locator('#worker-w2 select').select_option('idle');p.wait_for_function("window.__normisOutpostQA.snapshot().workers[1].assignment==='idle'&&window.__normisOutpostQA.snapshot().workers[1].phase==='idle'",timeout=30000);result['checks']['explicit_assignment']=True
  sw=p.evaluate("async()=>{const c=await caches.open('normis-outpost-m2-v1');return (await c.keys()).length}");assert sw==32,sw
  p.wait_for_timeout(800);c.set_offline(True);p.reload(wait_until='domcontentloaded');p.wait_for_function("window.__normisOutpostQA&&window.__normisOutpostQA.assetFail()===0")
  saved=snapshot(p);assert all(saved['delivered'][k]>=before['delivered'][k] for k in before['delivered']);p.wait_for_function("n=>window.__normisOutpostQA.snapshot().deliveries>n",arg=saved['deliveries'],timeout=30000);result['checks']['offline_reload_and_production']=True;shot(p,'08-offline')
  result['final']=snapshot(p);result['cached_files']=sw;c.close()
  m=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=1,is_mobile=True,has_touch=True);pg=m.new_page();init(pg);assert pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
  build(pg,'farm',True);assert snapshot(pg)['resources']['wood']==33;result['checks']['mobile_touch_and_no_overflow']=True;shot(pg,'09-mobile',True);m.close()
  legacy=browser.new_context(viewport={'width':1000,'height':800})
  old=legacy.new_page();old.goto(URL,wait_until='domcontentloaded');old.wait_for_function('window.__normisOutpostQA')
  st=snapshot(old);old.close()
  v1={k:v for k,v in st.items() if k not in ('workers','nodes','delivered')};v1['version']=1;v1['worker']=st['workers'][0].copy();v1['resources']['wood']=67;v1['deliveries']=3
  v1['worker'].pop('assignment',None);v1['worker'].pop('id',None);v1['worker'].pop('nodeKey',None);v1['worker'].pop('cargoType',None)
  upgraded=legacy.new_page()
  upgraded.add_init_script("localStorage.setItem('normis.outpost.m1.v1',"+json.dumps(json.dumps(v1,ensure_ascii=False))+")")
  upgraded.goto(URL,wait_until='domcontentloaded');upgraded.wait_for_function('window.__normisOutpostQA')
  migrated=snapshot(upgraded);assert migrated['version']==2 and len(migrated['workers'])==4 and migrated['resources']['wood']==67 and migrated['deliveries']==3 and migrated['delivered']['wood']==15
  result['checks']['browser_m1_save_migration']=True;legacy.close()
  browser.close()
  assert not result['errors'],result['errors'];assert not result['httpErrors'],result['httpErrors'];result['checks']['no_page_or_http_errors']=True
try:do()
except Exception as e:result['failure']=str(e);traceback.print_exc()
finally:
 result['complete']='failure' not in result
 (Q/'qa-result.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf-8')
 server.shutdown();print(json.dumps({'complete':result['complete'],'checks':result['checks'],'errors':result['errors'],'httpErrors':result['httpErrors'],'failure':result.get('failure')},ensure_ascii=False),flush=True)
if not result['complete']:sys.exit(1)
