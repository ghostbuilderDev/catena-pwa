"""Recette sur une base d'exercice temporaire. Python + Playwright Chromium."""
import os,subprocess,tempfile,time,json,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
def until(p,expr,timeout):
 for _ in range(timeout//100):
  if p.evaluate(expr):return
  p.wait_for_timeout(100)
 raise AssertionError(expr)
def run():
 with tempfile.TemporaryDirectory() as d,sync_playwright() as pw:
  with subprocess.Popen(['node','server.cjs'],env={**os.environ,'PEC_DIR':d,'PORT':'8954'}) as srv:
   try:
    time.sleep(.5)
    keys=json.loads(Path(d,'acces.json').read_text())
    url='http://127.0.0.1:8954/'
    b=pw.chromium.launch(executable_path=os.getenv('CHROME') or None,args=['--no-sandbox','--disable-gpu'])
    errors=[]
    def new(address=url,w=1350):
     p=b.new_page(has_touch=w<800,viewport={'width':w,'height':865});p.set_default_timeout(3700)
     p.on('pageerror',lambda e: errors.append(str(e)))
     p.goto(address);p.wait_for_selector('[data-act=publish]')
     return p
    def click(p,k):
     p.locator('[data-act="'+k+'"]').last.click()
    def submit(p,text=None):
     if text:p.locator('#modal [name=text]').fill(text)
     p.locator('#modal button[type=submit]').click()
     p.wait_for_selector('dialog[open]',state='hidden')
    def connect(p,user):
     p.locator('#connection').click();p.locator('[name=key]').fill(keys[user]);submit(p)
    def publish(p):
     click(p,'publish');p.locator('dialog input[type=checkbox]').check();submit(p,'Réf. test')
    def editor(p):
     assert p.locator('[data-marker]').count()==6
     assert p.locator('[data-part=arc]').count()==1
     click(p,'add-rail');p.locator('#overlay').click(position={'x':90,'y':70});assert p.locator('[data-marker]').count()==7
     click(p,'undo');assert p.locator('[data-marker]').count()==6
     click(p,'redo');click(p,'undo')
     item=p.locator('[data-part=label]').first.bounding_box();x=item['x']+8;y=item['y']+7
     p.mouse.move(x,y);p.mouse.down();p.mouse.move(x+18,y+13,steps=6);p.mouse.up()
     assert p.evaluate('draft.points[0].lx')>18
     click(p,'undo')
     click(p,'order');p.locator('[name=p0]').fill('2');submit(p)
     assert p.evaluate('draft.points[0].pose')==2
     click(p,'undo')
     p.evaluate("window.print=()=>window.printed=document.querySelectorAll('#printout tbody tr').length")
     click(p,'export');click(p,'print');until(p,'window.printed===6',2000)
     click(p,'export')
     with p.expect_download() as dl:click(p,'png')
     assert Path(dl.value.path()).stat().st_size>10000
     # Test a simple PDF generated from a page.
     pdf=b.new_page();pdf.set_content('<h1>Exercice</h1>');data=pdf.pdf();pdf.close()
     p.locator('#file').set_input_files({'name':'test.pdf','mimeType':'application/pdf','buffer':data})
     p.wait_for_selector('dialog[open]',timeout=8000);submit(p)
     assert p.evaluate("draft.source.includes('p. 1')");click(p,'undo')
     assert p.locator('[data-marker]').count()==6
    def gate(p):
     click(p,'next')
     for checkbox in p.locator('dialog input[type=checkbox]').all():checkbox.check()
     for field in p.locator('dialog input[type=text]').all():field.fill('Exercice')
     submit(p)
    def fillSheet(p):
     click(p,'point-p-5');click(p,'sheet-p-5')
     assert p.locator('dialog .step-focus').is_visible()
     for _ in range(24):
      if p.locator('dialog [data-act=declare]').count():break
      if p.locator('dialog [name=detail]').count():p.locator('dialog [name=detail]').fill('VAT fictive')
      ver=p.evaluate('session.version')
      p.locator('dialog button[type=submit]').click()
      until(p,'session.version>'+str(ver),3000)
     assert p.locator('dialog [data-act=declare]').count()
    p=new()
    editor(p);publish(p)
    for k in ['a','b']:
     p.locator('[name=who]').select_option(k);click(p,'read');submit(p)
    p.locator('[name=who]').select_option('chef');gate(p);gate(p)
    def exchange(p,code,given,received,sender,recipient):
     def switch(k):
      p.locator('[name=who]').select_option(k);click(p,'dispatchBook')
      button=p.locator('dialog [data-act^="dispatch-"][data-act$="-a"]')
      button.click()
     switch(sender)
     assert p.locator('[name=given]').input_value()==given
     submit(p,'Texte fictif '+code)
     switch(recipient)
     p.locator('[name=echo]').fill(given);p.locator('[name=received]').fill(received)
     submit(p,'Retour fictif '+code)
     switch(sender)
     p.locator('[name=echo]').fill(received);p.locator('dialog input[type=checkbox]').check();submit(p)
     assert p.evaluate("!!session.dispatches.at(-1).closed")
    exchange(p,'AP','1','31','chef','a')
    p.locator('[name=who]').select_option('a');fillSheet(p);click(p,'declare');p.locator('input[name=photo]').set_input_files('site/assets/icon-192.png');submit(p,'Test image')
    p.locator('[name=who]').select_option('chef');click(p,'point-p-5');click(p,'review');submit(p,'Relecture')
    exchange(p,'CP','21','62','a','chef')
    p.locator('[name=who]').select_option('chef')
    click(p,'report');click(p,'print');until(p,'window.printed===8',2000)
    click(p,'alert');submit(p,'Doute');assert p.locator('#state').is_visible()
    click(p,'resolve');submit(p,'Exercice');assert not p.locator('#state').is_visible()
    print('Local, plan, export, PDF, relecture et écart OK')
    m=new(url,390);assert m.evaluate("document.body.scrollWidth")<=390
    click(m,'dispatchBook');assert m.locator('dialog summary').count()==4
    assert m.evaluate('dialog.scrollWidth<=dialog.clientWidth')
    click(m,'close')
    click(m,'board')
    assert m.locator('dialog .task-row').count()==6
    m.locator('dialog [data-act=sheet-p-0]').click()
    assert m.locator('dialog li').count()>8
    click(m,'backSheet-p-0')
    assert m.locator('dialog li').count()>3
    click(m,'close')
    click(m,'add-support');m.locator('#overlay').tap(position={'x':200,'y':90})
    assert m.locator('[data-marker]').count()==7
    m.evaluate("navigator.serviceWorker.ready.then(()=>true)")
    m.context.set_offline(True);m.reload();m.wait_for_selector('[data-marker]');assert m.locator('[data-marker]').count()==7
    m.context.set_offline(False)
    print('Mobile et réouverture hors ligne OK')
    r=new();connect(r,'chef');publish(r)
    a=new();connect(a,'a');click(a,'read');submit(a)
    until(r,'session.read.includes("a")',timeout=6500)
    click(r,'point-p-0');click(r,'message');submit(r,'Question fictive')
    until(a,'session.log[0].kind==="message"',timeout=6500)
    click(a,'messages');click(a,'ack-3');submit(a,'Retour fictif')
    until(r,'session.log[0].kind==="ack"',timeout=6500)
    click(r,'messages');click(r,'confirm-4');submit(r);assert r.evaluate('session.log[0].kind')=='confirm'
    other=new();connect(other,'b');click(other,'read');submit(other)
    until(r,'session.read.includes("b")',timeout=6500)
    gate(r);gate(r)
    until(a,'session.phase==="pose"',timeout=6500)
    click(a,'dispatchBook')
    click(r,'dispatchBook');r.locator('dialog [data-act^="dispatch-"][data-act$="-a"]').click();submit(r,'Exercice A')
    until(a,'session.dispatches.length===1',timeout=6500)
    a.locator('dialog [data-act^="dispatch-"][data-act$="-a"]').click()
    a.locator('[name=echo]').fill('1');a.locator('[name=received]').fill('36');submit(a,'Retour A')
    until(r,'!!session.dispatches[0].receipt',timeout=6500)
    click(r,'dispatchBook');r.locator('dialog [data-act^="dispatch-"][data-act$="-a"]').click()
    r.locator('[name=echo]').fill('36');r.locator('dialog input[type=checkbox]').check();submit(r)
    until(a,'!!session.dispatches[0].closed',timeout=6500)
    click(a,'dispatchBook');a.locator('[data-act=dpPoint-p-5]:visible').first.click()
    assert not a.locator('[data-act=declare]').count()
    fillSheet(a)
    click(a,'close')
    until(r,'session.traces["pose-p-5"]?.length===PEC.field.steps(project,project.points[5],"pose").length',timeout=6500)
    print('Dépêche sur serveur, reformulation, retour et repère OK')
    a.context.set_offline(True)
    until(a,'!online',timeout=6500)
    assert a.locator('#state').is_visible()
    a.context.set_offline(False);until(a,'online',timeout=6500)
    print('Deux contextes serveur, lecture, échange et perte de liaison OK')
    if len(sys.argv)>1:
     h=new(Path(sys.argv[1]).resolve().as_uri())
     editor(h);publish(h);print('HTML autonome OK')
    assert not errors,errors
    b.close()
   finally:srv.terminate()
if __name__=='__main__':run()
