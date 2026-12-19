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
  with subprocess.Popen(['node','server.cjs'],env={**os.environ,'PEC_DIR':d,'PORT':'8955'}) as srv:
   try:
    time.sleep(.5)
    keys=json.loads(Path(d,'acces.json').read_text())
    url='http://127.0.0.1:8955/'
    b=pw.chromium.launch(executable_path=os.getenv('CHROME') or None,args=['--no-sandbox','--disable-gpu'])
    errors=[]
    def new(address=url,w=1350):
     p=b.new_page(has_touch=w<800,viewport={'width':w,'height':865});p.set_default_timeout(3700)
     p.on('pageerror',lambda e: errors.append(str(e)))
     p.goto(address);p.wait_for_selector('[data-act=publish]')
     return p
    def click(p,k):
     p.locator('[data-act="'+k+'"]:visible').last.click()
    def submit(p,text=None):
     if text:p.locator('#modal [name=text]').fill(text)
     p.locator('#modal button[type=submit]').click()
     p.wait_for_selector('dialog[open]',state='hidden')
    def publish(p):
     click(p,'publish');p.locator('dialog input[type=checkbox]').check();submit(p,'Réf. test')
    def gate(p):
     click(p,'next')
     for checkbox in p.locator('dialog input[type=checkbox]').all():checkbox.check()
     for field in p.locator('dialog input[type=text]').all():field.fill('Exercice')
     submit(p)
    def fillSheet(p):
     click(p,'point-p-5');click(p,'sheet-p-5')
     assert p.locator('dialog .step-focus').is_visible()
     if p.evaluate('session.phase')=='pose':
      shot(p,'trace')
      assert not p.locator('dialog [data-act=declare]').count()
     for _ in range(24):
      if p.locator('dialog [data-act=declare]').count():break
      if p.locator('dialog [name=detail]').count():p.locator('dialog [name=detail]').fill('VAT fictive')
      ver=p.evaluate('session.version')
      p.locator('dialog button[type=submit]').click()
      until(p,'session.version>'+str(ver),3000)
     assert p.locator('dialog [data-act=declare]').count()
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

    def shot(p,k):
     assert p.evaluate("document.body.scrollWidth<=390")
     assert p.evaluate("!dialog.open||dialog.scrollWidth<=dialog.clientWidth")

    p=new(url,390)
    p.on('dialog',lambda d:d.accept())
    click(p,'board');shot(p,'board')
    click(p,'study');shot(p,'study');p.locator('dialog [name=night]').select_option('yes')
    p.locator('#modal button[type=submit]').click();click(p,'close')
    assert p.evaluate("draft.study.night==='yes'")
    click(p,'point-p-5');click(p,'job-p-5')
    p.locator('dialog [name=circuit]').select_option('mono')
    p.locator('dialog [name=crct]').fill('File fictive A')
    p.locator('dialog [name=targets]').fill('Amont école;Aval école')
    p.locator('#modal button[type=submit]').click();click(p,'close')
    for i in [0,1,2,3,4]:
     click(p,'point-p-'+str(i));click(p,'delete')
    assert p.evaluate('draft.points.length')==1
    publish(p)
    def switch(k):
     p.locator('[name=who]').select_option(k)
    switch('a');click(p,'read');submit(p);switch('chef');gate(p);gate(p)
    for code,g,r,returnNumber in [('P','1','21',31),('D','41','61',38)]:
     exchange(p,'A'+code,g,str(returnNumber),'chef','a')
     if code=='P':
      switch('a');click(p,'sheet-p-5');click(p,'stopSheet')
      until(p,'!!session.alert',2500);switch('chef');click(p,'resolve');submit(p,'Réponse de simulation')
      switch('a');click(p,'read');submit(p)
     switch('a');click(p,'board');shot(p,'tasks');click(p,'close')
     fillSheet(p);click(p,'declare');p.locator('input[name=photo]').set_input_files('site/assets/icon-192.png');submit(p,'Photo test')
     switch('chef');click(p,'review');submit(p,'Relecture')
     exchange(p,'C'+code,r,str(returnNumber+1),'a','chef')
     switch('chef');gate(p)
     if code=='P':
      switch('a');click(p,'participate');p.locator('dialog input[type=checkbox]').check();submit(p,'Briefing OK');switch('chef');gate(p)
      click(p,'post');p.locator('dialog input[type=checkbox]').check();submit(p,'Poste école');gate(p)
      switch('a');click(p,'participate');p.locator('dialog input[type=checkbox]').check();submit(p,'Rassemblement');switch('chef');gate(p)
    gate(p)
    assert p.evaluate('session.phase')=='closed'
    click(p,'report')
    with p.expect_download() as dl:click(p,'logexport')
    data=json.loads(Path(dl.value.path()).read_text())
    assert len(data['proofs'])==8 and len(data['dispatches'])==4 and not 'data:image' in str(data)
    print('Cycle mobile complet OK',len(data['events']),errors)
    assert not errors
    b.close()
   finally:srv.terminate()
if __name__=='__main__':run()
