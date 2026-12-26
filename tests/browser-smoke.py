import os, threading, functools, http.server, json, time
from playwright.sync_api import sync_playwright
handler=functools.partial(http.server.SimpleHTTPRequestHandler,directory='.')
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/dist/'
out={}
expected=['Colossenses 1:21','Romanos 8:7','Efésios 2:3','Filipenses 3:19','Colossenses 2:18','Romanos 8:5','Romanos 1:19','Romanos 2:14','Romanos 2:15']
def refs(page):return page.locator('.reference strong').all_text_contents()
def await_ocr(page):
    page.wait_for_function("!document.querySelector('.progress') && (document.querySelector('.metrics') || document.querySelector('.alert'))",timeout=120000)
    if not page.locator('.metrics').count():raise RuntimeError(page.locator('.alert').inner_text())
    raw=refs(page)
    if page.get_by_role('button',name='Corrigir para Cl').count():page.get_by_role('button',name='Corrigir para Cl').click()
    assert refs(page)==expected,refs(page)
    return {'raw_refs':len(raw),'confirmed_refs':len(refs(page)),'metrics':page.locator('.metrics').inner_text()}
with sync_playwright() as p:
    args=['--no-sandbox','--disable-dev-shm-usage','--no-zygote','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']
    b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None,args=args)
    c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=1,is_mobile=True,has_touch=True)
    page=c.new_page(); page.on('pageerror',lambda e: print('PAGE ERROR:',e,flush=True))
    page.goto(url,wait_until='domcontentloaded')
    page.get_by_text('Bíblia Livre · BLIVRE N4').wait_for()
    page.screenshot(path='/tmp/refscan-mobile.png',full_page=True)
    page.get_by_role('button',name='Usar exemplo').click();assert refs(page)==expected
    page.get_by_role('button',name='Romanos 8:7',exact=False).first.click()
    assert page.locator('dialog').is_visible()
    assert 'inimizade' in page.locator('.verses').inner_text().lower()
    page.get_by_role('button',name='Voltar às referências').click()
    assert not page.locator('dialog').is_visible()
    out['manual_popup']='passed'
    page.get_by_role('button',name='Fotografar página').click()
    page.locator('input[type=file]').first.set_input_files('tests/fixtures/pagina.png')
    out['cold']=await_ocr(page); print('cold',out['cold'],flush=True)
    page.screenshot(path='/tmp/refscan-results.png',full_page=True)
    page.get_by_role('button',name='Reprocessar').click()
    out['warm']=await_ocr(page); print('warm',out['warm'],flush=True)
    page.get_by_text('Offline preparado').wait_for(timeout=120000)
    c.set_offline(True);page.reload(wait_until='load')
    page.get_by_text('Bíblia Livre · BLIVRE N4').wait_for(timeout=10000)
    page.get_by_role('button',name='Usar exemplo').click(); assert refs(page)==expected
    page.get_by_role('button',name='Fotografar página').click()
    page.locator('input[type=file]').first.set_input_files('tests/fixtures/pagina.png')
    out['offline']=await_ocr(page); print('offline',out['offline'],flush=True)
    c.set_offline(False)
    c.grant_permissions(['camera'],origin=url.split('/dist/')[0])
    page.get_by_role('button',name='Nova foto').click()
    page.locator('video').wait_for()
    page.wait_for_function("document.querySelector('video')?.videoWidth > 0")
    page.get_by_role('button',name='Capturar página').click()
    page.locator('.preview img').wait_for()
    page.wait_for_function("!document.querySelector('.progress')",timeout=120000)
    assert page.locator('video').count()==0
    out['fake_camera']='passed: video, capture, stop (not physical camera)'
    b.close()
    open('browser-result.json','w').write(json.dumps(out,ensure_ascii=False,indent=2))
server.shutdown()
