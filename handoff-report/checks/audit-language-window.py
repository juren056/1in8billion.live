from playwright.sync_api import sync_playwright
from pathlib import Path
import json
rows=[]
with sync_playwright() as p:
 b=p.chromium.launch(headless=True)
 for width in [320,390,1280]:
  for locale in ['en','zh-cn','zh-tw','ja','ko','es','pt-br','fr','de','ru','th']:
   ctx=b.new_context(viewport={'width':width,'height':844},reduced_motion='reduce');page=ctx.new_page()
   for pat in ['**/*clarity.ms/**','**/*googlesyndication.com/**','**/*googletagmanager.com/**']:page.route(pat,lambda r:r.abort())
   prefix='' if locale=='en' else '/'+locale
   page.goto('http://127.0.0.1:8787'+prefix+'/',wait_until='networkidle');page.locator('.locale-switch summary').click();assert page.locator('.language-window').is_visible();assert page.locator('.language-window a').count()==11
   assert page.locator('button[data-soft]').is_visible()
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(width,locale)
   page.keyboard.press('Escape');assert not page.locator('.language-window').is_visible()
   rows.append({'width':width,'locale':locale,'options':11,'esc_dismisses':True});ctx.close()
 b.close()
Path('handoff-report/checks/audit-language-window.json').write_text(json.dumps(rows,indent=2),encoding='utf-8');print('33 native language-window cases passed')
