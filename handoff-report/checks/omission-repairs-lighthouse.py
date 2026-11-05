from pathlib import Path
import subprocess,json,os,time,urllib.request
base='http://127.0.0.1:8787';folder=Path('handoff-report/lighthouse/omission-repairs');folder.mkdir(parents=True,exist_ok=True)
for _ in range(100):
 try:urllib.request.urlopen(base+'/release.json',timeout=1);break
 except Exception:time.sleep(.5)
os.environ['CHROME_PATH']='C:/Users/lenovo/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe'
cli='C:/Users/lenovo/AppData/Local/npm-cache/_npx/0f94ee7615faf582/node_modules/lighthouse/cli/index.js'
results=[]
for kind in ['b']:
 for name,route in [('home','/'),('play','/play/'),('passport','/passport/'),('zh-cn','/zh-cn/')]:
  output=folder/f'{name}-{kind}.json'
  args=['node',cli,base+route,'--only-categories=performance,accessibility,best-practices,seo','--output=json','--output-path='+str(output),'--chrome-flags=--headless --disable-gpu --no-sandbox','--quiet']
  if kind=='b':args+=['--blocked-url-patterns','*googlesyndication.com*','*doubleclick.net*','*fundingchoicesmessages.google.com*','*googletagmanager.com*','*clarity.ms*']
  run=subprocess.run(args,capture_output=True,text=True,encoding='utf-8',timeout=180)
  if run.returncode:raise RuntimeError(run.stderr[-1500:])
  r=json.loads(output.read_text(encoding='utf-8'));scores={k:round(v['score']*100) for k,v in r['categories'].items()};metrics={k:r['audits'][k]['numericValue'] for k in ['largest-contentful-paint','total-blocking-time','cumulative-layout-shift']};results.append({'run':kind,'page':route,'scores':scores,**metrics});print(json.dumps(results[-1]),flush=True)
Path('handoff-report/checks/omission-repairs-lighthouse.json').write_text(json.dumps(results,indent=2),encoding='utf-8')

for row in results:
 assert row['scores']['performance']>=90 and row['scores']['accessibility']>=95 and row['scores']['best-practices']>=95 and row['scores']['seo']==100,row
 assert row['largest-contentful-paint']<=2500 and row['total-blocking-time']<=200 and row['cumulative-layout-shift']<=.05,row
print('All four site-baseline Lighthouse thresholds passed')
