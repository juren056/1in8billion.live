from playwright.sync_api import sync_playwright
from pathlib import Path
from html import escape,unescape
import re
with sync_playwright() as p:
 b=p.chromium.launch(headless=True);page=b.new_page(viewport={'width':900,'height':400})
 for locale,prefix in [('en',''),('zh-cn','/zh-cn'),('ja','/ja')]:
  doc=Path('dist'+prefix+'/index.html').read_text(encoding='utf8');title=unescape(re.search('<title>(.*?)</title>',doc).group(1));desc=unescape(re.search('name="description" content="([^"]*)',doc).group(1))
  page.set_content('<html lang="'+locale+'"><meta charset="utf-8"><style>body{margin:0;padding:42px;background:#fff;color:#202124;font:17px/1.6 system-ui,sans-serif}.label{color:#666;font-size:13px;margin-bottom:32px}.url{font-size:14px}.title{font-size:23px;color:#1a0dab;line-height:1.4;margin:6px 0}.desc{max-width:690px}</style><div class="label">Local search snippet preview · not a live search result</div><div class="url">1in8billion.live › '+escape(prefix or '/')+'</div><div class="title">'+escape(title)+'</div><div class="desc">'+escape(desc)+'</div></html>')
  page.screenshot(path='handoff-report/screenshots/search-snippet-'+locale+'.png')
 b.close()
print('Three local SERP previews saved.')
