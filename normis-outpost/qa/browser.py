from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import threading, json, time, hashlib, traceback, sys, tempfile, os
from playwright.sync_api import sync_playwright
P=Path(__file__).resolve().parents[2]; Q=Path(os.environ.get('NORMIS_QA_DIR') or tempfile.mkdtemp(prefix='normis-outpost-qa-'))
Q.mkdir(exist_ok=True); Y=Q/'screens';Y.mkdir(exist_ok=True)
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(P)));threading.Thread(target=server.serve_forever,daemon=True).start()
URL='http://127.0.0.1:%s/normis-outpost/?qa=1'%server.server_port
result={'url':URL,'checks':{},'errors':[],'httpErrors':[],'screens':[],'phases':[]}
def shot(p,name):
 path=Y/(name+'.png');p.screenshot(path=str(path),full_page=True);result['screens'].append(str(path));print('SHOT',name,flush=True)
def init(p):
 p.on('pageerror',lambda e:result['errors'].append(str(e)))
 p.on('response',lambda r: result['httpErrors'].append([r.status,r.url]) if r.status>=400 and 'favicon.ico' not in r.url else None)
 p.goto(URL,wait_until='domcontentloaded')
 p.wait_for_function("window.__normisOutpostQA&&window.__normisOutpostQA.assetFail()===0",timeout=12000)
 p.wait_for_function("navigator.serviceWorker.controller!==null",timeout=15000)
def snapshot(p):return p.evaluate("window.__normisOutpostQA.snapshot()")
def click_cell(p,q,r,touch=False):
 x,y=p.evaluate("([q,r])=>window.__normisOutpostQA.cellPoint(q,r)",[q,r])
 if touch:p.touchscreen.tap(x,y)
 else:p.mouse.click(x,y)
def check_phase(p,phase,timeout=23000):
 p.wait_for_function("(phase)=>window.__normisOutpostQA.snapshot().worker.phase===phase",arg=phase,timeout=timeout)
 result['phases'].append(phase)
 print('PHASE',phase,flush=True)
def do():
 with sync_playwright() as pw:
  chrome=os.environ.get('NORMIS_CHROME') or (r'C:\Program Files\Google\Chrome\Application\chrome.exe' if os.name=='nt' and Path(r'C:\Program Files\Google\Chrome\Application\chrome.exe').is_file() else None)
  browser=pw.chromium.launch(executable_path=chrome,headless=True,args=['--disable-background-networking','--no-first-run','--no-default-browser-check','--no-proxy-server'])
  c=browser.new_context(viewport={'width':1440,'height':900},device_scale_factor=1);p=c.new_page();init(p)
  assert snapshot(p)['resources']['wood']==45
  result['checks']['initial_art_20_assets']=True
  shot(p,'01-village')
  p.locator('[data-build=sawmill]').click()
  click_cell(p,0,0);assert p.locator('#confirm').is_disabled();assert 'занят' in p.locator('#placementMessage').inner_text();result['checks']['blocked_occupied']=True
  click_cell(p,-4,0);assert p.locator('#confirm').is_disabled();assert 'Лес' in p.locator('#placementMessage').inner_text();result['checks']['blocked_forest']=True
  click_cell(p,1,-2);assert p.locator('#confirm').is_enabled();p.locator('#rotate').click();assert p.evaluate("window.__normisOutpostQA.getPlacement().rotation===1");p.locator('#rotate').click();p.locator('#rotate').click();p.locator('#rotate').click();p.locator('#rotate').click();p.locator('#rotate').click()
  assert p.locator('#confirm').is_enabled();result['checks']['rotation']=True;shot(p,'02-placement')
  p.locator('#confirm').click();assert snapshot(p)['resources']['wood']==25 and snapshot(p)['resources']['metal']==12
  check_phase(p,'toBuild');shot(p,'03-moving')
  check_phase(p,'build');p.wait_for_timeout(2100);shot(p,'04-construction')
  progress=snapshot(p)['buildings'][2]['progress']
  assert 0<progress<1
  p.reload(wait_until='domcontentloaded');p.wait_for_function("window.__normisOutpostQA")
  s=snapshot(p);assert s['buildings'][2]['progress']>0 and s['resources']['wood']==25
  result['checks']['reload_mid_build']=True
  check_phase(p,'toTree');shot(p,'05-sawmill-ready')
  check_phase(p,'chop');p.wait_for_timeout(500);shot(p,'06-chop')
  check_phase(p,'toMill');assert snapshot(p)['worker']['cargo']==5;shot(p,'07-carry-logs')
  check_phase(p,'saw');shot(p,'08-sawmill-processing')
  check_phase(p,'toStock');assert snapshot(p)['resources']['wood']==25;shot(p,'09-delivery-route')
  p.wait_for_function("window.__normisOutpostQA.snapshot().deliveries>=1",timeout=15000)
  final=snapshot(p);assert final['resources']['wood']==30 and final['deliveries']==1;assert final['resources']['metal']==12
  result['checks']['wood_credited_at_depot']=True;shot(p,'10-delivered')
  p.wait_for_timeout(800)
  sw=p.evaluate("async()=>{const c=await caches.open('normis-outpost-m1-v2');return (await c.keys()).length}")
  assert sw==26,sw
  c.set_offline(True);p.reload(wait_until='domcontentloaded');p.wait_for_function("window.__normisOutpostQA&&window.__normisOutpostQA.assetFail()===0")
  st=snapshot(p);assert st['deliveries']>=1 and st['resources']['wood']>=30
  p.wait_for_function("window.__normisOutpostQA.snapshot().deliveries>=2",timeout=25000)
  assert snapshot(p)['resources']['wood']>=35;result['checks']['offline_reload_and_during_simulation']=True;shot(p,'11-offline-delivered')
  c.close()
  m=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=1,is_mobile=True,has_touch=True);pg=m.new_page();init(pg)
  assert pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
  pg.locator('[data-build=depot]').tap();pg.wait_for_timeout(600);click_cell(pg,2,0,True)
  assert pg.locator('#mapConfirm').is_enabled();pg.locator('#mapConfirm').tap();pg.wait_for_function("window.__normisOutpostQA.snapshot().buildings.length===3")
  assert snapshot(pg)['resources']['wood']==35
  result['checks']['mobile_touch_and_no_overflow']=True;shot(pg,'12-mobile')
  m.close();browser.close()
  assert not result['errors'],result['errors'];assert not result['httpErrors'],result['httpErrors'];result['checks']['no_page_or_http_errors']=True
  result['final']=final;result['cached_files']=sw
try:do()
except Exception as e:result['failure']=str(e);traceback.print_exc()
finally:
 result['complete']='failure' not in result
 (Q/'qa-result.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf-8')
 server.shutdown();print(json.dumps({'complete':result['complete'],'checks':result['checks'],'errors':result['errors'],'httpErrors':result['httpErrors'],'failure':result.get('failure')},ensure_ascii=False),flush=True)
if not result['complete']:sys.exit(1)
