import sys, os, re, glob, json, subprocess, csv, tempfile
# usage: python3 tools/verify-package.py <handoff folder>   (from the repo root: python3 handoff/tools/verify-package.py handoff)
# needs Pillow and Playwright (Chromium); prints a JSON report and exits 1 if any check fails
from PIL import Image
R=os.path.abspath(sys.argv[1]); out={}
# images
bad=[]; n=0
for p in glob.glob(R+'/**/*.png',recursive=True):
    n+=1
    try: Image.open(p).verify()
    except Exception as e: bad.append((p,str(e)))
out['images']=(n,bad)
# references in AGENTS/README
refs=set(); missing=[]
for f in ['AGENTS.md','README.md','CHECKLIST.md','CODEX-PROMPT.md','docs/SEO-LAYOUT-FINAL.md','data/README.md','design/icons/README.md','design/sound/README.md']:
    if not os.path.exists(f'{R}/{f}'): continue
    t=open(f'{R}/{f}').read()
    for m in re.findall(r'`((?:handoff/)?(?:docs|seo|tools|design|images|data)/[^`\s]*)`',t):
        refs.add(m.replace('handoff/',''))
    for m in re.findall(r'`(AGENTS\.md|README\.md|CHECKLIST\.md|CODEX-PROMPT\.md)`',t): refs.add(m)
for r in sorted(refs):
    if '*' in r or '{' in r:
        g=r.replace('{','').replace('}','')
        pat=re.sub(r'\{[^}]*\}','*',r)
        if not glob.glob(f'{R}/{pat}'): missing.append(r)
    elif not os.path.exists(f'{R}/{r}'): missing.append(r)
out['refs']=(len(refs),missing)
# no paths outside the package (packaging machine, chat, private pages)
leaks=[]
for q in glob.glob(R+'/**/*',recursive=True):
    if os.path.isdir(q) or not re.search(r'\.(md|json|csv|mjs|js|html|txt|draft)$',q): continue
    t=open(q,encoding='utf-8',errors='replace').read()
    for bad in ['/workspace/','/home/box','cursor.com/canvas','agent-tools/']:
        if bad in t: leaks.append((os.path.relpath(q,R),bad))
out['outside_refs']=leaks
# icons (V1)
ic={}; IC=R+'/design/icons'
sp=open(IC+'/sprite.svg').read(); ids=re.findall(r'<symbol id="i-([a-z]+)"',sp)
svgs=sorted(os.path.basename(x)[:-4] for x in glob.glob(IC+'/svg/*.svg'))
ic['sprite_symbols']=len(ids); ic['svg_files']=len(svgs); ic['sprite_matches_svg']=sorted(ids)==svgs
want={f'icon-{s}.png':(s,s) for s in (16,32,48,64,96,128,192,256,512)}
want['og.png']=(1200,630)
want.update({'apple-touch-icon.png':(180,180),'icon-master.png':(1024,1024),'icon-maskable-512.png':(512,512)})
dims_bad=[]
for f,wh in want.items():
    q=f'{IC}/public-assets/{f}'
    if not os.path.exists(q): dims_bad.append((f,'missing')); continue
    if Image.open(q).size!=wh: dims_bad.append((f,Image.open(q).size))
ic['png_bad']=dims_bad
ico=Image.open(IC+'/public-assets/favicon.ico'); ic['ico_sizes']=sorted(ico.info.get('sizes',[]))
for f in ['icon-master.svg','brand.svg']: ic[f]=os.path.exists(f'{IC}/public-assets/{f}')
m=json.load(open(IC+'/manifest.json')); ic['manifest_theme']=(m['theme_color'],m['background_color'])
ic['manifest_icons_exist']=all(os.path.exists(IC+'/'+i['src'].lstrip('/')) for i in m['icons'])
cjk=[]
for q in glob.glob(IC+'/**/*.svg',recursive=True)+[IC+'/manifest.json']:
    t=open(q,encoding='utf-8').read()
    if re.search(r'[\u3400-\u9fff]',t) or '<text' in t: cjk.append(os.path.relpath(q,R))
