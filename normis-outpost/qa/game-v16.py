from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright
import json
root=Path(__file__).resolve().parents[2]
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*a): pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(root)))
Thread(target=server.serve_forever,daemon=True).start()
errors=[]
try:
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=r'C:\Program Files\Google\Chrome\Application\chrome.exe',headless=True)
  page=browser.new_page(viewport={'width':1280,'height':800})
  page.on('pageerror',lambda e: errors.append(str(e)))
  page.goto('http://127.0.0.1:%s/normis-outpost/?qa=1'%server.server_port,wait_until='domcontentloaded')
  page.wait_for_function('window.__normisOutpostQA && window.__normisOutpostQA.assetFail()===0',timeout=30000)
  page.get_by_role('button',name='☰ Меню').click()
  assert page.locator('.game-drawer').is_visible()
  page.get_by_role('button',name='Жители',exact=True).click()
  assert page.locator('.game-drawer #workerList').is_visible()
  page.get_by_role('button',name='Оборона',exact=True).click()
  assert page.locator('.game-drawer #guardList').is_visible()
  assert not page.locator('.game-drawer #workerList').count()
  page.locator('[data-guard-person="w1"] button').click()
  assert page.evaluate('window.__normisOutpostQA.snapshot().workers.find(w=>w.id==="w1").guard')
  page.get_by_role('button',name='Стройка',exact=True).click()
  page.get_by_role('button',name='Расширение лагеря · ратуша').click()
  assert page.locator('.game-inspect').is_visible()
  page.get_by_role('button',name='Расширить лагерь',exact=True).click()
  assert page.evaluate('window.__normisOutpostQA.snapshot().radius')==6
  page.locator('.game-inspect button[aria-label="Закрыть"]').click()
  page.reload(wait_until='domcontentloaded')
  page.wait_for_function('window.__normisOutpostQA',timeout=30000)
  assert page.evaluate('window.__normisOutpostQA.snapshot().radius')==6
  assert not errors,errors
  print(json.dumps({'browser':'Chrome','menu':'PASS','guards':'PASS','expand':'PASS','reload':'PASS','pageerrors':errors}))
  browser.close()
finally: server.shutdown()
