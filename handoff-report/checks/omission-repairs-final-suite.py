import subprocess,time,urllib.request
from pathlib import Path
for _ in range(100):
 try:urllib.request.urlopen('http://127.0.0.1:8787/release.json',timeout=1);break
 except Exception:time.sleep(.5)
steps=[('flows',['python','handoff-report/checks/omission-repairs-browser.py']),('birth',['python','handoff-report/checks/birth-effects-browser.py']),('controls',['python','handoff-report/checks/control-state-browser.py']),('regression',['cmd','/c','npx --yes playwright test --reporter=line --output=handoff-report/checks/omission-regression-artifacts']),('live-gate',['node','handoff/tools/check-urls.mjs','--base','http://127.0.0.1:8787']),('offline',['node','handoff/tools/check-urls.mjs','--offline']),('selftest',['node','handoff/tools/check-urls-selftest.mjs']),('axe',['python','handoff-report/checks/reference-active-axe.py'])]
for name,args in steps:
 file=Path('handoff-report/checks/omission-repairs-final-'+name+'.txt')
 with file.open('w',encoding='utf-8') as log:r=subprocess.run(args,stdout=log,stderr=subprocess.STDOUT,encoding='utf-8',timeout=300)
 if r.returncode:print(file.read_text(encoding='utf-8')[-2400:],flush=True);raise RuntimeError(name+' failed '+str(r.returncode))
 print(name+' PASS',flush=True)