ic['cjk_or_text_in_shared_assets']=cjk
ic['ok']=(len(ids)==18 and ic['sprite_matches_svg'] and not dims_bad and ic['ico_sizes']==[(16,16),(32,32),(48,48),(64,64)] and m['theme_color']=='#04060D' and ic['manifest_icons_exist'] and not cjk)
out['icons']=ic
# sound v2
sd={}; SD=R+'/design/sound'
c=subprocess.run(['node','--check',SD+'/sound-v2.js'],capture_output=True,text=True); sd['node_check']=c.returncode==0
c=subprocess.run(['node','-e',"const S=require(process.argv[1]);console.log(JSON.stringify([S.cues.length,S.phases]))",SD+'/sound-v2.js'],capture_output=True,text=True)
sd['cues_phases']=json.loads(c.stdout) if c.returncode==0 else c.stderr[-200:]
sd['audio_files_besides_showcase']=[os.path.relpath(x,R) for x in glob.glob(R+'/**/*',recursive=True) if re.search(r'\.(mp3|wav|ogg|m4a|aac|flac)$',x) and not x.endswith('design/sound/sound-showcase.mp3')]
sd['showcase_mb']=round(os.path.getsize(SD+'/sound-showcase.mp3')/1e6,2)
out['sound']=sd
# data starters (AGENTS.md §5.1, §11)
dt={}
fc=list(csv.DictReader(open(R+'/data/featured-countries-default.csv',encoding='utf-8-sig')))
sl={r['slug'] for r in csv.DictReader(open(R+'/seo/country-slugs.csv',encoding='utf-8-sig'))}
src=json.load(open(R+'/data/sources-starter.json',encoding='utf-8'))
dt['featured_rows']=len(fc)
dt['weights_sum']=round(sum(float(r['weight_within_30_pct']) for r in fc),2)
dt['slugs_unknown']=[r['slug'] for r in fc if r['slug'] not in sl]
dt['required_present']=all(x in {r['slug'] for r in fc} for x in ['japan','india','united-states','south-korea','china','nigeria','taiwan','bangladesh'])
dt['source_ids']=[x['id'] for x in src['sources']]
dt['ok']=len(fc)==30 and abs(dt['weights_sum']-100)<0.05 and not dt['slugs_unknown'] and dt['required_present'] and 'un-wpp-2024' in dt['source_ids']
out['data']=dt
# offline gate
g=subprocess.run(['node',f'{R}/tools/check-urls.mjs','--offline'],capture_output=True,text=True)
out['gate']=g.stdout.strip().splitlines()[-1]
g=subprocess.run(['node',f'{R}/tools/check-urls-selftest.mjs'],capture_output=True,text=True)
out['gate_selftest']=g.stdout.strip().splitlines()[-1] if g.stdout.strip() else g.stderr[-200:]
# render
from playwright.sync_api import sync_playwright
res={}
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome') if os.path.exists('/usr/bin/google-chrome') else p.chromium.launch()
    TMP=tempfile.mkdtemp(prefix='verify-render-')
    for page_name in ['ui-v4/index.html','ui-v4/codex.html','ui-v4/system.html','sound/demo.html']:
        for w,h in [(390,844),(1280,800)]:
            pg=b.new_page(viewport={'width':w,'height':h})
            failed=[];errs=[];reqs=[]
            pg.on('requestfailed',lambda r: failed.append(r.url))
            pg.on('response',lambda r: failed.append(r.url) if r.status>=400 else None)
            pg.on('pageerror',lambda e: errs.append(str(e)))
            pg.on('request',lambda r: reqs.append(r.url))
            pg.goto('file://'+R+'/design/'+page_name); pg.wait_for_timeout(1500)
            if page_name.endswith('demo.html'):
                pg.mouse.click(5,5); pg.wait_for_timeout(300)
                st=pg.evaluate("[Snd.cues.length, Snd.state.unlocked]")
                pg.click('[data-i="0"]'); pg.click('[data-ph="lobby"]'); pg.wait_for_timeout(800)
                st+=pg.evaluate("[Snd.state.phase]")
            st=locals().get('st') if page_name.endswith('demo.html') else None
            shot=os.path.join(TMP,f'render-{page_name.replace("/","_")}-{w}.png'); pg.screenshot(path=shot)
            local=[u for u in reqs if u.startswith('file://')]
            res[f'{page_name}@{w}']={'local_requests':len(local),'failed':failed,'errors':errs,'shot':shot}
            if st is not None: res[f'{page_name}@{w}']['demo_state']=st; st=None
            pg.close()
    b.close()
out['render']=res
fails=[]
if out['images'][1]: fails.append('images')
if out['refs'][1]: fails.append('refs')
if out['outside_refs']: fails.append('outside_refs')
if not out['icons']['ok']: fails.append('icons')
if not (sd['node_check'] and sd['audio_files_besides_showcase']==[]): fails.append('sound')
if not dt['ok']: fails.append('data')
if out['gate']!='PASS': fails.append('gate')
if out['gate_selftest']!='SELFTEST PASS': fails.append('gate_selftest')
for k,v in res.items():
    if v['failed'] or v['errors']: fails.append('render '+k)
out['result']='PASS' if not fails else 'FAIL: '+', '.join(fails)
print(json.dumps(out,ensure_ascii=False,indent=1))
sys.exit(0 if not fails else 1)
